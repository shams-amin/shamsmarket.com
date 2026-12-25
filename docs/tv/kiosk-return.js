// Kiosk return: on a TV box, the menu page calls its kiosk app back to the front when something
// has covered it for too long (the Google TV home screen after a press of Home, or by itself).
//
// It is active only when the address ends in #kiosk, which the box setup kit adds to the start
// address. In any other browser this code does nothing.
//   #kiosk       wait as long as menu.json says (settings.kiosk_return_seconds), 300 seconds if it says nothing
//   #kiosk=20    wait 20 seconds, whatever menu.json says (for tests)
// 0 seconds switches the return off.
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
  var hiddenSince = null, lastTry = 0, tries = 0, returns = 0;

  function seconds() {
    if (fromHash !== null) return fromHash;
    var s = window.ShamsKioskSeconds;              // the player sets this from menu.json when it has one
    return typeof s === 'number' && s >= 0 ? s : 300;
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
    if (!wait || now - hiddenSince < wait || now - lastTry < wait) return;
    lastTry = now;
    tries++;
    var f = document.createElement('iframe');
    f.style.display = 'none';
    f.src = INTENT;
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 5000);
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
