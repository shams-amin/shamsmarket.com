/* Shams Market phone page: change prices, mark items sold out, hide items.
 *
 * It edits ONE file, through the GitHub REST API, straight from this browser:
 *   repository shams-amin/shamsmarket.com, branch main, file docs/tv/data/menu.json
 * The TV screens read the published copy of that file about once a minute.
 *
 * The GitHub key is typed in once by the owner, kept in this browser's localStorage only, sent to
 * api.github.com only, and never shown or logged again.
 * No framework, no dependencies.
 */
(function () {
  'use strict';

  var CONFIG = {
    owner: 'shams-amin',
    repo: 'shamsmarket.com',
    branch: 'main',
    path: 'docs/tv/data/menu.json',
    publicUrl: 'https://www.shamsmarket.com/tv/data/menu.json',
    api: 'https://api.github.com',
    priceMax: 500,                 // nothing on this menu costs more; a slip of the finger does
    liveCheckEveryMs: 5000,        // how often to look at the public file after publishing
    liveSlowAfterMs: 180000,       // three minutes: say that it is taking long
    liveStopAfterMs: 900000        // stop looking after fifteen
  };
  // Tests shorten the timers; nothing else may be overridden from outside.
  (function (o) {
    if (!o) return;
    ['liveCheckEveryMs', 'liveSlowAfterMs', 'liveStopAfterMs'].forEach(function (k) {
      if (typeof o[k] === 'number' && o[k] > 0) CONFIG[k] = o[k];
    });
  })(window.SHAMS_ADMIN_TEST_TIMERS);

  var KEY_NAME = 'shamsAdmin.githubKey';
  var $ = function (id) { return document.getElementById(id); };

  var state = {
    key: '',            // the GitHub key (never rendered)
    sha: '',            // blob sha of the file as last read or written
    menu: null,         // the file as last read or written
    loadedAt: 0,
    edits: {},          // item id -> { price: 'text typed', sold_out: bool, hidden: bool }; '@section id' -> { price }
    open: {},           // item id -> the "more" part is open
    busy: false,
    signingIn: false,
    liveTimer: null
  };

  // ---------- storage for the key ----------
  function readKey() { try { return window.localStorage.getItem(KEY_NAME) || ''; } catch (e) { return ''; } }
  function saveKey(k) { try { window.localStorage.setItem(KEY_NAME, k); return true; } catch (e) { return false; } }
  function dropKey() { try { window.localStorage.removeItem(KEY_NAME); } catch (e) { /* nothing to do */ } }

  // ---------- menu rules (the same ones the TV player applies) ----------
  function whyInvalid(menu) {
    if (!menu || typeof menu !== 'object' || Array.isArray(menu)) return 'not an object';
    if (!Array.isArray(menu.sections) || !menu.sections.length) return 'no sections';
    var count = 0;
    for (var i = 0; i < menu.sections.length; i++) {
      var sec = menu.sections[i];
      if (!sec || typeof sec !== 'object' || !Array.isArray(sec.items)) return 'section ' + i + ' has no items list';
      for (var j = 0; j < sec.items.length; j++) {
        var it = sec.items[j];
        if (!it || typeof it !== 'object') return 'an item is not an object';
        if (typeof it.id !== 'string' || !it.id) return 'an item has no id';
        if (typeof it.en !== 'string' || !it.en) return it.id + ' has no English name';
        if (typeof it.fa !== 'string' || !it.fa) return it.id + ' has no Dari name';
        if (typeof it.price !== 'number' || !isFinite(it.price) || it.price < 0) return it.id + ' has no usable price';
        count++;
      }
    }
    return count ? '' : 'no items';
  }
  function money(n) { return Number.isInteger(n) ? String(n) : n.toFixed(2); }

  // What was typed -> { ok, value } or { ok: false, why }. An empty box means "leave the price alone".
  function readPrice(text) {
    var t = String(text == null ? '' : text).trim().replace(/^\$/, '').replace(',', '.');
    if (t === '') return { ok: true, empty: true };
    if (!/^\d{1,4}(\.\d{0,2})?$/.test(t)) {
      return { ok: false, why: /^\d+\.\d{3,}$/.test(t) ? 'Two digits after the point at most.' : 'Type a price like 16 or 9.99.' };
    }
    var n = Number(t);
    if (!(n > 0)) return { ok: false, why: 'The price must be more than 0.' };
    if (n > CONFIG.priceMax) return { ok: false, why: 'That is more than ' + CONFIG.priceMax + '. Check the number.' };
    return { ok: true, value: Math.round(n * 100) / 100 };
  }

  function sharedPrice(sec) { return sec.price_all != null && typeof sec.price_all === 'number'; }
  function eachItem(menu, fn) {
    menu.sections.forEach(function (sec) { sec.items.forEach(function (it) { fn(it, sec); }); });
  }

  // The list of pending changes, compared with the file as last read. Each: { key, line, apply(menu) } or { key, error }.
  function pending() {
    var out = [];
    if (!state.menu) return out;
    state.menu.sections.forEach(function (sec) {
      if (sharedPrice(sec)) {
        var se = state.edits['@' + sec.id];
        if (se && se.price != null) {
          var sp = readPrice(se.price);
          if (!sp.ok) out.push({ key: '@' + sec.id, error: sp.why });
          else if (!sp.empty && sp.value !== sec.price_all) {
            out.push({
              key: '@' + sec.id, line: 'All ' + sec.en + ' ' + money(sec.price_all) + ' to ' + money(sp.value),
              apply: (function (id, v) { return function (menu) {
                var s = menu.sections.filter(function (x) { return x.id === id; })[0];
                if (!s) throw new Error('The section ' + id + ' is no longer in the menu file.');
                s.price_all = v; s.items.forEach(function (it) { it.price = v; });
              }; })(sec.id, sp.value)
            });
          }
        }
      }
      sec.items.forEach(function (it) {
        var e = state.edits[it.id];
        if (!e) return;
        var change = function (fn) { return (function (id, name) { return function (menu) {
          var found = null;
          eachItem(menu, function (x) { if (x.id === id) found = x; });
          if (!found) throw new Error(name + ' is no longer in the menu file.');
          fn(found);
        }; })(it.id, it.en); };
        if (e.price != null && !sharedPrice(sec)) {
          var p = readPrice(e.price);
          if (!p.ok) out.push({ key: it.id, error: p.why });
          else if (!p.empty && p.value !== it.price) {
            out.push({ key: it.id, line: it.en + ' ' + money(it.price) + ' to ' + money(p.value),
              apply: change((function (v) { return function (x) { x.price = v; }; })(p.value)) });
          }
        }
        if (e.sold_out != null && e.sold_out !== !!it.sold_out) {
          out.push({ key: it.id, line: it.en + (e.sold_out ? ' sold out' : ' back on sale'),
            apply: change(e.sold_out ? function (x) { x.sold_out = true; } : function (x) { delete x.sold_out; }) });
        }
        if (e.hidden != null && e.hidden !== !!it.hidden) {
          out.push({ key: it.id, line: it.en + (e.hidden ? ' hidden from the menu' : ' shown again'),
            apply: change(e.hidden ? function (x) { x.hidden = true; } : function (x) { delete x.hidden; }) });
        }
      });
    });
    return out;
  }

  // ---------- GitHub ----------
  function utf8ToBase64(text) {
    var bytes = new TextEncoder().encode(text), bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function base64ToUtf8(b64) {
    var bin = atob(String(b64).replace(/\s+/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }
  function fileUrl() {
    return CONFIG.api + '/repos/' + encodeURIComponent(CONFIG.owner) + '/' + encodeURIComponent(CONFIG.repo) +
      '/contents/' + CONFIG.path.split('/').map(encodeURIComponent).join('/');
  }
  function fail(kind, message) { var e = new Error(message); e.kind = kind; return e; }

  // One call to the contents API. Rejects with an Error that has .kind: auth, forbidden, rate, conflict, missing, network, other.
  function github(method, body) {
    var headers = { 'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + state.key };
    var opts = { method: method, headers: headers, cache: 'no-store' };
    var url = fileUrl();
    if (method === 'GET') url += '?ref=' + encodeURIComponent(CONFIG.branch);
    else { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    return fetch(url, opts).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
        if (res.ok) return data;
        if (res.status === 401) throw fail('auth', 'GitHub did not accept the key.');
        if (res.status === 403 || res.status === 429) {
          var left = res.headers.get('x-ratelimit-remaining');
          if (res.status === 429 || left === '0') throw fail('rate', 'GitHub is asking to slow down. Wait a few minutes and try again.');
          throw fail('forbidden', 'This key is not allowed to change the menu file.');
        }
        if (res.status === 409 || res.status === 422) throw fail('conflict', 'The menu file changed in the meantime.');
        if (res.status === 404) throw fail(method === 'GET' ? 'missing' : 'forbidden',
          method === 'GET' ? 'The menu file is not on the website yet.' : 'This key is not allowed to change the menu file.');
        throw fail('other', 'GitHub answered with an error (' + res.status + '). Try again in a minute.');
      });
    }, function () {
      throw fail('network', 'No connection to GitHub. Check the internet and try again.');
    });
  }

  function readFile() {
    return github('GET').then(function (data) {
      if (!data || data.encoding !== 'base64' || !data.content || !data.sha) throw fail('other', 'GitHub sent the menu file in a form this page cannot read.');
      var menu;
      try { menu = JSON.parse(base64ToUtf8(data.content)); } catch (e) { throw fail('other', 'The menu file on the website is damaged. Ask Claude to repair it.'); }
      var why = whyInvalid(menu);
      if (why) throw fail('other', 'The menu file on the website is damaged (' + why + '). Ask Claude to repair it.');
      state.menu = menu; state.sha = data.sha; state.loadedAt = Date.now();
      return menu;
    });
  }

  // ---------- screens ----------
  function show(view) {
    $('view-key').hidden = view !== 'key';
    $('view-menu').hidden = view !== 'menu';
    $('bar').hidden = view !== 'menu';
    if (view !== 'menu') $('sheet').hidden = true;
  }
  function status(text, tone) {
    var el = $('status');
    if (!text) { el.hidden = true; el.textContent = ''; return; }
    el.className = 'status' + (tone ? ' is-' + tone : '');
    el.textContent = text;
    el.hidden = false;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function askForKey(message) {
    state.key = '';
    $('key').value = '';
    var err = $('key-error');
    err.hidden = !message; err.textContent = message || '';
    show('key');
  }

  function makeSwitch(label, on, onFlip) {
    var b = el('button', 'switch');
    b.type = 'button';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.appendChild(el('span', 'switch-track'));
    b.appendChild(el('span', 'switch-label', label));
    b.addEventListener('click', function () {
      var next = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', next ? 'true' : 'false');
      onFlip(next);
    });
    return b;
  }

  function priceBox(labelText, current, editKey) {
    var input = el('input', 'price');
    input.type = 'text';
    input.setAttribute('inputmode', 'decimal');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('enterkeyhint', 'done');
    input.setAttribute('aria-label', labelText);
    input.setAttribute('data-price-for', editKey);
    var e = state.edits[editKey];
    input.value = (e && e.price != null) ? e.price : money(current);
    input.addEventListener('focus', function () { try { input.select(); } catch (x) { /* fine */ } });
    input.addEventListener('input', function () {
      (state.edits[editKey] = state.edits[editKey] || {}).price = input.value;
      refresh();
    });
    input.addEventListener('blur', function () {
      var p = readPrice(input.value), edit = state.edits[editKey];
      if (p.ok && p.empty) { input.value = money(current); if (edit) delete edit.price; refresh(); }
      else if (p.ok) { input.value = money(p.value); if (edit && edit.price != null) edit.price = input.value; }
    });
    return input;
  }

  function drawMenu() {
    var host = $('sections');
    host.textContent = '';
    state.menu.sections.forEach(function (sec) {
      var box = el('div', 'sec');
      var head = el('div', 'sec-head');
      head.appendChild(el('h2', 'sec-title', sec.en));
      var fa = el('span', 'sec-fa', sec.fa); fa.lang = 'fa-AF'; fa.dir = 'rtl';
      head.appendChild(fa);
      box.appendChild(head);

      if (sharedPrice(sec)) {
        var srow = el('div', 'row'); srow.setAttribute('data-row', '@' + sec.id);
        var smain = el('div', 'row-main');
        var snames = el('div', 'names');
        snames.appendChild(el('span', 'name-en', 'Price for all ' + sec.en));
        smain.appendChild(snames);
        smain.appendChild(priceBox('Price for all ' + sec.en, sec.price_all, '@' + sec.id));
        srow.appendChild(smain);
        srow.appendChild(el('p', 'row-note'));
        box.appendChild(srow);
      }

      sec.items.forEach(function (it) {
        var row = el('div', 'row'); row.setAttribute('data-row', it.id);
        var main = el('div', 'row-main');
        var names = el('div', 'names');
        var en = el('span', 'name-en', it.en);
        if (it.en_sub) { en.appendChild(document.createTextNode(' ')); en.appendChild(el('span', 'name-sub', it.en_sub)); }
        var nfa = el('span', 'name-fa', it.fa); nfa.lang = 'fa-AF'; nfa.dir = 'rtl';
        names.appendChild(en); names.appendChild(nfa);
        main.appendChild(names);
        if (!sharedPrice(sec)) main.appendChild(priceBox('Price of ' + it.en, it.price, it.id));
        row.appendChild(main);
        row.appendChild(el('p', 'row-note'));

        var e = state.edits[it.id] || {};
        var foot = el('div', 'row-foot');
        foot.appendChild(makeSwitch('Sold out', e.sold_out != null ? e.sold_out : !!it.sold_out, function (on) {
          (state.edits[it.id] = state.edits[it.id] || {}).sold_out = on; refresh();
        }));
        var more = el('button', 'more', 'More');
        more.type = 'button';
        more.setAttribute('aria-expanded', 'false');
        foot.appendChild(more);
        row.appendChild(foot);

        var extra = el('div', 'row-more');
        extra.appendChild(makeSwitch('Hide from the menu', e.hidden != null ? e.hidden : !!it.hidden, function (on) {
          (state.edits[it.id] = state.edits[it.id] || {}).hidden = on; refresh();
        }));
        var openNow = !!state.open[it.id] || !!it.hidden || !!e.hidden;
        extra.hidden = !openNow;
        more.setAttribute('aria-expanded', openNow ? 'true' : 'false');
        more.textContent = openNow ? 'Less' : 'More';
        more.addEventListener('click', function () {
          var open = extra.hidden;
          extra.hidden = !open; state.open[it.id] = open;
          more.setAttribute('aria-expanded', open ? 'true' : 'false');
          more.textContent = open ? 'Less' : 'More';
        });
        row.appendChild(extra);
        box.appendChild(row);
      });
      host.appendChild(box);
    });
    $('loaded-note').textContent = 'Menu read from the website at ' + new Date(state.loadedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.';
    refresh();
  }

  // Bring the row marks, the notes and the Publish button in line with the pending changes.
  function refresh() {
    if (!state.menu) return;
    var list = pending();
    var byKey = {};
    list.forEach(function (c) { (byKey[c.key] = byKey[c.key] || []).push(c); });
    var rows = document.querySelectorAll('[data-row]');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i], key = row.getAttribute('data-row'), mine = byKey[key] || [];
      var errors = mine.filter(function (c) { return c.error; });
      var lines = mine.filter(function (c) { return c.line; });
      row.classList.toggle('is-error', errors.length > 0);
      row.classList.toggle('is-changed', lines.length > 0 && !errors.length);
      var note = row.querySelector('.row-note');
      note.classList.toggle('is-bad', errors.length > 0);
      note.textContent = errors.length ? errors[0].error : lines.map(function (c) { return c.line; }).join('. ');
      note.hidden = !note.textContent;
      var input = row.querySelector('.price');
      if (input) input.classList.toggle('is-bad', errors.length > 0);
      var e = state.edits[key] || {};
      var item = null;
      eachItem(state.menu, function (x) { if (x.id === key) item = x; });
      if (item) {
        row.classList.toggle('is-soldout', e.sold_out != null ? e.sold_out : !!item.sold_out);
        row.classList.toggle('is-hidden', e.hidden != null ? e.hidden : !!item.hidden);
      }
    }
    var bad = list.filter(function (c) { return c.error; }).length;
    var n = list.filter(function (c) { return c.line; }).length;
    var btn = $('publish');
    if (state.busy) { btn.disabled = true; btn.textContent = 'Publishing…'; }
    else if (bad) { btn.disabled = true; btn.textContent = 'Fix the price marked in red'; }
    else if (!n) { btn.disabled = true; btn.textContent = 'No changes'; }
    else { btn.disabled = false; btn.textContent = 'Publish ' + n + (n === 1 ? ' change' : ' changes'); }
  }

  // ---------- load ----------
  function load(quiet) {
    if (!quiet) status('Reading the menu…', 'busy');
    return readFile().then(function () {
      show('menu');
      $('menu-lead').hidden = false;
      drawMenu();
      if (!quiet) status('');
      return true;
    }, function (err) {
      if (err.kind === 'auth') { dropKey(); askForKey('GitHub did not accept the key. It may have run out or been deleted. Make a new one and paste it here.'); status(''); return false; }
      if (err.kind === 'forbidden') { askForKey(err.message + ' Make a key with Contents set to Read and write for the shamsmarket.com repository.'); status(''); return false; }
      if (state.signingIn) { askForKey(err.message); status(''); return false; }
      status(err.message, 'bad');
      if (!state.menu) { show('menu'); $('bar').hidden = true; $('menu-lead').hidden = true; }
      return false;
    });
  }

  // ---------- publish ----------
  function commitMessage(lines) {
    var first = 'Menu: ' + lines.join('; ');
    if (first.length > 72) first = 'Menu: ' + lines.length + ' changes from the phone';
    return first + '\n\n' + lines.map(function (l) { return '- ' + l; }).join('\n') + '\n\nPublished from the phone page (/tv/admin/).';
  }

  function publish() {
    var list = pending();
    if (!list.length || list.some(function (c) { return c.error; }) || state.busy) return;
    var lines = list.map(function (c) { return c.line; });
    var version = new Date().toISOString();
    state.busy = true; refresh();
    $('sheet').hidden = true;
    status('Publishing…', 'busy');
    stopLiveWatch();

    function attempt(isRetry) {
      var next = JSON.parse(JSON.stringify(state.menu));
      try { list.forEach(function (c) { c.apply(next); }); } catch (e) { return Promise.reject(fail('other', e.message + ' Reload the menu and try again.')); }
      next.version = version;
      var why = whyInvalid(next);
      if (why) return Promise.reject(fail('other', 'Not published: the result would not be a valid menu (' + why + ').'));
      var text = JSON.stringify(next, null, 2) + '\n';
      return github('PUT', { message: commitMessage(lines), content: utf8ToBase64(text), sha: state.sha, branch: CONFIG.branch })
        .then(function (data) {
          state.menu = next;
          state.sha = (data && data.content && data.content.sha) || '';
          state.loadedAt = Date.now();
          return next;
        }, function (err) {
          if (err.kind !== 'conflict' || isRetry) throw err;
          // Someone (Claude, or another phone) changed the file since we read it: read it again, put our changes on top, try once more.
          return readFile().then(function () { return attempt(true); });
        });
    }

    attempt(false).then(function (next) {
      state.busy = false; state.edits = {};
      drawMenu();
      status('Saved. Waiting for the website to show it…', 'busy');
      watchLive(next.version);
      if (!state.sha) readFile().catch(function () { /* the next publish reads it again anyway */ });
    }, function (err) {
      state.busy = false; refresh();
      if (err.kind === 'auth') { dropKey(); askForKey('GitHub did not accept the key. It may have run out or been deleted. Make a new one and paste it here. Your changes are still here.'); status(''); return; }
      if (err.kind === 'forbidden') { askForKey(err.message + ' Make a key with Contents set to Read and write for the shamsmarket.com repository. Your changes are still here.'); status(''); return; }
      if (err.kind === 'conflict') { status('Not published: the menu file kept changing while this page tried. Tap Publish again.', 'bad'); return; }
      status('Not published. ' + err.message, 'bad');
    });
  }

  // After a publish: look at the public file until it carries our version.
  function stopLiveWatch() { if (state.liveTimer) { clearTimeout(state.liveTimer); state.liveTimer = null; } }
  function watchLive(version) {
    var started = Date.now(), saidSlow = false;
    function look() {
      fetch(CONFIG.publicUrl + '?t=' + Date.now().toString(36), { cache: 'no-store' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .catch(function () { return null; })
        .then(function (menu) {
          if (menu && menu.version === version) { state.liveTimer = null; status('Live. The TVs follow within a minute.', 'good'); return; }
          var waited = Date.now() - started;
          if (waited >= CONFIG.liveStopAfterMs) {
            state.liveTimer = null;
            status('Saved on GitHub, but the website still shows the old menu. Do not publish again. If the TVs have not changed in an hour, tell Claude.', 'bad');
            return;
          }
          if (waited >= CONFIG.liveSlowAfterMs && !saidSlow) {
            saidSlow = true;
            status('Saved, but the website is slow to update today (more than three minutes). Nothing else to do: the TVs change as soon as it does. Do not publish again.', 'busy');
          }
          state.liveTimer = setTimeout(look, CONFIG.liveCheckEveryMs);
        });
    }
    state.liveTimer = setTimeout(look, Math.min(CONFIG.liveCheckEveryMs, 3000));
  }

  // ---------- wiring ----------
  $('key-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = $('key'), typed = input.value.replace(/\s+/g, '');
    var err = $('key-error');
    if (!typed) { err.textContent = 'Paste the key first.'; err.hidden = false; return; }
    if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(typed)) {
      err.textContent = 'That does not look like a GitHub key. It starts with github_pat_ and is one long word.'; err.hidden = false; return;
    }
    input.value = '';
    err.hidden = true;
    state.key = typed;
    state.signingIn = true;
    $('key-save').disabled = true;
    status('Checking the key…', 'busy');
    load(true).then(function (ok) {
      state.signingIn = false;
      $('key-save').disabled = false;
      if (ok) { saveKey(typed); status('This phone is connected.', 'good'); setTimeout(function () { if ($('status').textContent === 'This phone is connected.') status(''); }, 4000); }
      else { state.key = ''; }
    });
  });

  $('publish').addEventListener('click', function () {
    var list = pending();
    if (!list.length || list.some(function (c) { return c.error; })) return;
    var ul = $('sheet-list');
    ul.textContent = '';
    list.forEach(function (c) { ul.appendChild(el('li', '', c.line)); });
    $('sheet').hidden = false;
    $('sheet-go').focus();
  });
  $('sheet-back').addEventListener('click', function () { $('sheet').hidden = true; });
  $('sheet').addEventListener('click', function (ev) { if (ev.target === $('sheet')) $('sheet').hidden = true; });
  $('sheet-go').addEventListener('click', publish);

  var reloadArmed = 0;
  $('reload').addEventListener('click', function () {
    var btn = $('reload');
    if (pending().length && Date.now() - reloadArmed > 6000) {
      reloadArmed = Date.now();
      btn.textContent = 'Tap again to drop the changes you have not published';
      setTimeout(function () { if (Date.now() - reloadArmed >= 6000) btn.textContent = 'Reload the menu'; }, 6100);
      return;
    }
    reloadArmed = 0; btn.textContent = 'Reload the menu';
    state.edits = {};
    load(false);
  });

  var forgetArmed = 0;
  $('forget').addEventListener('click', function () {
    var btn = $('forget');
    if (Date.now() - forgetArmed > 6000) {
      forgetArmed = Date.now();
      btn.textContent = 'Tap again to remove the key from this phone';
      setTimeout(function () { if (Date.now() - forgetArmed >= 6000) btn.textContent = 'Forget this phone'; }, 6100);
      return;
    }
    forgetArmed = 0; btn.textContent = 'Forget this phone';
    dropKey(); stopLiveWatch();
    state.key = ''; state.menu = null; state.sha = ''; state.edits = {};
    $('sections').textContent = '';
    status('The key was removed from this phone. To switch it off everywhere, also delete it on GitHub.', 'good');
    askForKey('');
  });

  window.addEventListener('beforeunload', function (ev) {
    if (pending().some(function (c) { return c.line; })) { ev.preventDefault(); ev.returnValue = ''; }
  });
  // Back on this tab after a while with nothing pending: read the file again so the prices shown are current.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !state.key || !state.menu || state.busy) return;
    if (pending().length || Date.now() - state.loadedAt < 60000) return;
    load(true);
  });

  // ---------- start ----------
  state.key = readKey();
  if (state.key) load(false); else askForKey('');
})();
