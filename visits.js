/* Anonymous visit and match counter (goatcounter.com, no cookies). It sends only what is written here: never player names, table codes or chat. */
const COUNTER = 'hhexaaa';                   // the GoatCounter account name; empty means nothing is counted
window.kobulHit = (path, title, event = true) => {
  if (!COUNTER || location.hostname !== 'hhexaaa.github.io') return;
  const d = { p: path, t: title, s: screen.width, rnd: Math.random().toString(36).slice(2, 7) }; if (event) { d.e = true; d.ns = true; } if (navigator.webdriver) d.b = 153;
  try { const r = document.referrer && new URL(document.referrer); if (!event && r && r.host !== location.host) d.r = r.origin; } catch {}      // which site they came from, without the page
  const url = `https://${COUNTER}.goatcounter.com/count?` + new URLSearchParams(d);
  try { if (!navigator.sendBeacon?.(url)) new Image().src = url; } catch {}
};
/* the public totals for the home screen; GoatCounter refreshes them every few hours, so each browser asks at most twice an hour */
window.kobulTotals = async () => {
  if (!COUNTER || location.hostname !== 'hhexaaa.github.io') return null;
  try { const o = JSON.parse(localStorage.getItem('k-totals')); if (o && Date.now() - o.at < 18e5 && Date.now() >= o.at) return o; } catch {}
  const get = async p => { const r = await fetch(`https://${COUNTER}.goatcounter.com/counter/${encodeURIComponent(p)}.json`); if (r.status === 404) return 0; if (!r.ok) throw new Error(r.status); return +String((await r.json()).count).replace(/\D/g, '') || 0; };
  try { const v = await get('/'), m = await Promise.all(['started-online', 'started-bots', 'started-daily'].map(p => get(p).catch(() => 0)))      /* nothing counted yet comes back as an error the page cannot read */, o = { at: Date.now(), visits: v, matches: m[0] + m[1] + m[2] }; try { localStorage.setItem('k-totals', JSON.stringify(o)); } catch {} return o; } catch { return null; }
};
window.KOBUL_COUNTED = !!COUNTER; kobulHit('/', 'Kobul', false);
