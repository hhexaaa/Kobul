/* Kobul rules engine. No DOM. The host's browser runs one Game; everyone else only sees Game.view(). */
const rank = c => c % 13 + 1;                       // 1..13
const suit = c => Math.floor(c / 13) % 4;   // big tables use two or three decks, ids run past 51
const isRed = c => suit(c) === 1 || suit(c) === 2;
const val = c => rank(c) === 13 && isRed(c) ? -1 : rank(c);
/* 7 8: look at your own. 9 10: swap blind. J Q: see another player's card. Black K: see one, then swap or not. Red K: no power. */
const powerOf = c => ({ 7: 'own', 8: 'own', 9: 'swap', 10: 'swap', 11: 'spy', 12: 'spy', 13: isRed(c) ? null : 'see' })[rank(c)] || null;
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const MAX_PLAYERS = 6, MAX_HAND = 16, CALL_PENALTY = 10, FULL_PENALTY = 5;
const seatsFor = cards => cards > 9 ? 4 : MAX_PLAYERS;
const peeksFor = cards => cards > 9 ? 4 : cards > 4 ? 3 : 2;
/* columns for a hand: 4 = 2x2, 6 = 3x2, 8 = 4x2, 9 = 3x3, 12 = 4x3, 16 = 4x4 */
const colsFor = n => n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n <= 9 ? 3 : 4;

class Game {
  constructor(opts) {
    this.o = Object.assign({ cards: 4, snap: true, target: 50, time: 60 }, opts);
    this.ps = []; this.phase = 'lobby'; this.round = 0; this.n = 0; this.ev = [];
    this.stamp = 0; this.deck = []; this.disc = []; this.discN = 0; this.turn = 0;
    this.caller = -1; this.drawn = null; this.pw = null; this.look = null; this.snapOpen = false; this.res = null;
  }
  static revive(j) { return Object.assign(new Game(), j); }

  add(id, name, av, bot) {
    if (this.ps.length >= seatsFor(this.o.cards) || this.ps.some(p => p.id === id)) return false;
    const avg = this.ps.length && this.round ? Math.round(this.ps.reduce((a, p) => a + p.score, 0) / this.ps.length) : 0;
    this.ps.push({ id, name, av, bot: !!bot, score: avg, hand: [], mem: {}, ready: false, peeked: [], gone: false });
    return true;
  }
  remove(id) { this.ps = this.ps.filter(p => p.id !== id); }
  idx(id) { return this.ps.findIndex(p => p.id === id); }

  log(t, d) { this.ev.push(Object.assign({ n: ++this.n, t }, d)); if (this.ev.length > 7) this.ev.shift(); }
  to(phase) { this.phase = phase; this.stamp++; }

  start() {
    if (this.ps.length < 2) return false;
    if (!this.round) this.first = rnd(this.ps.length);
    this.round++;
    const each = this.o.cards;
    this.deck = shuffle([...Array(52 * Math.ceil((each * this.ps.length + 24) / 52)).keys()]);
    for (const p of this.ps) { p.hand = this.deck.splice(-each); p.mem = {}; p.ready = false; p.peeked = []; }
    this.disc = [this.deck.pop()]; this.discN++;
    this.turn = (this.first + this.round - 1) % this.ps.length;
    this.caller = -1; this.drawn = null; this.pw = null; this.look = null; this.snapOpen = false; this.missed = []; this.res = null;
    this.age = 0; this.log('deal'); this.to('peek');
    return true;
  }
  again() { for (const p of this.ps) p.score = 0; this.round = 0; return this.start(); }

  /* --- memory: who has seen which card. Drives bots and the autopilot. --- */
  learn(i, q, s) { this.ps[i].mem[q + ':' + s] = this.ps[q].hand[s]; }
  forget(q, s) { for (const p of this.ps) delete p.mem[q + ':' + s]; }

  top() { return this.disc[this.disc.length - 1]; }
  discard(c) { this.disc.push(c); this.discN++; this.snapOpen = this.o.snap; this.missed = []; }
  pull() {
    if (!this.deck.length) { const t = this.disc.pop(); this.deck = shuffle(this.disc); this.disc = [t]; }
    return this.deck.length ? this.deck.pop() : null;
  }
  /* Anyone can call Kobul at any moment, on any player's turn. It ends the round at once: phase 'called' is only
     the pause for the banner, after which the host's page runs reveal(). */
  callable() { return this.caller < 0 && ['draw', 'drawn', 'power', 'look'].includes(this.phase); }
  open(i) { return i !== this.caller && this.ps[i].hand.some(c => c != null); }
  usable(pw, i) {
    const other = this.ps.some((p, j) => j !== i && this.open(j)), own = this.ps[i].hand.some(c => c != null);
    return pw === 'own' ? own : pw === 'spy' ? other : own && other;
  }
  next() {
    this.age++;
    this.drawn = null; this.pw = null; this.look = null;
    this.turn = (this.turn + 1) % this.ps.length;
    this.to('draw');
  }
  reveal() {
    const tot = this.ps.map(p => p.hand.reduce((a, c) => a + (c == null ? 0 : val(c)), 0));
    const low = Math.min(...tot);
    const add = tot.map((t, i) => i !== this.caller ? t : t === low ? Math.min(0, t) : t + CALL_PENALTY);
    this.ps.forEach((p, i) => p.score += add[i]);
    const over = !this.o.target || this.ps.some(p => p.score >= this.o.target);
    const best = Math.min(...this.ps.map(p => p.score));
    this.res = { tot, add, low, over, win: this.ps.map((p, i) => i).filter(i => this.ps[i].score === best) };
    this.snapOpen = false; this.log('reveal'); this.to('reveal');
  }

  /* One player action. Returns true if it was legal and applied. */
  act(id, a) {
    const i = this.idx(id), p = this.ps[i], ph = this.phase, my = i === this.turn;
    if (!p || !a) return false;
    const has = s => Number.isInteger(s) && p.hand[s] != null;
    switch (a.t) {
      case 'peek':
        if (ph !== 'peek' || p.ready || p.peeked.length >= peeksFor(this.o.cards) || p.peeked.includes(a.s) || !has(a.s)) return false;
        p.peeked.push(a.s); this.learn(i, i, a.s); return true;
      case 'ready':
        if (ph !== 'peek' || p.ready) return false;
        p.ready = true; if (this.ps.every(x => x.ready)) this.to('draw'); return true;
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
      case 'take': {
        if (ph !== 'draw' || !my || !has(a.s) || a.c !== this.top()) return false;
        const x = this.disc.pop(), old = p.hand[a.s];
        p.hand[a.s] = x; this.forget(i, a.s);
        this.ps.forEach((_, j) => this.learn(j, i, a.s));           // everyone saw it go in
        this.discard(old); this.log('take', { p: i, s: a.s, c: old, x }); this.next(); return true;
      }
      case 'swap': {
        if (ph !== 'drawn' || !my || !has(a.s)) return false;
        const old = p.hand[a.s];
        p.hand[a.s] = this.drawn; this.forget(i, a.s); this.learn(i, i, a.s);
        this.discard(old); this.log('swap', { p: i, s: a.s, c: old }); this.next(); return true;
      }
      case 'toss': {
        if (ph !== 'drawn' || !my) return false;
        const c = this.drawn; this.drawn = null; this.discard(c); this.log('toss', { p: i, c });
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
        [p.hand[a.s], q.hand[a.r]] = [q.hand[a.r], p.hand[a.s]];
        const k = i + ':' + a.s, m = a.q + ':' + a.r;
        for (const x of this.ps) {
          const u = x.mem[k], v = x.mem[m]; delete x.mem[k]; delete x.mem[m];
          if (v != null) x.mem[k] = v; if (u != null) x.mem[m] = u;
        }
        this.log('bswap', { p: i, s: a.s, q: a.q, r: a.r }); this.next(); return true;
      }
      case 'snap': {
        if (!this.snapOpen || !['draw', 'drawn', 'power', 'look'].includes(ph) || i === this.caller || !has(a.s) || a.c !== this.top() || this.missed.includes(i)) return false;
        const c = p.hand[a.s];
        if (rank(c) === rank(this.top())) {
          p.hand[a.s] = null; this.forget(i, a.s); this.disc.push(c); this.discN++; this.snapOpen = false;
          this.log('snap', { p: i, s: a.s, c });
        } else {
          this.missed.push(i);
          let z = p.hand.indexOf(null); if (z < 0) z = p.hand.length < MAX_HAND ? p.hand.length : -1;
          const x = z < 0 ? null : this.pull();
          if (x == null) { z = -1; p.score += FULL_PENALTY; } else p.hand[z] = x;   // no room left: points instead
          this.log('miss', { p: i, s: a.s, z });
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
    const p = this.ps[i], do_ = a => this.act(p.id, a), mine = this.slots(i);
    const worst = mine.slice().sort((a, b) => this.est(i, b) - this.est(i, a))[0];
    const unknown = mine.filter(s => p.mem[i + ':' + s] == null);
    if (this.phase === 'peek') { for (const s of shuffle(mine.slice())) if (p.peeked.length < peeksFor(this.o.cards)) do_({ t: 'peek', s }); return do_({ t: 'ready' }); }
    if (this.phase === 'draw') {
      const sum = mine.reduce((a, s) => a + this.est(i, s), 0);
      const bold = Math.floor(this.age / (this.ps.length * 5));     // long rounds make bots bolder
      if (!noCall && this.callable() && unknown.length < peeksFor(this.o.cards) + bold && sum <= (4 + rnd(4) + bold * 2) * this.o.cards / 4) return do_({ t: 'call' });
      const t = this.top();
      if (mine.length && val(t) <= 4 && this.est(i, worst) - val(t) >= 3) return do_({ t: 'take', s: worst, c: t });
      return do_({ t: 'draw' });
    }
    if (this.phase === 'drawn') {
      const v = val(this.drawn), gain = mine.length ? this.est(i, worst) - v : 0;
      return gain >= 1.5 ? do_({ t: 'swap', s: worst }) : do_({ t: 'toss' });
    }
    if (this.phase === 'power') {
      const foes = this.ps.map((_, j) => j).filter(j => j !== i && this.open(j));
      if (this.pw === 'own') return unknown.length ? do_({ t: 'look', q: i, s: unknown[rnd(unknown.length)] }) : do_({ t: 'skip' });
      const all = foes.flatMap(j => this.slots(j).map(s => [j, s]));
      if (!all.length) return do_({ t: 'skip' });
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
    if (!this.snapOpen || i === this.caller || this.missed.includes(i)) return -1;
    const m = this.ps[i].mem, r = rank(this.top());
    const s = this.slots(i).find(s => m[i + ':' + s] != null && rank(m[i + ':' + s]) === r);
    return s == null || val(this.ps[i].hand[s]) < 0 ? -1 : s;
  }

  /* --- what may leave the host --- */
  view() {
    const r = this.phase === 'reveal';
    return {
      o: this.o, round: this.round, phase: this.phase, stamp: this.stamp, turn: this.turn, caller: this.caller, pw: this.pw, look: this.look, cc: this.callable(),
      deck: this.deck.length, disc: this.disc.slice(-4), snap: this.snapOpen, n: this.n, ev: this.ev,
      ps: this.ps.map(p => ({ id: p.id, name: p.name, av: p.av, bot: p.bot, gone: p.gone, score: p.score, r: p.ready, pk: this.phase === 'peek' && !p.ready ? p.peeked : [], h: r ? p.hand : p.hand.map(c => c == null ? 0 : 1) })),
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
if (typeof module !== 'undefined') module.exports = { Game, val, rank, powerOf };
