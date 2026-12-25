// Kiosk return: on a TV box, the menu page calls its kiosk app back to the front when something
// has covered it for too long (the Google TV home screen after a press of Home, or by itself).
//
// It is active only when the address ends in #kiosk, which the box setup kit adds to the start
// address. In any other browser this code does nothing.
//   #kiosk       wait as long as menu.json says (settings.kiosk_return_seconds), 180 seconds if it says nothing
//   #kiosk=20    wait 20 seconds, whatever menu.json says (for tests)
// 0 seconds switches the return off. The longest wait is 240 seconds, and longer values count as
// 240: the box's browser stops a covered page's timers after five minutes (measured on Android TV 14
// with WebView 113, where a 300 second wait never fired), so a longer wait would never happen.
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
  var USUAL = 180, LONGEST = 240, AGAIN = 30;      // seconds
  var hiddenSince = null, lastTry = 0, tries = 0, returns = 0;

  function seconds() {
    var s = fromHash !== null ? fromHash : window.ShamsKioskSeconds;   // the player sets this from menu.json
    if (typeof s !== 'number' || !(s >= 0)) s = USUAL;
    return Math.min(s, LONGEST);
  }

  function ask() {
    lastTry = Date.now();
    tries++;
    var f = document.createElement('iframe');
    f.style.display = 'none';
    f.src = INTENT;
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 5000);
  }

  function tick() {
    var now = Date.now();
    if (document.visibilityState !== 'hidden') {
      if (hiddenSince !== null && lastTry >= hiddenSince) returns++;   // we were covered, asked, and are back
      hiddenSince = null;
      return;
    }
    if (hiddenSince === null) hiddenSince = now;
    var wait = seconds() * 1000;
    if (!wait || now - hiddenSince < wait) return;
    if (lastTry >= hiddenSince && now - lastTry < AGAIN * 1000) return;   // asked a moment ago
    ask();
  }

  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 5000);
  window.ShamsKiosk = {
    state: function () {
      return {
        seconds: seconds(),
        hiddenFor: hiddenSince === null ? 0 : Math.round((Date.now() - hiddenSince) / 1000),
        tries: tries,
        returns: returns
      };
    }
  };
})();
