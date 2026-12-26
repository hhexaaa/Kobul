/* Online connection for the stand-alone website. Gives app.js the same "room" it has inside Claude:
   each open page shares one small state object, relayed by public message servers. Two servers are used at once,
   so the game carries on if one is down. Cards only one player may see are already encrypted by app.js.
   To use your own MQTT server, change SERVERS. */
{
const SERVERS = window.KOBUL_SERVERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ROOT = 'kobul-cards-k7w3q9/v1/', ME = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const BEAT = 4000, GONE = 14000, GONE_HIDDEN = 100000, LIMIT = 9000;
const rooms = new Map(); let seq = Date.now(), links = [];
const up = () => links.some(c => c.connected);
const say = (topic, o) => { const s = JSON.stringify(o); for (const c of links) if (c.connected) c.publish(topic, s, { qos: 0 }); };
function makeRoom(name) {
  const base = ROOT + name + '/', others = new Map(), fns = new Set(); let mine = {}, list = [], sendT = 0, tellT = 0, last = 0;
  const self = () => ({ peer: ME, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine, updatedAt: 0 });
  const tell = () => { list = [self(), ...[...others.values()].map(o => o.p)]; if (!tellT) tellT = setTimeout(() => { tellT = 0; fns.forEach(f => { try { f({ peers: list, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); }, 0); };
  const push = () => { clearTimeout(sendT); sendT = 0; last = Date.now(); say(base + ME, { q: ++seq, h: document.hidden ? 1 : 0, d: mine }); };
  const soon = ms => { if (!sendT) sendT = setTimeout(push, ms); };
  const r = {
    name, presence(p) { mine = { ...mine }; for (const k in p) p[k] === null ? delete mine[k] : mine[k] = JSON.parse(JSON.stringify(p[k])); tell(); soon(40); return Promise.resolve(); },
    peers: () => list, onPeers(f) { fns.add(f); tell(); return () => fns.delete(f); }, connected: up,
    leave() { say(base + ME, { q: ++seq, bye: 1 }); clearTimeout(sendT); clearInterval(r._t); fns.clear(); links.forEach(c => c.unsubscribe(base + '+')); rooms.delete(name); return Promise.resolve(); },
    _base: base, _push: push, _bye: () => say(base + ME, { q: ++seq, bye: 1 }),
    _in(peer, text) {
      if (peer === ME || text.length > LIMIT || (!others.has(peer) && others.size > 250)) return; let m; try { m = JSON.parse(text); } catch { return; }
      if (!m || typeof m.q !== 'number') return; const o = others.get(peer); if (o && m.q <= o.q) return;      // the second server's copy, or late
      if (m.bye) { if (o) { others.delete(peer); tell(); } return; } if (!m.d || typeof m.d !== 'object') return;
      const same = o && o.t === JSON.stringify(m.d); others.set(peer, { q: m.q, at: Date.now(), h: !!m.h, t: same ? o.t : JSON.stringify(m.d), p: same ? o.p : { peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: m.d, updatedAt: Date.now() } });
      if (!o) soon(30 + Math.random() * 120); if (!same) tell();
    }
  };
  r._t = setInterval(() => { const n = Date.now(); if (n - last > BEAT) push(); let ch = false; if (up()) for (const [k, o] of others) if (n - o.at > (o.h ? GONE_HIDDEN : GONE)) { others.delete(k); ch = true; } if (ch) tell(); }, 1000);
  rooms.set(name, r); links.forEach(c => c.connected && c.subscribe(base + '+')); push(); tell(); return r;
}
let lobby = null; const opened = new Promise(ok => {
  const lib = window.mqtt; if (!lib) return ok(false); setTimeout(() => ok(up()), 15000);
  links = SERVERS.map(u => { const c = lib.connect(u, { clientId: 'kobul_' + ME + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 9000, resubscribe: false });
    c.on('connect', () => { for (const r of rooms.values()) { c.subscribe(r._base + '+'); r._push(); } ok(true); }); c.on('error', () => {});
    c.on('message', (t, b) => { const i = t.lastIndexOf('/'); for (const r of rooms.values()) if (t.slice(0, i + 1) === r._base) r._in(t.slice(i + 1), b.toString()); }); return c; });
});
addEventListener('pagehide', () => rooms.forEach(r => r._bye())); addEventListener('pageshow', e => e.persisted && rooms.forEach(r => r._push())); document.addEventListener('visibilitychange', () => rooms.forEach(r => r._push()));
window.KOBUL_SITE = true;
/* Pages left open pick up a new version by themselves: checked on opening, on coming back to the tab and every
   two minutes, but it only reloads on the home screen, never in the middle of a game or while typing. */
const MINE = document.querySelector('meta[name="kobul-version"]')?.content || ''; let fresh = '';
async function look() { if (!MINE || document.hidden) return; try { const t = (await (await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' })).text()).trim(); if (/^[0-9a-f]{12}$/.test(t) && t !== MINE) fresh = t; } catch {} }
setInterval(() => {
  if (!fresh || document.getElementById('home').hidden || document.querySelector('dialog[open]') || document.activeElement?.matches('input,select')) return;
  try { if (sessionStorage.getItem('k-fresh') === fresh) return; sessionStorage.setItem('k-fresh', fresh); } catch { return; } location.reload();
}, 1500);
look(); setInterval(look, 120000); document.addEventListener('visibilitychange', look);
window.claude = { use: async n => { if (n !== 'room' || !(await opened)) return null; if (!lobby) { lobby = makeRoom('lobby'); lobby.join = async x => rooms.get(x) || makeRoom(x); } return lobby; } };
}
