// Kiosk return: on a TV box, the menu page calls its kiosk app back to the front when something
// has covered it (the Google TV home screen after a press of Home, or by itself after a power cut).
//
// There are two waits:
//   quick      20 seconds. The usual case: a stray press of Home, or a home screen nobody asked for.
//   patient   180 seconds. If the menu is covered again within two minutes of calling itself back,
//             someone is pressing Home on purpose, to reach the box's Settings, and gets three minutes.
//             It also keeps the page from fighting a home screen that insists.
//
// It is active only when the address ends in #kiosk, which the box setup kit adds to the start
// address. In any other browser this code does nothing.
//   #kiosk       the waits come from menu.json: settings.kiosk_quick_return_seconds (quick) and
//                settings.kiosk_return_seconds (patient), 20 and 180 if it says nothing
//   #kiosk=20    wait 20 seconds every time, whatever menu.json says (for tests)
// kiosk_return_seconds 0 switches the return off. kiosk_quick_return_seconds 0 switches off only the
// quick wait, and every return then takes the patient one. The quick wait is never the longer of the two.
// The longest wait is 240 seconds, and longer values count as 240: the box's browser stops a covered
// page's timers after five minutes (measured on Android TV 14 with WebView 113, where a 300 second wait
// never fired), so a longer wait would never happen.
// If the app has not come back, the page asks again every 30 seconds until the browser stops it.
//
// How it works: a covered page reports document.visibilityState "hidden". The page then loads an
// intent: address in a hidden frame. The kiosk app (Fully Kiosk Browser with "Open URL Schemes in
// Other Apps" on, a free setting) answers by starting its own main screen, which puts it in front.
// If the app does not answer, nothing happens and the page stays as it is.
(function () {
  var m = /^#kiosk(?:=(\d+))?$/.exec(location.hash);
  if (!m) return;
  var fromHash = m[1] ? parseInt(m[1], 10) : null;
  var INTENT = 'intent:#Intent;component=de.ozerov.fully/.MainActivity;end';
  var QUICK = 20, PATIENT = 180, LONGEST = 240, AGAIN = 30, SOON = 120;      // seconds
  var hiddenSince = null, onPurpose = false;      // this covering
  var lastTry = null, backAt = null;              // the last time the page asked, and the last time that worked
  var tries = 0, returns = 0;

  // Seconds since the page was loaded. Not the time of day: a box that starts without internet has a wrong
  // clock, which jumps when the internet arrives.
  function now() { return performance.now() / 1000; }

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
  function cameBackSoonBefore(t) { return backAt !== null && t - backAt < SOON; }
  // The wait for this covering or, while the menu is in front, for one that would start now.
  function wait(t) {
    return (hiddenSince === null ? cameBackSoonBefore(t) : onPurpose) ? patient() : quick();
  }

  function ask() {
    lastTry = now();
    tries++;
    var f = document.createElement('iframe');
    f.style.display = 'none';
    f.src = INTENT;
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 5000);
  }

  function tick() {
    var t = now();
    if (document.visibilityState !== 'hidden') {
      if (hiddenSince !== null && lastTry !== null && lastTry >= hiddenSince) {   // we were covered, asked, and are back
        returns++;
        backAt = t;
      }
      hiddenSince = null;
      return;
    }
    if (hiddenSince === null) {
      onPurpose = cameBackSoonBefore(t);
      hiddenSince = t;
    }
    var w = wait(t);
    if (!w || t - hiddenSince < w) return;
    if (lastTry !== null && lastTry >= hiddenSince && t - lastTry < AGAIN) return;   // asked a moment ago
    ask();
  }

  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 5000);
  window.ShamsKiosk = {
    state: function () {
      var t = now();
      return {
        seconds: patient(),
        quick: quick(),
        wait: wait(t),                              // the one that counts for this covering, or for the next
        hiddenFor: hiddenSince === null ? 0 : Math.round(t - hiddenSince),
        tries: tries,
        returns: returns
      };
    }
  };
})();
