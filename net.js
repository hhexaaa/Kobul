/* Online connection for the stand-alone website. Gives app.js the same "room" it has inside Claude:
   each open page shares one small state object, relayed by public message servers. Two servers are used at once,
   so the game carries on if one is down. Cards only one player may see are already encrypted by app.js.
   Kobul's own server (the server folder) is used first when SERVER is filled in; it is close to the players and much quicker.
   The public servers stay connected as a backup, and whichever copy of a message comes first counts. */
{
const SERVERS = window.KOBUL_SERVERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const SERVER = window.KOBUL_SERVER ?? 'wss://kobul.alhamaslams.workers.dev';   // the address of our own server, such as wss://kobul-server.NAME.workers.dev; empty means public servers only
const ROOT = 'kobul-cards-k7w3q9/v1/', ME = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const BEAT = 3000, GONE = 14000, GONE_HIDDEN = 100000, LIMIT = 14000;
const rooms = new Map(); let closing = false, seq = Date.now(), links = [];
/* one line to our own server for one room; it reconnects by itself, slower each time it fails */
function makeLine(name) {
  let ws = null, tries = 0, t = 0, over = false; const l = { onopen: null, ontext: null, ok: () => ws?.readyState === 1, send(s) { if (ws?.readyState === 1 && ws.bufferedAmount < 262144) ws.send(s); }, end() { over = true; clearTimeout(t); setTimeout(() => ws?.close(), 200); }, now() { if (!over && !l.ok() && ws?.readyState !== 0) { clearTimeout(t); tries = 0; dial(); } } };
  function dial() {
    if (over) return; const w = ws = new WebSocket(SERVER + '/r/' + encodeURIComponent(name) + '?id=' + ME + '&k=' + KEY), slow = setTimeout(() => w.close(), 9000);
    w.onopen = () => { clearTimeout(slow); tries = 0; lines.add(l); l.onopen?.(); }; w.onmessage = e => typeof e.data === 'string' && l.ontext?.(e.data.slice(0, 16), e.data.slice(16));
    w.onclose = () => { clearTimeout(slow); if (ws !== w) return; lines.delete(l); if (!over) t = setTimeout(dial, Math.min(30000, 1000 * 2 ** tries++) * (.7 + Math.random() * .6)); };
  }
  dial(); return l;
}
const lines = new Set(); let first = null;
/* The server speaks under this name, and only our own line to it is believed. The key proves to it that a reloaded page is still the same player. */
const SRV = '5e77e75e77e75e77';
const KEY = (() => { const n = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); try { let k = sessionStorage.getItem('k-key'); if (!k) sessionStorage.setItem('k-key', k = n()); return k; } catch { return n(); } })();
const up = () => lines.size > 0 || links.some(c => c.connected);
/* Straight lines between the players at one table (WebRTC). Much quicker than the message servers, which are used to
   introduce the players and stay in use as a backup: whichever copy of a message comes first counts. */
const ICE = window.KOBUL_ICE || [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
function makeDirect(signal, got, opened, here) {
  const cs = new Map(), tries = {}; let over = false;
  const ready = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  const drop = p => { const c = cs.get(p); if (c) { cs.delete(p); try { c.pc.close(); } catch {} } };
  const lost = (p, c) => { if (cs.get(p) !== c) return; drop(p); if (!over && ME < p && (tries[p] = (tries[p] || 0) + 1) < 4) setTimeout(() => here(p) && !over && meet(p), 3000 * tries[p]); };
  function make(p, id) {
    drop(p); const pc = new RTCPeerConnection({ iceServers: ICE }), c = { pc, id, ch: null }; cs.set(p, c);
    pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed') lost(p, c); }); setTimeout(() => { if (c.ch?.readyState !== 'open') lost(p, c); }, 15000); return c;
  }
  const wire = (p, c, ch) => { c.ch = ch; ch.onopen = () => { tries[p] = 0; opened(); }; ch.onmessage = e => typeof e.data === 'string' && got(p, e.data); ch.onclose = () => lost(p, c); };
  async function meet(p) {
    if (over || cs.has(p) || ME > p) return; const c = make(p, Math.random().toString(36).slice(2, 8));      // the lower id calls, the other answers
    try { wire(p, c, c.pc.createDataChannel('kobul')); await c.pc.setLocalDescription(await c.pc.createOffer()); await ready(c.pc); if (cs.get(p) === c) signal(p, { i: c.id, o: c.pc.localDescription.sdp }); } catch { lost(p, c); }
  }
  async function sig(p, s) {
    if (over || !s || typeof s.i !== 'string') return;
    try {
      if (typeof s.o === 'string') { const c = make(p, s.i); c.pc.ondatachannel = e => wire(p, c, e.channel); await c.pc.setRemoteDescription({ type: 'offer', sdp: s.o }); await c.pc.setLocalDescription(await c.pc.createAnswer()); await ready(c.pc); if (cs.get(p) === c) signal(p, { i: c.id, a: c.pc.localDescription.sdp }); }
      else if (typeof s.a === 'string') { const c = cs.get(p); if (c && c.id === s.i && c.pc.signalingState === 'have-local-offer') await c.pc.setRemoteDescription({ type: 'answer', sdp: s.a }); }
    } catch (e) { console.warn('direct', e?.name); }
  }
  return { meet, sig, drop, has: p => cs.get(p)?.ch?.readyState === 'open', count: () => [...cs.values()].filter(c => c.ch?.readyState === 'open').length, end() { over = true; [...cs.keys()].forEach(drop); },
    send(t) { for (const c of cs.values()) if (c.ch?.readyState === 'open' && c.ch.bufferedAmount < 262144) try { c.ch.send(t); } catch {} } };
}
function makeRoom(name) {
  const base = ROOT + name + '/', others = new Map(), fns = new Set(); let mine = {}, list = [], sendT = 0, tellT = 0, last = 0, echo = 0;
  const line = !SERVER ? null : name === 'lobby' && first ? first : makeLine(name), out = o => { const m = JSON.stringify(o); line?.send(m); if (!(others.has(SRV) && line?.ok())) for (const c of links) if (c.connected) c.publish(base + ME, m, { qos: 0 }); };
  const direct = name === 'lobby' || !window.RTCPeerConnection ? null : makeDirect((to, sig) => out({ q: ++seq, to, sig }), (peer, text) => r._in(peer, text), () => push(), p => others.has(p)), heard = new Set();
  const self = () => ({ peer: ME, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: mine, updatedAt: 0 });
  const tell = () => { list = [self(), ...[...others.values()].map(o => o.p)]; if (!tellT) tellT = setTimeout(() => { tellT = 0; fns.forEach(f => { try { f({ peers: list, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); }, 0); };
  /* Ping without extra messages: each one says when it left (t) and, for every other player, which of their messages we got last and
     how long we held on to it (e). The time since they sent it, minus the time it was held, is the trip there and back. */
  const now = () => Math.round(performance.now()), clocks = name !== 'lobby';
  const pinged = (o, m) => { const e = m.e?.[ME]; if (clocks && Number.isFinite(m.t)) { o.rt = m.t; o.ra = now(); } if (!Array.isArray(e) || !Number.isFinite(e[0]) || !Number.isFinite(e[1]) || e[0] === o.used) return; const ms = now() - e[0] - e[1]; o.used = e[0]; if (ms >= 0 && ms < 20000) { o.pings = [...(o.pings || []), ms].slice(-5); o.pat = Date.now(); } };
  const push = () => { clearTimeout(sendT); sendT = 0; if (closing) return; last = Date.now(); const m = { q: ++seq, h: document.hidden ? 1 : 0, d: mine }; if (clocks) { m.t = now(); m.e = {}; let n = 0; for (const [p, o] of others) if (o.ra != null && n++ < 12) m.e[p] = [o.rt, m.t - o.ra]; } direct?.send(JSON.stringify(m)); out(m); };
  const soon = ms => { if (!sendT) sendT = setTimeout(push, ms); };
  const r = {
    name, presence(p) { mine = { ...mine }; for (const k in p) p[k] === null ? delete mine[k] : mine[k] = JSON.parse(JSON.stringify(p[k])); tell(); soon(name === 'lobby' ? 60 : 5); return Promise.resolve(); },
    peers: () => list, onPeers(f) { fns.add(f); tell(); return () => fns.delete(f); }, connected: up,
    leave() { direct?.end(); out({ q: ++seq, bye: 2 }); line?.end(); clearTimeout(sendT); clearInterval(r._t); fns.clear(); links.forEach(c => c.unsubscribe(base + '+')); rooms.delete(name); return Promise.resolve(); },
    heard: p => others.has(p) ? Date.now() - others.get(p).at : 1e9, linked: () => Date.now() - echo < 7000,      // our own words coming back prove that we are still online
    ping: p => { const o = others.get(p); return o?.pings && Date.now() - o.pat < 12000 ? Math.max(1, [...o.pings].sort((a, b) => a - b)[o.pings.length >> 1]) : null; }, isDirect: p => !!direct?.has(p),
    direct: () => direct?.count() || 0, _base: base, _push: push, _bye: () => out({ q: ++seq, bye: 1 }), _line: line,
    SRV, server: () => !!SERVER && !!first?.ok(),
    _in(peer, text, own) {
      if (peer === SRV && !own) return;
      if (peer === ME) { echo = Date.now(); return; } if (text.length > LIMIT || (!others.has(peer) && others.size > 250)) return; let m; try { m = JSON.parse(text); } catch { return; }
      if (!m || typeof m.q !== 'number') return; if (m.sig) { const k = peer + m.q; if (m.to === ME && !heard.has(k)) { heard.add(k); direct?.sig(peer, m.sig); } return; } const o = others.get(peer); if (o && m.q <= o.q) return;      // the second server's copy, or late
      if (m.bye) { if (o) { others.delete(peer); direct?.drop(peer); tell(); } return; } if (!m.d || typeof m.d !== 'object') return;
      const same = o && o.t === JSON.stringify(m.d); const fresh = { used: o?.used, pings: o?.pings, pat: o?.pat }; pinged(fresh, m); others.set(peer, { ...fresh, q: m.q, at: Date.now(), h: !!m.h, t: same ? o.t : JSON.stringify(m.d), p: same ? o.p : { peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: m.d, updatedAt: Date.now() } });
      if (!o) { soon(30 + Math.random() * 120); if (others.size < 8 && peer !== SRV && !others.has(SRV)) direct?.meet(peer); } if (!same) tell();
    }
  };
  r._t = setInterval(() => { const n = Date.now(); if (n - last > BEAT) push(); let ch = false; if (up()) for (const [k, o] of others) if (n - o.at > (o.h ? GONE_HIDDEN : GONE)) { others.delete(k); direct?.drop(k); ch = true; } if (ch) tell(); }, 1000);
  if (line) { line.onopen = push; line.ontext = (p, t) => r._in(p, t, true); }
  rooms.set(name, r); links.forEach(c => c.connected && c.subscribe(base + '+')); push(); tell(); return r;
}
let lobby = null; const opened = new Promise(ok => {
  if (SERVER) { first = makeLine('lobby'); first.onopen = () => ok(true); }
  const lib = window.mqtt; if (!lib) { if (!SERVER) ok(false); return; } setTimeout(() => ok(up()), 15000);
  links = SERVERS.map(u => { const c = lib.connect(u, { clientId: 'kobul_' + ME + Math.random().toString(36).slice(2, 6), clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 9000, resubscribe: false });
    c.on('connect', () => { for (const r of rooms.values()) { c.subscribe(r._base + '+'); r._push(); } ok(true); }); c.on('error', () => {});
    c.on('message', (t, b) => { const i = t.lastIndexOf('/'); for (const r of rooms.values()) if (t.slice(0, i + 1) === r._base) r._in(t.slice(i + 1), b.toString()); }); return c; });
});
addEventListener('pagehide', () => { rooms.forEach(r => r._bye()); closing = true; }); addEventListener('pageshow', e => { closing = false; if (e.persisted) rooms.forEach(r => r._push()); });      // nothing may follow the goodbye, or the table would linger in the lobby document.addEventListener('visibilitychange', () => rooms.forEach(r => { if (!document.hidden) r._line?.now(); r._push(); })); addEventListener('online', () => rooms.forEach(r => r._line?.now()));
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
