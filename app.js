/* Kobul client: drawing, animation, sound, online play.
   Online model: every table is a named room. The host's browser runs the Game and puts the public view in its
   room presence; players put their recent actions in theirs. Presence (not events) is used so that guests
   invited to the page can play too. Cards only one player may see are encrypted to that player. */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clean = s => String(s ?? '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim().slice(0, 14) || 'Guest';
const RM = matchMedia('(prefers-reduced-motion:reduce)');
const store = (k, v, s = sessionStorage) => { try { if (v === undefined) return JSON.parse(s.getItem(k)); v === null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch { return null; } };
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'bcdfghjkmnpqrstvwxyz'[b % 20]).join('');
const pickL = () => store('k-lang', undefined, localStorage) || (/^id/i.test(navigator.language || '') ? 'id' : 'en');
let lang = pickL(); const L = (k, ...x) => { const v = (TX[lang] || TX.en)[k]; return typeof v === 'function' ? v(...x) : v; };
const CID = store('k-cid') || rid(8); store('k-cid', CID);

/* ---------- animals ---------- */
const AN = [
  { n: 'Tarsier', c: '#b07f52', m: '#edd2a8', eye: 19, ear: 'wide' }, { n: 'Tiger', c: '#f2902f', m: '#fff4e4', eye: 9, ear: 'round', x: '<path d="M50 12v14M38 14l4 12M62 14l-4 12M12 52l12 3M88 52l-12 3M14 64l10 0M86 64l-10 0" stroke="#5a2a10" stroke-width="5" stroke-linecap="round"/>' },
  { n: 'Owl', c: '#7a5a48', m: '#f1ddc4', eye: 16, ear: 'tuft', beak: '#f0a32e' }, { n: 'Hornbill', c: '#26343a', m: '#f4efe4', eye: 9, ear: '', big: 1 },
  { n: 'Civet', c: '#8f9a9b', m: '#e9eeec', eye: 9, ear: 'point', x: '<path d="M18 50C26 34 42 36 48 50 40 62 26 62 18 50ZM82 50C74 34 58 36 52 50 60 62 74 62 82 50Z" fill="#33464b"/>' }, { n: 'Turtle', c: '#5fae8f', m: '#cfe9d6', eye: 8, ear: 'shell' },
  { n: 'Frog', c: '#8cc152', m: '#e6f3bd', eye: 12, ear: 'frog' }, { n: 'Orangutan', c: '#b9502a', m: '#efbf98', eye: 7, ear: 'mane' }];
function av(i) {
  const a = AN[i] || AN[0], dk = '#16323a', ey = a.ear === 'frog' ? 24 : 50, dx = a.ear === 'frog' ? 24 : a.eye > 14 ? 20 : 17;
  const ears = { wide: `<ellipse cx="12" cy="30" rx="13" ry="18" transform="rotate(-35 12 30)" fill="${a.c}"/><ellipse cx="88" cy="30" rx="13" ry="18" transform="rotate(35 88 30)" fill="${a.c}"/><ellipse cx="13" cy="31" rx="6" ry="11" transform="rotate(-35 13 31)" fill="#e59f8a"/><ellipse cx="87" cy="31" rx="6" ry="11" transform="rotate(35 87 31)" fill="#e59f8a"/>`,
    round: `<circle cx="20" cy="22" r="14" fill="${a.c}"/><circle cx="80" cy="22" r="14" fill="${a.c}"/><circle cx="20" cy="22" r="7" fill="${a.m}"/><circle cx="80" cy="22" r="7" fill="${a.m}"/>`,
    tuft: `<path d="M12 6 38 20 16 40ZM88 6 62 20 84 40Z" fill="${a.c}"/>`, point: `<path d="M14 4 42 22 14 42ZM86 4 58 22 86 42Z" fill="${a.c}"/><path d="M20 14 32 23 20 32ZM80 14 68 23 80 32Z" fill="#e8b3a6"/>`,
    shell: `<path d="M2 70C0 20 30 4 50 4S100 20 98 70Z" fill="#3c6f5a"/><path d="M50 4v14M22 18l10 12M78 18 68 30" stroke="#2b5444" stroke-width="4"/>`, frog: `<circle cx="26" cy="24" r="19" fill="${a.c}"/><circle cx="74" cy="24" r="19" fill="${a.c}"/>`,
    mane: `<circle cx="50" cy="50" r="49" fill="#8f3a1b"/><path d="M34 6 50 -4 66 6 50 18Z" fill="#8f3a1b"/>` }[a.ear] || '';
  const eye = x => `<circle cx="${x}" cy="${ey}" r="${a.eye}" fill="#fff"/><circle cx="${x}" cy="${ey + 1}" r="${a.eye * .62}" fill="${dk}"/><circle cx="${x - a.eye * .2}" cy="${ey - a.eye * .25}" r="${a.eye * .22}" fill="#fff"/><circle class="lid" cx="${x}" cy="${ey}" r="${a.eye + .5}" fill="${a.c}"/>`;
  const mouth = a.big ? `<path d="M36 58C44 48 66 48 80 60 90 70 88 84 82 92 78 78 60 76 40 76 32 72 32 64 36 58Z" fill="#f4b63a"/><path d="M40 54C46 40 66 40 72 54Z" fill="#e8412a"/><path d="M38 67C54 64 72 68 83 84" stroke="#b5791a" stroke-width="2.500" fill="none"/>`
    : a.beak ? `<path d="M42 62h16L50 78Z" fill="${a.beak}"/>` : `<ellipse cx="50" cy="70" rx="5" ry="3.500" fill="${dk}"/><path d="M40 77C44 83 48 82 50 78 52 82 56 83 60 77" fill="none" stroke="${dk}" stroke-width="3" stroke-linecap="round"/>`;
  return `<svg class="av" viewBox="0 -4 100 104" role="img" aria-label="${a.n}">${ears}<path d="M50 12C80 12 94 32 94 56 94 82 76 97 50 97S6 82 6 56C6 32 20 12 50 12Z" fill="${a.c}"/><path d="M50 97C76 97 94 82 94 56 94 50 93 44 91 39 90 68 72 86 40 88 28 89 20 84 14 78 22 91 35 97 50 97Z" fill="#0b364022"/><ellipse cx="50" cy="${a.ear === 'mane' ? 60 : 74}" rx="${a.ear === 'mane' ? 32 : 24}" ry="${a.ear === 'mane' ? 32 : 18}" fill="${a.m}"/>${a.x || ''}${eye(50 - dx)}${eye(50 + dx)}${mouth}</svg>`;
}

/* ---------- cards ---------- */
{ // back: layered rain-cloud pattern
  const cl = 'M-34 9C-45 9-44-6-32-6-34-21-13-24-8-12-3-24 19-20 17-6 31-9 35 9 22 9Z', cols = ['#ffd9b8', '#ff9d7c', '#f7684a', '#c93520'];
  const cloud = (x, y, s, f) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})">` + cols.map((c, i) => `<path transform="translate(-4 ${2 - i}) scale(${1 - i * .24})" d="${cl}" fill="${c}"/>`).join('') + '</g>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none"><rect width="100" height="140" fill="#e8412a"/>${cloud(30, 24, .9, 1)}${cloud(80, 52, .9, -1)}${cloud(26, 82, 1, 1)}${cloud(76, 112, 1, -1)}${cloud(14, 134, .8, 1)}</svg>`;
  const u = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, st = document.createElement('style'); st.textContent = `:root,.lk-mist{--back:${u}}`; document.head.prepend(st);
}
const RN = ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'];
const okc = c => Number.isInteger(c) && c >= 0 && c < 208;
function face(c) {
  if (!okc(c)) return '';
  const r = rank(c), s = `<svg class="s" viewBox="0 0 24 24"><use href="#s${suit(c)}"/></svg>`, p = powerOf(c);
  return `<i>${RN[r - 1]}</i>${s}${r > 10 ? av({ 11: 4, 12: 3, 13: 1 }[r]) : s.replace('class="s"', 'class="m"')}${p ? `<u><svg viewBox="0 0 24 24"><use href="#${p}"/></svg></u>` : ''}`;
}
function mk(c, up) {
  const e = document.createElement('span'); e.className = 'card'; e.innerHTML = '<span class="in"><span class="b"></span><span class="f"></span></span>';
  setC(e, c, up); return e;
}
function setC(e, c, up) {
  if (okc(c) && e._c !== c) { e._c = c; const f = e.querySelector('.f'); f.innerHTML = face(c); f.classList.toggle('r', isRed(c)); }
  e.classList.toggle('up', !!up);
}

/* ---------- sound ---------- */
let AC, mute = store('k-mute', undefined, localStorage) === 1;
addEventListener('pointerdown', () => { try { AC ||= new AudioContext(); AC.state === 'suspended' && AC.resume(); } catch {} }, true);
function tone(f, t = 0, d = .12, type = 'triangle', g = .12, to) {
  if (!AC || mute || AC.state !== 'running') return; const o = AC.createOscillator(), a = AC.createGain(), n = AC.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d);
  a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(a).connect(AC.destination); o.start(n); o.stop(n + d);
}
let NB; function swish(t = 0, d = .13, g = .16, fr = 2400) {
  if (!AC || mute || AC.state !== 'running') return;
  if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * .4, AC.sampleRate); const x = NB.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), b = AC.createBiquadFilter(), a = AC.createGain(), n = AC.currentTime + t; s.buffer = NB; b.type = 'bandpass'; b.frequency.value = fr;
  a.gain.setValueAtTime(.001, n); a.gain.linearRampToValueAtTime(g, n + d * .3); a.gain.exponentialRampToValueAtTime(.001, n + d); s.connect(b).connect(a).connect(AC.destination); s.start(n); s.stop(n + d);
}
const S = { flip: t => swish(t), snap: () => { swish(.3, .1, .5, 1200); tone(190, .3, .16, 'square', .1, 60); tone(880, .38, .16); }, tick: t => swish(t, .035, .09, 3400), bad: () => { tone(220, 0, .18, 'sawtooth', .06, 140); tone(150, .16, .25, 'sawtooth', .06, 90); },
  call: () => [392, 523, 659, 784].forEach((f, i) => tone(f, i * .09, .4)), turn: () => { tone(660, 0, .12); tone(880, .1, .18); }, win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .35)) };

/* ---------- state ---------- */
let V = null, SEC = null, ME = -1, lastEv = null, G = null, mode = 'home', code = '', solo = false;
let ui = {}, busy = 0, resTimer = 0, me = store('k-me', undefined, localStorage) || { name: '', av: Math.floor(Math.random() * 8) };
function show(m) {
  mode = m; for (const k of ['home', 'wait', 'game']) $(k).hidden = k !== m;
  document.body.classList.toggle('play', m === 'game'); $('bLeave').hidden = m === 'home';
  if (m !== 'game') { pipStop(); $('res').hidden = true; clearTimeout(resTimer); }
  if (m === 'home') { V = SEC = null; lastEv = null; line = []; freeAt = 0; dragOff(); guess = held_ = truth = null; clearTimeout(guessT); trip = 0; }
  unread = 0; queueMicrotask(() => { if (m === 'home' || m === 'wait') $('chat').hidden = true; drawChat(); });
  if (m !== 'game' && !RM.matches) $(m).animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,1,.4,1)' });
  setTimeout(drawPing, 0);
  $('where').innerHTML = m === 'home' ? '' : 'Kobul' + `<small>${esc(solo ? L(tut ? 'tutbtn' : G?.o.daily ? 'daily' : 'practice') : L('table', code))}</small>`;
}
let tt; function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3600); }

/* ---------- drawing the table ---------- */
let seatKey = '';
const slotEl = (q, s) => document.querySelector(`[data-k="${q}:${s}"]`), seatEl = q => document.querySelector(`[data-seat="${q}"]`);
const heldEl = q => q === ME ? $('held') : seatEl(q)?.querySelector('.opp-held');
function seatHTML(p, q) {
  return `<div class="seat" data-seat="${q}"><div class="who"><div class="a">${av(p.av)}<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50"/><circle cx="50" cy="50" r="50" pathLength="1"/></svg></div><div><b></b><span></span></div></div><div class="hand"></div>${q === ME ? '' : '<div class="opp-held"></div>'}</div>`;
}
function seats() {
  const key = ME + V.ps.map(p => p.id + p.av).join(); if (key === seatKey && $('opp').children.length) return; seatKey = key;
  const n = V.ps.length, order = [...Array(n).keys()].map(i => (Math.max(ME, 0) + (ME < 0 ? 0 : 1) + i) % n).filter(i => i !== ME);
  $('opp').className = 'n' + order.length; $('opp').style.setProperty('--n', order.length);
  $('opp').innerHTML = order.map(i => seatHTML(V.ps[i], i)).join('');
  $('mine').querySelector('.seat')?.remove(); if (ME >= 0) $('mine').insertAdjacentHTML('afterbegin', seatHTML(V.ps[ME], ME));
}
const top_ = () => V.disc[V.disc.length - 1];
function send(a) {
  if (a.t !== 'snap' && a.t !== 'call') { if (busy && Date.now() < busy) return; busy = Date.now() + 1500; }
  if (tut && !tutOk(a)) { busy = 0; return dragBack(); }
  if (G) { if (a.t !== 'draw' && a.t !== 'snap') settle(); const r = a.t === 'snap' ? hostSnap(CID, a) : G.act(CID, a) ? 1 : 0; if (r === 1) { if (tut) tutNext(); changed(); } else if (!r) { busy = 0; dragBack(); } return; }
  if ((a.t === 'toss' || a.t === 'swap') && !okc(SEC?.held)) { busy = 0; return dragBack(); }      // the drawn card is still on its way
  const p = line.length ? null : predict(a); act(a);
  if (p) { guess = { n: actN, t0: Date.now(), base: guess ? guess.base : V.n, skip: [...(guess?.skip || []), ...p.did] }; clearTimeout(guessT); guessT = setTimeout(unguess, 5000); show_(p.v, p.sec); } else if (a.t !== 'snap') sentAt = Date.now();
}
/* Players who are not the host see their own move at once: this page works out what the move will look like, plays it,
   and lets the host's answer complete or correct it. Snaps wait for the host, because only it knows the card. */
let guess = null, guessT = 0, held_ = null, truth = null, sentAt = 0, trip = 0;
function predict(a) {
  const v = structuredClone(V), p = v.ps[ME], did = []; if (!p) return null; let sec = null;
  const ev = (t, o) => { v.ev = [...v.ev, { n: ++v.n, t, p: ME, ...o }].slice(-7); did.push(t); }, to = ph => { v.phase = ph; v.stamp++; v.cc = ph !== 'called' && v.caller < 0; };
  const next = () => { v.pw = v.look = null; v.turn = (v.turn + 1) % v.ps.length; to('draw'); }, pile = (c, open) => { v.disc = [...v.disc, c].slice(-4); v.snap = open && !!v.o.snap; v.sn = null; };
  switch (a.t) {
    case 'peek': p.pk = [...p.pk, a.s]; sec = SEC; break;
    case 'ready': p.r = true; p.pk = []; break;
    case 'draw': if (!v.deck) return null; v.deck--; ev('draw'); to('drawn'); sec = { c: {}, held: null }; break;
    case 'toss': { const c = SEC.held, pw = powerOf(c), own = p.h.some(x => x), other = v.ps.some((x, j) => j !== ME && x.h.some(y => y)); pile(c, true); ev('toss', { c }); if (pw && (pw === 'own' ? own : pw === 'spy' ? other : own && other)) { v.pw = pw; to('power'); } else next(); break; }
    case 'swap': pile(-1, false); ev('swap', { s: a.s, c: -1 }); next(); break;            // -1: a card whose face is not known yet
    case 'look': v.look = [a.q, a.s]; ev('look', { q: a.q, s: a.s }); to('look'); sec = { c: {}, held: null }; break;
    case 'done': case 'skip': next(); break;
    case 'bswap': ev('bswap', { s: a.s, q: a.q, r: a.r }); next(); break;
    case 'give': { const g = v.give; if (!g) return null; p.h[a.s] = 0; v.ps[g.q].h[g.s] = 1; v.give = null; ev('give', { s: a.s, q: g.q, r: g.s }); sec = SEC; break; }
    case 'call': if (okc(SEC?.held)) pile(SEC.held, false); v.snap = false; v.pw = v.look = null; v.caller = ME; ev('call'); to('called'); break;
    case 'again': p.ag = true; break;
    default: return null;
  }
  return { v, sec, did };
}
function unguess() { clearTimeout(guessT); const g = guess, t = held_ || truth; guess = held_ = null; if (g && t && V) show_(t[0], t[1], g); }      // no answer: back to what the host last said
/* A view from the host. While a move of ours is unanswered, older views wait, so the screen doesn't jump back. */
function fromHost(w, sec) {
  const ak = w.ak?.[CID]; if (guess && (typeof ak === 'number' || w.ak) && (ak || 0) < guess.n && !['called', 'reveal', 'lobby'].includes(w.phase)) { held_ = [w, sec]; return; }
  if (guess) setTrip(Date.now() - guess.t0); else if (sentAt) setTrip(Date.now() - sentAt); sentAt = 0;
  const g = guess; guess = held_ = null; clearTimeout(guessT); truth = [w, sec]; show_(w, sec, g);
}
function setTrip(ms) { if (ms > 8000) return; trip = trip ? Math.round(trip * .6 + ms * .4) : ms; drawPing(); }
/* the ping badge: guests see their own trip to the host and back, the host sees the slowest player */
function pings() {
  if (!rm || !V || solo) return []; const all = live(), host = all.find(p => p.presence.st), at = p => rm.ping ? rm.ping(p.peer) : p === host && trip ? trip : null;
  const row = p => ({ name: p.presence.id === 'server' ? L('server') : V.ps.find(q => q.id === p.presence.id.slice(0, 12))?.name || clean(p.presence.name), ms: at(p), direct: !!rm.isDirect?.(p.peer) });
  return G ? all.filter(p => V.ps.some(q => q.id === p.presence.id.slice(0, 12))).map(row) : host ? [row(host)] : [];
}
function drawPing() {
  const b = $('ping'), l = pings(), ms = l.map(x => x.ms).filter(x => x != null), top = ms.length ? Math.max(...ms) : null; b.hidden = !l.length || (!rm.ping && top == null); $('bar').classList.toggle('pg', !b.hidden); const w = $('where').querySelector('small'); if (w) w.dataset.c = code; if (b.hidden) { if ($('pingD').open) $('pingD').close(); return; }
  const q = x => x == null ? 'none' : x <= 150 ? 'good' : x <= 300 ? 'fair' : 'bad'; b.dataset.q = q(top); $('pingN').textContent = top == null ? '…' : top + ' ms'; b.setAttribute('aria-label', 'Ping: ' + (top == null ? L('pwait') : top + ' ms, ' + L('p' + q(top))));
  if ($('pingD').open) { $('pingL').innerHTML = l.map(x => `<li data-q="${q(x.ms)}"><b>${esc(x.name)}</b><span>${x.direct ? L('pdirect') + ' · ' : ''}<strong>${x.ms == null ? '…' : x.ms + ' ms'}</strong></span></li>`).join(''); $('pingT').textContent = L(G ? 'pnoteH' : V.srv ? 'pnoteS' : 'pnote'); }
}
$('ping').onclick = () => { $('pingD').showModal(); drawPing(); }; $('pingX').onclick = () => $('pingD').close(); setInterval(drawPing, 1000);
/* What tapping a slot would do now, or nothing. Drives both the glow and the click. */
function slotAct(q, s) {
  const p = V.ps[q]; if (!p?.h[s] && p?.h[s] !== 0 || (V.phase !== 'reveal' && !p.h[s]) || ME < 0) return;
  if (tut && !tutSlot(q, s)) return;
  const mine = q === ME, my = V.turn === ME, ph = V.phase;
  if (V.give) return V.give.p === ME && mine ? () => send({ t: 'give', s }) : null;
  if (ui.snap) return !mine && V.o.other === false ? null : () => { ui.snap = false; send({ t: 'snap', q, s, c: top_(), ms: snapMs() }); refresh(); };
  if (ph === 'peek') return mine && !p.r && p.pk.length < peeksFor(V.o.cards) && !p.pk.includes(s) ? () => send({ t: 'peek', s }) : null;
  if (!my) return;
  if (ph === 'drawn' && mine) return () => send({ t: 'swap', s });
  if (mine && canTrade()) return () => send({ t: 'bswap', s, q: V.look[0], r: V.look[1] });
  if (ph === 'power') {
    if (V.pw === 'own' ? mine : ['spy', 'see'].includes(V.pw) && !mine && q !== V.caller) return () => send({ t: 'look', q, s });
    if (V.pw === 'swap') { if (mine) return () => { ui.pick = s; refresh(); }; if (q !== V.caller && ui.pick != null) return () => send({ t: 'bswap', s: ui.pick, q, r: s }); }
  }
}
const canTrade = () => V.phase === 'look' && V.pw === 'see' && V.turn === ME && V.look[0] !== V.caller && !!V.ps[V.look[0]]?.h[V.look[1]] && V.ps[ME].h.some(x => x);
/* reaction time, measured on the player's own screen from the moment the card lies face up on the pile */
const snapMs = () => topAt ? Math.max(1, Date.now() - topAt - 300) : 0;
const canSnap = () => V.snap && !V.give && (V.sn == null || V.sn === ME) && ME >= 0 && ME !== V.caller && ['draw', 'drawn', 'power', 'look'].includes(V.phase) && V.ps[ME].h.some(x => x);
function refresh() {
  if (!V || mode !== 'game') return;
  const ph = V.phase, my = V.turn === ME, act_ = !['peek', 'called', 'reveal'].includes(ph);
  if (!canSnap()) ui.snap = false; if (!(my && ph === 'power') || (ui.pick != null && !V.ps[ME].h[ui.pick])) ui.pick = null;
  $('game').classList.toggle('snapping', !!ui.snap);
  V.ps.forEach((p, q) => {
    const el = seatEl(q); if (!el) return; el.classList.toggle('turn', act_ && V.turn === q); el.classList.toggle('lock', V.caller === q && ph !== 'reveal'); el.classList.toggle('gone', !!p.gone);
    el.querySelector('b').textContent = q === ME && p.name !== L('you2') ? `${p.name} (${L('you')})` : p.name;
    el.querySelector('.who span').textContent = p.gone ? L('away') : ph === 'peek' ? L(p.r ? 'ready' : 'peeking') : L('pts', p.score);
    const hand = el.querySelector('.hand'); while (hand.children.length > p.h.length) hand.lastChild.remove();
    p.h.forEach((x, s) => {
      let b = hand.children[s]; if (!b) { b = document.createElement('button'); b.className = 'slot'; b.dataset.k = q + ':' + s; hand.append(b); }
      const has = ph === 'reveal' ? x != null : !!x, k = q + ':' + s, c = ph === 'reveal' ? x : SEC?.c?.[k];
      if (has && !b.firstChild) b.append(mk(c, false)); if (!has) b.replaceChildren();
      if (has) { b.firstChild.querySelector('.in').style.transitionDelay = ph === 'reveal' ? (V.ps.length > 1 ? q * .28 : 0) + s * Math.min(.09, .5 / p.h.length) + .5 + 's' : ''; setC(b.firstChild, c, okc(c)); }
      b.classList.toggle('none', !has); b.classList.toggle('can', !!slotAct(q, s) && has); b.classList.toggle('pick', q === ME && ui.pick === s);
      b.classList.toggle('eye', (ph === 'look' && V.look?.[0] === q && V.look[1] === s) || p.pk.includes(s));
      const seen = b.classList.contains('eye') && has; if (seen !== !!b.querySelector('.bd')) seen ? b.insertAdjacentHTML('beforeend', '<span class="bd"><svg viewBox="0 0 24 24"><use href="#own"/></svg></span>') : b.querySelector('.bd').remove();
      b.setAttribute('aria-label', `${q === ME ? L('aYour', s + 1) : L('aTheir', p.name, s + 1)}, ${okc(c) && has ? RN[rank(c) - 1] : L(has ? 'aDown' : 'aEmpty')}`);
    });
    { const n = p.h.length, c = colsFor(n); el.style.setProperty('--c', c); el.style.setProperty('--r', Math.max(2, Math.ceil(n / c))); }     // always a block, never a row
    if (q !== ME) { const h = el.querySelector('.opp-held'), on = ph === 'drawn' && V.turn === q; if (on !== !!h.firstChild) h.replaceChildren(...(on ? [mk(null)] : [])); }
  });
  const dk = $('deck'); if (dk.querySelectorAll('.card').length !== Math.min(3, V.deck)) { dk.replaceChildren(...Array.from({ length: Math.min(3, V.deck) }, () => mk(null)), document.createElement('small')); }
  if (!dk.lastChild) dk.append(document.createElement('small')); dk.lastChild.textContent = L('left', V.deck); dk.setAttribute('aria-label', L('aDeck')); dk.classList.toggle('can', my && ph === 'draw' && !ui.snap && !V.give && (!tut || STEPS[V.tut]?.t === 'draw'));
  const ds = $('disc'), key = lang + V.disc.join(); if (ds.dataset.v !== key) { ds.dataset.v = key; const l = document.createElement('small'); l.textContent = L('discards'); const blind = ds._blind, cs = V.disc.map(c => mk(c, okc(c))), z = cs[cs.length - 1]; ds._blind = !okc(top_()); cs.forEach((e, i) => e.style.transform = `rotate(${rotOf(V.disc[i])}deg)`); if (blind && !ds._blind) z.classList.remove('up'); ds.replaceChildren(...cs, l); if (blind && !ds._blind) { void z.offsetWidth; z.classList.add('up'); } }
  ds.setAttribute('aria-label', L('aDisc', okc(top_()) ? RN[rank(top_()) - 1] : '…')); ds.classList.toggle('can', my && !ui.snap && !V.give && ph === 'drawn' && (!tut || STEPS[V.tut]?.t === 'toss'));
  const hd = $('held'), mine = my && ph === 'drawn'; hd.classList.toggle('full', mine); const pwr = ph === 'power' && ['own', 'spy', 'see', 'swap'].includes(V.pw) ? V.pw : ''; if (hd.dataset.p !== pwr) { hd.dataset.p = pwr; hd.innerHTML = pwr ? `<span class="pwr"><svg viewBox="0 0 24 24"><use href="#${pwr}"/></svg></span>` : ''; }
  if (!mine) { if (!pwr) hd.replaceChildren(); } else if (!hd.firstChild) hd.append(mk(SEC?.held, okc(SEC?.held))); else setC(hd.firstChild, SEC?.held, okc(SEC?.held));
  ds.lastChild.textContent = L(canSnap() ? (V.sn === ME ? 'snap2' : 'snapHere') : 'discards'); ds.classList.toggle('open', canSnap() && (!tut || STEPS[V.tut]?.t === 'snap'));
  say(); spot(act_ ? V.turn : -1); drawSpecs(); $('game').classList.toggle('watcher', ME < 0);
}
function spot(q) {      // one highlight that glides from player to player
  const e = seatEl(q), o = $('spot').style; if (!e) { o.opacity = 0; return; }
  const g = $('game').getBoundingClientRect(), r = e.getBoundingClientRect(); o.opacity = 1; o.width = r.width + 'px'; o.height = r.height + 'px'; o.transform = `translate(${r.left - g.left}px,${r.top - g.top + $('game').scrollTop}px)`;
}
addEventListener('resize', () => refresh());
function say() {
  const ph = V.phase, my = V.turn === ME, p = V.ps[V.turn], m = V.ps[ME], b = [];
  let t = '';
  if (ME < 0) { t = L(ph === 'reveal' ? 'over' : just ? 'watchJust' : isFull() ? 'watchFull' : 'watch'); if (!G) b.push([L(just ? 'joinnext' : 'justwatch'), () => setJust(!just), !just]); }
  else if (V.give) t = V.give.p === ME ? L('giveMe', V.ps[V.give.q].name) : L('giveO', V.ps[V.give.p].name, V.give.q === ME ? L('youObj') : V.ps[V.give.q].name);
  else if (ui.snap) { t = L('which', RN[rank(top_()) - 1]); b.push([L('cancel'), () => { ui.snap = false; refresh(); }, 1]); }
  else if (ph === 'peek') { if (m.r) t = L('waitothers'); else if (m.pk.length < peeksFor(V.o.cards)) t = L('peekn', peeksFor(V.o.cards) - m.pk.length); else { t = L('rem2'); b.push([L('irem'), () => send({ t: 'ready' })]); } }
  else if (ph === 'called') t = L('eCall', nm(V.caller));
  else if (ph === 'reveal') t = L('up');
  else if (!my) t = ph === 'look' ? L(V.look?.[0] === ME ? 'oLookYou' : V.look?.[0] === V.turn ? 'oLookOwn' : 'oLook', p.name) : L({ draw: 'oTurn', drawn: 'oDrawn', power: { own: 'oOwn', spy: 'oSpy', see: 'oSee', swap: 'oSwap' }[V.pw] }[ph] || 'oTurn', p.name);
  else if (ph === 'draw') t = L('your');
  else if (ph === 'drawn') { t = L(V.ps[ME].h.some(x => x) ? 'drawn' : 'drawn0'); b.push([L('discard'), () => send({ t: 'toss' }), 1]); }
  else if (ph === 'power') { t = L(V.pw === 'own' ? 'pOwn' : V.pw === 'spy' ? 'pSpy' : V.pw === 'see' ? 'pSee' : ui.pick == null ? 'pSwap1' : 'pSwap2'); b.push([L('skip'), () => send({ t: 'skip' }), 1]); }
  else if (ph === 'look') { t = L(canTrade() ? 'seeSwap' : 'remember'); b.push([L(canTrade() ? 'noSwap' : 'got'), () => send({ t: 'done' })]); }
  $('bKob').hidden = ME < 0; $('bKob').disabled = !V.cc || (tut && STEPS[V.tut]?.t !== 'call'); $('bKob').classList.toggle('now', !!tut && STEPS[V.tut]?.t === 'call');
  $('say').classList.toggle('tut', !!tut); $('game').classList.toggle('tut', !!tut); $('prog').hidden = !tut;
  if (tut) { const s = STEPS[V.tut] || {}; t = L('tut')[V.tut] || ''; b.splice(0, b.length, ...(s.btn === 'next' ? [[L('start'), () => { tut.i = 1; changed(); }]] : b.filter(x => s.btn && x[0] === L(s.btn)))); $('prog').firstChild.style.width = (V.tut || 0) / (STEPS.length - 1) * 100 + '%'; }
  $('msg').textContent = t;
  const key = b.map(x => x[0]).join(); if ($('btns').dataset.k !== key) { $('btns').dataset.k = key; $('btns').replaceChildren(...b.map(x => { const e = document.createElement('button'); e.className = 'btn' + (x[2] ? ' alt' : ''); e.textContent = x[0]; return e; })); }
  [...$('btns').children].forEach((e, i) => e.onclick = b[i][1]);
}
const fms = n => n >= 10000 ? (n / 1000).toFixed(1) + ' s' : Math.round(n) + ' ms';
const nm = q => q === ME ? L('you2') : V.ps[q]?.name ?? '';
function story(e) {
  const w = nm(e.p), to = e.q === ME ? L('youObj') : nm(e.q);
  switch (e.t) { case 'look': return e.q === e.p ? L('eLookOwn', w, e.p === ME) : e.q === ME ? L('eLookYou', w) : L('eLook', w, to); case 'bswap': return L('eBswap', w, to); case 'snap': return e.q == null || e.q === e.p ? L('eSnap', w, RN[rank(e.c || 0) - 1]) : L('eSnapO', w, to, RN[rank(e.c || 0) - 1]); case 'give': return L('eGive', w, to); case 'reveal': return ''; }
  const k = 'e' + String(e.t).charAt(0).toUpperCase() + String(e.t).slice(1); return TX.en[k] ? L(k, w) : '';
}

/* ---------- animation ----------
   Every flight is sampled from one smooth curve (position, height, bank, flip and shadow together), so there is
   no kink halfway, and it lands at exactly the size and angle of the card it turns into. Views wait in a queue
   until the current move has finished, so moves never pile on top of each other. */
const rotOf = c => c < 0 ? 0 : (c * 37 % 13) - 6;
const geo = e => { const r = e?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: e.offsetWidth } : null; };
const still = () => RM.matches || document.hidden;
function heldGeo(q) { const e = heldEl(q); if (!e) return null; if (q === ME) return geo(e); const r = e.parentNode.getBoundingClientRect(); return { x: r.right - 13, y: r.top + 50, w: 34 }; }
function snapRects() { const m = {}; document.querySelectorAll('.slot').forEach(e => m[e.dataset.k] = geo(e)); m.deck = geo($('deck')); m.disc = geo($('disc')); V.ps.forEach((_, q) => m['h' + q] = heldGeo(q)); if (drag) m[drag.k] = dragGeo(); return m; }
const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 3), inn = t => t * t * t, sm = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
function hold(d) { if (d) { d._h = (d._h || 0) + 1; d.style.visibility = 'hidden'; } }
function free(d) { if (d && --d._h < 1) d.style.visibility = ''; }
function ghost(w, c) { const e = mk(c, false), s = document.createElement('span'); s.className = 'sh'; e.prepend(s); e.style.setProperty('--w', w + 'px'); $('fly').append(e); return e; }
function fly(a, b, o = {}) {
  if (!a || !b || still()) { o.land?.(); return; }
  const w = Math.max(a.w, b.w), h = w * 1.4, e = ghost(w, o.c), d = o.dur || 560, N = 28, dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy), lift = o.lift ?? Math.min(80, 22 + dist * .16), ease = o.ease || io;
  const f0 = o.flip?.[0] || 0, f1 = o.flip?.[1] || 0, r0 = o.r0 || 0, r1 = o.r1 || 0, bank = Math.max(-9, Math.min(9, dx * .03)), bend = o.bend || 0, px = -dy / (dist || 1), py = dx / (dist || 1);
  const K = [], F = [], H = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = ease(t), z = Math.sin(Math.PI * u), sc = (a.w + (b.w - a.w) * u) / w * (1 + z * .13);
    K.push({ transform: `translate(${a.x + dx * u + px * bend * z - w / 2}px,${a.y + dy * u + py * bend * z - z * lift - h / 2}px) rotate(${r0 + (r1 - r0) * u + bank * z}deg) scale(${sc})` });
    F.push({ transform: `rotateY(${(f0 + (f1 - f0) * sm(.12, .82, u)) * 180}deg)` });
    H.push({ transform: `translate(${z * lift * .22}px,${3 + z * lift * .75}px) scale(${1 - z * .06})`, opacity: .34 - z * .16 });
  }
  const T = { duration: d, delay: o.delay || 0, fill: 'both' }; hold(o.dest);
  const an = e.animate(K, T); e.querySelector('.in').animate(F, T); e.firstChild.animate(H, T);
  let done = 0; const end = () => { if (done++) return; e.remove(); free(o.dest); if (o.dest && !o.quiet) (o.dest.classList.contains('card') ? o.dest : o.dest.firstElementChild)?.animate([{ scale: 1.035 }, { scale: .985, offset: .45 }, { scale: 1 }], { duration: 190, easing: 'ease-out' }); o.land?.(); };
  an.onfinish = end; setTimeout(end, d + (o.delay || 0) + 500);
}
function ring(p, col = '#ffd35c') { if (still() || !p) return; const s = document.createElement('span'); s.className = 'rg'; s.style.borderColor = col; $('fly').append(s); const k = p.w / 100; s.animate([{ transform: `translate(${p.x}px,${p.y}px) scale(${k * .7})`, opacity: .9 }, { transform: `translate(${p.x}px,${p.y}px) scale(${k * 2.7})`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => s.remove(); }
function bits(list) { for (const [k, col, t] of list) { const s = document.createElement('s'); s.style.background = col; $('fly').append(s); s.animate(k, t).onfinish = () => s.remove(); } }
function burst(p, n = 18, cols = ['#ffd35c', '#fff', '#ff6d55']) {
  if (still() || !p) return; ring(p);
  bits(Array.from({ length: n }, (_, i) => { const a = i / n * 6.28 + Math.random() * .4, d = p.w * (.8 + Math.random() * .9); return [[{ transform: `translate(${p.x}px,${p.y}px) scale(1)` }, { transform: `translate(${p.x + Math.cos(a) * d}px,${p.y + Math.sin(a) * d}px) rotate(${a * 160}deg) scale(0)` }], cols[i % cols.length], { duration: 560 + Math.random() * 260, easing: 'cubic-bezier(.1,.8,.3,1)' }]; }));
}
function confetti() {
  if (still()) return; const W = innerWidth, H = innerHeight, c = ['#e8412a', '#ffd9b8', '#fff', '#5fae8f', '#ffd35c'];
  for (const side of [0, 1]) bits(Array.from({ length: 46 }, (_, i) => { const x = side * W, vx = (side ? -1 : 1) * (W * .12 + Math.random() * W * .62), vy = H * (.55 + Math.random() * .5), sp = Math.random() * 1200 - 600, K = [];
    for (let j = 0; j <= 20; j++) { const t = j / 20, q = 1 - Math.pow(1 - t, 2.2); K.push({ transform: `translate(${x + vx * q + Math.sin(t * 9 + i) * 14}px,${H * .75 - vy * Math.sin(Math.min(1, t * 1.6) * 1.5708) + H * 1.15 * t * t}px) rotate(${sp * t}deg) rotateX(${sp * 1.7 * t}deg)` }); }
    return [K, c[i % 5], { duration: 2200 + Math.random() * 1100, delay: Math.random() * 220, fill: 'backwards' }]; }));
}
function boom(h, sub) {
  const d = document.createElement('div'); d.innerHTML = `${esc(h)}<small>${esc(sub)}</small>`; $('boom').replaceChildren(d); if (still()) return void setTimeout(() => d.remove(), 1600);
  const r = 'rotate(-4deg)'; d.animate([{ transform: `${r} scaleY(0)`, easing: 'cubic-bezier(.2,1.4,.4,1)' }, { transform: `${r} scaleY(1)`, offset: .13, easing: 'linear' }, { transform: `${r} scaleY(1)`, offset: .86, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: `${r} scaleY(0)` }], { duration: 2300 }).onfinish = () => d.remove();
  shake($('game'), 5);
}
const shake = (e, a = 8) => { if (still() || !e) return; e.animate(Array.from({ length: 13 }, (_, i) => ({ translate: `${Math.sin(i * 1.57) * a * Math.pow(1 - i / 12, 1.5)}px 0` })), { duration: 420 }); };
function part() {          // the mist parts to show the table
  if (still()) return; $('mist').innerHTML = '<i style="left:-45%;top:0"></i><i style="right:-45%;top:8%"></i><i style="left:-10%;top:-40%"></i><i style="left:0;bottom:-45%"></i>';
  [[-85, 0], [85, 0], [0, -85], [0, 85]].forEach(([x, y], i) => { $('mist').children[i].animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x}%,${y}%) scale(1.15)`, opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.45,0,.4,1)', fill: 'forwards' }); });
  setTimeout(() => $('mist').replaceChildren(), 1050);
}
function riffle(at, delay) {
  const p = geo($('deck')); if (!p) return; const cards = [...$('deck').querySelectorAll('.card')]; cards.forEach(hold);
  const n = 14; for (let i = 0; i < n; i++) {
    const e = ghost(p.w), side = i % 2 ? 1 : -1, y = -i * .5, X = p.x - p.w / 2, Y = p.y - p.w * .7, P = (x, dy, r) => ({ transform: `translate(${X + x}px,${Y + y + dy}px) rotate(${r}deg)`, easing: 'cubic-bezier(.45,0,.3,1)' }), s = i / n * .12, A = P(0, 0, 0), B = P(side * p.w * .62, 0, side * 7);
    e.firstChild.style.opacity = i ? 0 : .3;
    e.animate([{ ...A, offset: 0 }, { ...B, offset: .2 }, { ...B, offset: .26 + s }, { ...A, offset: .44 + s * .6 }, { ...A, offset: .5 + s * .1 }, { ...P(side * -p.w * .62, 0, side * -7), offset: .7 }, { ...P(side * -p.w * .62, 0, side * -7), offset: .76 + s }, { ...A, offset: 1 }], { duration: at, delay, fill: 'both' }).onfinish = () => e.remove(); setTimeout(() => e.remove(), at + delay + 400);
  }
  for (const q of [.3, .8]) for (let k = 0; k < 7; k++) S.tick((delay + at * q + k * 28) / 1000);
  setTimeout(() => cards.forEach(free), delay + at);
}
/* Plays one event. Returns how long the table is busy with it, in ms. */
function play(e, R, oldSec, oldV) {
  const S_ = k => slotEl(...k.split(':')), G_ = k => geo(S_(k)) || R[k], mine = e.p === ME, ds = $('disc'), at = (['snap', 'miss'].includes(e.t) ? e.q ?? e.p : e.p) + ':' + e.s, isTop = top_() === e.c, cs = ds.querySelectorAll('.card'), dT = isTop ? cs[cs.length - 1] : null;
  const toDisc = (from, o) => fly(from, geo(ds), { c: e.c, dest: dT, r1: rotOf(e.c), ...o });
  switch (e.t) {
    case 'deal': {
      let t0 = 0; const dk = geo($('deck')), n = V.ps.length, cells = V.o.cards, gap = Math.min(85, 2300 / (n * cells));
      if (oldV?.phase === 'reveal') { let i = 0; oldV.ps.forEach((p, q) => p.h.forEach((c, s) => { if (c != null) fly(R[q + ':' + s], dk, { c, flip: [1, 0], delay: i++ * 14, dur: 460, lift: 20 }); })); S.flip(.05); S.flip(.2); t0 = 480 + i * 14; }
      else t0 = 450;
      if (still()) return 0; riffle(1150, t0); t0 += 1200;
      V.ps.forEach((p, q) => p.h.forEach((x, s) => { const k = q + ':' + s, dl = t0 + (s * n + q) * gap; fly(dk, G_(k), { dest: S_(k), delay: dl, dur: 440, ease: out, lift: 26, r0: 0 }); S.flip(dl / 1000 + .05); }));
      const end = t0 + cells * n * gap + 300; fly(dk, geo(ds), { c: top_(), dest: cs[cs.length - 1], flip: [0, 1], r1: rotOf(top_()), delay: end, dur: 520 }); S.flip(end / 1000 + .1); return end + 540;
    }
    case 'draw': S.flip(); fly(R.deck, heldGeo(e.p), mine ? { c: SEC?.held, flip: [0, okc(SEC?.held) ? 1 : 0], dest: $('held'), dur: 520, lift: 36 } : { dest: heldEl(e.p), dur: 520 }); return 480;
    case 'swap': S.flip(); S.flip(.22); toDisc(R[at], { flip: [0, okc(e.c) ? 1 : 0], dur: 600, lift: 60 }); fly(R['h' + e.p], G_(at), { c: mine ? oldSec?.held : null, flip: [mine && okc(oldSec?.held) ? 1 : 0, 0], dest: S_(at), delay: 170, dur: 560 }); return 740;
    case 'toss': S.flip(); toDisc(R['h' + e.p], { flip: [mine ? 1 : 0, 1], dur: 500 }); return 520;
    case 'look': S.flip(); return 380;
    case 'bswap': { const b = e.q + ':' + e.r; S.flip(); S.flip(.25); fly(R[at], G_(b), { dest: S_(b), dur: 900, bend: 60, lift: 30 }); const sc = mine ? oldSec?.c?.[b] : null; fly(R[b], G_(at), { c: sc, flip: [okc(sc) ? 1 : 0, 0], dest: S_(at), dur: 900, bend: 60, lift: 30 }); setTimeout(() => { ring(G_(at)); ring(G_(b)); }, 900); return 1000; }
    case 'snap': S.snap(); toDisc(R[at], { flip: [0, 1], dur: 400, ease: inn, lift: 50, quiet: 1, land: () => { burst(geo(ds)); shake($('game'), 7); } }); { const lost = Array.isArray(e.l) && e.l.find(x => x[0] === ME); if (lost && lost[1] < 6e4) toast(L('snapLost', nm(e.p), lost[1])); } pop(e.p, L(e.d ? 'dbl' : 'snap') + (e.ms > 0 ? ` ${fms(e.ms)}` : '')); return 700;
    case 'give': { const b = e.q + ':' + e.r; S.flip(.1); fly(R[at], G_(b), { dest: S_(b), dur: 720, bend: 40, lift: 40, land: () => ring(G_(b)) }); return 800; }
    case 'miss': S.bad(); if (mine && R[at] && Math.hypot(R[at].x - G_(at).x, R[at].y - G_(at).y) > 20) fly(R[at], G_(at), { dest: S_(at), dur: 380, lift: 10, ease: out, land: () => shake(S_(at), 7) }); else shake(S_(at), 7); if (e.z >= 0) { const z = e.p + ':' + e.z; fly(R.deck, G_(z), { dest: S_(z), delay: 380 }); } pop(e.p, L('oops')); return 950;
    case 'call': S.call(); boom('Kobul!', mine ? L('boomMe') : L('boomO', V.ps[e.p].name)); return 1700;
    case 'reveal': V.ps.forEach((p, q) => { p.h.forEach((x, s) => x != null && S.flip(q * .28 + s * Math.min(.09, .5 / p.h.length) + .5)); setTimeout(() => total(q), 1050 + q * 280); }); return 600;
  }
  return 0;
}
function total(q) {
  const el = seatEl(q); if (V?.phase !== 'reveal' || !el || el.querySelector('.sum')) return; const d = document.createElement('div'), n = +V.res.tot[q]; d.className = 'sum' + (n === V.res.low && (q !== V.caller || V.res.won) ? ' low' : ''); d.textContent = n; el.append(d); tone(500 + q * 70, 0, .1);
  if (!still()) d.animate([{ scale: 0 }, { scale: 1.18, offset: .6 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
}
function count(e, a, b) { if (still() || a === b) { e.textContent = b; return; } const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / 700); e.textContent = Math.round(a + (b - a) * out(k)); if (k < 1 && e.isConnected) requestAnimationFrame(f); }; e.textContent = a; requestAnimationFrame(f); }
/* cards that stay in a hand glide when the hand makes room for another */
function glide(R, oldV) { if (still()) return; V.ps.forEach((p, q) => { if (oldV.ps[q]?.h.length === p.h.length) return; p.h.forEach((x, s) => { const k = q + ':' + s, e = slotEl(q, s), a = R[k], b = geo(e); if (a && b) e.animate([{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px) scale(${a.w / b.w})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1,.4,1)' }); }); }); }
function pop(q, s, chat) { const el = seatEl(q); if (!el) return; el.querySelector('.pop')?.remove(); const b = document.createElement('div'); b.className = 'pop' + (chat ? ' say' : ''); b.textContent = s; el.append(b); setTimeout(() => b.remove(), chat ? 5000 : 2400); }

/* ---------- dragging ----------
   Your own card onto the discard pile = snap. The card you just drew: onto your hand = swap, onto the pile = discard. */
let drag = null, topAt = 0, dragEnd = 0;
const dragGeo = () => ({ x: drag.x, y: drag.y, w: drag.w });
const near = (e, x, y, m) => { const r = e.getBoundingClientRect(); return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
function dragStart(d, x, y) {
  const g = geo(d.el), c = d.held ? SEC?.held : null; if (!g) return; const e = ghost(g.w, c); if (okc(c)) e.classList.add('up');
  drag = { ...d, g: e, w: g.w, x: g.x, y: g.y, ox: g.x - d.x0, oy: g.y - d.y0, tx: x, ty: y, tilt: 0, z: 0, t0: Date.now(), hid: d.held ? d.el.firstElementChild : d.el };
  hold(drag.hid); $('game').classList.add('dragging'); S.flip(); requestAnimationFrame(dragStep);
}
function dragStep() {
  const d = drag; if (!d) return; const k = RM.matches ? 1 : .38, nx = d.tx + d.ox, ny = d.ty + d.oy, vx = nx - d.x;
  d.x += vx * k; d.y += (ny - d.y) * k; d.tilt += (Math.max(-14, Math.min(14, vx * .5)) - d.tilt) * .25; d.z += ((d.wait ? .3 : 1) - d.z) * .25;
  d.g.style.transform = `translate(${d.x - d.w / 2}px,${d.y - d.w * .7}px) rotate(${d.tilt}deg) scale(${1 + d.z * .1})`;
  d.g.firstChild.style.cssText = `transform:translate(${d.z * 7}px,${3 + d.z * 18}px);opacity:.26`;
  $('disc').classList.toggle('drop', !d.wait && near($('disc'), d.tx, d.ty, 34)); requestAnimationFrame(dragStep);
}
function dragOff() { const d = drag; if (!d) return; drag = null; dragEnd = Date.now(); clearTimeout(d.tm); d.g.remove(); free(d.hid); $('disc').classList.remove('drop'); $('game').classList.remove('dragging'); }
function dragBack() { if (!drag) return; const p = dragGeo(), d = drag; dragOff(); if (d.hid.isConnected) fly(p, geo(d.el), { c: d.held ? SEC?.held : null, flip: d.held ? [1, 1] : [0, 0], dest: d.hid, dur: 300, lift: 8, ease: out }); }
function dragDrop() {
  const d = drag, onDisc = near($('disc'), d.tx, d.ty, 34); let a = null;
  if (d.held) { if (onDisc) a = { t: 'toss' }; else { const el = [...document.querySelectorAll('#mine .slot')].find(e => e.firstChild && near(e, d.tx, d.ty, 4)); if (el) a = { t: 'swap', s: +el.dataset.k.split(':')[1] }; } }
  else if (onDisc) { if (!canSnap()) toast(L('snapNo')); else if (topAt < d.t0 || Date.now() - topAt > 500) a = { t: 'snap', q: d.q, s: d.s, c: top_(), ms: snapMs() }; }   // the pile changed under your hand: no penalty
  if (!a) return dragBack();
  if (onDisc) { const p = geo($('disc')); d.tx = p.x - d.ox; d.ty = p.y - d.oy; } d.wait = true; d.tm = setTimeout(dragBack, 2500); send(a);
}
/* called as a new view arrives, before anything is redrawn */
function dragView(v, fresh) {
  if (!drag) return; const mine = fresh.some(e => e.p === ME && ['snap', 'miss', 'swap', 'toss'].includes(e.t)), moved = fresh.some(e => e.t === 'bswap' && [e.p + ':' + e.s, e.q + ':' + e.r].includes(drag.k));
  if (mine) dragOff(); else if (moved || !['draw', 'drawn', 'power', 'look'].includes(v.phase) || (drag.held && v.phase !== 'drawn') || (drag.wait && !drag.held && (!v.snap || (v.sn != null && v.sn !== ME)))) dragBack();
}
{
  let d = null; const game = $('game');
  game.addEventListener('pointerdown', e => {
    d = null; if (drag || e.button || !V || ME < 0 || !['draw', 'drawn', 'power', 'look'].includes(V.phase)) return;
    const s = e.target.closest('.slot'), h = e.target.closest('#held');
    if (s?.firstChild && !s.querySelector('.bd')) { const [q, n] = s.dataset.k.split(':').map(Number); if (!V.give && (q === ME || (canSnap() && V.o.other !== false))) d = { el: s, k: s.dataset.k, q, s: n }; } else if (h && V.phase === 'drawn' && V.turn === ME) d = { el: h, k: 'h' + ME, held: true };
    if (d) { d.id = e.pointerId; d.x0 = e.clientX; d.y0 = e.clientY; try { d.el.setPointerCapture(d.id); } catch {} }
  });
  game.addEventListener('pointermove', e => { if (drag && !drag.wait && e.pointerId === drag.id) { drag.tx = e.clientX; drag.ty = e.clientY; } else if (d && !drag && e.pointerId === d.id && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 7) { const q = d; d = null; if (V && q.el.isConnected) dragStart(q, e.clientX, e.clientY); } });
  const up = e => { d = null; if (drag && !drag.wait && e.pointerId === drag.id) { dragEnd = Date.now(); e.type === 'pointerup' ? (drag.tx = e.clientX, drag.ty = e.clientY, dragDrop()) : dragBack(); } };
  game.addEventListener('pointerup', up); game.addEventListener('pointercancel', up);
  game.addEventListener('click', e => { if (Date.now() - dragEnd < 250) { e.stopPropagation(); e.preventDefault(); } }, true);
}

/* views wait here until the table has finished moving */
let line = [], freeAt = 0, lineT = 0;
function show_(v, sec, g) { line.push([v, sec, g]); step(); }
function step() {
  clearTimeout(lineT); if (!line.length) return; const w = freeAt - performance.now();
  if (w > 4 && !document.hidden && line[0][0].phase !== 'lobby') { lineT = setTimeout(step, w); return; }
  const [v, sec, g] = line.shift(), ms = apply(v, sec, g) || 0; freeAt = performance.now() + (line.length > 3 ? ms * .4 : ms); step();
}

/* ---------- taking in a new view ---------- */
function apply(v, sec, g) {      // g: moves of ours that were already played, so they are not played twice
  if (g) lastEv = g.base;
  const prev = V, old = SEC, wasGame = mode === 'game'; ME = v.ps.findIndex(p => p.id === CID);
  if (v.phase === 'lobby') { V = v; SEC = null; lastEv = v.n; busy = 0; if (mode !== 'wait') show('wait'); return drawWait(); }
  const inGame = wasGame && prev && prev.phase !== 'lobby', R = inGame ? snapRects() : null, skip = g ? [...g.skip] : [], fresh = lastEv == null ? [] : v.ev.filter(e => { if (e.n <= lastEv) return false; const i = e.p === ME ? skip.indexOf(e.t) : -1; if (i >= 0) skip.splice(i, 1); return i < 0; });
  dragView(v, fresh); if (prev?.disc && prev.disc[prev.disc.length - 1] !== v.disc[v.disc.length - 1]) topAt = Date.now();
  V = v; SEC = sec; lastEv = v.n; if (!wasGame) { show('game'); part(); }
  busy = 0;
  if (v.phase !== 'reveal') { $('res').hidden = true; clearTimeout(resTimer); pipStop(); }
  if (prev && prev.round !== v.round) $('opp').replaceChildren();   // fresh cards each round
  seats(); refresh(); if (inGame && prev.round === v.round) glide(R, prev);
  if (!prev || prev.stamp !== v.stamp || !wasGame) {
    document.querySelectorAll('.ring').forEach(t => t.classList.remove('go'));
    const t = seatEl(v.turn)?.querySelector('.ring'); if (t && v.o.time && ['draw', 'drawn', 'power'].includes(v.phase)) { void t.getBoundingClientRect(); t.lastChild.style.animationDuration = v.o.time + 's'; t.classList.add('go'); }
    if (v.phase === 'draw' && v.turn === ME) setTimeout(S.turn, fresh.length ? 650 : 50);
    if (v.phase === 'reveal') { record(v); shownAt = Date.now(); clearTimeout(resTimer); resTimer = setTimeout(results, wasGame ? 2300 + v.ps.length * 300 : 0); }
  } else if (v.phase === 'reveal' && !$('res').hidden) results();
  const R2 = R || snapRects(); let ms = 0; for (const e of fresh) ms = Math.max(ms, play(e, R2, old, inGame ? prev : null)); if (!wasGame && v.phase === 'reveal') v.ps.forEach((_, q) => total(q));
  if (fresh.length) $('last').textContent = fresh.map(story).filter(Boolean).slice(-2).join('. '); else if (!wasGame) $('last').textContent = '';
  return ms;
}
const AW = { fast: fms, king: n => n + '×', call: n => L('ptsv', n), oops: n => L('off', n), thief: n => n, butter: n => n, snaps: n => n, slow: n => (n / 1000).toFixed(1) + ' s', quick: n => (n / 1000).toFixed(1) + ' s', low: n => L('ptsv', n) };
/* a few plain sentences on how the match went, from the real numbers; who(i) gives the name to use */
function analysis(who) {
  const r = V.res, num = x => Number.isFinite(x) ? x : 0, rs = V.ps.map((_, i) => Array.isArray(r.rs?.[i]) ? r.rs[i].map(num) : []), st = Array.isArray(r.st) ? r.st : [], out = [], w = r.win?.[0], n = Math.max(0, ...rs.map(x => x.length)); if (w == null || !V.ps[w] || !n) return out;
  const cum = rs.map(x => x.reduce((a, v) => [...a, (a[a.length - 1] || 0) + v], [])), full = cum.every(x => x.length === n), at = (i, k) => cum[i][k], sc = V.ps.map(p => p.score).sort((a, b) => a - b), gap = sc[1] - sc[0];
  if (n > 1 && full) {
    let took = 0; for (let k = 0; k < n; k++) if (cum.some((c, i) => i !== w && c[k] < at(w, k))) took = k + 1; let back = -1; for (let k = 0; k < n - 1; k++) if (cum.every((c, i) => i === w || c[k] < at(w, k))) back = k;
    out.push(!took ? L('anLed', who(w), n) : back >= 0 ? L('anBack', who(w), back + 1, n) : L('anTook', who(w), took + 1));
  }
  out.push(r.win.length > 1 ? L('anTie') : gap <= 5 ? L('anClose', gap) : L('anClear', who(w), gap));
  if (n > 1) { let b = null; rs.forEach((x, i) => x.forEach((v, k) => { if (i !== w && (!b || v > b.v)) b = { i, k, v }; })); if (b && b.v >= 20) out.push(L('anRound', who(b.i), rs[b.i].length === n ? b.k + 1 : 0, b.v)); }
  const bad = st.map((s, i) => ({ i, m: num(s?.ca) - num(s?.cw) })).sort((a, b) => b.m - a.m)[0]; if (bad?.m > 0) out.push(L('anCalls', who(bad.i), bad.m, bad.m * 10)); else { const ok = st.findIndex(s => num(s?.ca) > 1 && s.ca === s.cw); if (ok >= 0) out.push(L('anPerfect', who(ok), st[ok].ca)); }
  const sp = st.map((s, i) => ({ i, a: num(s?.avg) })).filter(x => x.a > 0).sort((a, b) => a.a - b.a); if (sp.length > 1) out.push(L('anSpeed', who(sp[0].i), fms(sp[0].a), who(sp[sp.length - 1].i), fms(sp[sp.length - 1].a))); else if (sp.length) out.push(L('anSpeed1', who(sp[0].i), fms(sp[0].a)));
  return out.slice(0, 5);
}
const analysisHTML = () => { const a = analysis(nm).map(x => x.replace(/(?<=[a-z0-9,:] )(You|Kamu)\b/g, y => y.toLowerCase())); return a.length ? `<h3>${esc(L('analysis'))}</h3><ul class="ana">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };

/* the picture of the match; it is made first and shared with a second tap, because phones only allow sharing right after a tap */
let picFile = null, picUrl = '', dl = null;
async function openPicture() {
  if (!V?.res?.over) return; const v = V, r = v.res, own = i => v.ps[i].name; picFile = null; $('picimg').removeAttribute('src'); $('picimg').alt = ''; $('picmsg').textContent = L('picmake'); $('picmsg').hidden = false; $('bPicS').disabled = $('bPicD').disabled = true; if (!$('picD').open) $('picD').showModal(); $('picD').scrollTop = 0;
  try {
    const rs = getComputedStyle(document.documentElement), aw = (Array.isArray(r.aw) ? r.aw : []).filter(a => a && AW[a.k] && v.ps[a.p] && Number.isFinite(a.v)), nR = Math.max(1, ...(r.rs || []).map(x => x?.length || 0));
    const cv = await makePicture({ look: document.documentElement.dataset.look, head: rs.getPropertyValue('--head').trim() || 'sans-serif', body: getComputedStyle(document.body).fontFamily, title: L('winO', r.win.map(own).join(L('and')), r.win.length > 1), sub: `${v.o.daily ? L('daily') + ', ' : ''}${dayName(dayKey())} · ${L('nrounds', nR)}`, star: av(v.ps[r.win[0]].av), faceSvg: k => av({ 11: 4, 12: 3, 13: 1 }[k]),
      players: v.ps.map((p, i) => ({ i, name: p.name, svg: av(p.av), hand: p.h.map(c => okc(c) ? c : null), score: p.score, note: L('lastround', r.tot[i]), tag: v.caller === i ? L('pCalled') : '', rs: Array.isArray(r.rs?.[i]) ? r.rs[i].filter(Number.isFinite) : [], win: r.win.includes(i) })).sort((a, b) => a.score - b.score || b.win - a.win), pts: x => L('pts', x),
      tag: L('pTag'), why: L('pWhy', Math.min(...v.ps.map(p => p.score))), tHow: L('pHow'), how: [L('pH1', v.ps[0].h.length > 0 ? v.o.cards : 4), L('pH2'), ...(v.o.snap ? [L('pH3')] : []), L('pH4'), v.o.rounds ? L('pH5r', v.o.rounds) : v.o.target ? L('pH5t', v.o.target) : L('pH5o')], tWorth: L('pWorth'), worth: [[0, '1'], [6, '7'], [10, '11'], [11, '12'], [12, '13'], [25, '−1']], tPlay: L('pPlay'), play: L('pFree'),
      tAnalysis: L('analysis'), lines: analysis(own).slice(0, 4), tChart: L('chart'), tAwards: L('awards'), awards: aw.slice(0, 4).map(a => ({ svg: av(v.ps[a.p].av), title: L('a_' + a.k), info: L('i_' + a.k), value: AW[a.k](a.v), name: own(a.p) })), site: SITE.replace('https://', '').replace(/\/$/, '') });
    const blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png')); picFile = new File([blob], 'kobul-match.png', { type: 'image/png' }); if (picUrl) URL.revokeObjectURL(picUrl); picUrl = URL.createObjectURL(blob);
    $('picimg').src = picUrl; $('picimg').alt = [L('winO', r.win.map(own).join(L('and')), r.win.length > 1), ...analysis(own)].join('. '); const can = !!navigator.canShare?.({ files: [picFile] }); $('bPicS').hidden = !can; $('bPicD').hidden = !window.KOBUL_SITE && !dl; $('bPicS').disabled = $('bPicD').disabled = false; $('picmsg').textContent = can || !$('bPicD').hidden ? '' : L('pichold'); $('picmsg').hidden = !$('picmsg').textContent;
  } catch (e) { console.warn('picture', e); $('picmsg').hidden = false; $('picmsg').textContent = L('picfail'); }
}
$('bPicS').onclick = () => { if (picFile) navigator.share({ files: [picFile], title: 'Kobul', text: L('pictext') + ' ' + SITE }).catch(e => { if (e?.name !== 'AbortError') toast(L('picfail2')); }); };
$('bPicD').onclick = () => { if (!picFile) return; if (dl) { dl.save({ filename: picFile.name, data: picFile }).then(() => toast(L('picsaved')), () => {}); return; } const a = document.createElement('a'); a.href = picUrl; a.download = picFile.name; document.body.append(a); a.click(); a.remove(); toast(L('picsaved')); };
$('bPicX').onclick = () => $('picD').close();

function awardsHTML(anim) {
  const r = V.res, st = Array.isArray(r.st) ? r.st : [], aw = (Array.isArray(r.aw) ? r.aw : []).filter(a => a && AW[a.k] && V.ps[a.p] && Number.isFinite(a.v)); if (!st.length) return '';
  const n = x => Number.isFinite(x) ? x : 0, ms = x => n(x) ? fms(n(x)) : '–', rows = [['tSnaps', s => n(s.sn)], ['tBest', s => ms(s.best)], ['tAvg', s => ms(s.avg)], ['tOther', s => n(s.so)], ['tMiss', s => n(s.mi)], ['tCalls', s => n(s.ca) ? L('of', n(s.cw), n(s.ca)) : '–'], ['tTurn', s => n(s.turn) ? (n(s.turn) / 1000).toFixed(1) + ' s' : '–'], ['tPts', s => n(s.pts)], ['tLow', s => n(s.lo)]];
  return `${analysisHTML()}<h3>${esc(L('awards'))}</h3><div class="aws">${aw.map((a, i) => `<div style="${anim ? `animation-delay:${.7 + i * .12}s` : 'animation:none'}">${av(V.ps[a.p].av)}<span><small>${esc(L('a_' + a.k))}</small><b>${esc(AW[a.k](a.v))}</b><small>${esc(nm(a.p))}</small></span></div>`).join('')}</div>
<h3>${esc(L('mstats'))}</h3><div class="sts"><table><thead><tr><th></th>${V.ps.map((p, i) => `<th scope="col">${av(p.av)}${esc(nm(i))}</th>`).join('')}</tr></thead><tbody>${rows.map(([k, f]) => `<tr><th scope="row">${esc(L(k))}</th>${V.ps.map((_, i) => `<td>${esc(st[i] ? f(st[i]) : '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const humans = () => V.ps.map((p, i) => i).filter(i => !V.ps[i].bot && !V.ps[i].gone);
const againHTML = () => humans().length < 2 ? '' : `<div class="again"><b>${esc(L('whosin'))}</b>${humans().map(i => `<span class="${V.ps[i].ag ? 'yes' : ''}">${av(V.ps[i].av)}<small>${esc(nm(i))}</small></span>`).join('')}</div>`;
function overBtns(host) {
  const pic = `<button class="btn alt" id="bPic">${L('sharepic')}</button>`;
  if (V.o.daily) return `<button class="btn" id="bShare">${L('sharebtn')}</button>${pic}<button class="btn alt" id="bHome">${L('home')}</button>`;
  const mine = V.ps[ME]?.ag, all = humans().every(i => V.ps[i].ag);
  return (ME < 0 ? '' : !mine ? `<button class="btn" id="bAgain">${L('again')}</button>` : host && !all ? `<button class="btn" id="bNext">${L('startnow')}</button>` : `<p>${L(all ? 'dealing' : 'waitagain')}</p>`) + pic + (host ? `<button class="btn alt" id="bSet">${L('settings')}</button>` : '');
}
function toSettings() { if (!G) return cmd('settings'); G.ps.filter(p => p.gone && !p.bot).forEach(p => G.remove(p.id)); G.ps.forEach(p => { p.score = 0; p.hand = []; p.again = false; }); G.round = 0; G.res = null; G.phase = 'lobby'; G.stamp++; changed(); announce(); }

/* ---------- recap: a small window at the side that acts out the best moments by itself ---------- */
let pipT = 0, pipI = 0, pipList = [];
const cn = c => val(c) < 0 ? L('redK') : RN[rank(c) - 1];
function pipText(m) {
  const w = nm(m.p), q = m.q == null || m.q < 0 ? '' : m.q === ME ? L('youObj') : nm(m.q), a = okc(m.a) ? cn(m.a) : '', b = okc(m.b) ? cn(m.b) : '';
  if (m.t === 'call') return m.q < 0 ? L('eCall', w) : L(V.res.won ? 'mWin' : m.a === m.b ? 'mTie' : 'mLose', w, +m.a, q, +m.b);
  return TX.en['m_' + m.t] ? L('m_' + m.t, w, q, a, b) : '';
}
function pipPlay() {
  pipStop(); pipList = (Array.isArray(V.res.mom) ? V.res.mom : []).filter(m => m && V.ps[m.p] && (m.q == null || m.q < 0 || V.ps[m.q])).slice(0, 8); if (!pipList.length) return;
  $('pipT').textContent = L(V.res.over ? 'recapM' : 'recapR'); $('pipbar').replaceChildren(...pipList.map(() => { const i = document.createElement('i'); i.append(document.createElement('b')); return i; }));
  $('pip').hidden = false; if (!RM.matches) $('pip').animate([{ opacity: 0, transform: 'translateX(40px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)' }); pipScene(0);
}
function pipStop() { clearTimeout(pipT); $('pip').hidden = true; $('pipst').replaceChildren(); }
const PIPMS = 2500;
function pipScene(i) {
  clearTimeout(pipT); pipI = i; const m = pipList[i], st = $('pipst'); if (!m || !V?.res) return;
  [...$('pipbar').children].forEach((e, j) => { e.className = j < i ? 'done' : j === i ? 'now' : ''; e.firstChild.style.animationDuration = PIPMS + 'ms'; });
  $('pipc').textContent = pipText(m); st.replaceChildren(); const W = st.clientWidth || 210, H = 86, X = { p: 30, q: W - 30, m: W / 2 };
  const face = (k, side) => { const e = document.createElement('div'); e.className = 'pa'; e.innerHTML = av(V.ps[k].av); e.style.left = X[side] - 20 + 'px'; st.append(e); return e; };
  const go = (c, from, to, dl, o = {}) => {            // one little card on an arc, turning over as it goes
    const e = mk(okc(c) ? c : null, false), N = 18, K = [], F = [], f0 = o.up0 ? 1 : 0, f1 = okc(c) && !o.down ? 1 : 0; e.style.setProperty('--w', '34px'); st.append(e);
    for (let j = 0; j <= N; j++) { const t = j / N, u = io(t), z = Math.sin(Math.PI * u); K.push({ transform: `translate(${X[from] + (X[to] - X[from]) * u - 17}px,${H / 2 - 24 + (o.dy || 0) - z * (o.arc ?? 16)}px) rotate(${(o.rot || 0) * u}deg)`, opacity: o.fade ? 1 - u * .75 : 1 }); F.push({ transform: `rotateY(${(f0 + (f1 - f0) * sm(.1, .6, u)) * 180}deg)` }); }
    const T = { duration: RM.matches ? 1 : o.dur || 720, delay: RM.matches ? 0 : dl, fill: 'both' }; e.animate(K, T); e.querySelector('.in').animate(F, T); if (!document.hidden && dl < 2000) S.tick(dl / 1000 + .1); return e;
  };
  const red = m.t.startsWith('k') ? 25 : null, bump = e => !RM.matches && e.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 420, delay: 1300 });
  if (m.t === 'call') { const a = face(m.p, 'm'); a.classList.add('big'); if (m.q >= 0) st.insertAdjacentHTML('beforeend', `<b class="pn ${V.res.won ? 'ok' : ''}" style="left:14px">${+m.a}</b><b class="pn" style="right:14px">${+m.b}</b>`); if (!RM.matches) a.animate(V.res.won ? [{ transform: 'none' }, { transform: 'translateY(-12px) rotate(6deg)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 520, iterations: 4 }); }
  else {
    const a = face(m.p, 'p'), b = m.q != null && m.q !== m.p ? face(m.q, 'q') : null;
    if (m.t === 'snapO') { go(m.a, 'q', 'm', 150, { rot: 8 }); if (okc(m.b)) go(m.b, 'p', 'q', 1150, { arc: 26 }); bump(a); }
    else if (m.t === 'snap') { go(m.a, 'p', 'm', 200, { rot: -6, dur: 520 }); bump(a); }
    else if (m.t === 'dbl') { go(m.a, 'p', 'm', 150, { rot: -9, dur: 480 }); go(m.a, 'p', 'm', 750, { rot: 10, dur: 480 }); bump(a); }
    else if (m.t === 'miss') { go(null, 'p', 'm', 100, { dur: 500 }); go(null, 'm', 'p', 800, { dur: 500 }); !RM.matches && a.animate([0, -6, 6, -6, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 420, delay: 1300 }); }
    else if (m.t === 'kGave') go(red, 'p', 'q', 250, { up0: 1, dur: 1100, arc: 24 });
    else if (m.t === 'kTook') { go(red, 'q', 'p', 250, { dur: 1100, arc: 24 }); bump(a); }
    else if (m.t === 'kToss') go(red, 'p', 'm', 250, { up0: 1, dur: 1100, rot: 40, fade: 1 });
    else if (m.t === 'swap') { go(m.a, 'p', 'q', 200, { dur: 1100, arc: 26, up0: 1 }); go(m.b, 'q', 'p', 200, { dur: 1100, arc: -20, up0: 1 }); }
  }
  pipT = setTimeout(() => { if (i + 1 < pipList.length) pipScene(i + 1); else { $('pipbar').lastChild.className = 'done'; $('pip').classList.add('end'); } }, PIPMS); $('pip').classList.remove('end');
}
$('pipX').onclick = e => { e.stopPropagation(); pipStop(); }; $('pipgo').onclick = () => { if (pipList.length) pipScene($('pip').classList.contains('end') ? 0 : (pipI + 1) % pipList.length); };

/* ---------- card backs you earn with wins ---------- */
const bk = (bg, s) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none"><rect width="100" height="140" fill="${bg}"/>${s}</svg>`)}")`;
const rep = (nx, ny, f) => Array.from({ length: nx * ny }, (_, i) => f(i % nx, Math.floor(i / nx))).join('');
const BACKS = [
  { k: 'kawung', n: ['Kawung', 'Kawung'], need: s => [wins(s), 1], t: 'nWins', b: bk('#5a2f16', rep(3, 4, (x, y) => `<g transform="translate(${17 + x * 33} ${18 + y * 35})" fill="#f2d7a2">${[45, 135, 225, 315].map(a => `<ellipse rx="5.500" ry="10" transform="rotate(${a}) translate(0 -11)"/>`).join('')}<circle r="2.500" fill="#d98b3a"/></g>`)) },
  { k: 'ombak', n: ['Waves', 'Ombak'], need: s => [wins(s), 3], t: 'nWins', b: bk('#0b4f8a', rep(1, 8, (x, y) => `<path d="M-10 ${8 + y * 19}q15 -17 30 0t30 0t30 0t30 0V${30 + y * 19}H-10Z" fill="${['#1674b8', '#3aa3dc', '#8fd3f0', '#e9f8fd'][y % 4]}"/>`)) },
  { k: 'malam', n: ['Night sky', 'Langit malam'], need: s => [wins(s), 5], t: 'nWins', b: bk('#141a3c', `<circle cx="66" cy="38" r="20" fill="#fff3c4"/><circle cx="57" cy="33" r="18" fill="#141a3c"/>` + [[18, 20, 2], [30, 58, 3], [80, 80, 2.5], [14, 98, 2], [52, 92, 2], [84, 118, 3], [36, 122, 2.5], [48, 14, 1.6], [90, 14, 2], [66, 66, 1.6]].map(([x, y, r]) => `<path d="M${x} ${y - r * 2.4}l${r * .7} ${r * 1.7} ${r * 1.7} ${r * .7}-${r * 1.7} ${r * .7}-${r * .7} ${r * 1.7}-${r * .7}-${r * 1.7}-${r * 1.7}-${r * .7} ${r * 1.7}-${r * .7}Z" fill="#fff"/>`).join('')) },
  { k: 'harimau', n: ['Tiger', 'Harimau'], need: s => [s.best, 3], t: 'nRun', b: bk('#f58a1f', rep(1, 6, (x, y) => `<path d="M0 ${8 + y * 24}Q30 ${2 + y * 24} 44 ${20 + y * 24}Q24 ${14 + y * 24} 0 ${20 + y * 24}ZM100 ${20 + y * 24}Q70 ${14 + y * 24} 56 ${32 + y * 24}Q76 ${26 + y * 24} 100 ${32 + y * 24}Z" fill="#2a160a"/>`)) },
  { k: 'daun', n: ['Leaves', 'Daun'], need: s => [s.good, 5], t: 'nCalls', b: bk('#0f5b3a', rep(3, 4, (x, y) => `<g transform="translate(${17 + x * 33} ${18 + y * 35}) rotate(${(x + y) % 2 ? 40 : -40})"><path d="M0 -17C12 -8 12 8 0 17C-12 8 -12 -8 0 -17Z" fill="${(x + y) % 2 ? '#7ccf7a' : '#c5e86c'}"/><path d="M0 -13V14" stroke="#0f5b3a" stroke-width="1.800"/></g>`)) },
  { k: 'pesta', n: ['Party', 'Pesta'], need: s => [s.on.w, 3], t: 'nOnline', b: bk('#fff', rep(5, 7, (x, y) => `<circle cx="${10 + x * 20}" cy="${10 + y * 20}" r="7.500" fill="${['#ff4f7b', '#ffb52e', '#28b8a4', '#4a6cff'][(x + y * 2) % 4]}"/>`)) },
  { k: 'naga', n: ['Scales', 'Sisik naga'], need: s => [wins(s), 10], t: 'nWins', b: bk('#0c5a5e', rep(6, 11, (x, y) => { const X = x * 20 + (y % 2 ? 0 : -10), Y = 145 - y * 14; return `<path d="M${X} ${Y - 14}h20v5a10 11 0 0 1 -20 0Z" fill="${['#12868a', '#19a7a0', '#5fd0b8'][(x + y) % 3]}" stroke="#0c4548" stroke-width="1.500"/>`; })) },
  { k: 'emas', n: ['Gold', 'Emas'], need: s => [wins(s), 25], t: 'nWins', b: bk('#a8690c', rep(16, 1, x => `<path d="M50 70L${50 + 120 * Math.cos(x * .3927)} ${70 + 120 * Math.sin(x * .3927)}L${50 + 120 * Math.cos(x * .3927 + .196)} ${70 + 120 * Math.sin(x * .3927 + .196)}Z" fill="#f2c14e"/>`) + `<circle cx="50" cy="70" r="24" fill="#fff0b8"/><path d="M34 80l-3-21 11 8 8-14 8 14 11-8-3 21Z" fill="#a8690c"/>`) },
  { k: 'kembang', n: ['Blossom', 'Kembang'], need: s => [s.on.p + s.bot.p, 10], t: 'nPlayed', b: bk('#f7b7c8', rep(3, 4, (x, y) => `<g transform="translate(${17 + x * 33 + (y % 2 ? 8 : -6)} ${18 + y * 35}) rotate(${x * 25 + y * 13})">${[0, 72, 144, 216, 288].map(a => `<circle r="6.500" cx="${8 * Math.cos(a * .01745)}" cy="${8 * Math.sin(a * .01745)}" fill="${(x + y) % 2 ? '#fff' : '#e2497a'}"/>`).join('')}<circle r="4" fill="#ffd34d"/></g>`)) },
  { k: 'petir', n: ['Lightning', 'Petir'], need: s => [s.fast && s.fast < 500 ? 1 : 0, 1], t: 'nFast', b: bk('#2b1a57', rep(3, 3, (x, y) => `<path transform="translate(${18 + x * 32} ${24 + y * 46}) rotate(${(x + y) % 2 ? 14 : -10}) scale(1.150)" d="M3-17-9 3h7l-4 14L10-4H2Z" fill="${(x + y) % 2 ? '#ffe04d' : '#8f6bff'}"/>`)) },
  { k: 'fajar', n: ['Sunrise', 'Fajar'], need: () => [daily().run || 0, 3], t: 'nDays', b: bk('#ff8a5c', [58, 46, 34, 22].map((r, i) => `<circle cx="50" cy="84" r="${r}" fill="${['#ffa56b', '#ffc27d', '#ffdf9b', '#fff4d0'][i]}"/>`).join('') + '<path d="M0 84H100V140H0Z" fill="#1f5f7a"/>' + rep(1, 5, (x, y) => `<path d="M${14 + y * 4} ${92 + y * 10}H${86 - y * 4}" stroke="${y % 2 ? '#ffc27d' : '#fff4d0'}" stroke-width="3" stroke-linecap="round"/>`)) },
  { k: 'kucing', n: ['Cats', 'Kucing'], need: s => [s.good, 15], t: 'nCalls', b: bk('#f4e3c8', rep(2, 3, (x, y) => `<g transform="translate(${27 + x * 46} ${28 + y * 43})"><path d="M-16 -4V-18L-7 -11H7L16 -18V-4C16 9 8 14 0 14S-16 9 -16 -4Z" fill="${['#33363d', '#e08a3c', '#9aa0a8'][(x + y * 2) % 3]}"/><circle cx="-6" cy="-1" r="2.600" fill="#fff"/><circle cx="6" cy="-1" r="2.600" fill="#fff"/><path d="M-2.500 5h5L0 7.500Z" fill="#ffb3b3"/></g>`)) },
  { k: 'parang', n: ['Parang', 'Parang'], need: s => [s.on.w, 10], t: 'nOnline', b: bk('#f1dcb0', rep(9, 1, x => `<g transform="translate(${-60 + x * 25} 0) skewX(-26)"><rect width="12" height="140" x="30" fill="#4a2a18"/>${Array.from({ length: 8 }, (_, j) => `<path d="M30 ${j * 20}q12 4 12 12q-12 4 -12 8Z" fill="#b9793a"/>`).join('')}</g>`)) },
  { k: 'api', n: ['Flames', 'Api'], need: s => [s.best, 5], t: 'nRun', b: bk('#2a0b0b', [['#c4201c', 0, 1], ['#f2591c', 16, .82], ['#ffb02e', 32, .62], ['#fff0a8', 50, .4]].map(([c, y, k]) => `<path transform="translate(50 ${140 + y * .2}) scale(${k} ${k * 1.05})" d="M-56 4C-60-40-34-44-38-84-20-74-18-56-20-46-8-66-14-100 4-128 6-100 26-88 24-54 30-62 32-70 30-80 50-60 60-34 56 4Z" fill="${c}"/>`).join('')) },
  { k: 'kristal', n: ['Crystal', 'Kristal'], need: s => [wins(s), 15], t: 'nWins', b: bk('#0d3b66', rep(4, 6, (x, y) => `<path d="M${x * 25} ${y * 24}h25l-12.500 24Z" fill="${['#3fa7d6', '#78cdee', '#c4ecfb'][(x + y) % 3]}"/><path d="M${x * 25 + 25} ${y * 24}l-12.500 24h25Z" fill="${['#1d6fa3', '#2b8bc2', '#5cb8e4'][(x * 2 + y) % 3]}"/>`)) },
  { k: 'galaksi', n: ['Galaxy', 'Galaksi'], need: s => [wins(s), 50], t: 'nWins', b: bk('#0b0820', [[46, 74, '#3b1f73'], [36, 58, '#6b2fa0'], [25, 40, '#c04fb6'], [14, 23, '#ff9fc6'], [6, 9, '#fff']].map(([a, b, c]) => `<ellipse cx="50" cy="70" rx="${a}" ry="${b * .42}" transform="rotate(-38 50 70)" fill="${c}"/>`).join('') + Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 37.7) % 100}" cy="${(i * 61.3) % 140}" r="${.5 + i % 3 * .45}" fill="#fff"/>`).join('')) }];
/* special looks, earned the same way; their keys are kept in the same list with t: in front */
const SPEC = [
  { k: 't:sakura', n: ['Sakura', 'Sakura'], need: s => [s.on.p + s.bot.p, 5], t: 'nPlayed', bg: 'linear-gradient(#ffc4d6,#ffe9ee)', pl: '#ffffff9e', c: 27 },
  { k: 't:arcade', n: ['Arcade', 'Arcade'], need: s => [s.fast && s.fast < 700 ? 1 : 0, 1], t: 'nFast7', bg: '#0a0a1f', pl: '#17174a', c: 45 },
  { k: 't:batik', n: ['Batik', 'Batik'], need: s => [wins(s), 7], t: 'nWins', bg: '#3a2114', pl: '#573219', c: 32 },
  { k: 't:cosmos', n: ['Cosmos', 'Kosmos'], need: () => [daily().run || 0, 5], t: 'nDays', bg: 'linear-gradient(#070b24,#355f96)', pl: '#ffffff17', c: 5 },
  { k: 't:royal', n: ['Royal', 'Kerajaan'], need: s => [wins(s), 20], t: 'nWins', bg: '#06301f', pl: '#0a4229', c: 25 }];
const UNL = [...BACKS, ...SPEC];
let gained = [];
const owned = () => new Set([].concat(store('k-backs', undefined, localStorage) || []));
function checkBacks(tell) { const s = stats(), o = owned(), nw = UNL.filter(b => { const [h, n] = b.need(s); return h >= n && !o.has(b.k); }); if (nw.length) { nw.forEach(b => o.add(b.k)); store('k-backs', [...o], localStorage); if (tell) gained = nw.map(b => b.k); } }
const bname = b => b.n[lang === 'id' ? 1 : 0];
const unlockHTML = () => gained.length && !tut ? `<div class="unl">${gained.slice(-3).map(k => { const b = UNL.find(x => x.k === k), th = !b.b; return `${th ? `<span class="pv" style="background:${b.bg}"></span>` : `<span class="mini" style='background-image:${b.b}'></span>`}<div><b>${esc(L(th ? 'unlockedT' : 'unlocked', bname(b)))}</b><button class="lnk" data-b="${k}">${esc(L('useit'))}</button></div>`; }).join('')}${gained.length > 3 ? `<small style="grid-column:1/-1">${esc(L('moreun', gained.length - 3))}</small>` : ''}</div>` : '';
function setBack(k) { const b = BACKS.find(x => x.k === k && owned().has(k)); store('k-back', b ? k : null, localStorage); b ? document.body.style.setProperty('--back', b.b) : document.body.style.removeProperty('--back'); drawBacks(); }
function drawBacks() {
  const o = owned(), cur = store('k-back', undefined, localStorage), s = stats(), all = [{ k: '', n: [TX.en.backTheme, TX.id.backTheme] }, ...BACKS];
  $('bkl').replaceChildren(...all.map(b => { const e = document.createElement('button'), has = !b.k || o.has(b.k), i = document.createElement('span'), t = document.createElement('small'); i.className = 'mini' + (b.k ? '' : ' th') + (has ? '' : ' lock'); if (b.b) i.style.backgroundImage = b.b;
    e.setAttribute('aria-pressed', has && (cur || '') === b.k); e.disabled = !has; if (!has) { const [h, n] = b.need(s); t.textContent = L(b.t, Math.max(0, h), n); i.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 11h12v9H6ZM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/></svg>'; } e.append(i, Object.assign(document.createElement('b'), { textContent: bname(b) })); if (!has) e.append(t); e.onclick = () => setBack(b.k); return e; }));
}
$('res').addEventListener('click', e => { const k = e.target.dataset?.b; if (k) { if (k.startsWith('t:')) { store('k-look', k.slice(2), localStorage); setLook(k.slice(2)); } else setBack(k); gained = gained.filter(x => x !== k); results(); toast(L(k.startsWith('t:') ? 'lookon' : 'backon')); } });

let shownAt = 0;
function tickDown() { const e = $('cd'); if (e) e.textContent = L('nextin', Math.max(0, Math.ceil((shownAt + NEXT_MS - Date.now()) / 1000))); }
setInterval(tickDown, 500);
function results() {
  if (V?.phase !== 'reveal') return; const r = V.res, first = $('res').hidden, keep = $('res').scrollTop, host = boss(), cl = V.caller, won = !!r.won;
  const ord = V.ps.map((_, i) => i).sort((a, b) => r.over ? V.ps[a].score - V.ps[b].score || r.win.includes(b) - r.win.includes(a) : r.tot[a] - r.tot[b] || (a === cl) - (b === cl));
  const title = r.over ? (r.win.includes(ME) ? L('winMe') : L('winO', r.win.map(nm).join(L('and')), r.win.length > 1)) : cl < 0 ? L('empty') : cl === ME ? L(won ? 'cMeY' : r.tot[cl] === r.low ? 'cTie' : 'cMeN') : L(won ? 'cOY' : r.tot[cl] === r.low ? 'cOTie' : 'cON', V.ps[cl].name);
  const star = V.ps[r.over ? r.win[0] : ord[0]];
  $('res').innerHTML = `<div class="hd">${av(star?.av)}<h2>${esc(title)}</h2></div><ol>${ord.map((i, k) => { const p = V.ps[i]; return `<li style="animation-delay:${first ? .15 + k * .09 : 0}s" class="${(r.over ? r.win.includes(i) : r.tot[i] === r.low && (i !== cl || won)) ? 'w' : ''}">${av(p.av)}<div><b>${esc(nm(i))}</b><span>${p.h.filter(okc).map(c => RN[rank(c) - 1]).join(' ') || L('nocards')} = ${+r.tot[i]}</span></div><em>${r.add[i] >= 0 ? '+' : ''}${+r.add[i]}<small>${i === cl ? L(won ? 'rCalled' : 'rExtra') : L('rRound')}</small></em><strong><span data-n="${i}">${+p.score}</span><small>${L('total')}</small></strong></li>`; }).join('')}</ol>${unlockHTML()}${r.over && !tut && ME >= 0 ? againHTML() : ''}<div class="acts">${tut ? '<button class="btn" id="bNext"></button>' : r.over ? overBtns(host) : host ? `<button class="btn" id="bNext">${L('nextround')}</button>` : ''}<button class="btn alt" id="bHide">${L('seetable')}</button>${r.over ? (tut || ME < 0 ? '' : `<p>${esc(L('winsN', wins(stats())))}</p>`) : '<p id="cd"></p>'}</div>${r.over && !tut ? awardsHTML(first) : ''}`; tickDown();
  if (first) $('res').querySelectorAll('[data-n]').forEach(e => { const i = +e.dataset.n; e.style.fontSize = 'inherit'; count(e, V.ps[i].score - r.add[i], V.ps[i].score); });
  $('res').hidden = false; $('res').scrollTop = first ? 0 : keep; $('bHide').onclick = () => { $('res').hidden = true; resTimer = setTimeout(results, 5000); };
  if ($('bNext')) $('bNext').onclick = nextRound; if ($('bAgain')) $('bAgain').onclick = () => { busy = 0; send({ t: 'again' }); }; if ($('bSet')) $('bSet').onclick = toSettings; if ($('bPic')) $('bPic').onclick = openPicture; if ($('bShare')) $('bShare').onclick = shareDaily; if ($('bHome')) $('bHome').onclick = () => quit();
  if (first && !tut) pipPlay();
  if (tut) { $('res').querySelector('h2').textContent = L('tutwin'); $('bNext').textContent = L('solo'); $('bNext').onclick = () => { quit(); startSolo(); }; $('bHide').textContent = L('home'); $('bHide').onclick = () => quit(); }
  if (first && (r.over ? r.win.includes(ME) : cl === ME && won)) { confetti(); S.win(); }
}

/* ---------- wins, kept in this browser only ---------- */
const EMPTY = { on: { p: 0, w: 0 }, bot: { p: 0, w: 0 }, run: 0, best: 0, calls: 0, good: 0, fast: 0, last: '', lastR: '' };
const stats = () => { const s = store('k-stats', undefined, localStorage); return s && s.on && s.bot ? { ...structuredClone(EMPTY), ...s } : structuredClone(EMPTY); };
const wins = s => s.on.w + s.bot.w;
/* the website counts matches without saying who played; inside Claude there is no counter and this does nothing */
function tally(done, v) { const g = G || v || (boss() && V); if (!window.kobulHit || !g) return; const kind = tut ? 'tutorial' : g.o.daily ? 'daily' : solo ? 'bots' : 'online'; kobulHit((done ? 'finished-' : 'started-') + kind, (done ? 'Finished: ' : 'Started: ') + { tutorial: 'tutorial', daily: 'daily challenge', bots: 'match with bots', online: 'online match' }[kind]); if (!done && kind === 'online') { const n = g.ps.filter(p => !p.bot).length; kobulHit('online-people-' + n, `Online match with ${n} ${n === 1 ? 'person' : 'people'}`); } }
function record(v) {       // called once per finished round; the ids stop a page reload from counting it twice
  gained = []; if (tut || ME < 0 || !v.res) return; const s = stats(), id = [solo ? 'bots' : code, v.stamp, ...v.ps.map(p => p.score)].join(); if (s.lastR === id) return; s.lastR = id; if (v.o.daily) dailyRound(v);
  if (v.caller === ME) { s.calls++; if (v.res.won) s.good++; }
  const quick = v.ev.filter(e => e.t === 'snap' && e.p === ME && e.ms > 0).map(e => e.ms).concat(v.res.st?.[ME]?.best || []); if (quick.length) s.fast = Math.min(s.fast || 1e9, ...quick);
  if (v.res.over) { tally(true); const k = solo ? s.bot : s.on; k.p++; if (v.res.win.includes(ME)) { k.w++; s.run++; s.best = Math.max(s.best, s.run); } else s.run = 0; }
  store('k-stats', s, localStorage); checkBacks(true); drawWins();
}
/* ---------- daily challenge: the same deals for everyone on one date, three rounds against three bots ---------- */
const SITE = 'https://hhexaaa.github.io/Kobul/';
const dayKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const dayName = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const daily = () => { const r = store('k-daily', undefined, localStorage); return r && typeof r === 'object' ? r : {}; };
function dailyRound(v) {
  let r = daily(); if (r.date !== v.o.daily) r = { date: v.o.daily, rounds: [], run: r.run || 0, last: r.last || '' }; if (r.done || r.rounds.length >= v.round) return; r.rounds.push(v.res.add[ME]);
  if (v.res.over) { const [y, m, d] = r.date.split('-').map(Number), me_ = v.ps[ME].score; r.done = true; r.pts = me_; r.place = 1 + v.ps.filter(p => p.score < me_).length; r.run = r.last === dayKey(new Date(y, m - 1, d - 1)) ? r.run + 1 : 1; r.last = r.date; store('k-dgame', null, localStorage); }
  store('k-daily', r, localStorage); drawDaily();
}
const sq = n => n <= 5 ? 0 : n <= 15 ? 1 : 2;
function drawDaily() { const r = daily(), t = r.date === dayKey(); $('dlbl').textContent = t && r.done ? L('dailyDone', r.pts) : t && r.rounds?.length ? L('dailyGo', r.rounds.length + 1) : L('daily'); }
function openDaily() {
  const r = daily(); $('dbody').innerHTML = `<div class="big"><strong>${+r.pts}</strong><span>${esc(L('dailyPts', dayName(r.date)))}</span></div><div class="sqs">${(r.rounds || []).map(n => `<span class="q${sq(+n)}">${n > 0 ? '+' : ''}${+n}</span>`).join('')}</div><dl><div><dt>${esc(L('dPlace'))}</dt><dd>${esc(L('of', +r.place, 4))}</dd></div><div><dt>${esc(L('dRun'))}</dt><dd>${+r.run}</dd></div></dl>`; $('dailyD').showModal();
}
async function shareDaily() {
  const r = daily(), t = `${L('dShare', dayName(r.date))}\n${L('dLine', r.pts, r.place)} ${(r.rounds || []).map(n => ['🟩', '🟨', '🟥'][sq(n)]).join('')}\n${SITE}`;
  try { await navigator.clipboard.writeText(t); toast(L('dCopied')); } catch { toast(L('dNoCopy')); }
}
function startDaily() {
  if (!who()) return; const day = dayKey(), r = daily(); if (r.date === day && r.done) return openDaily();
  tut = null; host0(true); code = ''; const old = store('k-dgame', undefined, localStorage);
  if (old?.date === day && old.g) { G = Game.revive(old.g); if (G.idx(CID) < 0) G.ps[0].id = CID; lastEv = null; }
  else { G = new Game({ cards: 4, target: 0, rounds: 3, daily: day, time: 0, bot: 2 }); G.add(CID, me.name, me.av); const free = [4, 3, 5, 0].filter(a => a !== me.av); ['Bimo', 'Sari', 'Jaka'].forEach((n, i) => G.add('day' + i, n, free[i], true)); G.start(); tally(); }
  changed();
}
$('bDaily').onclick = startDaily; $('bDshare').onclick = shareDaily; $('bDX').onclick = () => $('dailyD').close();

let sureWipe = 0;
let totals = null; function drawTotals() { const e = $('totals'); if (e) { e.textContent = totals ? L('totals', totals.visits, totals.matches) : ''; e.hidden = !e.textContent; } }
window.kobulTotals?.().then(t => { totals = t; drawTotals(); });
function drawWins() { drawTotals();
  const s = stats(), p = s.on.p + s.bot.p; $('winlbl').textContent = L('winsN', wins(s));
  $('sbody').innerHTML = `<div class="big"><strong>${+wins(s)}</strong><span>${esc(L('winsof', p))}</span></div><dl>${[['wOnline', L('of', s.on.w, s.on.p)], ['wBots', L('of', s.bot.w, s.bot.p)], ['wRun', s.run], ['wBest', s.best], ['wCalls', L('of', s.good, s.calls)], ['wFast', s.fast ? fms(s.fast) : '–']].map(([k, x]) => `<div><dt>${esc(L(k))}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>`;
  $('bWipe').textContent = L('wipe'); $('bWipe').disabled = !p && !s.calls;
}
$('bWins').onclick = () => { sureWipe = 0; drawWins(); $('statsD').showModal(); }; $('bStatsX').onclick = () => $('statsD').close();
$('bWipe').onclick = () => { if (Date.now() - sureWipe > 4000) { sureWipe = Date.now(); $('bWipe').textContent = L('wipe2'); return; } sureWipe = 0; store('k-stats', { ...structuredClone(EMPTY), lastR: stats().lastR }, localStorage); drawWins(); };

/* ---------- people watching ----------
   Anyone who opens a running table watches it: they get only what everyone may see, never a hidden card. They take a seat
   when the next round is dealt, unless they choose to just watch (w in their presence). Every page works the list out itself. */
let just = false, specKey = '', specN = 0;
/* Tables made with our own server are run by it. G is then empty on every page, and the player in charge of the table sends the buttons as commands. */
const boss = () => !!G || (!!V?.srv && V.hid === CID), cmd = (c, x) => { act({ t: 'cmd', c, ...x }); return true; };
const isFull = () => V.ps.filter(p => p.bot || !p.gone).length >= seatsFor(V.o.cards);
function specs() {
  if (!rm || !V || solo) return []; const seen = new Set(V.ps.map(p => p.id)), out = []; if (ME < 0 && !G) { out.push({ id: CID, name: me.name, av: me.av, w: just, me: true }); seen.add(CID); }
  for (const p of live()) { const x = p.presence, id = x.id.slice(0, 12); if (seen.has(id) || x.st || kicked.has(id)) continue; seen.add(id); out.push({ id, name: clean(x.name), av: Math.min(7, Math.max(0, x.av | 0)), w: !!x.w }); }
  return out;
}
function drawSpecs() {
  const l = specs(), key = lang + mode + JSON.stringify(l) + (V ? isFull() : ''); if (key === specKey) return; specKey = key; const old = new Set([...$('specA').children].map(e => e.dataset.id));
  $('specs').hidden = !l.length; $('specs').setAttribute('aria-label', L('nwatch', l.length)); $('specN').textContent = l.length;
  $('specA').innerHTML = l.slice(0, 3).map(s => `<i data-id="${esc(s.id)}" class="${old.has(s.id) ? '' : 'new'}">${av(s.av)}</i>`).join('') + (l.length > 3 ? `<em>+${l.length - 3}</em>` : '');
  $('specT').textContent = L('nwatch', l.length); $('specL').innerHTML = l.map(s => `<li>${av(s.av)}<b>${esc(s.me ? L('you2') : s.name)}</b><span>${L(s.w ? 'swatch' : isFull() ? 'sfull' : 'sjoin')}</span></li>`).join('');
  $('wspec').hidden = !l.length; $('wspec').textContent = l.length ? L('watching', l.map(s => s.me ? L('you2') : s.name).join(', ')) : ''; if (!l.length && $('specD').open) $('specD').close();
  if (boss() && l.length !== specN) { specN = l.length; announce(); }
}
function setJust(v) { just = v; store('k-just', v ? code : null); rm?.presence({ w: v || null }).catch(() => {}); if (mode === 'wait') drawWait(); else { $('btns').dataset.k = ''; refresh(); } drawSpecs(); }
$('specs').onclick = () => $('specD').showModal(); $('specX').onclick = () => $('specD').close(); $('bSeat').onclick = () => setJust(!just);

/* ---------- waiting room ---------- */
function drawWait() {
  const host = boss(); $('tcode').textContent = solo ? L('practice') : code; $('clab').hidden = $('bCopy').hidden = solo; const el = $('seats');
  const want = Array.from({ length: seatsFor(V.o.cards) }, (_, i) => V.ps[i]);
  while (el.children.length > want.length) el.lastChild.remove();
  want.forEach((p, i) => {
    const key = p ? lang + p.id + p.name + p.av + p.gone + (V.hid === p.id) : lang + 'e'; let c = el.children[i]; if (c?.dataset.v === key) return;
    const d = document.createElement('div'); d.dataset.v = key; d.className = 'st' + (p ? '' : ' e');
    d.innerHTML = p ? `${av(p.av)}<span>${esc(p.name)}</span><span style="font-size:14px;font-weight:400">${L(p.id === CID ? 'you2' : p.bot ? 'bot' : (V.hid ? V.hid === p.id : i === 0) ? 'host' : 'ready')}</span>${host && p.id !== CID ? `<button class="ic" aria-label="${esc(L('remove', p.name))}"><svg viewBox="0 0 24 24"><use href="#x"/></svg></button>` : ''}` : L('emptyseat');
    d.querySelector('button')?.addEventListener('click', () => { if (!G) return cmd('kick', { id: p.id }); if (!p.bot) kicked.add(p.id); G.remove(p.id); changed(); });
    c ? c.replaceWith(d) : el.append(d);
  });
  [...$('oGrid').options].forEach(o => o.disabled = V.ps.length > seatsFor(+o.value));
  for (const [id, k] of [['oGrid', 'cards'], ['oTarget', 'target'], ['oTime', 'time'], ['oBot', 'bot']]) { $(id).disabled = !host; $(id).value = String(+(V.o[k] ?? 2)); }
  $('r_open').checked = V.o.open !== false; $('r_open').disabled = !host; $('openrow').hidden = solo;
  for (const k of RULES) { const e = $('r_' + k); e.checked = V.o[k] !== false; e.disabled = !host || (k !== 'snap' && k !== 'tie' && !V.o.snap) || (k === 'give' && V.o.other === false); }
  $('bStart').hidden = $('bBot').hidden = !host; $('bStart').disabled = V.ps.length < 2; $('bBot').disabled = V.ps.length >= seatsFor(V.o.cards);
  $('whint').textContent = host ? (V.ps.length < 2 ? L('need2') : '') : L(ME < 0 ? (just ? 'watchJust' : 'full') : 'waithost2'); $('bSeat').hidden = host; $('bSeat').textContent = L(just ? 'takeseat' : 'justwatch'); drawSpecs();
}

/* ---------- tutorial: a real game with a fixed deck, one allowed move at a time ---------- */
let tut = null;
const STEPS = [
  { btn: 'next' }, { t: 'peek', at: [[0, 0], [0, 1]], n: 2 }, { t: 'ready', btn: 'irem' }, { t: 'draw' }, { t: 'swap', at: [[0, 0]] }, { opp: 1 }, { t: 'snap', at: [[0, 1]] },
  { t: 'draw' }, { t: 'toss', btn: 'discard' }, { t: 'look', at: [[0, 2]] }, { t: 'done', btn: 'got' }, { opp: 1 }, { t: 'draw' }, { t: 'toss', btn: 'discard' }, { t: 'look', at: [[1, 3]] }, { t: 'bswap', at: [[0, 2]] }, { opp: 1 }, { t: 'call' }, {}];
function startTut() {
  const n = $('name').value.trim(); host0(true); tut = { i: 0, c: 0 }; code = ''; for (const k of RULES) G.o[k] = true; G.o.target = 0; G.o.cards = 4; G.add(CID, n ? clean(n) : L('you2'), me.av); G.add('coach', 'Wulan', me.av === 2 ? 0 : 2, true); G.first = 0; G.round = 1; G.first = 1; G.start(); tally(); G.turn = 0;
  const mine = [12, 3, 24, 26], hers = [9, 32, 7, 38], next = [14, 29, 45, 5, 51, 17], top = 18, used = [...mine, ...hers, ...next, top];
  G.ps[0].hand = mine; G.ps[1].hand = hers; G.ps[1].ready = true; G.disc = [top]; G.deck = [...Array(52).keys()].filter(c => !used.includes(c)).concat(next.reverse()); changed();
}
function tutOk(a) {
  const s = STEPS[tut.i]; if (!s || s.t !== a.t || V.tut !== tut.i) return false; if (!s.at) return true;
  return s.at.some(([q, x]) => a.t === 'look' || a.t === 'snap' ? a.q === q && a.s === x : a.s === x);
}
function tutNext() { const s = STEPS[tut.i]; if (++tut.c >= (s.n || 1)) { tut.i++; tut.c = 0; } }
const tutSlot = (q, s) => STEPS[V.tut]?.at?.some(([a, b]) => a === q && b === s);

/* ---------- running the game (host, or practice) ---------- */
const BN = ['Bimo', 'Sari', 'Jaka', 'Wulan', 'Tono', 'Laras', 'Gilang', 'Intan', 'zaewrawr'];
const NEXT_MS = 21000;      // a finished round moves on by itself
let againAt = 0, giveAt = 0, phaseAt = 0, botAt = 0, seenStamp = -1, snapSeen = -1, snapPlan = [], kicked = new Set(), lastN = {}, away = {};
function addBot() { const used = new Set(G.ps.map(p => p.name)), n = BN.filter(x => !used.has(x)), as = [...AN.keys()].filter(i => !G.ps.some(p => p.av === i)); G.add('bot' + rid(5), n[Math.floor(Math.random() * n.length)], as[Math.floor(Math.random() * as.length)] ?? 0, true); }
function changed() { save(); publish(); show_(Object.assign(structuredClone(G.view()), { tut: tut?.i, hid: CID }), structuredClone(G.secret(G.idx(CID)))); }
function save() { store('k-host', G && !tut ? { g: G, code, solo, lastN, term } : null); if (G?.o.daily && !G.res?.over) store('k-dgame', { date: G.o.daily, g: G }, localStorage); }
/* Fair snapping. Every page times its own player, from the moment the card landed on that screen. When a good snap comes in, the
   host waits just long enough for a quicker one that may still be on its way from someone further off, then the quickest reaction wins. */
let pend = null;
const tripOf = id => { if (id === CID) return 0; const p = live().find(p => p.presence.id.slice(0, 12) === id); return (p && rm?.ping?.(p.peer)) ?? (rm?.ping ? 250 : 400); };
function hostSnap(id, a) {      // 1 done, 0 refused, 2 waiting for the others
  const g = G, i = g.idx(id), q = g.ps[a.q == null ? i : a.q], c = Number.isInteger(a.s) ? q?.hand[a.s] : null; if (i < 0) return 0;
  const race = g.snapOpen && g.snapper == null && !g.give && a.c === g.top() && !g.missed.includes(i) && c != null && rank(c) === rank(g.top()) && ['draw', 'drawn', 'power', 'look'].includes(g.phase) && (q === g.ps[i] || g.o.other !== false);
  const may = race ? g.ps.filter((p, k) => !p.bot && !p.gone && !g.missed.includes(k) && p.hand.some(x => x != null)) : [];
  if (!race || solo || tut || (!pend && !may.some(p => p.id !== id))) return g.act(id, a) ? 1 : 0;
  if (!pend) { const w = Math.min(900, 80 + Math.max(0, Math.max(...may.filter(p => p.id !== id).map(p => tripOf(p.id))) - (g.ps[i].bot ? 0 : tripOf(id)))); pend = { g, n: g.discN, l: [], t: setTimeout(() => settle(true), w) }; }
  if (!pend.l.some(x => x.id === id)) pend.l.push({ id, a, r: Number.isFinite(a.ms) && a.ms > 0 ? Math.max(100, a.ms) : 1e5 });
  if (may.every(p => pend.l.some(x => x.id === p.id))) { settle(); return 1; } return 2;
}
function settle(show) {
  const P = pend; if (!P) return; pend = null; clearTimeout(P.t); if (P.g !== G) return; let won = null;
  if (G.discN === P.n) for (const x of P.l.sort((a, b) => a.r - b.r)) if (G.act(x.id, x.a)) { won = x; break; }
  const e = G.ev[G.ev.length - 1]; if (won && P.l.length > 1 && e?.t === 'snap') e.l = P.l.filter(x => x !== won).map(x => [G.idx(x.id), Math.round(x.r - won.r)]);
  if (!won && P.l.some(x => x.id === CID)) dragBack(); if (show) changed();
}
function nextRound() {
  if (!G) return boss() && cmd('next');
  if (G.phase !== 'reveal' && G.phase !== 'lobby') return;
  G.ps.filter(p => p.gone && !p.bot).forEach(p => G.remove(p.id)); const had = new Set(G.ps.map(p => p.id)), last = Math.max(0, ...G.ps.map(p => p.score)); while (G.ps.length < 2) addBot();
  hostPeers(true); if (!G.res?.over) for (const p of G.ps) if (!had.has(p.id)) p.score = last;      // joining late is no advantage: you start level with last place
  if (G.res?.over) { G.again(); tally(); } else G.start(); changed(); announce();
}
setInterval(() => {
  const g = G; if (!g || g.phase === 'lobby') return; const now = Date.now(), lim = g.o.time * 1000;
  if (seenStamp !== g.stamp) { seenStamp = g.stamp; phaseAt = now; botAt = now + (g.phase === 'peek' ? 2600 : g.phase === 'draw' ? 1500 : g.phase === 'look' ? 1700 : 1250) + Math.random() * 900; }
  if (g.phase === 'called') { if (now - phaseAt > 1900) { g.reveal(); changed(); } return; }
  if (tut) { if (g.turn === 1 && now > botAt && STEPS[tut.i]?.opp && ['draw', 'drawn'].includes(g.phase)) { g.act('coach', { t: g.phase === 'draw' ? 'draw' : 'toss' }); if (g.turn === 0) tutNext(); changed(); } return; }
  if (g.phase === 'reveal' && g.res.over) { const h = g.ps.filter(p => !p.bot && !p.gone); if (!h.length || !h.every(p => p.again)) againAt = 0; else if (!againAt) againAt = now; else if (now - againAt > 1100) { againAt = 0; nextRound(); } return; }
  if (g.phase === 'reveal') { if (!g.res.over && now - phaseAt > NEXT_MS) nextRound(); return; }
  if (g.give) { const who = g.ps[g.give.p]; if (!giveAt) giveAt = now; phaseAt += 200; botAt = Math.max(botAt, now + 900); if (now - giveAt > (who.bot || who.gone ? 1300 : 15000)) { giveAt = 0; g.autoGive(); changed(); } return; }
  giveAt = 0;
  const pilot = p => p.bot || p.gone; let did = false;
  if (g.phase === 'peek') { g.ps.forEach((p, i) => { if (p.ready) return; if (pilot(p) && now > botAt + i * 500) did = g.auto(i) || did; else if (now - phaseAt > 45000) did = g.act(p.id, { t: 'ready' }) || did; }); }
  else {
    if (g.snapOpen && snapSeen !== g.discN) { snapSeen = g.discN; snapPlan = g.ps.map((p, i) => i).filter(i => g.ps[i].bot).map(i => { const [c, a, b] = g.snapStyle(i); return { i, c, t0: now, at: now + a + Math.random() * b }; }).filter(x => Math.random() < x.c); }
    if (g.snapOpen) for (const x of snapPlan) if (!did && now > x.at) { const s = g.snapSlot(x.i); x.at = Infinity; if (s) did = hostSnap(g.ps[x.i].id, { t: 'snap', q: s[0], s: s[1], c: g.top(), ms: Math.max(1, now - x.t0 - 300) }) === 1; }
    if (pend) return;
    const p = g.ps[g.turn];
    if (!did && pilot(p) && now > botAt) did = g.auto(g.turn, !p.bot);
    else if (!did && g.phase === 'look' && now - phaseAt > (g.pw === 'see' ? 25000 : 9000)) did = g.act(p.id, { t: 'done' });
    else if (!did && lim && now - phaseAt > lim + 800) did = g.auto(g.turn, true);
  }
  if (did) changed();
}, 200);

/* ---------- online ---------- */
let room = null, rm = null, net = 'wait', KP = null, PUB = '', pubV = 0, pubBusy = false, keys = {}, enc = {}, hostSeen = 0, lastState = '', acts = [], actN = Date.now(), emN = {}, joinAt = 0, myEm = 0, viewQ = Promise.resolve();
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' };
const keyReady = (async () => { try { KP = await crypto.subtle.generateKey(EC, false, ['deriveKey']); PUB = b64(await crypto.subtle.exportKey('raw', KP.publicKey)); } catch { PUB = ''; } })();
const shared = pub => keys[pub] ||= crypto.subtle.importKey('raw', un(pub), EC, false, []).then(k => crypto.subtle.deriveKey({ name: 'ECDH', public: k }, KP.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
async function seal(pub, o) { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await shared(pub), new TextEncoder().encode(JSON.stringify(o)))); }
async function unseal(pub, s) { const [iv, d] = s.split('.'); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(iv) }, await shared(pub), un(d)))); }

const pubs = {};     // player id -> their public key
function publish() { pubV++; if (!pubBusy) pump(); }
async function pump() {
  pubBusy = true;
  try { while (rm && G) {
    const at = pubV, v = G.view(), s = {}; v.ak = Object.fromEntries(G.ps.filter(p => lastN[p.id]).map(p => [p.id, lastN[p.id]])); v.hid = CID; v.tm = term; await keyReady;
    let bk = null; const next = heir(); if (next) try { bk = { to: next.id, v: await seal(pubs[next.id], G.vault()) }; } catch {}
    for (let i = 0; G && i < G.ps.length; i++) { const p = G.ps[i], x = p.bot || p.id === CID ? null : G.secret(i); if (!x || !pubs[p.id]) continue; const k = pubs[p.id] + JSON.stringify(x); if (enc[p.id]?.k !== k) enc[p.id] = { k, v: await seal(pubs[p.id], x) }; s[p.id] = enc[p.id].v; }
    if (!rm || !G) break; const all = { id: CID, pub: PUB, st: v, s, bk }, size = () => new TextEncoder().encode(JSON.stringify(all) + JSON.stringify(outC.table)).length;
    if (!window.KOBUL_SITE) { if (size() > 3900 && v.res?.mom) v.res.mom = v.res.mom.slice(-2); if (size() > 3900) all.bk = null; }      // inside Claude a page may share only 4 KB
    await rm.presence(all); if (at === pubV) break;
  } } catch (e) { console.warn('publish', e?.code || e); } finally { pubBusy = false; }
}
/* If the host goes, the first other player at the table takes over: the host keeps handing that player an encrypted
   copy of the hidden cards. Each takeover raises the term, and the highest term is the real host. */
let toldAt = -1, term = 0, vault = null, lastBk = '', hostId = '';
const heir = () => G?.ps.find(p => !p.bot && !p.gone && p.id !== CID && pubs[p.id]);
const hostPeer = () => live().find(p => rm.SRV && p.peer === rm.SRV && p.presence.st) || live().filter(p => p.presence.st).sort((a, b) => (b.presence.st.tm || 0) - (a.presence.st.tm || 0) || (a.presence.id < b.presence.id ? -1 : 1))[0];
const linked = () => rm?.linked ? rm.linked() : !!rm?.connected?.();
function takeOver() {
  const { st, x } = vault; vault = null; let g; try { g = Game.fromVault(structuredClone(st), x); } catch (e) { return console.warn('takeover', e); } if (g.idx(CID) < 0) return;
  guess = held_ = truth = null; clearTimeout(guessT); solo = false; term = (st.tm || 0) + 1; lastN = { ...st.ak }; away = {}; kicked = new Set(); seenStamp = snapSeen = -1; giveAt = againAt = 0; G = g;
  const old = g.ps.find(p => p.id === st.hid); if (old) { if (g.phase === 'lobby') g.remove(old.id); else old.gone = true; } if (lastEv != null) lastEv = Math.min(lastEv, g.n);
  store('k-seat', null); acts = []; rm.presence({ acts: null }).catch(() => {}); hostPeers(); changed(); announce(); toast(L('youhost')); hostId = CID;
}
function stepDown() { G = null; vault = null; save(); store('k-seat', code); lastState = ''; lastBk = ''; hostSeen = Date.now(); hostId = CID; rm.presence({ id: CID, name: me.name, av: me.av, pub: PUB, acts: [], st: null, s: null, bk: null }).catch(() => {}); announce(); }
const live = () => rm ? rm.peers().filter(p => p.kind !== 'agent' && !p.sameTab && typeof p.presence?.id === 'string') : [];
function hostPeers(seat) {      // read what the players' pages say
  if (!rm || !G) return false; const here = {}; let ch = false;
  for (const p of live()) {
    const x = p.presence, id = x.id.slice(0, 12); if (id === CID || here[id] || kicked.has(id)) continue; here[id] = 1; delete away[id];
    if (typeof x.pub === 'string' && pubs[id] !== x.pub) { pubs[id] = x.pub; ch = true; }
    let i = G.idx(id);
    if (i >= 0 && x.w && G.phase === 'lobby') { G.remove(id); ch = true; i = -1; }
    if (i < 0 && !x.w && (G.phase === 'lobby' || seat) && !x.st) { if (G.add(id, clean(x.name), Math.min(7, Math.max(0, x.av | 0)))) { ch = true; i = G.idx(id); } }
    if (i >= 0) { if (G.ps[i].gone) { G.ps[i].gone = false; ch = true; } for (const a of Array.isArray(x.acts) ? x.acts : []) if (a && a.n > (lastN[id] || 0)) { lastN[id] = a.n; if (a.t === 'snap') { if (hostSnap(id, a) !== 2) ch = true; } else { if (a.t !== 'draw') settle(); G.act(id, a); ch = true; } } }
  }
  for (const p of G.ps.slice()) if (!p.bot && p.id !== CID && !here[p.id]) { away[p.id] ||= Date.now(); if (Date.now() - away[p.id] > (G.phase === 'lobby' ? 4000 : 9000)) { if (G.phase === 'lobby') { G.remove(p.id); ch = true; } else if (!p.gone) { p.gone = true; ch = true; } } }
  return ch;
}
function act(a) { acts.push({ ...a, n: actN = Math.max(actN + 1, Date.now()) }); acts = acts.slice(-5); rm?.presence({ acts }).catch(() => {}); }
function onRoom() {
  for (const p of live()) { const e = p.presence.em, id = p.presence.id; if (e && V && emN[id] !== e.n) { const f = emN[id] === undefined && Date.now() - joinAt < 3000; emN[id] = e.n; const q = V.ps.findIndex(x => x.id === id); if (!f && q >= 0 && L('em')[e.i]) pop(q, L('em')[e.i]); } }
  for (const p of live()) chatIn('table', p);
  drawSpecs();
  if (G) { const o = hostPeer(), t = o?.presence.st.tm || 0; if (o && !o.presence.st.closed && (t > term || (t === term && o.presence.id < CID))) stepDown(); else { if (hostPeers()) { changed(); announce(); } return; } }
  const h = hostPeer(); if (!h) return; const x = h.presence, k = JSON.stringify([x.st, x.s?.[CID]]);
  if (x.st.closed) return quit(L('closed'));
  if (x.st.hid && x.st.hid !== hostId) { if (hostId && V) toast(x.st.hid === CID ? L('youhost') : L('newhost', clean(x.st.ps?.find?.(p => p.id === x.st.hid)?.name))); hostId = x.st.hid; vault = null; }
  const my = rm; if (x.bk && x.bk.to === CID && x.bk.v !== lastBk) { const b = lastBk = x.bk.v; unseal(x.pub, b).then(o => { if (rm === my && !G && lastBk === b) vault = { st: x.st, x: o }; }, () => {}); }
  if (k === lastState) return; lastState = k;
  viewQ = viewQ.then(async () => { let sec = null; try { if (x.s?.[CID]) sec = typeof x.s[CID] === 'string' ? await unseal(x.pub, x.s[CID]) : x.s[CID]; } catch {} if (rm !== my || G) return; try { if (Array.isArray(x.st.ps) && x.st.ps.length < 9) { const w = structuredClone(x.st); w.ps.forEach(p => { p.name = clean(p.name); p.av = p.av | 0; }); if (w.srv && w.hid === CID && w.phase === 'peek' && w.stamp !== toldAt && V && (V.phase === 'lobby' || V.res?.over)) { toldAt = w.stamp; tally(false, w); } fromHost(w, sec); } } catch (e) { console.warn('view', e); } });
}
setInterval(() => {
  if (!rm) return; if (G) { if (hostPeers()) { changed(); announce(); } return; }
  if (V?.srv) { const k = JSON.stringify(listing()); if (k !== listed) announce(); }
  const hp = hostPeer(); if (hp && !(rm.heard && rm.heard(hp.peer) > 12500)) { hostSeen = Date.now(); return; }
  const gap = Date.now() - Math.max(hostSeen, joinAt); if (V && vault && gap > 1200 && linked()) return takeOver();
  if (!V && gap > 8000) quit(L('nocode')); else if (V && gap > 60000) quit(L('hostgone')); else if (V && gap > 5000) $(mode === 'wait' ? 'whint' : 'msg').textContent = L('losthost');
}, 1000);
async function enter(c) {
  code = c; lastState = lastBk = hostId = ''; vault = null; term = 0; joinAt = Date.now(); emN = {}; acts = []; logs.table = []; outC.table = []; rm = await room.join('kobul-' + c.toLowerCase());
  rm.onPeers(onRoom, e => { console.warn(e.code); if (rm) toast(L('dropped')); });
  try { location.hash = 'table-' + c.toLowerCase(); } catch {}
}
let listed = ''; const listing = () => { const g = G || (rm && boss() && V); return g && !solo && g.o.open !== false ? { c: code, k: g.ps.length, m: seatsFor(g.o.cards), s: g.phase === 'lobby' ? 0 : 1, w: specN } : null; };
function announce() { const tb = listing(); listed = JSON.stringify(tb); room?.presence({ name: me.name, av: me.av, tb }).catch(() => {}); }
const errMsg = e => e?.code === 'not_permitted' || e?.code === 'not_granted' ? L('noacc') : L('noreach');
/* asks our server to run a new table; false if it doesn't answer, and then this page runs it as before */
let making = false;
async function serverTable() {
  toast(L('opening')); solo = false; G = null; V = null; just = false; await enter(rid(4).toUpperCase()); await keyReady; const my = rm;
  await rm.presence({ id: CID, name: me.name, av: me.av, pub: PUB, acts: [], mk: savedOpts(false) });
  for (let i = 0; i < 45 && rm === my && !V?.srv; i++) await new Promise(f => setTimeout(f, 100));
  if (rm !== my) return true; if (V?.srv) { $('toast').hidden = true; rm.presence({ mk: null }).catch(() => {}); store('k-seat', code); announce(); return true; }
  rm = null; V = null; await my.leave().catch(() => {}); return false;
}
async function create() {
  if (!who() || !room) return room ? 0 : toast(L('notyet'));
  if (making) return; making = true; try {
    if (room.server?.() && await serverTable()) return;
    await enter(rid(4).toUpperCase());
  } catch (e) { return toast(errMsg(e)); } finally { making = false; }
  host0(false); G.add(CID, me.name, me.av); changed(); announce();
}
const RULES = ['snap', 'dbl', 'other', 'give', 'tie'];
function savedOpts(s) { const o = store('k-opts', undefined, localStorage) || {}, keep = {}; for (const k of RULES) if (typeof o[k] === 'boolean') keep[k] = o[k]; if ([1, 2, 3].includes(o.bot)) keep.bot = o.bot; if (!s && typeof o.open === 'boolean') keep.open = o.open; return keep; }
function host0(s) { solo = s; G = new Game({ time: s ? 0 : 60, ...savedOpts(s) }); kicked = new Set(); lastN = {}; away = {}; seenStamp = snapSeen = -1; lastEv = 0; }
async function join(c) {
  if (!who()) return; c = c.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return toast(L('four'));
  if (!room) return toast(L('notyet'));
  solo = false; G = null; V = null; just = store('k-just') === c; try { await enter(c); await keyReady; await rm.presence({ w: just || null, id: CID, name: me.name, av: me.av, pub: PUB, acts: [] }); store('k-seat', c); toast(L('joining', c)); onRoom(); } catch (e) { rm = null; toast(errMsg(e)); }
}
async function quit(msg) {
  const r = rm, g = G, passOn = !!g && !!r && !!heir(); rm = null; vault = null; G = null; tut = null; save(); store('k-seat', null); show('home'); solo = false; $('toast').hidden = true; if (msg) toast(msg); try { history.replaceState(null, '', '#'); } catch {}
  announce(); drawTables(); if (r) { try { if (g && !passOn) { await r.presence({ st: { closed: 1, tm: term } }); await new Promise(f => setTimeout(f, 500)); } await r.leave(); } catch {} }
}
function startSolo(n = 3) { if (!who()) return; tut = null; host0(true); code = ''; G.add(CID, me.name, me.av); while (G.ps.length < n + 1) addBot(); changed(); }

let tblKey = '';
function drawTables() {
  if (net === 'off') { $('net').textContent = L('noonline'); $('tables').innerHTML = ''; return; } if (!room) return;
  for (const p of room.peers()) if (!p.sameTab && p.kind !== 'agent') chatIn('lobby', p);
  if (mode === 'home') drawChat();
  const ps = room.peers().filter(p => p.kind !== 'agent'), ts = ps.filter(p => !p.sameTab && typeof p.presence?.tb?.c === 'string' && /^[A-Z]{4}$/.test(p.presence.tb.c)), n = ps.length;
  $('net').textContent = L('here', n) + L(ts.length ? 'opent' : 'noopen');
  const h = ts.map(p => { const t = p.presence.tb, full = t.k >= (t.m | 0); return `<button data-c="${t.c}" ${full && !t.s ? 'disabled' : ''}>${av(p.presence.av | 0)}<span>${esc(L('tableof', clean(p.presence.name)))}</span><em>${t.s ? `<svg viewBox="0 0 24 24"><use href="#eye"/></svg>${L('towatch', Math.min(99, t.w | 0))}` : L('of', t.k | 0, t.m | 0)}</em></button>`; }).join(''); if (h !== tblKey) { tblKey = h; $('tables').innerHTML = h; }
}

/* ---------- chat ----------
   Your last three messages travel in your own presence, in the lobby room or the table room, so nothing is stored
   anywhere and people who arrive late still see the latest lines. Text is always shown as plain text. */
const logs = { lobby: [], table: [] }, seenC = {}, muted = new Set(), pace = {}, outC = { lobby: [], table: [] };
let unread = 0, lastSaid = 0;
const chan = () => mode === 'home' ? 'lobby' : 'table', chatOn = () => mode === 'home' ? !!room : !!rm && !solo, words = s => String(s ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 120);
function chatIn(ch, p) {
  const list = p.presence?.ch, k = ch + p.peer; if (!Array.isArray(list)) return; const old = seenC[k] || 0, first = !(k in seenC);
  for (const m of list.slice(-3)) {
    if (!m || typeof m.n !== 'number' || m.n <= (seenC[k] || 0)) continue; seenC[k] = m.n; const text = words(m.m); if (!text) continue;
    const id = ch === 'table' ? p.presence.id : p.peer, now = Date.now(), r = pace[k] = (pace[k] || []).filter(t => now - t < 10000); if (muted.has(id) || r.length > 5) continue; r.push(now);
    const q = ch === 'table' && V ? V.ps.findIndex(x => x.id === id) : -1, who = q >= 0 ? V.ps[q] : { name: clean(m.w), av: m.a | 0 };
    logs[ch].push({ id, name: who.name, av: who.av, text, at: first ? Math.min(m.n, now) : now }); if (first) logs[ch].sort((a, b) => a.at - b.at); logs[ch] = logs[ch].slice(-60);
    if (ch === chan()) { if ($('chat').hidden) unread++; if (mode === 'game' && q >= 0 && !(first && now - joinAt < 3000)) pop(q, text, true); if (!first) S.tick(0); drawChat(); }
  }
}
function drawChat() {
  const ch = chan(), l = logs[ch]; $('bChat').hidden = !chatOn(); if (!chatOn()) $('chat').hidden = true; $('unread').hidden = !unread; $('unread').textContent = unread > 9 ? '9+' : unread;
  $('bLobby').hidden = !(mode === 'home' && room); const z = logs.lobby[logs.lobby.length - 1]; $('lobbylast').textContent = z ? `${z.me ? L('you2') : z.name}: ${z.text}` : L('lobbychat');
  if ($('chat').hidden) return; $('chatT').textContent = L(ch === 'lobby' ? 'lobbychat' : 'tablechat');
  $('log').replaceChildren(...(l.length ? l.map(m => { const e = document.createElement('div'), b = document.createElement('div'); e.className = 'ms' + (m.me ? ' me' : ''); if (!m.me) { e.innerHTML = av(m.av); const n = document.createElement('button'); n.type = 'button'; n.textContent = m.name; n.title = L('mute', m.name); n.onclick = () => { muted.add(m.id); logs[ch] = logs[ch].filter(x => x.id !== m.id); toast(L('muted', m.name)); drawChat(); }; b.append(n); } b.append(m.text); e.append(b); return e; }) : [Object.assign(document.createElement('p'), { className: 'no', textContent: L(ch === 'lobby' ? 'nolobby' : 'nochat') })]));
  $('log').scrollTop = 1e6;
}
function openChat(on) { $('chat').hidden = !on; if (on) { unread = 0; if (innerWidth > 700) $('say1').focus(); if (!RM.matches) $('chat').animate([{ opacity: 0, transform: innerWidth > 700 ? 'translateX(30px)' : 'translateY(60px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1,.4,1)' }); } drawChat(); }
$('bChat').onclick = () => openChat($('chat').hidden); $('bLobby').onclick = () => openChat(true); $('bChatX').onclick = () => openChat(false);
$('fChat').onsubmit = e => {
  e.preventDefault(); const text = words($('say1').value), ch = chan(), net_ = ch === 'lobby' ? room : rm; if (!text || !net_ || !chatOn() || !who()) return;
  if (Date.now() - lastSaid < 1000) return toast(L('slow')); lastSaid = Date.now(); $('say1').value = '';
  outC[ch] = [...outC[ch], { n: lastSaid, m: text, w: me.name, a: me.av }].slice(-3); net_.presence({ ch: outC[ch] }).catch(() => {});
  logs[ch].push({ me: true, text, at: lastSaid }); logs[ch] = logs[ch].slice(-60); if (mode === 'game' && ME >= 0) pop(ME, text, true); drawChat();
};
window.visualViewport?.addEventListener('resize', () => { const v = visualViewport, up = innerHeight - v.height - v.offsetTop; $('chat').style.marginBottom = up > 60 && !$('chat').hidden ? up + 'px' : ''; $('chat').style.maxHeight = up > 60 ? v.height - 8 + 'px' : ''; });

/* ---------- controls ---------- */
$('emo').onclick = e => { const i = e.target.dataset.i; if (i == null || ME < 0 || Date.now() - myEm < 900) return; myEm = Date.now(); pop(ME, L('em')[i]); rm?.presence({ em: { n: myEm, i: +i } }).catch(() => {}); };
function who() { me.name = $('name').value.trim() ? clean($('name').value) : ''; if (!me.name) { toast(L('typename')); $('name').focus(); return false; } store('k-me', me, localStorage); return true; }
$('name').value = me.name; $('name').onchange = () => { me.name = $('name').value.trim() ? clean($('name').value) : ''; store('k-me', me, localStorage); announce(); };
$('avs').innerHTML = AN.map((a, i) => `<button aria-pressed="${i === me.av}" aria-label="${a.n}">${av(i)}</button>`).join('');
[...$('avs').children].forEach((b, i) => b.onclick = () => { me.av = i; [...$('avs').children].forEach((x, j) => x.setAttribute('aria-pressed', i === j)); store('k-me', me, localStorage); $('fan').querySelector('.av').outerHTML = av(i); announce(); });
$('bTut').onclick = startTut; $('bCreate').onclick = create; $('bSolo').onclick = () => startSolo(); $('fJoin').onsubmit = e => { e.preventDefault(); join($('code').value); };
$('tables').onclick = e => { const b = e.target.closest('button'); if (b) join(b.dataset.c); };
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#table-' + code.toLowerCase()); toast(L('copiedLink')); } catch { toast(L('share', code)); } };
$('bStart').onclick = () => { if (!G) return boss() && cmd('start'); if (G.ps.length > 1) { G.start(); tally(); changed(); announce(); } }; $('bBot').onclick = () => { if (!G) return boss() && cmd('bot'); addBot(); changed(); announce(); };
for (const [id, k] of [['oGrid', 'cards'], ['oTarget', 'target'], ['oTime', 'time'], ['oBot', 'bot']]) $(id).onchange = () => { if (!G && boss()) { V.o[k] = +$(id).value; keepOpts(); return cmd('opt', { k, v: +$(id).value }); } if (G) { if (k === 'cards' && G.o.target) G.o.target = +$(id).value > 9 ? 200 : +$(id).value > 6 ? 100 : 50; G.o[k] = +$(id).value; keepOpts(); changed(); } };
function keepOpts() { store('k-opts', Object.fromEntries([...RULES, 'bot', 'open'].map(k => [k, (G || V).o[k] ?? (k === 'open' ? (store('k-opts', undefined, localStorage)?.open ?? true) : undefined)])), localStorage); }
$('r_open').onchange = () => { if (!G && boss()) { V.o.open = $('r_open').checked; keepOpts(); announce(); return cmd('opt', { k: 'open', v: V.o.open }); } if (G) { G.o.open = $('r_open').checked; keepOpts(); changed(); announce(); } };
for (const k of RULES) $('r_' + k).onchange = () => { if (!G && boss()) { V.o[k] = $('r_' + k).checked; keepOpts(); return cmd('opt', { k, v: V.o[k] }); } if (G) { G.o[k] = $('r_' + k).checked; keepOpts(); changed(); } };
let lv = 0; $('bLeave').onclick = () => { if (mode === 'game' && Date.now() - lv > 3500) { lv = Date.now(); return toast(L(G && !solo ? (heir() ? 'sureHand' : 'sureHost') : 'sure')); } lv = 0; quit(); };
$('bRules').onclick = () => { const on = V && mode !== 'home' && !tut; $('rtable').hidden = !on; if (on) $('rtable').innerHTML = `<b>${esc(L('hrNow'))}</b>${RULES.filter(k => V.o.snap || k === 'snap' || k === 'tie').filter(k => k !== 'give' || V.o.other !== false).map(k => `<span class="${V.o[k] !== false ? 'y' : 'n'}">${esc(L('r_' + k))}</span>`).join('')}`; $('rules').showModal(); $('rules').scrollTop = 0; }; $('bClose').onclick = () => $('rules').close();
$('bSound').classList.toggle('mute', mute); $('bSound').onclick = () => { mute = !mute; $('bSound').classList.toggle('mute', mute); store('k-mute', +mute, localStorage); };
$('game').onclick = e => { const b = e.target.closest('.slot'); if (b) slotAct(...b.dataset.k.split(':').map(Number))?.(); };
$('deck').onclick = () => { if ($('deck').classList.contains('can')) send({ t: 'draw' }); };
$('disc').onclick = () => { if (!$('disc').classList.contains('can')) return; send({ t: 'toss' }); };
$('bKob').onclick = () => { if (V?.cc && ME >= 0) { $('bKob').disabled = true; ui.snap = false; send({ t: 'call' }); } };
addEventListener('keydown', e => { if (mode === 'game' && e.key.toLowerCase() === 's' && !e.target.closest?.('input,select') && !e.metaKey && !e.ctrlKey && V && canSnap()) { ui.snap = !ui.snap; refresh(); } });
/* themes: [key, name, table colour, plate colour]. Each player picks their own; the choice stays on their device. */
const LOOKS = [['dawn', 'Dawn', 'linear-gradient(#0f5a63,#5cb3ae)', '#ffffff33'], ['studio', 'Studio', '#dededa', '#fff'], ['velvet', 'Velvet', '#1f070e', '#4a1424'], ['block', 'Block', '#ffc22e', '#ff4f9a'], ['mist', 'Mist', 'linear-gradient(#0b3640,#3f7f82)', '#1d6a74'], ...SPEC.map(s => [s.k.slice(2), s, s.bg, s.pl])];
function setLook(k) {
  const l = LOOKS.find(l => l[0] === k); if (!l || (typeof l[1] === 'object' && !owned().has(l[1].k))) k = 'dawn'; document.documentElement.dataset.look = k;
  document.querySelectorAll('#lkl button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); refresh();
}
for (let i = 0; i < 18; i++) { const e = document.createElement('i'), r = Math.random; e.style.cssText = `--x:${(i * 5.7 + r() * 4).toFixed(1)}%;--y:${(r() * 100).toFixed(1)}%;--k:${(.7 + r() * 1.1).toFixed(2)};--d:${(9 + r() * 10).toFixed(1)}s;--o:${(-r() * 19).toFixed(1)}s`; $('amb').append(e); }
function drawLooks() { const o = owned(), s = stats(), cur = document.documentElement.dataset.look; $('lkl').replaceChildren(...LOOKS.map(([k, n, bg, pl]) => { const sp = typeof n === 'object' ? n : null, has = !sp || o.has(sp.k); const b = document.createElement('button'), p = document.createElement('span'); b.dataset.k = k; p.className = 'pv lk-' + k; p.style.background = bg; p.style.setProperty('--pl', pl); p.append(mk(null), mk({ dawn: 26, studio: 37, velvet: 24, block: 12, mist: 14 }[k] ?? sp.c, true)); b.setAttribute('aria-pressed', k === cur); b.append(p, sp ? bname(sp) : n); if (!has) { b.disabled = true; p.classList.add('lock'); p.insertAdjacentHTML('beforeend', '<svg class="lk" viewBox="0 0 24 24"><path d="M6 11h12v9H6ZM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11"/></svg>'); const [h, m] = sp.need(s); b.append(Object.assign(document.createElement('small'), { textContent: L(sp.t, Math.max(0, h), m) })); } b.onclick = () => { store('k-look', k, localStorage); setLook(k); }; return b; })); }
checkBacks(false); drawLooks(); setLook(document.documentElement.dataset.look); $('bLook').onclick = () => { drawBacks(); drawLooks(); $('looks').showModal(); $('looks').scrollTop = 0; }; checkBacks(false); setBack(store('k-back', undefined, localStorage)); $('bLookX').onclick = () => $('looks').close(); document.fonts?.ready.then(() => refresh());
function setLang(l, keep) {
  lang = l; if (!keep) store('k-lang', l, localStorage); document.documentElement.lang = l;
  document.querySelectorAll('[data-i]:not(#emo *)').forEach(e => e.textContent = L(e.dataset.i)); document.querySelectorAll('[data-p]').forEach(e => e.placeholder = L(e.dataset.p));
  document.querySelectorAll('#lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
  document.documentElement.style.setProperty('--called', JSON.stringify(L('called')));
  for (const [id, k] of [['bRules', 'help'], ['bSound', 'sound'], ['bLeave', 'leave'], ['bLook', 'looks'], ['bChat', 'chat'], ['pipX', 'closerecap'], ['pipgo', 'nextmoment'], ['bChatX', 'closechat'], ['say1', 'typemsg'], ['bKob', 'call'], ['avs', 'animal'], ['code', 'tcodeph']]) $(id).setAttribute('aria-label', L(k));
  $('emo').innerHTML = L('em').map((e, i) => `<button data-i="${i}">${e}</button>`).join('');
  $('rtext').innerHTML = L('rules'); $('pw').append(...[6, 8, 10, 12, 25].map((c, i) => { const d = document.createElement('div'); d.append(mk(c, true), L('pw')[i]); return d; }));
  drawWins(); drawDaily(); $('say1').placeholder = L('typemsg'); queueMicrotask(drawChat);
  drawBacks(); drawLooks(); if (!$('pip').hidden && V?.res) { $('pipT').textContent = L(V.res.over ? 'recapM' : 'recapR'); $('pipc').textContent = pipList[pipI] ? pipText(pipList[pipI]) : ''; }
  tblKey = ''; drawTables(); if (mode !== 'home') { $('where').querySelector('small').textContent = solo ? L(tut ? 'tutbtn' : G?.o.daily ? 'daily' : 'practice') : L('table', code); $('last').textContent = ''; }
  if (mode === 'wait') drawWait(); if (mode === 'game') { refresh(); if (!$('res').hidden) results(); }
}
$('lang').onclick = e => { const l = e.target.dataset.l; if (l) setLang(l); };
setLang(lang, true);

/* title picture: an animal peeking over a fan of cards that turn over now and then */
$('fan').innerHTML = av(me.av); const fan = [0, 25, 35, 6].map((c, i) => { const e = mk(c, false); e.style.rotate = (i - 1.5) * 17 + 'deg'; e.style.animationDelay = -i * 1.1 + 's'; $('fan').append(e); return e; });
/* five quick taps on the title picture: a thank-you */
let taps = 0, tapAt = 0, loveT = 0;
$('fan').onclick = () => {
  const now = Date.now(); taps = now - tapAt < 1500 ? taps + 1 : 1; tapAt = now; if (taps < 5 || loveT) { if (!RM.matches && !loveT) $('fan').querySelector('.av').animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], 180); return; }
  taps = 0; const n = $('love'); n.textContent = L('love'); n.hidden = false; fan.forEach((e, i) => setTimeout(() => setC(e, 13 + [0, 12, 11, 9][i], true), i * 90)); S.win?.();
  if (!RM.matches) { n.animate([{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.7,.5,1)' });
    for (let i = 0; i < 16; i++) { const h = document.createElement('div'), z = 16 + Math.random() * 22, x = (Math.random() - .5) * 300; h.className = 'hrt'; h.innerHTML = `<svg viewBox="0 0 24 24" width="${z}" height="${z}"><use href="#s1"/></svg>`; $('fan').append(h); h.animate([{ transform: `translate(${x * .3}px,0) scale(0)`, opacity: 1 }, { transform: `translate(${x * .8}px,-110px) scale(1)`, opacity: 1, offset: .5 }, { transform: `translate(${x}px,-230px) rotate(${x / 8}deg) scale(.8)`, opacity: 0 }], { duration: 2200 + Math.random() * 1200, delay: i * 90, easing: 'ease-out', fill: 'both' }).onfinish = () => h.remove(); } }
  loveT = setTimeout(() => { loveT = 0; n.hidden = true; fan.forEach((e, i) => { if (i !== fi) e.classList.remove('up'); }); }, 6000);
};
let fi = 1; fan[1].classList.add('up'); setInterval(() => { if (loveT || mode !== 'home' || RM.matches || document.hidden) return; fan[fi].classList.remove('up'); fi = (fi + 1 + Math.floor(Math.random() * 3)) % 4; const e = fan[fi]; setC(e, Math.floor(Math.random() * 52), true); }, 2300);

/* ---------- start ---------- */
{
  const h = store('k-host'), seat = store('k-seat'), tag = (location.hash.match(/^#table-([a-z]{4})$/i) || [])[1];
  show('home');
  if (h?.solo && h.g) { solo = true; G = Game.revive(h.g); changed(); }
  (async () => {
    if (!window.KOBUL_SITE) window.claude?.use?.('downloads').then(x => dl = x, () => {});
    try { room = await window.claude?.use?.('room') || null; } catch { room = null; }
    if (!room) { net = 'off'; drawTables(); return; }
    net = 'on'; room.onPeers(drawTables, () => { net = 'off'; room = null; drawTables(); }); announce();
    if (h?.g && !h.solo) { try { await enter(h.code); solo = false; lastN = h.lastN || {}; term = h.term || 0; G = Game.revive(h.g); changed(); announce(); } catch (e) { toast(errMsg(e)); } }
    else if (!G && (seat || tag)) { const c = (seat || tag).toUpperCase(); $('code').value = c; if (seat && me.name) join(c); else toast(me.name ? L('pjoin', c) : L('tjoin')); }
    drawTables();
  })();
}
}
