/* Draws the end-of-match picture: the final table with every hand face up, how the scores moved, the analysis and awards. */
const LOOKC = {      // background top, bottom, text on it, panel, ink, accent, soft panel, highlight
  dawn: ['#0f5a63', '#5cb3ae', '#ffffff', '#ffffff', '#0d3e46', '#dd421e', '#eaf4f1', '#fff3c9'], studio: ['#f1f1ee', '#e2e2dc', '#111111', '#ffffff', '#111111', '#2438ff', '#f1f1ee', '#2438ff'],
  velvet: ['#1f070e', '#4a1424', '#ffe9e6', '#fff6f3', '#2b0a14', '#d8344f', '#f7e6e2', '#ffb3a8'], block: ['#ffc22e', '#ffc22e', '#141414', '#ffffff', '#141414', '#2457ff', '#fff0c4', '#2457ff'],
  mist: ['#0b3640', '#3f7f82', '#ffffff', '#ffffff', '#0f2f37', '#e8412a', '#e8f0ec', '#ffd35c'], sakura: ['#ffc4d6', '#ffe9ee', '#4a1528', '#ffffff', '#4a1528', '#c92a62', '#ffeef3', '#c92a62'],
  arcade: ['#0a0a1f', '#20205e', '#eaf6ff', '#f7f8ff', '#12122e', '#e01e74', '#e6e8ff', '#00e5ff'], batik: ['#3a2114', '#6b3f22', '#f8e7c4', '#fdf5e4', '#3a2114', '#b4451f', '#f5e6c8', '#f2c66d'],
  cosmos: ['#070b24', '#355f96', '#eef2ff', '#f8f9ff', '#161a3d', '#5b4be0', '#e9ecfb', '#ffd66b'], royal: ['#06301f', '#0c5236', '#f6efd6', '#fcf9ee', '#10251b', '#8a6508', '#efe9d3', '#e2b93b'] };
const LINEC = ['#e8543f', '#2f7de1', '#1fa37a', '#a45fd0', '#e0921a', '#5d6b74'];

const QR = '1fdc467f/104b8d41/1755ba5d/1751945d/174c585d/105f6f41/1fd5557f/1fdc00/afb52ed/162833ed/d552646/28cc0c6/9d68b68/13241baa/549c483/9a49ae1/1ed6e982/28f25e7/117144b7/106cf0b/16fe73f5/128b13/1fd0d15e/1052a517/174e99fa/175d9bd6/17401f11/105dbfe2/1fc06992'.split('/').map(r => parseInt(r, 16).toString(2).padStart(29, '0'));   // the website address as a QR code

/* d: { look, head, body, title, sub, star, players: [{ name, svg, hand, tot, score, rs, win }], tAnalysis, lines, tChart, awards: [{ svg, title, value, name }], pts, site, faceSvg } */
async function makePicture(d) {
  const [bg1, bg2, onBg, panel, ink, acc, soft, hi] = LOOKC[d.look] || LOOKC.dawn, W = 1080, M = 48;
  const F = (w, s, head) => `${w} ${s}px ${head ? d.head : d.body}`;
  try { await Promise.all([document.fonts.load(F(800, 40, 1), 'Kobul 10'), document.fonts.load(F(400, 30), 'Kobul'), document.fonts.load(F(800, 30), 'Kobul')]); } catch {}
  const pics = {}, pic = svg => pics[svg] ||= new Promise(ok => {       // an animal as an image; closed eyelids are left out
    const el = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg'); el.querySelectorAll('.lid').forEach(x => x.remove()); el.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); el.setAttribute('viewBox', '-6 -10 112 112'); el.setAttribute('width', 240); el.setAttribute('height', 240);
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(el)); });
  const face = {}; for (const r of [11, 12, 13]) face[r] = await pic(d.faceSvg(r));
  const av = await Promise.all(d.players.map(p => pic(p.svg))), aw = await Promise.all(d.awards.map(a => pic(a.svg))), star = await pic(d.star);
  const suits = [0, 1, 2, 3].map(i => new Path2D(document.querySelector('#s' + i + ' path').getAttribute('d')));
  const cv = document.createElement('canvas'); cv.width = W; let c = cv.getContext('2d');
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const text = (s, x, y, font, col, al = 'left', max) => { c.font = font; c.fillStyle = col; c.textAlign = al; s = String(s); if (max && c.measureText(s).width > max) { while (s.length > 1 && c.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; } c.fillText(s, x, y); };
  const wrap = (s, font, max) => { c.font = font; const out = []; let l = ''; for (const w of String(s).split(' ')) { const t = l ? l + ' ' + w : w; if (l && c.measureText(t).width > max) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; };
  function card(x, y, w, v) {
    const h = w * 1.4; if (v == null) { c.save(); c.globalAlpha = .18; rr(x, y, w, h, w * .13); c.fillStyle = onBg; c.fill(); c.restore(); return; }
    const r = rank(v), col = isRed(v) ? '#d9331d' : '#12333b', put = (px, py, s) => { c.save(); c.translate(px, py); c.scale(s / 24, s / 24); c.fillStyle = col; c.fill(suits[suit(v)]); c.restore(); };
    c.save(); c.shadowColor = '#00000040'; c.shadowBlur = w * .14; c.shadowOffsetY = w * .04; rr(x, y, w, h, w * .13); c.fillStyle = '#fff'; c.fill(); c.restore();
    text(['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][r - 1], x + w * .1, y + w * .4, F(800, w * .38, 1), col); put(x + w * .1, y + w * .48, w * .25);
    if (r > 10 && face[r]) c.drawImage(face[r], x + w * .3, y + h - w * .72, w * .68, w * .68); else put(x + w * .42, y + h - w * .58, w * .5);
  }
  const n = d.players.length, rounds = Math.max(...d.players.map(p => p.rs.length)), gap = n > 4 ? 14 : 24, cell = (W - 2 * M - gap * (n - 1)) / n;
  const cols = Math.max(...d.players.map(p => colsFor(p.hand.length))), rows = Math.max(...d.players.map(p => Math.ceil(p.hand.length / colsFor(p.hand.length)))), cw = Math.min(104, (cell - 28) / cols - 8);
  function paint(H) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, bg1); g.addColorStop(1, bg2); c.fillStyle = g; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
    let y = 92; text('Kobul', M, y, F(800, 58, 1), onBg); { const x = M + c.measureText('Kobul').width + 18; text(d.tag, x, y - 6, F(600, 28), onBg, 'left', W - M - x - 366); } text(d.sub, W - M, y - 6, F(600, 28), onBg, 'right', 350);
    y = 132; if (star) c.drawImage(star, M - 8, y, 132, 132); const tl = wrap(d.title, F(800, 60, 1), W - 2 * M - 150).slice(0, 2); tl.forEach((l, i) => text(l, M + 146, y + (tl.length > 1 ? 44 : 64) + i * 56, F(800, tl.length > 1 ? 50 : 60, 1), onBg)); text(d.why, M + 146, y + (tl.length > 1 ? 136 : 110), F(600, 28), onBg, 'left', W - 2 * M - 150); y += 168;
    // the table
    const hh = rows * (cw * 1.4 + 8), slim = n > 4, dy = slim ? 34 : 0, th = 92 + dy + hh + (d.players.some(p => p.tag) ? 164 : 128);
    d.players.forEach((p, i) => {
      const x = M + i * (cell + gap), mx = x + cell / 2; c.save(); c.globalAlpha = p.win ? .26 : .12; rr(x, y, cell, th, 28); c.fillStyle = ['#111111', '#141414', '#4a1528'].includes(onBg) ? '#ffffff' : onBg; if (!p.win) c.fill(); else { c.globalAlpha = .3; c.fill(); } c.restore(); if (p.win) { rr(x + 2, y + 2, cell - 4, th - 4, 26); c.strokeStyle = hi; c.lineWidth = 5; c.stroke(); }
      if (av[i]) c.drawImage(av[i], slim ? mx - 32 : x + 12, y + 14, slim ? 64 : 60, slim ? 64 : 60); slim ? text(p.name, mx, y + 106, F(800, 23), onBg, 'center', cell - 12) : text(p.name, x + 78, y + 54, F(800, 27), onBg, 'left', cell - 90);
      const k = colsFor(p.hand.length), x0 = mx - (k * (cw + 8) - 8) / 2; p.hand.forEach((v, j) => card(x0 + (j % k) * (cw + 8), y + 88 + dy + Math.floor(j / k) * (cw * 1.4 + 8), cw, v));
      const by = y + 92 + dy + hh; text(slim ? p.score : d.pts(p.score), mx, by + 58, F(800, 44, 1), onBg, 'center', cell - 16); text(p.note, mx, by + 96, F(600, n > 4 ? 19 : 23), onBg, 'center', cell - 12); if (p.tag) text(p.tag, mx, by + 130, F(800, n > 4 ? 19 : 23), onBg, 'center', cell - 12);
    });
    y += th + 34;
    // white panel
    const py = y; c.save(); rr(0, py, W, H - py + 60, 44); c.fillStyle = panel; c.fill(); c.restore(); y += 66;
    // how the game works, for people who have never seen it
    text(d.tHow, M, y, F(800, 38, 1), ink); y += 24;
    d.how.forEach((s, i) => { const ls = wrap(s, F(600, 28), W - 2 * M - 62); rr(M, y + 4, 42, 42, 21); c.fillStyle = acc; c.fill(); text(i + 1, M + 21, y + 34, F(800, 25), '#ffffff', 'center'); ls.forEach((t, k) => text(t, M + 62, y + 35 + k * 37, F(600, 28), ink)); y += ls.length * 37 + 18; });
    y += 8; rr(M, y, W - 2 * M, 196, 22); c.fillStyle = soft; c.fill(); text(d.tWorth, M + 24, y + 42, F(800, 26), ink, 'left', W - 2 * M - 48);
    d.worth.forEach(([v, s], i) => { const w = (W - 2 * M - 32) / d.worth.length, x = M + 24 + i * w; card(x, y + 64, 76, v); text(s, x + 90, y + 132, F(800, 38, 1), ink, 'left', w - 94); });
    y += 196 + 66;
    if (d.lines.length) { text(d.tAnalysis, M, y, F(800, 38, 1), ink); y += 20; for (const l of d.lines) { const ls = wrap(l, F(600, 28), W - 2 * M - 34); rr(M, y + 17, 14, 14, 7); c.fillStyle = acc; c.fill(); ls.forEach((t, i) => text(t, M + 34, y + 35 + i * 38, F(600, 28), ink)); y += ls.length * 38 + 16; } y += 68; }
    if (rounds > 1) {
      text(d.tChart, M, y, F(800, 38, 1), ink); y += 26; const h = 200, lx = M + 54, rx = W - M - 190, cum = d.players.map(p => p.rs.reduce((a, v) => [...a, a[a.length - 1] + v], [p.score - p.rs.reduce((a, v) => a + v, 0)])), top = Math.max(10, ...cum.flat()), low = Math.min(0, ...cum.flat()), X = i => lx + (rx - lx) * i / rounds, Y = v => y + 14 + (h - 14) * (1 - (v - low) / (top - low));
      const step = [5, 10, 20, 25, 50, 100, 200].find(s => (top - low) / s <= 4) || 500; for (let v = 0; v <= top; v += step) { c.strokeStyle = ink + '1f'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, Y(v)); c.lineTo(rx, Y(v)); c.stroke(); text(v, lx - 14, Y(v) + 8, F(600, 22), ink, 'right'); }
      const every = Math.ceil(rounds / 10); for (let i = 1; i <= rounds; i++) if (i % every === 0 || i === rounds) text(i, X(i), y + h + 34, F(600, 22), ink, 'center');
      const order = cum.map((s, i) => i).sort((a, b) => d.players[a].win - d.players[b].win); for (const i of order) { c.strokeStyle = LINEC[i % 6]; c.lineWidth = d.players[i].win ? 9 : 5; c.lineJoin = c.lineCap = 'round'; c.beginPath(); cum[i].forEach((v, j) => j ? c.lineTo(X(j + rounds - cum[i].length + 1), Y(v)) : c.moveTo(X(rounds - cum[i].length + 1), Y(v))); c.stroke(); rr(X(rounds) - 9, Y(cum[i][cum[i].length - 1]) - 9, 18, 18, 9); c.fillStyle = LINEC[i % 6]; c.fill(); }
      const lab = cum.map((s, i) => ({ i, y: Y(s[s.length - 1]) })).sort((a, b) => a.y - b.y); lab.forEach((l, k) => { if (k) l.y = Math.max(l.y, lab[k - 1].y + 30); }); const over = Math.max(0, lab[lab.length - 1].y - (y + h + 6)); lab.reverse().forEach((l, k) => { l.y = Math.min(l.y, y + h + 6 - k * 30); }); lab.forEach(l => text(d.players[l.i].name, rx + 24, l.y + 8, F(800, 24), LINEC[l.i % 6], 'left', 170)); y += h + 96;
    }
    if (d.awards.length) { text(d.tAwards, M, y, F(800, 38, 1), ink); y += 24; const k = 2, w = (W - 2 * M - 20) / k; d.awards.forEach((a, i) => { const x = M + (i % k) * (w + 20), yy = y + Math.floor(i / k) * 158; rr(x, yy, w, 142, 22); c.fillStyle = soft; c.fill(); if (aw[i]) c.drawImage(aw[i], x + 14, yy + 33, 76, 76); text(a.title, x + 104, yy + 34, F(600, 22), ink, 'left', w - 116); text(a.value, x + 104, yy + 70, F(800, 32, 1), ink, 'left', w - 116); const vw = c.measureText(String(a.value)).width; text(a.name, x + 118 + vw, yy + 69, F(800, 23), ink, 'left', w - 130 - vw); wrap(a.info, F(600, 20), w - 116).slice(0, 2).forEach((t, j) => text(t, x + 104, yy + 100 + j * 25, F(600, 20), ink)); }); y += Math.ceil(d.awards.length / k) * 158 + 14; }
    // where to play: a code to scan, since links in a picture cannot be tapped
    rr(M, y, W - 2 * M, 232, 28); c.fillStyle = soft; c.fill(); rr(M + 20, y + 20, 192, 192, 14); c.fillStyle = '#fff'; c.fill(); const q = Math.floor(168 / QR.length), o = (192 - q * QR.length) / 2; c.fillStyle = '#111'; QR.forEach((r, i) => [...r].forEach((b, j) => { if (b === '1') c.fillRect(Math.round(M + 20 + o) + j * q, Math.round(y + 20 + o) + i * q, q, q); }));
    text(d.tPlay, M + 244, y + 72, F(800, 40, 1), ink, 'left', W - 2 * M - 270); text(d.play, M + 244, y + 122, F(600, 27), ink, 'left', W - 2 * M - 270); text(d.site, M + 244, y + 174, F(800, 32), acc, 'left', W - 2 * M - 270); return Math.ceil(y + 232 + 48);
  }
  cv.height = 4000; const H = paint(4000); cv.height = H; c = cv.getContext('2d'); paint(H); return cv;
}
