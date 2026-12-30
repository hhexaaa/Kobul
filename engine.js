/* Kobul rules engine. No DOM. The host's browser runs one Game; everyone else only sees Game.view(). */
const rank = c => c % 13 + 1;                       // 1..13
const suit = c => Math.floor(c / 13) % 4;   // big tables use two or three decks, ids run past 51
const isRed = c => suit(c) === 1 || suit(c) === 2;
const val = c => rank(c) === 13 && isRed(c) ? -1 : rank(c);
/* 7 8: look at your own. 9 10: swap blind. J Q: see another player's card. Black K: see one, then swap or not. Red K: no power. */
const powerOf = c => ({ 7: 'own', 8: 'own', 9: 'swap', 10: 'swap', 11: 'spy', 12: 'spy', 13: isRed(c) ? null : 'see' })[rank(c)] || null;
/* The daily challenge swaps in a seeded generator, so everyone is dealt the same cards that day. */
let RND = Math.random;
const seeded = str => { let h = 1779033703; for (const c of str) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const rnd = n => Math.floor(RND() * n);
/* match statistics per player: snaps, snap ms (sum, count, best), wrong snaps, snaps on others, calls, calls won,
   best winning call, worst miss of a call, red kings lost, turn ms (sum, count), lowest round, points, rounds */
const KEYS = ['sn', 'ms', 'mn', 'best', 'mi', 'so', 'ca', 'cw', 'cb', 'cx', 'ki', 'tt', 'tn', 'lo', 'pt', 'r'];
const fresh_ = () => Object.fromEntries(KEYS.map(k => [k, 0]));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const MAX_PLAYERS = 6, MAX_HAND = 16, CALL_PENALTY = 10, FULL_PENALTY = 5;
const seatsFor = cards => cards > 9 ? 4 : MAX_PLAYERS;
const peeksFor = cards => cards > 9 ? 4 : cards > 4 ? 3 : 2;
/* columns for a hand: 4 = 2x2, 6 = 3x2, 8 = 4x2, 9 = 3x3, 12 = 4x3, 16 = 4x4 */
const colsFor = n => n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n <= 9 ? 3 : 4;

class Game {
  constructor(opts) {
    this.o = Object.assign({ cards: 4, snap: true, target: 50, time: 60, bot: 2, dbl: true, other: true, give: true, tie: true }, opts);
    this.ps = []; this.phase = 'lobby'; this.round = 0; this.n = 0; this.ev = [];
    this.stamp = 0; this.deck = []; this.disc = []; this.discN = 0; this.turn = 0;
    this.caller = -1; this.drawn = null; this.pw = null; this.look = null; this.snapOpen = false; this.res = null;
  }
  static revive(j) { return Object.assign(new Game(), j); }

  add(id, name, av, bot) {
    if (this.ps.length >= seatsFor(this.o.cards) || this.ps.some(p => p.id === id)) return false;
    const avg = this.ps.length && this.round ? Math.round(this.ps.reduce((a, p) => a + p.score, 0) / this.ps.length) : 0;
    this.ps.push({ id, name, av, bot: !!bot, score: avg, hand: [], mem: {}, ready: false, peeked: [], gone: false, k: fresh_(), rs: [] });
    return true;
  }
  remove(id) { this.ps = this.ps.filter(p => p.id !== id); }
  idx(id) { return this.ps.findIndex(p => p.id === id); }

  on(k) { return this.o[k] !== false; }          // house rules: dbl, other, give, tie
  /* things worth telling when the cards are up; they can hold hidden cards, so they leave the host only in res */
  note(w, t, d) { this.mom.push(Object.assign({ w, t }, d)); if (this.mom.length > 60) this.mom.shift(); }
  passed(from, to, c) { if (val(c) < 0) this.ps[from].k.ki++; if (val(c) < 0) this.note(6, 'kGave', { p: from, q: to }); }
  recap(tot, over) {
    if (this.round <= 1 || !this.hist) this.hist = [];
    for (const m of this.mom) this.hist.push({ ...m, r: this.round, p: this.ps[m.p].id, q: m.q == null ? null : this.ps[m.q].id });
    this.hist = this.hist.map((m, n) => ({ m, n })).sort((a, b) => b.m.w - a.m.w || b.n - a.n).slice(0, 12).sort((a, b) => a.n - b.n).map(x => x.m);
    const src = over ? this.hist.map(m => ({ ...m, p: this.idx(m.p), q: m.q == null ? null : this.idx(m.q) })).filter(m => m.p >= 0 && m.q !== -1) : this.mom;
    const top = src.map((m, n) => ({ m, n })).sort((a, b) => b.m.w - a.m.w || b.n - a.n).slice(0, over ? 6 : 4).sort((a, b) => a.n - b.n).map(x => { const { w, ...m } = x.m; return m; });
    if (this.caller >= 0) { const me = tot[this.caller]; let q = -1; tot.forEach((t, i) => { if (i !== this.caller && (q < 0 || t < tot[q])) q = i; }); top.push({ t: 'call', p: this.caller, q, a: me, b: tot[q] }); }
    return top;
  }
  sheet(k) { return { sn: k.sn, best: k.best, avg: k.mn ? Math.round(k.ms / k.mn) : 0, mi: k.mi, so: k.so, ca: k.ca, cw: k.cw, turn: k.tn ? Math.round(k.tt / k.tn) : 0, pts: k.r ? Math.round(k.pt / k.r * 10) / 10 : 0, lo: k.lo }; }
  /* up to six titles for the match, each with the number behind it; nobody hogs them if others qualify */
  awards() {
    const all = this.ps.map((p, i) => ({ i, k: p.k, s: this.sheet(p.k) })), pick = (k, f, dir, ok) => { const c = all.filter(x => ok(x)).sort((a, b) => dir * (f(a) - f(b)))[0]; return c ? { k, p: c.i, v: f(c) } : null; };
    const list = [pick('fast', x => x.k.best, 1, x => x.k.best > 0), pick('king', x => x.k.ki, -1, x => x.k.ki > 0), pick('call', x => x.k.cb, 1, x => x.k.cw > 0), pick('oops', x => x.k.cx, -1, x => x.k.cx > 0), pick('thief', x => x.k.so, -1, x => x.k.so > 0),
      pick('butter', x => x.k.mi, -1, x => x.k.mi > 1), pick('snaps', x => x.k.sn, -1, x => x.k.sn > 1), pick('slow', x => x.s.turn, -1, x => !this.ps[x.i].bot && x.k.tn > 1), pick('quick', x => x.s.turn, 1, x => !this.ps[x.i].bot && x.k.tn > 1), pick('low', x => x.k.lo, 1, x => x.k.r > 0)].filter(Boolean);
    const n = {}, out = [], late = []; for (const a of list) (n[a.p] = (n[a.p] || 0) + 1) <= 2 ? out.push(a) : late.push(a); return [...out, ...late].slice(0, 6);
  }

  /* --- moving a running game to another player's page: the public view plus this hidden part is the whole game --- */
  vault() {
    return { d: this.deck, h: this.ps.map(p => p.hand), c: this.disc, w: this.drawn, f: this.first, a: this.age, x: this.missed, k: this.ps.map(p => KEYS.map(k => p.k[k])), r: this.ps.map(p => p.rs || []),
      m: this.ps.map((p, i) => p.bot ? Object.keys(p.mem) : 0) };
  }
  static fromVault(v, x) {
    const g = new Game(v.o); Object.assign(g, { phase: v.phase, round: v.round, n: v.n, ev: v.ev, stamp: v.stamp, turn: v.turn, caller: v.caller, pw: v.pw, look: v.look, give: v.give || null, snapOpen: v.snap, snapper: v.sn ?? null, res: v.res, mom: [], hist: [],
      deck: x.d, disc: x.c, drawn: x.w, first: x.f, age: x.a, missed: x.x || [], discN: 1, tAt: Date.now() });
    g.ps = v.ps.map((p, i) => ({ id: p.id, name: p.name, av: p.av, bot: p.bot, score: p.score, hand: x.h[i], mem: {}, ready: p.r, peeked: p.pk || [], gone: p.gone, again: !!p.ag, rs: x.r?.[i] || [], k: Object.fromEntries(KEYS.map((k, j) => [k, x.k[i]?.[j] || 0])) }));
    (x.m || []).forEach((l, i) => { if (Array.isArray(l)) for (const k of l) { const [q, s] = k.split(':'), c = g.ps[q]?.hand[s]; if (c != null) g.ps[i].mem[k] = c; } });
    return g;
  }
  level(i) { return this.ps[i].bot ? this.o.bot || 2 : 3; }
  snapStyle(i) { return [[.25, 3000, 3500], [.65, 1500, 2200], [.93, 900, 1300]][this.level(i) - 1]; }     // chance, delay, spread

  log(t, d) { this.ev.push(Object.assign({ n: ++this.n, t }, d)); if (this.ev.length > 7) this.ev.shift(); }
  to(phase) { this.phase = phase; this.stamp++; }

  start() {
    if (this.ps.length < 2) return false;
    RND = this.o.daily ? seeded(this.o.daily + '#' + this.round) : Math.random;
    if (!this.round) { this.first = this.o.daily ? 0 : rnd(this.ps.length); for (const p of this.ps) { p.k = fresh_(); p.rs = []; } }
    this.round++;
    const each = this.o.cards;
    this.deck = shuffle([...Array(52 * Math.ceil((each * this.ps.length + 24) / 52)).keys()]);
    for (const p of this.ps) { p.hand = this.deck.splice(-each); p.mem = {}; p.ready = false; p.peeked = []; }
    this.disc = [this.deck.pop()]; this.discN++;
    this.turn = (this.first + this.round - 1) % this.ps.length;
    this.caller = -1; this.drawn = null; this.pw = null; this.look = null; this.snapOpen = false; this.missed = []; this.snapper = null; this.give = null; this.mom = []; this.ps.forEach(p => p.again = false); this.res = null;
    this.age = 0; this.tAt = 0; this.log('deal'); this.to('peek');
    return true;
  }
  again() { for (const p of this.ps) p.score = 0; this.round = 0; return this.start(); }

  /* --- memory: who has seen which card. Drives bots and the autopilot. --- */
  learn(i, q, s) { this.ps[i].mem[q + ':' + s] = this.ps[q].hand[s]; }
  forget(q, s) { for (const p of this.ps) delete p.mem[q + ':' + s]; }

  top() { return this.disc[this.disc.length - 1]; }
  discard(c) { this.disc.push(c); this.discN++; this.snapOpen = this.o.snap; this.missed = []; this.snapper = null; }
  pull() {
    if (!this.deck.length) { const t = this.disc.pop(); this.deck = shuffle(this.disc); this.disc = [t]; }
    return this.deck.length ? this.deck.pop() : null;
  }
  /* Anyone can call Kobul at any moment, on any player's turn. It ends the round at once: phase 'called' is only
     the pause for the banner, after which the host's page runs reveal(). */
  callable() { return this.caller < 0 && !this.give && ['draw', 'drawn', 'power', 'look'].includes(this.phase); }
  open(i) { return i !== this.caller && this.ps[i].hand.some(c => c != null); }
  usable(pw, i) {
    const other = this.ps.some((p, j) => j !== i && this.open(j)), own = this.ps[i].hand.some(c => c != null);
    return pw === 'own' ? own : pw === 'spy' ? other : own && other;
  }
  next() {
    this.age++; const k = this.ps[this.turn].k; if (this.tAt) { k.tt += Math.min(180000, Date.now() - this.tAt); k.tn++; } this.tAt = Date.now();
    this.drawn = null; this.pw = null; this.look = null;
    this.turn = (this.turn + 1) % this.ps.length;
    this.to('draw');
  }
  reveal() {
    const tot = this.ps.map(p => p.hand.reduce((a, c) => a + (c == null ? 0 : val(c)), 0));
    const low = Math.min(...tot);
    const tie = this.on('tie'), won = this.caller >= 0 && tot.every((t, i) => i === this.caller || t > tot[this.caller] || (!tie && t === tot[this.caller]));   // by default a tie counts against the caller
    const add = tot.map((t, i) => i !== this.caller ? t : won ? Math.min(0, t) : t + CALL_PENALTY);
    this.ps.forEach((p, i) => p.score += add[i]);
    this.ps.forEach((p, i) => { const k = p.k; k.lo = k.r ? Math.min(k.lo, tot[i]) : tot[i]; k.pt += add[i]; k.r++; p.rs = [...(p.rs || []), add[i]].slice(-60); });
    if (this.caller >= 0) { const k = this.ps[this.caller].k, t = tot[this.caller]; k.ca++; if (won) { k.cb = k.cw ? Math.min(k.cb, t) : t; k.cw++; } else k.cx = Math.max(k.cx, t - low, 1); }
    const over = this.o.rounds ? this.round >= this.o.rounds : !this.o.target || this.ps.some(p => p.score >= this.o.target);
    const best = Math.min(...this.ps.map(p => p.score));
    let win = this.ps.map((p, i) => i).filter(i => this.ps[i].score === best);
    if (win.length > 1 && tie) win = win.filter(i => i !== this.caller);        // same rule if the match itself is tied
    this.res = { tot, add, low, won, over, win, mom: this.recap(tot, over), ...(over ? { st: this.ps.map(p => this.sheet(p.k)), aw: this.awards(), rs: this.ps.map(p => p.rs) } : {}) };
    this.snapOpen = false; this.log('reveal'); this.to('reveal');
  }

  /* One player action. Returns true if it was legal and applied. */
  act(id, a) {
    const i = this.idx(id), p = this.ps[i], ph = this.phase, my = i === this.turn;
    if (!p || !a) return false;
    const has = s => Number.isInteger(s) && p.hand[s] != null;
    if (this.give && a.t !== 'give') return false;       // the table waits until the snapper has handed over a card
    switch (a.t) {
      case 'peek':
        if (ph !== 'peek' || p.ready || p.peeked.length >= peeksFor(this.o.cards) || p.peeked.includes(a.s) || !has(a.s)) return false;
        p.peeked.push(a.s); this.learn(i, i, a.s); return true;
      case 'ready':
        if (ph !== 'peek' || p.ready) return false;
        p.ready = true; if (this.ps.every(x => x.ready)) { this.tAt = Date.now(); this.to('draw'); } return true;
      case 'again':
        if (ph !== 'reveal' || !this.res.over || p.again) return false;
        p.again = true; return true;
      case 'call':
        if (!this.callable()) return false;
        this.caller = i; this.log('call', { p: i }); this.snapOpen = false;
        if (this.drawn != null) { this.disc.push(this.drawn); this.drawn = null; }
        this.pw = null; this.look = null; this.to('called'); return true;
      case 'draw': {
        if (ph !== 'draw' || !my) return false;
        const c = this.pull(); if (c == null) { this.reveal(); return true; }   // no cards left anywhere
        this.drawn = c; this.log('draw', { p: i }); this.to('drawn'); return true;
      }
      case 'swap': {
        if (ph !== 'drawn' || !my || !has(a.s)) return false;
        const old = p.hand[a.s]; if (val(old) < 0) { p.k.ki++; this.note(5, 'kToss', { p: i }); }
        p.hand[a.s] = this.drawn; this.forget(i, a.s); this.learn(i, i, a.s);
        this.discard(old); this.log('swap', { p: i, s: a.s, c: old }); this.next(); return true;
      }
      case 'toss': {
        if (ph !== 'drawn' || !my) return false;
        const c = this.drawn; this.drawn = null; if (val(c) < 0) { p.k.ki++; this.note(5, 'kToss', { p: i }); } this.discard(c); this.log('toss', { p: i, c });
        const pw = powerOf(c);
        if (pw && this.usable(pw, i)) { this.pw = pw; this.to('power'); } else this.next();
        return true;
      }
      case 'look': {
        const q = this.ps[a.q];
        if (ph !== 'power' || !my || !q || !Number.isInteger(a.s) || q.hand[a.s] == null) return false;
        if (this.pw === 'own' ? a.q !== i : !['spy', 'see'].includes(this.pw) || a.q === i || a.q === this.caller) return false;
        this.learn(i, a.q, a.s); this.look = [a.q, a.s]; this.log('look', { p: i, q: a.q, s: a.s }); this.to('look'); return true;
      }
      case 'done': if (ph !== 'look' || !my) return false; this.next(); return true;
      case 'skip': if (ph !== 'power' || !my) return false; this.next(); return true;
      case 'bswap': {
        const q = this.ps[a.q];
        const seen = ph === 'look' && this.pw === 'see' && this.look[0] === a.q && this.look[1] === a.r;
        if (!(ph === 'power' && this.pw === 'swap' || seen) || !my || !has(a.s) || !q || a.q === i || a.q === this.caller || !Number.isInteger(a.r) || q.hand[a.r] == null) return false;
        const mine = p.hand[a.s], theirs = q.hand[a.r]; this.passed(i, a.q, mine); if (val(theirs) < 0) this.note(6, 'kTook', { p: i, q: a.q }); else if (val(mine) >= 0 && Math.abs(val(mine) - val(theirs)) >= 7) this.note(3, 'swap', { p: i, q: a.q, a: mine, b: theirs });
        p.hand[a.s] = theirs; q.hand[a.r] = mine;
        const k = i + ':' + a.s, m = a.q + ':' + a.r;
        for (const x of this.ps) {
          const u = x.mem[k], v = x.mem[m]; delete x.mem[k]; delete x.mem[m];
          if (v != null) x.mem[k] = v; if (u != null) x.mem[m] = u;
        }
        this.log('bswap', { p: i, s: a.s, q: a.q, r: a.r }); this.next(); return true;
      }
      case 'give': {
        const g = this.give; if (!g || g.p !== i || !has(a.s)) return false;
        const c = p.hand[a.s]; this.passed(i, g.q, c); const m = this.mom.findLast(x => x.t === 'snapO' && x.p === i); if (m) m.b = c;
        this.ps[g.q].hand[g.s] = c; p.hand[a.s] = null;
        for (const x of this.ps) { const v = x.mem[i + ':' + a.s]; delete x.mem[i + ':' + a.s]; delete x.mem[g.q + ':' + g.s]; if (v != null) x.mem[g.q + ':' + g.s] = v; }
        this.give = null; this.log('give', { p: i, s: a.s, q: g.q, r: g.s }); return true;
      }
      case 'snap': {        // your own card, or anyone else's (a.q)
        const k = a.q == null ? i : a.q, q = this.ps[k];
        if (!this.snapOpen || !['draw', 'drawn', 'power', 'look'].includes(ph) || !q || !Number.isInteger(a.s) || q.hand[a.s] == null || !p.hand.some(x => x != null) || a.c !== this.top() || this.missed.includes(i) || (this.snapper != null && this.snapper !== i) || (k !== i && !this.on('other'))) return false;
        const c = q.hand[a.s];
        if (rank(c) === rank(this.top())) {
          q.hand[a.s] = null; this.forget(k, a.s); if (k !== i && this.on('give')) this.give = { p: i, q: k, s: a.s };
          if (this.look && this.look[0] === k && this.look[1] === a.s) this.look = [k, -1];   /* it was being looked at */
          this.disc.push(c); this.discN++;
          const second = this.snapper === i; if (second || !this.on('dbl')) this.snapOpen = false; else this.snapper = i;
          const ms = Number.isFinite(a.ms) && a.ms > 0 && a.ms < 60000 ? Math.round(a.ms) : 0, st = p.k; st.sn++; if (k !== i) st.so++; if (ms) { st.ms += ms; st.mn++; st.best = st.best ? Math.min(st.best, ms) : ms; }
          this.note(k !== i ? 4 : second ? 3.5 : 1.5, k !== i ? 'snapO' : second ? 'dbl' : 'snap', { p: i, q: k, a: c });   // the first to snap, and nobody else, may snap once more
          this.log('snap', { p: i, q: k, s: a.s, c, d: second ? 1 : 0, ms });
        } else {
          this.missed.push(i); p.k.mi++; this.note(2, 'miss', { p: i });
          let z = p.hand.indexOf(null); if (z < 0) z = p.hand.length < MAX_HAND ? p.hand.length : -1;
          const x = z < 0 ? null : this.pull();
          if (x == null) { z = -1; p.score += FULL_PENALTY; } else p.hand[z] = x;   // no room left: points instead
          this.log('miss', { p: i, q: k, s: a.s, z });
        }
        return true;
      }
    }
    return false;
  }

  /* --- bots --- */
  est(i, s) { const v = this.ps[i].mem[i + ':' + s]; return v == null ? 6.5 : val(v); }
  slots(i) { return this.ps[i].hand.map((c, s) => c == null ? -1 : s).filter(s => s >= 0); }
  auto(i, noCall) {
    const lv = this.level(i), p = this.ps[i];
    if (lv < 3 && this.phase === 'draw') for (const k in p.mem) if (RND() < (lv === 1 ? .2 : .05)) delete p.mem[k];      // easier bots forget
    const do_ = a => this.act(p.id, a), mine = this.slots(i);
    const worst = mine.slice().sort((a, b) => this.est(i, b) - this.est(i, a))[0];
    const unknown = mine.filter(s => p.mem[i + ':' + s] == null);
    if (this.phase === 'peek') { for (const s of shuffle(mine.slice())) if (p.peeked.length < peeksFor(this.o.cards)) do_({ t: 'peek', s }); return do_({ t: 'ready' }); }
    if (this.phase === 'draw') {
      const sum = mine.reduce((a, s) => a + this.est(i, s), 0);
      const bold = Math.floor(this.age / (this.ps.length * 5)), dare = lv === 1 ? 7 + rnd(8) : lv === 2 ? 4 + rnd(5) : 4 + rnd(3);     // long rounds make bots bolder
      if (!noCall && this.callable() && unknown.length < (lv === 1 ? 3 : lv === 2 ? peeksFor(this.o.cards) : 1) + bold && sum <= (dare + bold * 2) * this.o.cards / 4) return do_({ t: 'call' });
      return do_({ t: 'draw' });
    }
    if (this.phase === 'drawn') {
      const v = val(this.drawn), gain = mine.length ? this.est(i, worst) - v : 0;
      if (lv === 1 && RND() < .3) return do_({ t: 'toss' });
      return gain >= (lv === 3 ? 1 : 1.5) ? do_({ t: 'swap', s: worst }) : do_({ t: 'toss' });
    }
    if (this.phase === 'power') {
      const foes = this.ps.map((_, j) => j).filter(j => j !== i && this.open(j));
      if (this.pw === 'own') return unknown.length ? do_({ t: 'look', q: i, s: unknown[rnd(unknown.length)] }) : do_({ t: 'skip' });
      const all = foes.flatMap(j => this.slots(j).map(s => [j, s]));
      if (!all.length) return do_({ t: 'skip' });
      if (lv === 1 && this.pw !== 'spy' && RND() < .5) return do_({ t: 'skip' });
      const guess = ([j, s]) => { const v = p.mem[j + ':' + s]; return v == null ? 6.5 : val(v); };
      const best = shuffle(all).sort((a, b) => guess(a) - guess(b))[0];
      if (this.pw === 'spy') { const nu = all.filter(([j, s]) => p.mem[j + ':' + s] == null), [q, s] = nu[0] || all[0]; return do_({ t: 'look', q, s }); }
      if (this.pw === 'see') return do_({ t: 'look', q: best[0], s: best[1] });
      if (worst != null && this.est(i, worst) - guess(best) >= 2) return do_({ t: 'bswap', s: worst, q: best[0], r: best[1] });
      return do_({ t: 'skip' });
    }
    if (this.phase === 'look') {
      const [q, r] = this.look, c = this.ps[q].hand[r];
      if (this.pw === 'see' && q !== this.caller && c != null && worst != null && this.est(i, worst) - val(c) >= 1) return do_({ t: 'bswap', s: worst, q, r });
      return do_({ t: 'done' });
    }
    return false;
  }
  snapSlot(i) {
    /* a match this bot knows about, as [player, slot]: its own first, then another player's if it has something bad to give */
    if (!this.snapOpen || this.missed.includes(i) || (this.snapper != null && this.snapper !== i) || !this.slots(i).length) return null;
    const m = this.ps[i].mem, r = rank(this.top()), hit = j => this.slots(j).find(s => m[j + ':' + s] != null && rank(m[j + ':' + s]) === r && val(m[j + ':' + s]) >= 0);
    const s = hit(i); if (s != null) return [i, s];
    if (this.on('other') && this.level(i) > 1 && this.slots(i).some(x => this.est(i, x) > 6)) for (let j = 0; j < this.ps.length; j++) if (j !== i) { const x = hit(j); if (x != null) return [j, x]; }
    return null;
  }
  autoGive() {
    const i = this.give.p, s = this.slots(i).sort((a, b) => this.est(i, b) - this.est(i, a))[0];
    return this.act(this.ps[i].id, { t: 'give', s });
  }

  /* --- what may leave the host --- */
  view() {
    const r = this.phase === 'reveal';
    return {
      o: this.o, round: this.round, phase: this.phase, stamp: this.stamp, turn: this.turn, caller: this.caller, pw: this.pw, look: this.look, cc: this.callable(), give: this.give,
      deck: this.deck.length, disc: this.disc.slice(-4), snap: this.snapOpen, sn: this.snapper, n: this.n, ev: this.ev,
      ps: this.ps.map(p => ({ id: p.id, name: p.name, av: p.av, bot: p.bot, gone: p.gone, score: p.score, r: p.ready, ag: !!p.again, pk: this.phase === 'peek' && !p.ready ? p.peeked : [], h: r ? p.hand : p.hand.map(c => c == null ? 0 : 1) })),
      res: this.res
    };
  }
  /* cards only player i may see right now, or null */
  secret(i) {
    const p = this.ps[i], c = {}; let any = false, held = null;
    if (!p) return null;
    if (this.phase === 'peek' && !p.ready) for (const s of p.peeked) { c[i + ':' + s] = p.hand[s]; any = true; }
    if (this.turn === i) {
      if (this.phase === 'drawn') { held = this.drawn; any = true; }
      if (this.phase === 'look') { const [q, s] = this.look, x = this.ps[q].hand[s]; if (x != null) { c[q + ':' + s] = x; any = true; } }
    }
    return any ? { c, held } : null;
  }
}
if (typeof module !== 'undefined') module.exports = { colsFor, seatsFor, Game, val, rank, powerOf };
