/* One match, run by the server. The rules are in engine.js, the same file the website uses.
   To the players' pages this looks like one more person in the room, who happens to be the host. */
import engine from '../../engine.js';
const { Game, seatsFor, rank } = engine;

const BOTS = ['Bimo', 'Sari', 'Jaka', 'Wulan', 'Tono', 'Laras', 'Gilang', 'Intan', 'zaewrawr'], RULES = ['snap', 'dbl', 'other', 'give', 'tie'];
const OPTS = { cards: [4, 6, 8, 9, 12, 16], target: [0, 50, 100, 200], time: [0, 30, 60], bot: [1, 2, 3] };
const NEXT_MS = 21000, IDLE_MS = 600000, EMPTY_MS = 180000, PLAY = ['draw', 'drawn', 'power', 'look'];
const clean = s => String(s ?? '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim().slice(0, 14) || 'Guest';
const face = n => Math.min(7, Math.max(0, n | 0));
const okOpt = (k, v) => RULES.includes(k) || k === 'open' ? typeof v === 'boolean' : !!OPTS[k]?.includes(v);

export class Table {
  constructor(io) { this.io = io; this.net = new Map(); this.reset(); }
  reset() { clearInterval(this.timer); clearTimeout(this.pend?.t); Object.assign(this, { g: null, lead: '', keys: {}, lastN: {}, kicked: [], away: {}, pend: null, timer: 0, stampSeen: -1, snapSeen: -1, plan: [], giveAt: 0, againAt: 0, phaseAt: 0, botAt: 0, lastPush: 0, lastSave: 0, dirty: false, human: Date.now(), seq: 0 }); }
  load(o) { if (!o?.g) return; this.g = Game.revive(o.g); Object.assign(this, { lead: o.lead, keys: o.keys, lastN: o.lastN, kicked: o.kicked }); this.run(); }
  save(now) { this.dirty = true; if (now || Date.now() - this.lastSave > 5000) { this.dirty = false; this.lastSave = Date.now(); this.io.save({ g: this.g, lead: this.lead, keys: this.keys, lastN: this.lastN, kicked: this.kicked }); } }
  wipe() { this.reset(); this.io.wipe(); }
  here() { return this.io.socks().map(s => ({ s, a: this.io.read(s) })).filter(x => x.a.cid); }

  /* a message from one page. Gives back what the others may see of it, without that player's moves. */
  hear(ws, a, text) {
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return; const now = Date.now(), n = this.net.get(a.id) || { p: [] }; this.net.set(a.id, n);
    if (Number.isFinite(m.t)) { n.t = m.t; n.at = now; } const e = m.e?.[this.io.SRV]; if (Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1]) && e[0] !== n.used) { n.used = e[0]; const ms = now - e[0] - e[1]; if (ms >= 0 && ms < 20000) n.p = [...n.p, ms].slice(-5); }
    /* bye 2: pressed leave. bye 1: the page closed or is reloading, so the seat is kept for a moment */
    if (m.bye) { if (a.cid) this.bye(ws, a, m.bye === 2); return; } const x = m.d; if (!x || typeof x !== 'object' || typeof x.id !== 'string') return;
    const cid = x.id.slice(0, 12); if (!/^[\w-]{4,12}$/.test(cid)) return;
    if (!this.g) { if (!x.mk || typeof x.mk !== 'object' || !a.key) return; this.make(cid, a, x); }
    if (!this.keys[cid]) { if (!a.key || Object.keys(this.keys).length > 60) return; this.keys[cid] = a.key; } if (this.keys[cid] !== a.key) return '{}';      // someone else's name tag
    const b = { ...a, cid, name: clean(x.name), av: face(x.av), w: !!x.w }; if (a.cid !== b.cid || a.name !== b.name || a.av !== b.av || a.w !== b.w) this.io.write(ws, b);
    let ch = this.people(); for (const y of Array.isArray(x.acts) ? x.acts : []) if (y && y.n > (this.lastN[cid] || 0) && this.g) { this.lastN[cid] = y.n; this.human = now; ch = this.move(cid, y) || ch; }
    if (this.g) { if (ch) this.changed(); else if (!a.cid || now - this.lastPush > 2500) this.push(); this.run(); }
    if (x.acts || x.mk) { m.d = { ...x, acts: undefined, mk: undefined }; return JSON.stringify(m); }
  }
  make(cid, a, x) {
    const o = {}; for (const k in x.mk) if (okOpt(k, x.mk[k])) o[k] = x.mk[k]; this.reset(); this.g = new Game({ time: 60, ...o }); this.lead = cid; this.keys[cid] = a.key; this.g.add(cid, clean(x.name), face(x.av));
    for (const y of Array.isArray(x.acts) ? x.acts : []) if (y?.n) this.lastN[cid] = Math.max(this.lastN[cid] || 0, y.n);
  }
  bye(ws, a, quit) {
    this.io.write(ws, { id: a.id, key: a.key }); const g = this.g; if (!g) return; if (!quit) { this.away[a.cid] ||= Date.now(); return this.left(); } const i = g.idx(a.cid); if (i >= 0 && !this.here().some(x => x.a.cid === a.cid)) { if (g.phase === 'lobby') g.remove(a.cid); else g.ps[i].gone = true; }
    if (!this.here().length) return this.wipe(); this.people(); this.changed(); this.run();
  }
  left() { if (!this.g) return; if (!this.here().length) { clearInterval(this.timer); this.timer = 0; this.save(true); this.io.wake(EMPTY_MS); } else this.run(); }
  alarm() { if (this.g && !this.here().length) this.wipe(); }

  /* who is at the table, who has gone, and who is in charge of the settings */
  people(seat) {
    const g = this.g, on = new Map(this.here().map(x => [x.a.cid, x.a])), now = Date.now(); let ch = false;
    for (const [id, a] of on) {
      if (this.kicked.includes(id)) continue; delete this.away[id]; let i = g.idx(id);
      if (i >= 0 && a.w && g.phase === 'lobby') { g.remove(id); ch = true; i = -1; }
      if (i < 0 && !a.w && (g.phase === 'lobby' || seat) && g.add(id, a.name, a.av)) { ch = true; i = g.idx(id); }
      if (i >= 0 && g.ps[i].gone) { g.ps[i].gone = false; ch = true; }
    }
    for (const p of g.ps.slice()) if (!p.bot && !on.has(p.id)) { this.away[p.id] ||= now; if (now - this.away[p.id] > (g.phase === 'lobby' ? 4000 : 9000)) { if (g.phase === 'lobby') { g.remove(p.id); ch = true; } else if (!p.gone) { p.gone = true; ch = true; } } }
    const l = g.ps.find(p => p.id === this.lead); if (!l || l.gone) { const n = g.ps.find(p => !p.bot && !p.gone); if (n && n.id !== this.lead) { this.lead = n.id; ch = true; } }
    return ch;
  }
  move(id, a) {
    const g = this.g; if (a.t === 'cmd') return id === this.lead && this.command(a);
    if (a.t === 'snap') return this.snap(id, a) !== 2; if (a.t !== 'draw') this.settle(); g.act(id, a); return true;       // also when refused, so the page hears about it
  }
  command(a) {
    const g = this.g, lobby = g.phase === 'lobby';
    if (a.c === 'start' && lobby && g.ps.length > 1) return g.start();
    if (a.c === 'bot' && lobby) return this.bot();
    if (a.c === 'kick' && lobby && a.id !== this.lead) { const p = g.ps.find(p => p.id === a.id); if (!p) return false; if (!p.bot) this.kicked.push(p.id); g.remove(p.id); return true; }
    if (a.c === 'opt' && lobby && okOpt(a.k, a.v)) { if (a.k === 'cards') { if (g.ps.length > seatsFor(a.v)) return true; if (g.o.target) g.o.target = a.v > 9 ? 200 : a.v > 6 ? 100 : 50; } g.o[a.k] = a.v; return true; }
    if (a.c === 'next' && g.phase === 'reveal') { this.nextRound(); return true; }
    if (a.c === 'settings' && g.phase === 'reveal' && g.res.over) { g.ps.filter(p => p.gone && !p.bot).forEach(p => g.remove(p.id)); g.ps.forEach(p => { p.score = 0; p.hand = []; p.again = false; }); g.round = 0; g.res = null; g.phase = 'lobby'; g.stamp++; return true; }
    return false;
  }
  bot() { const g = this.g, used = new Set(g.ps.map(p => p.name)), n = BOTS.filter(x => !used.has(x)), as = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !g.ps.some(p => p.av === i)), pick = l => l[Math.floor(Math.random() * l.length)]; return g.add('bot' + Math.random().toString(36).slice(2, 7), pick(n), pick(as) ?? 0, true); }
  nextRound() {
    const g = this.g; g.ps.filter(p => p.gone && !p.bot).forEach(p => g.remove(p.id)); const had = new Set(g.ps.map(p => p.id)), last = Math.max(0, ...g.ps.map(p => p.score)), over = g.res?.over;
    while (g.ps.length < 2) this.bot(); this.people(true); if (!over) for (const p of g.ps) if (!had.has(p.id)) p.score = last;      // latecomers start level with last place
    over ? g.again() : g.start();
  }

  /* the quickest reaction wins, not the quickest connection: a good snap waits for one that may still be on its way */
  trip(id) { const x = this.here().find(x => x.a.cid === id), p = this.net.get(x?.a.id)?.p; return p?.length ? [...p].sort((a, b) => a - b)[p.length >> 1] : 250; }
  snap(id, a) {
    const g = this.g, i = g.idx(id), q = g.ps[a.q == null ? i : a.q], c = Number.isInteger(a.s) ? q?.hand[a.s] : null; if (i < 0) return 0;
    const race = g.snapOpen && g.snapper == null && !g.give && a.c === g.top() && !g.missed.includes(i) && c != null && rank(c) === rank(g.top()) && PLAY.includes(g.phase) && (q === g.ps[i] || g.o.other !== false);
    const may = race ? g.ps.filter((p, k) => !p.bot && !p.gone && !g.missed.includes(k) && p.hand.some(x => x != null)) : [];
    if (!race || (!this.pend && !may.some(p => p.id !== id))) return g.act(id, a) ? 1 : 0;
    if (!this.pend) { const w = Math.min(900, 80 + Math.max(0, Math.max(...may.filter(p => p.id !== id).map(p => this.trip(p.id))) - (g.ps[i].bot ? 0 : this.trip(id)))); this.pend = { n: g.discN, l: [], t: setTimeout(() => { this.settle(); if (this.g) this.changed(); }, w) }; }
    if (!this.pend.l.some(x => x.id === id)) this.pend.l.push({ id, a, r: Number.isFinite(a.ms) && a.ms > 0 ? Math.max(100, a.ms) : 1e5 });
    if (may.every(p => this.pend.l.some(x => x.id === p.id))) { this.settle(); return 1; } return 2;
  }
  settle() {
    const P = this.pend, g = this.g; if (!P) return; this.pend = null; clearTimeout(P.t); if (!g || g.discN !== P.n) return; let won = null;
    for (const x of P.l.sort((a, b) => a.r - b.r)) if (g.act(x.id, x.a)) { won = x; break; }
    const e = g.ev[g.ev.length - 1]; if (won && P.l.length > 1 && e?.t === 'snap') e.l = P.l.filter(x => x !== won).map(x => [g.idx(x.id), Math.round(x.r - won.r)]);
  }

  /* the clock runs only while a round is being played and someone is there, so a forgotten tab costs nothing */
  live() { const g = this.g; return !!g && g.phase !== 'lobby' && (g.phase !== 'reveal' || !g.res.over || g.ps.some(p => p.again)) && Date.now() - this.human < IDLE_MS && this.here().length > 0; }
  run() { if (this.live()) { if (!this.timer) this.timer = setInterval(() => { try { this.tick(); } catch (e) { console.warn('tick', e?.stack); } }, 200); } else { clearInterval(this.timer); this.timer = 0; if (this.g && this.dirty) this.save(true); } }
  tick() {
    const g = this.g, now = Date.now(); if (!this.live()) return this.run(); if (this.people()) this.changed(); else if (now - this.lastPush > 2500) this.push();
    if (this.stampSeen !== g.stamp) { this.stampSeen = g.stamp; this.phaseAt = now; this.botAt = now + (g.phase === 'peek' ? 2600 : g.phase === 'draw' ? 1500 : g.phase === 'look' ? 1700 : 1250) + Math.random() * 900; }
    if (g.phase === 'called') { if (now - this.phaseAt > 1900) { g.reveal(); this.changed(); } return; }
    if (g.phase === 'reveal') {
      if (!g.res.over) { if (now - this.phaseAt > NEXT_MS) { this.nextRound(); this.changed(); } return; }
      const h = g.ps.filter(p => !p.bot && !p.gone); if (!h.length || !h.every(p => p.again)) this.againAt = 0; else if (!this.againAt) this.againAt = now; else if (now - this.againAt > 1100) { this.againAt = 0; this.nextRound(); this.changed(); } return;
    }
    if (g.give) { const who = g.ps[g.give.p]; this.giveAt ||= now; this.phaseAt += 200; this.botAt = Math.max(this.botAt, now + 900); if (now - this.giveAt > (who.bot || who.gone ? 1300 : 15000)) { this.giveAt = 0; g.autoGive(); this.changed(); } return; }
    this.giveAt = 0; const pilot = p => p.bot || p.gone, lim = g.o.time * 1000; let did = false;
    if (g.phase === 'peek') g.ps.forEach((p, i) => { if (p.ready) return; if (pilot(p) && now > this.botAt + i * 500) did = g.auto(i) || did; else if (now - this.phaseAt > 45000) did = g.act(p.id, { t: 'ready' }) || did; });
    else {
      if (g.snapOpen && this.snapSeen !== g.discN) { this.snapSeen = g.discN; this.plan = g.ps.map((p, i) => i).filter(i => g.ps[i].bot).map(i => { const [c, a, b] = g.snapStyle(i); return { i, c, t0: now, at: now + a + Math.random() * b }; }).filter(x => Math.random() < x.c); }
      if (g.snapOpen) for (const x of this.plan) if (!did && now > x.at) { const s = g.snapSlot(x.i); x.at = Infinity; if (s) did = this.snap(g.ps[x.i].id, { t: 'snap', q: s[0], s: s[1], c: g.top(), ms: Math.max(1, now - x.t0 - 300) }) === 1; }
      if (this.pend) return; const p = g.ps[g.turn];
      if (!did && pilot(p) && now > this.botAt) did = g.auto(g.turn, !p.bot);
      else if (!did && g.phase === 'look' && now - this.phaseAt > (g.pw === 'see' ? 25000 : 9000)) did = g.act(p.id, { t: 'done' });
      else if (!did && lim && now - this.phaseAt > lim + 800) did = g.auto(g.turn, true);
    }
    if (did) this.changed();
  }
  changed() { this.save(!this.live()); this.push(); this.run(); }
  /* everyone gets the table as it looks from outside; the cards only one player may see go to that player alone */
  push() {
    const g = this.g, now = Date.now(); if (!g) return; this.lastPush = now; this.seq = Math.max(this.seq + 1, now); const st = { ...g.view(), srv: 1, hid: this.lead, tm: 1e6, ak: Object.fromEntries(g.ps.filter(p => this.lastN[p.id]).map(p => [p.id, this.lastN[p.id]])) };
    for (const { s, a } of this.here()) { if (this.keys[a.cid] !== a.key) continue; const n = this.net.get(a.id), x = g.secret(g.idx(a.cid)); try { s.send(this.io.SRV + JSON.stringify({ q: this.seq, h: 0, t: now, e: n?.at ? { [a.id]: [n.t, now - n.at] } : {}, d: { id: 'server', st, s: x ? { [a.cid]: x } : {} } })); } catch {} }
  }
}
