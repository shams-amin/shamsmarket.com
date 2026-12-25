/* Shams Market live TV player.
 *
 *   ShamsLive.start({ screen: 1, base: '../', design: 'charcoal', build: '20261225-031500-ab12' })
 *
 * One page per TV, parked for weeks with nobody in front of it. The page draws the menu with the design's
 * own ShamsTV.render() and then keeps it current:
 *   - data/menu.json is polled (about once a minute). A valid, different menu is drawn at once.
 *   - version.json is polled (every few minutes). A new build id reloads the page, carefully.
 *   - once a night, around 4:30, the page reloads itself if the site can be reached.
 * It never shows an error and never goes blank on purpose: whatever was last good stays on the glass.
 *
 * On a TV box the start address ends in #kiosk. kiosk-return.js, which every screen loads next to this
 * file, then calls the kiosk app back to the front when something has covered the menu for too long. This
 * player hands it the two waiting times from the menu file (settings.kiosk_quick_return_seconds and
 * settings.kiosk_return_seconds; 0 for the second switches it off) and never changes the address itself:
 * every reload is location.reload(), which keeps the #kiosk.
 *
 * Plain ES2017, no modules, no dependencies. Works with or without a service worker.
 * URL switches:  ?debug=1  small status box     ?poll=<seconds>  menu poll     ?vpoll=<seconds>  version poll
 */
(function () {
  'use strict';

  var STAGE_W = 1920, STAGE_H = 1080;
  var KEY_MENU = 'shamsTV.lastGoodMenu';     // { savedAt, menu } as JSON text
  var KEY_RELOAD = 'shamsTV.lastReloadAt';   // ms timestamp of the last reload this page asked for
  var FIRST_FETCH_WAIT_MS = 4000;            // how long the very first paint may wait for the network
  var FETCH_TIMEOUT_MS = 10000;
  var MENU_POLL_S = 60;
  var VERSION_POLL_S = 300;
  var MAX_BACKOFF_S = 300;
  var BACKOFF_STEPS = 5;
  var RELOAD_MIN_GAP_MS = 10 * 60 * 1000;    // never reload more often than this
  var SW_UPDATE_WAIT_MS = 90 * 1000;
  var NIGHTLY = { hour: 4, minute: 30, jitterMin: 5, retryMin: 20, tries: 5 };

  var S = {
    cfg: null, baseUrl: '', stage: null, started: false,
    menu: null, menuJson: '', menuVersion: '', source: '',
    lastOkAt: 0, lastError: '', fails: 0, versionFails: 0,
    renders: 0, scale: 1, pollS: MENU_POLL_S, vpollS: VERSION_POLL_S,
    debug: false, debugBox: null, reloading: false, reloadsAsked: 0, remoteBuild: '', rejectedJson: ''
  };

  // ---------- small helpers ----------

  function now() { return Date.now(); }
  function stamp() { return now().toString(36); }
  function isOnline() { return navigator.onLine !== false; }
  function note(err) {
    S.lastError = (new Date()).toLocaleTimeString() + '  ' + String(err && err.message ? err.message : err).slice(0, 200);
    drawDebug();
  }
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };

  // The same rules the phone page and scripts/menu-set.mjs apply before they write the file.
  // Returns '' when the menu is fit to draw, else the reason.
  function whyInvalid(menu) {
    if (!menu || typeof menu !== 'object' || Array.isArray(menu)) return 'not an object';
    if (!Array.isArray(menu.sections) || !menu.sections.length) return 'no sections';
    var count = 0;
    for (var i = 0; i < menu.sections.length; i++) {
      var sec = menu.sections[i];
      if (!sec || typeof sec !== 'object' || !Array.isArray(sec.items)) return 'section ' + i + ' has no items list';
      for (var j = 0; j < sec.items.length; j++) {
        var it = sec.items[j];
        if (!it || typeof it !== 'object') return 'section ' + i + ' item ' + j + ' is not an object';
        if (typeof it.id !== 'string' || !it.id) return 'an item has no id';
        if (typeof it.en !== 'string' || !it.en) return it.id + ' has no English name';
        if (typeof it.fa !== 'string' || !it.fa) return it.id + ' has no Dari name';
        if (typeof it.price !== 'number' || !isFinite(it.price) || it.price < 0) return it.id + ' has no usable price';
        count++;
      }
    }
    return count ? '' : 'no items';
  }

  // ---------- the TV box helper (kiosk-return.js) ----------

  // Two settings in the menu file say how long a TV box lets something cover the menu before kiosk-return.js
  // calls the kiosk app back to the front. kiosk_quick_return_seconds is the usual wait; 0 leaves only the
  // other one. kiosk_return_seconds is the patient wait, for a menu that is covered again soon after it
  // came back; 0 switches the return off. Without a usable number the helper keeps its own default, and it
  // counts more than 240 as 240: a TV box stops a covered page (every timer, this player's too) after five
  // minutes, so a longer wait would never come.
  function applySettings(menu) {
    var set = (menu && menu.settings) ? menu.settings : {};
    function seconds(k) { return (typeof k === 'number' && isFinite(k) && k >= 0) ? k : undefined; }
    window.ShamsKioskSeconds = seconds(set.kiosk_return_seconds);
    window.ShamsKioskQuickSeconds = seconds(set.kiosk_quick_return_seconds);
  }
  // What the helper reports, or null when it is not active (the address does not end in #kiosk).
  function kioskState() {
    var K = window.ShamsKiosk;
    try { return (K && typeof K.state === 'function') ? K.state() : null; } catch (e) { return null; }
  }

  // ---------- drawing ----------

  // The size of the glass in CSS px. Never ask the window: the Android TV kiosk browser (WebView) answers
  // window.innerWidth with the widest thing in the document (the unscaled 1920 px stage) instead of the
  // screen (960 px at 2x), and the picture comes out double size. The fixed box the stage sits in, and the
  // document element, both answer correctly there.
  function viewSize() {
    var box = S.box, de = document.documentElement;
    var w = (box && box.clientWidth) || (de && de.clientWidth) || STAGE_W;
    var h = (box && box.clientHeight) || (de && de.clientHeight) || STAGE_H;
    return { w: w, h: h };
  }

  function fit() {
    var stage = S.stage;
    if (!stage) return;
    var size = viewSize();
    var w = size.w, h = size.h;
    var scale = Math.min(w / STAGE_W, h / STAGE_H);
    if (!(scale > 0)) scale = 1;
    var x = Math.round((w - STAGE_W * scale) / 2);
    var y = Math.round((h - STAGE_H * scale) / 2);
    stage.style.transformOrigin = '0 0';
    stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    S.scale = scale; S.viewW = w; S.viewH = h;
    drawDebug();
  }

  // Draw `menu`. If the design throws, put the previous menu back and report false.
  function paint(menu, source) {
    var T = window.ShamsTV;
    if (!T || typeof T.render !== 'function') { note('design script did not load'); return false; }
    var opts = { base: S.baseUrl };
    try {
      T.render(S.stage, menu, S.cfg.screen, opts);
    } catch (err) {
      note('render failed: ' + (err && err.message ? err.message : err));
      if (S.menu) { try { T.render(S.stage, S.menu, S.cfg.screen, opts); } catch (e2) { /* keep whatever is there */ } }
      return false;
    }
    S.menu = menu;
    applySettings(menu);
    S.menuJson = JSON.stringify(menu);
    S.menuVersion = String(menu.version == null ? '' : menu.version);
    S.source = source;
    S.renders++;
    S.stage.style.visibility = 'visible';
    fit();
    return true;
  }

  function readStored() {
    var raw = store.get(KEY_MENU);
    if (!raw) return null;
    try {
      var box = JSON.parse(raw);
      var menu = box && box.menu;
      return whyInvalid(menu) ? null : menu;
    } catch (e) { return null; }
  }

  function paintFallback() {
    if (S.menu) return;
    var fb = window.MENU_FALLBACK;
    if (whyInvalid(fb)) { note('no stored menu, no network and no usable fallback'); return; }
    paint(fb, 'fallback');
  }

  // ---------- network ----------

  // GET a URL as text. Resolves { ok, status, text, fromCache }, never rejects.
  function getText(url) {
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var opts = { cache: 'no-store', credentials: 'same-origin' };
    if (ctrl) opts.signal = ctrl.signal;
    var timer = null;
    var timeout = new Promise(function (resolve) {
      timer = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (e) { /* ignore */ } }
        resolve({ ok: false, status: 0, text: '', error: 'timed out' });
      }, FETCH_TIMEOUT_MS);
    });
    var request;
    try {
      request = fetch(url, opts).then(function (res) {
        // The service worker marks answers it had to take from its cache because the network failed.
        var fromCache = false;
        try { fromCache = res.headers.get('x-shams-from') === 'cache'; } catch (e) { /* ignore */ }
        return res.text().then(function (text) {
          return { ok: res.ok, status: res.status, text: text, fromCache: fromCache, error: res.ok ? '' : 'HTTP ' + res.status };
        });
      }).catch(function (err) {
        return { ok: false, status: 0, text: '', error: (err && err.message) || 'network error' };
      });
    } catch (err) {
      request = Promise.resolve({ ok: false, status: 0, text: '', error: (err && err.message) || 'fetch not available' });
    }
    return Promise.race([request, timeout]).then(function (out) { clearTimeout(timer); return out; });
  }

  // One look at data/menu.json. Resolves true when the network gave a valid menu (drawn or already showing).
  function fetchMenu() {
    return getText(S.baseUrl + 'data/menu.json?t=' + stamp()).then(function (r) {
      if (!r.ok) { note('menu: ' + r.error); return false; }
      var menu;
      try { menu = JSON.parse(r.text); } catch (e) { note('menu: not valid JSON, ignored'); return false; }
      var why = whyInvalid(menu);
      if (why) { note('menu ignored: ' + why); return false; }
      var json = JSON.stringify(menu);
      if (json !== S.menuJson) {
        if (json === S.rejectedJson) return false;                  // the design could not draw this one; wait for a different file
        if (!paint(menu, r.fromCache ? 'cache' : 'network')) { S.rejectedJson = json; return false; }
        S.rejectedJson = '';
        store.set(KEY_MENU, JSON.stringify({ savedAt: new Date().toISOString(), menu: menu }));
      } else if (!r.fromCache && S.source !== 'network') {
        S.source = 'network';
      }
      if (r.fromCache) { note('menu: offline, showing the saved copy'); return false; }
      S.lastOkAt = now();
      drawDebug();
      return true;
    });
  }

  function pollLoop() {
    // After misses the pause grows gently: 1x, 2x, 3x ... up to 5x the normal pause (five minutes at most).
    var wait = Math.min(S.pollS * Math.min(1 + S.fails, BACKOFF_STEPS), Math.max(MAX_BACKOFF_S, S.pollS));
    wait = wait * (0.9 + Math.random() * 0.2);                       // a little jitter
    setTimeout(function () {
      fetchMenu().then(function (ok) { S.fails = ok ? 0 : S.fails + 1; })
        .catch(function (err) { S.fails++; note(err); })
        .then(pollLoop);
    }, wait * 1000);
  }

  // ---------- new builds and reloads ----------

  function reloadKey() { return KEY_RELOAD + ':' + location.pathname; }
  function reloadAllowed() {
    var last = Number(store.get(reloadKey()) || 0);
    return !S.reloading && (now() - last >= RELOAD_MIN_GAP_MS || now() < last);
  }

  // Is the page itself reachable right now, from the network (not from a cache)? Resolves the page text or ''.
  // It asks for exactly the address a reload would load, so the answer is what the reload will get.
  function freshPage() {
    if (!isOnline()) return Promise.resolve('');
    return getText(location.pathname + location.search).then(function (r) { return (r.ok && !r.fromCache) ? (r.text || ' ') : ''; });
  }

  function doReload(why) {
    if (S.reloading) return;
    S.reloading = true; S.reloadsAsked++;
    store.set(reloadKey(), String(now()));
    note('reloading: ' + why);
    setTimeout(function () { location.reload(); }, 50);
  }

  // A new build is out. Let the service worker fetch the new files first, so the reload lands on a
  // complete new copy; without a service worker just reload.
  function reloadForBuild(build) {
    var sw = navigator.serviceWorker;
    if (!sw || !sw.controller) { doReload('new build ' + build); return; }
    var done = false;
    function go() { if (!done) { done = true; doReload('new build ' + build); } }
    S.reloading = true;                       // hold other reloads while the worker updates
    function release() { if (!done) { S.reloading = false; go(); } }
    try {
      sw.addEventListener('controllerchange', function () { setTimeout(release, 300); });
      sw.getRegistration().then(function (reg) {
        if (!reg) { release(); return; }
        reg.update().catch(function () { /* the timer below still reloads */ });
      }).catch(release);
    } catch (e) { release(); return; }
    setTimeout(release, SW_UPDATE_WAIT_MS);
  }

  function checkVersion() {
    return getText(S.baseUrl + 'version.json?t=' + stamp()).then(function (r) {
      if (!r.ok || r.fromCache) { S.versionFails++; return; }
      var v;
      try { v = JSON.parse(r.text); } catch (e) { S.versionFails++; return; }
      S.versionFails = 0;
      var build = v && typeof v.build === 'string' ? v.build : '';
      S.remoteBuild = build;
      drawDebug();
      if (!build || build === S.cfg.build) return;
      if (!isOnline() || !reloadAllowed()) return;
      // Only reload when the host already serves the new page; otherwise we would land on the old one again.
      return freshPage().then(function (html) {
        if (!html || html.indexOf(build) === -1) { note('new build ' + build + ' announced, page not updated yet'); return; }
        if (reloadAllowed()) reloadForBuild(build);
      });
    });
  }

  function versionLoop(firstWait) {
    var wait = firstWait != null ? firstWait : S.vpollS * (0.9 + Math.random() * 0.2);
    setTimeout(function () {
      checkVersion().catch(function (err) { note(err); }).then(function () { versionLoop(); });
    }, wait * 1000);
  }

  // Quiet reload in the small hours: clears whatever a browser that never sleeps has piled up.
  function scheduleNightly() {
    var d = new Date();
    var next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), NIGHTLY.hour, NIGHTLY.minute, 0, 0);
    if (next.getTime() <= d.getTime() + 60 * 1000) next.setDate(next.getDate() + 1);
    var wait = next.getTime() - d.getTime() + Math.floor(Math.random() * NIGHTLY.jitterMin * 60 * 1000);
    setTimeout(function () { nightlyTry(0); }, wait);
  }
  function nightlyTry(n) {
    freshPage().then(function (html) {
      if (html && reloadAllowed()) { doReload('nightly'); return; }
      if (n + 1 < NIGHTLY.tries) setTimeout(function () { nightlyTry(n + 1); }, NIGHTLY.retryMin * 60 * 1000);
      else scheduleNightly();
    }).catch(function () { scheduleNightly(); });
  }

  // Something the page needs did not load at boot (the shell lists it in __shamsBoot.errors), or the design
  // script is missing. Come back when the page can be fetched again. Never reload into a browser error page.
  function repairBoot(n) {
    var waits = [30, 60, 120, 300, 600];
    setTimeout(function () {
      freshPage().then(function (html) {
        if (html && !S.reloading) doReload('boot repair'); else repairBoot(n + 1);
      }).catch(function () { repairBoot(n + 1); });
    }, waits[Math.min(n, waits.length - 1)] * 1000);
  }

  // A photo that failed to load (the network blinked while the screen was drawn) is asked for again, with
  // growing pauses, for as long as one is missing. With the service worker this almost never happens.
  var imageRetry = { timer: null, tries: 0 };
  function retryImages() {
    imageRetry.timer = null;
    var imgs = S.stage ? S.stage.querySelectorAll('img') : [], broken = 0;
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) { broken++; img.src = img.getAttribute('src'); }
    }
    if (!broken) imageRetry.tries = 0;
  }
  function onAssetError(e) {
    var t = e && e.target;
    if (!t || t.tagName !== 'IMG' || !S.stage || !S.stage.contains(t) || imageRetry.timer) return;
    var waits = [20, 40, 80, 160, 300];
    imageRetry.timer = setTimeout(retryImages, waits[Math.min(imageRetry.tries++, waits.length - 1)] * 1000);
  }

  // ---------- extras ----------

  function keepAwake() {
    var wl = navigator.wakeLock;
    if (!wl || typeof wl.request !== 'function') return;
    function ask() { try { wl.request('screen').then(function () { S.wake = true; drawDebug(); }).catch(function () { S.wake = false; }); } catch (e) { /* ignore */ } }
    ask();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ask(); });
  }

  function registerWorker() {
    if (!('serviceWorker' in navigator)) return;
    var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!secure) return;
    try {
      // The worker's scope is this screen's own folder (/tv/1/), not all of /tv/: it then controls only the
      // TV pages. The phone page and the TV check page stay free of it. It still answers every file a TV
      // page asks for (fonts, photos, the menu), because that goes by the page, not by the file's address.
      navigator.serviceWorker.register(S.baseUrl + 'sw.js', { scope: new URL('./', location.href).href }).catch(function (err) { note('service worker: ' + (err && err.message)); });
    } catch (e) { /* the player works without it */ }
  }

  function drawDebug() {
    if (!S.debug || !S.cfg) return;
    var box = S.debugBox;
    if (!box) {
      box = S.debugBox = document.createElement('pre');
      box.id = 'shams-debug';
      box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;margin:0;padding:8px 10px;max-width:92vw;' +
        'font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(0,0,0,.82);' +
        'border:1px solid #666;border-radius:6px;white-space:pre-wrap;pointer-events:none';
      (document.body || document.documentElement).appendChild(box);
    }
    var sw = (navigator.serviceWorker && navigator.serviceWorker.controller) ? 'on' : 'off';
    var k = kioskState();
    var kiosk = !k ? 'off, the address has no #kiosk'
      : !k.seconds ? 'switched off (0 seconds)'
      : 'after ' + (typeof k.wait === 'number' ? k.wait : k.seconds) + ' s' +
        (typeof k.quick === 'number' ? ' (quick ' + k.quick + ', patient ' + k.seconds + ')' : '') +
        '   covered for ' + k.hiddenFor + ' s   asked ' + k.tries + '   came back ' + k.returns;
    box.textContent =
      'design ' + S.cfg.design + '   screen ' + S.cfg.screen + '   build ' + S.cfg.build +
        (S.remoteBuild && S.remoteBuild !== S.cfg.build ? '   (site has ' + S.remoteBuild + ')' : '') + '\n' +
      'menu version ' + (S.menuVersion || '(none)') + '   from ' + (S.source || '(nothing yet)') + '   draws ' + S.renders + '\n' +
      'last good fetch ' + (S.lastOkAt ? new Date(S.lastOkAt).toLocaleTimeString() : 'never') + '   misses in a row ' + S.fails + '\n' +
      'last error ' + (S.lastError || 'none') + '\n' +
      'viewport ' + S.viewW + ' x ' + S.viewH + '   scale ' + (Math.round(S.scale * 1000) / 1000) +
        '   ' + (isOnline() ? 'online' : 'offline') + '   worker ' + sw + '   wake lock ' + (S.wake ? 'on' : 'off') + '\n' +
      'kiosk return ' + kiosk;
  }

  function seconds(params, name, fallback) {
    var raw = params.get(name);
    if (raw == null || raw === '') return fallback;
    var n = Number(raw);
    return (isFinite(n) && n >= 1 && n <= 86400) ? n : fallback;
  }

  // ---------- start ----------

  function start(cfg) {
    if (S.started) return;
    S.started = true;
    cfg = cfg || {};
    S.cfg = {
      screen: Number(cfg.screen) || 1,
      base: typeof cfg.base === 'string' ? cfg.base : '../',
      design: String(cfg.design || (window.ShamsTV && window.ShamsTV.name) || ''),
      build: String(cfg.build || '')
    };
    S.baseUrl = new URL(S.cfg.base, location.href).href;
    if (S.baseUrl.charAt(S.baseUrl.length - 1) !== '/') S.baseUrl += '/';

    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { params = { get: function () { return null; } }; }
    S.debug = params.get('debug') === '1';
    S.pollS = seconds(params, 'poll', MENU_POLL_S);
    S.vpollS = seconds(params, 'vpoll', VERSION_POLL_S);

    var stage = S.stage = document.getElementById('stage');
    if (!stage) return;
    var root = document.documentElement, body = document.body;
    // The stage lives in a fixed box the size of the screen that hides what sticks out, so the unscaled
    // 1920 px stage can never widen the document (see viewSize).
    var box = document.getElementById('viewport');
    if (!box || stage.parentNode !== box) {
      box = document.createElement('div');
      box.id = 'viewport';
      stage.parentNode.insertBefore(box, stage);
      box.appendChild(stage);
    }
    box.style.cssText += ';position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;background:#000;cursor:none';
    S.box = box;
    root.style.cssText += ';margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#000;cursor:none';
    body.style.cssText += ';margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#000;cursor:none';
    stage.style.cursor = 'none';
    stage.style.webkitUserSelect = 'none'; stage.style.userSelect = 'none';
    window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('error', function (e) { if (e && e.message) note(e.message); });
    window.addEventListener('error', onAssetError, true);       // capture: load errors of images do not bubble
    window.addEventListener('unhandledrejection', function (e) { note((e && e.reason && e.reason.message) || 'promise error'); if (e && e.preventDefault) e.preventDefault(); });

    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    window.addEventListener('load', fit);
    setInterval(function () {                                  // some TV browsers settle their size late and say nothing
      var size = viewSize();
      if (size.w !== S.viewW || size.h !== S.viewH) fit();
    }, 15000);

    // First paint: the last good menu if there is one; else give the network a few seconds; else the built-in copy.
    var stored = readStored();
    if (stored) paint(stored, 'storage');
    var first = fetchMenu();
    if (!S.menu) {
      var waited = setTimeout(paintFallback, FIRST_FETCH_WAIT_MS);
      first.then(function () { clearTimeout(waited); paintFallback(); });
    }
    first.then(function (ok) { S.fails = ok ? 0 : 1; }).catch(function () { S.fails = 1; }).then(pollLoop);

    // Back on the network: look at once instead of waiting out a slowed-down poll.
    window.addEventListener('online', function () {
      fetchMenu().then(function (ok) { if (ok) S.fails = 0; }).catch(function () { /* the poll goes on */ });
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      fit();
      fetchMenu().then(function (ok) { if (ok) S.fails = 0; }).catch(function () { /* the poll goes on */ });
    });

    versionLoop(Math.min(S.vpollS, 20 + Math.random() * 20));
    scheduleNightly();
    keepAwake();
    if (document.readyState === 'complete') setTimeout(registerWorker, 1500);
    else window.addEventListener('load', function () { setTimeout(registerWorker, 1500); });

    var boot = window.__shamsBoot;
    if ((boot && boot.errors && boot.errors.length) || !window.ShamsTV) {
      note('did not load: ' + ((boot && boot.errors && boot.errors.join(', ')) || 'design script'));
      repairBoot(0);
    }
    drawDebug();
  }

  window.ShamsLive = {
    start: start,
    whyInvalid: whyInvalid,
    // A snapshot for the tests and for anyone poking at a TV from a laptop.
    state: function () {
      return {
        design: S.cfg && S.cfg.design, screen: S.cfg && S.cfg.screen, build: S.cfg && S.cfg.build,
        remoteBuild: S.remoteBuild, menuVersion: S.menuVersion, source: S.source, renders: S.renders,
        lastOkAt: S.lastOkAt, lastError: S.lastError, fails: S.fails, scale: S.scale,
        viewW: S.viewW, viewH: S.viewH, pollS: S.pollS, vpollS: S.vpollS, reloadsAsked: S.reloadsAsked,
        kiosk: kioskState()
      };
    }
  };
})();
