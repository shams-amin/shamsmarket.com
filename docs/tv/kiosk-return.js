// Kiosk return: on a TV box, the menu page calls its kiosk app back to the front when something
// has covered it: the Google TV home screen (after a press of Home, or by itself whenever the box finds the
// internet again), another app, or the kiosk app's own side menu (a press of Back).
//
// There are two waits:
//   quick      10 seconds. The usual case: a stray press of Home or Back, or a home screen nobody asked for.
//   patient   180 seconds. If the menu is covered again within two minutes of calling itself back,
//             someone is doing it on purpose, to reach the box's Settings, and gets three minutes.
//             It also keeps the page from fighting a home screen that insists.
// Within a minute after the network came back the wait is always the quick one: a box pushes its home screen in
// front each time it finds the internet again, so on a shaky Wi-Fi that can happen twice in two minutes.
//
// It is active only when the address ends in #kiosk, which the box setup kit adds to the start
// address. In any other browser this code does nothing.
//   #kiosk       the waits come from menu.json: settings.kiosk_quick_return_seconds (quick) and
//                settings.kiosk_return_seconds (patient), 10 and 180 if it says nothing
//   #kiosk=20    wait 20 seconds every time, whatever menu.json says (for tests)
// kiosk_return_seconds 0 switches the return off. kiosk_quick_return_seconds 0 switches off only the
// quick wait, and every return then takes the patient one. The quick wait is never the longer of the two.
// The longest wait is 240 seconds, and longer values count as 240: the box's browser stops a covered
// page's timers after five minutes (measured on Android TV 14 with WebView 113, where a 300 second wait
// never fired), so a longer wait would never happen.
//
// How it notices:
//   another app in front    document.visibilityState is "hidden"
//   a panel over the menu   the page is still "visible" but has lost the focus. That is the kiosk app's side
//                           menu, which pushes the menu off to the right, the app's settings, or one of its
//                           small windows. A page that never had the focus is not judged by it.
// What it does: it loads an intent: address in a hidden frame, and the kiosk app answers (Fully Kiosk Browser
// with "Open URL Schemes in Other Apps" on, a free setting).
//   another app in front    the app brings its main screen to the front, with this page as it is
//   a panel over the menu   the app starts its screen afresh. That closes whatever the app itself had open, and
//                           loads this page anew. The gentler way does not do: it leaves the app's settings
//                           open, and a small window too, while it hands the focus back to the page.
// While the menu stays covered the page asks again every 30 seconds, for a fresh start once a minute at most.
// If the app does not answer, nothing happens and the page stays as it is.
(function () {
  var m = /^#kiosk(?:=(\d+))?$/.exec(location.hash);
  if (!m) return;
  var fromHash = m[1] ? parseInt(m[1], 10) : null;
  var INTENT = 'intent:#Intent;component=de.ozerov.fully/.MainActivity;end';
  var FRESH = 'intent:#Intent;launchFlags=0x10008000;component=de.ozerov.fully/.FullyActivity;end';   // new task, cleared
  var QUICK = 10, PATIENT = 180, LONGEST = 240, AGAIN = 30, SOON = 120, FRESH_GAP = 60, NETWORK = 60;   // seconds
  var cover = null;                               // while covered: { since, onPurpose, asked, panel }
  var ended = null;                               // the last covering, and the counts as they were before it ended
  var lastTry = null, backAt = null;              // the last time the page asked, and the last time that worked
  var onlineAt = null;                            // the last time the network came back
  var tries = 0, returns = 0;

  // Seconds since the page was loaded. Not the time of day: a box that starts without internet has a wrong
  // clock, which jumps when the internet arrives.
  function now() { return performance.now() / 1000; }

  // Two notes that outlive this page. Browser storage can be missing or refused: then the page remembers less.
  function read(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function write(store, key, value) { try { window[store].setItem(key, value); } catch (e) { /* remembers less */ } }
  var hadFocus = read('sessionStorage', 'shams-kiosk-focus') === '1';       // before a reload of this page
  function sinceFresh() {                         // seconds since the last fresh start, by the time of day
    var s = (Date.now() - Number(read('localStorage', 'shams-kiosk-fresh') || 0)) / 1000;
    return s >= 0 ? s : Infinity;
  }
  if (sinceFresh() < FRESH_GAP) { backAt = now(); returns = 1; }  // this page came out of a fresh start: a return

  function number(value, usual) {
    return Math.min(typeof value === 'number' && value >= 0 ? value : usual, LONGEST);
  }
  // The player sets window.ShamsKioskSeconds and window.ShamsKioskQuickSeconds from menu.json. They are read
  // every time, so a covered page follows a change too.
  function patient() { return number(fromHash !== null ? fromHash : window.ShamsKioskSeconds, PATIENT); }
  function quick() {
    var q = number(fromHash !== null ? fromHash : window.ShamsKioskQuickSeconds, QUICK);
    return q ? Math.min(q, patient()) : patient();
  }
  // Whether a covering that starts now looks like somebody's purpose: soon after the menu called itself back, and
  // not just after the network came back.
  function onPurpose(t) {
    return backAt !== null && t - backAt < SOON && !(onlineAt !== null && t - onlineAt < NETWORK);
  }
  // The wait for this covering or, while the menu is in front, for one that would start now.
  function wait(t) { return (cover ? cover.onPurpose : onPurpose(t)) ? patient() : quick(); }

  // What is over the menu now: 'app', 'panel', or null for nothing.
  function covering() {
    if (document.visibilityState === 'hidden') return 'app';
    if (document.hasFocus()) {
      if (!hadFocus) { hadFocus = true; write('sessionStorage', 'shams-kiosk-focus', '1'); }
      return null;
    }
    return hadFocus ? 'panel' : null;
  }

  function ask(address) {
    lastTry = now();
    tries++;
    cover.asked++;
    var f = document.createElement('iframe');
    f.style.display = 'none';
    f.src = address;
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 5000);
  }

  // Looks again on the very second the wait is over, not up to five seconds later.
  function lookAgain(t) {
    var w = wait(t);
    if (w) setTimeout(tick, (cover.since + w - t) * 1000 + 20);
  }

  function tick() {
    var t = now(), by = covering();
    if (!by) {
      if (!cover) return;
      ended = { cover: cover, at: t, returns: returns, backAt: backAt };
      if (cover.asked) {                          // we were covered, asked, and are back
        returns++;
        backAt = t;
      }
      cover = null;
      return;
    }
    if (!cover && by === 'panel' && ended && t - ended.at < 1) {
      // Asked to the front the gentle way while its settings are open, the app gives the page the focus for an
      // instant (50 ms on the virtual TV) and takes it back. That was no return: the same covering goes on.
      cover = ended.cover;
      returns = ended.returns;
      backAt = ended.backAt;
    }
    if (!cover) {
      cover = { since: t, onPurpose: onPurpose(t), asked: 0, panel: false };
      lookAgain(t);
    }
    if (by === 'panel') cover.panel = true;       // it stays there behind another app too
    var w = wait(t);
    if (!w || t - cover.since < w) return;
    if (cover.asked && t - lastTry < AGAIN) return;     // asked a moment ago
    if (cover.panel && sinceFresh() >= FRESH_GAP) {
      write('localStorage', 'shams-kiosk-fresh', String(Date.now()));
      ask(FRESH);
    } else {
      ask(INTENT);
    }
  }

  window.addEventListener('online', function () {
    onlineAt = now();
    if (cover && onlineAt - cover.since < 5) {    // the home screen was faster than this news
      cover.onPurpose = false;
      lookAgain(onlineAt);
    }
  });
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('blur', tick);
  window.addEventListener('focus', tick);
  setInterval(tick, 5000);
  tick();
  window.ShamsKiosk = {
    state: function () {
      var t = now();
      return {
        seconds: patient(),
        quick: quick(),
        wait: wait(t),                              // the one that counts for this covering, or for the next
        hiddenFor: cover ? Math.round(t - cover.since) : 0,
        by: covering(),                             // what is over the menu now: 'app', 'panel' or null
        tries: tries,
        returns: returns
      };
    }
  };
})();
