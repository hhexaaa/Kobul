/* Anonymous visit and match counter (goatcounter.com, no cookies). It sends only what is written here: never player names, table codes or chat. */
const COUNTER = 'hhexaaa';                   // the GoatCounter account name; empty means nothing is counted
window.kobulHit = (path, title, event = true) => {
  if (!COUNTER || location.hostname !== 'hhexaaa.github.io') return;
  const d = { p: path, t: title, s: screen.width, rnd: Math.random().toString(36).slice(2, 7) }; if (event) { d.e = true; d.ns = true; } if (navigator.webdriver) d.b = 153;
  try { const r = document.referrer && new URL(document.referrer); if (!event && r && r.host !== location.host) d.r = r.origin; } catch {}      // which site they came from, without the page
  const url = `https://${COUNTER}.goatcounter.com/count?` + new URLSearchParams(d);
  try { if (!navigator.sendBeacon?.(url)) new Image().src = url; } catch {}
};
window.KOBUL_COUNTED = !!COUNTER; kobulHit('/', 'Kobul', false);
