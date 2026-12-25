/* Shams Market TV service worker.  Lives at /tv/sw.js. Each TV page registers it for its own folder only
 * (/tv/1/, /tv/2/, /tv/3/), so it controls the TV pages and nothing else: not /tv/admin/, not /tv/check/.
 *
 * Why it exists: a TV that loses the internet, or is switched off and on while the internet is down,
 * must still paint the menu. The player itself works without this file.
 *
 *   pages (…/ and *.html), data/menu.json, version.json   network first (always revalidated), cache if that fails
 *   everything else under /tv/ (css, js, fonts, photos)    cache first
 *   /tv/admin/, /tv/check/ and anything that is not a same-site GET   left alone
 *
 * The cache is named after the build. A new build installs next to the old one, takes over, and the old
 * cache is deleted. scripts/build-tv-site.mjs writes the build id into the line below.
 */
var BUILD = "20261225-060935-8e5b";
var PREFIX = 'shams-tv-';
var CACHE = PREFIX + BUILD;
var SCOPE = new URL('./', self.location.href);          // https://host/tv/
var ALWAYS_FRESH = /^(data\/menu\.json|version\.json)$/;

// One cache entry per file: no query string, and …/index.html is the same entry as …/
function keyFor(url) {
  var u = new URL(url, SCOPE);
  var path = u.pathname.replace(/\/index\.html$/, '/');
  return u.origin + path;
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    fetch(new URL('precache.json?v=' + encodeURIComponent(BUILD), SCOPE).href, { cache: 'reload' })
      .then(function (res) {
        if (!res.ok) throw new Error('precache.json: HTTP ' + res.status);
        return res.json();
      })
      .then(function (list) {
        var files = (list && list.files) || [];
        return caches.open(CACHE).then(function (cache) {
          return Promise.all(files.map(function (file) {
            var url = new URL(file, SCOPE).href;
            // "?v=build" is an address no cache has seen before this build, so a slow CDN cannot hand back an old copy
            return fetch(url + '?v=' + encodeURIComponent(BUILD), { cache: 'reload' }).then(function (res) {
              if (!res.ok) throw new Error(file + ': HTTP ' + res.status);
              return cache.put(keyFor(url), res);
            });
          }));
        });
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (name) {
        return (name.indexOf(PREFIX) === 0 && name !== CACHE) ? caches.delete(name) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

// A cached answer, marked so the player can tell it from a live one.
function cached(key, mark) {
  return caches.open(CACHE).then(function (cache) { return cache.match(key); }).then(function (hit) {
    if (!hit || !mark) return hit || null;
    return hit.blob().then(function (body) {
      var headers = new Headers(hit.headers);
      headers.set('X-Shams-From', 'cache');
      return new Response(body, { status: 200, statusText: 'OK', headers: headers });
    });
  });
}

function networkFirst(url, key) {
  return fetch(url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
    if (res && res.status === 200 && !res.redirected) {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { return cache.put(key, copy); }).catch(function () {});
      return res;
    }
    // The host answered, but not with the file (an error page, a deploy in flight): prefer our copy.
    return cached(key, true).then(function (hit) { return hit || res; });
  }, function () {
    return cached(key, true).then(function (hit) { return hit || Response.error(); });
  });
}

function cacheFirst(request, key) {
  return cached(key, false).then(function (hit) {
    if (hit) return hit;
    return fetch(request).then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { return cache.put(key, copy); }).catch(function () {});
      }
      return res;
    });
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url);
  if (url.origin !== SCOPE.origin || url.pathname.indexOf(SCOPE.pathname) !== 0) return;
  var rel = url.pathname.slice(SCOPE.pathname.length);
  if (rel === 'sw.js' || rel === 'admin' || rel.indexOf('admin/') === 0 || rel === 'check' || rel.indexOf('check/') === 0) return;

  var isPage = /(^|\/)$|\.html$/.test(rel);
  // "/tv/1" without the slash is a redirect on the host: let the browser follow it itself.
  if (request.mode === 'navigate' && !isPage) return;

  var key = keyFor(url.href);
  if (isPage || ALWAYS_FRESH.test(rel)) { event.respondWith(networkFirst(url.href, key)); return; }
  // A file stamped for another build ("?v=…") belongs to a newer page than this worker: never answer it from this cache.
  var v = url.searchParams.get('v');
  if (v && v !== BUILD) return;
  event.respondWith(cacheFirst(request, key));
});
