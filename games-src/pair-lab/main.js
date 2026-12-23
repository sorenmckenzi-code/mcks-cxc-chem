// PAIR LAB: match key words to their meanings, for any topic. Each correct match shows the full meaning;
// a wrong match costs a star, never the game. Words come from the hub's topic pack (games/_shared/pack.js).
import { Kit, rng, esc } from '../../core/kit.js';
import { getPack, MODE, tell, mix, wrap } from '../_shared/pack.js';
const { min, max, abs, sin, cos, PI, round } = Math;
const P = getPack();
// pairs: the pack's key words, or short question → answer pairs when a topic has few key words
let PAIRS = P.terms.map(([w, m]) => ({ w, m }));
if (PAIRS.length < 4) for (const it of P.items) { const a = it.o[it.a]; if (it.q.length <= 90 && a.length <= 60 && !PAIRS.some(p => p.m === a) && !/^(all|none|both) /i.test(a)) PAIRS.push({ w: it.q.replace(/\?$/, '?'), m: a, q: 1 }); }
PAIRS = PAIRS.slice(0, 40);
const PER = 4, LV = [];
for (let i = 0; i + 3 <= PAIRS.length && LV.length < 8; i += PER) LV.push([...Array(min(PER, PAIRS.length - i)).keys()].map(k => i + k));
if (!LV.length) LV.push(PAIRS.map((_, i) => i)); // fewer than 3 pairs: one small round
let K, s = null, T = 0, V = { x0: 20, y0: 120, cw: 200, mw: 400, rh: 80, gap: 14, fs: 18, port: false }, fx = [], note, filmN = 0;

// ---------------------------------------------------------------- 1. RULES
function begin(l, demo) {
  const R = rng(l * 71 + 3 + (demo ? 500 : 0)), set = demo ? LV[0].slice(0, 3) : LV[l].slice();
  s = { l, demo: !!demo, set, left: mix(set, R), right: mix(set, R), done: [], selL: -1, selR: -1, cur: { c: 0, r: 0 }, miss: 0, wrong: null, t: 0, last: -1, n: 0 };
}
const doneHas = i => s.done.includes(i);
function pickL(r) { if (r < 0 || r >= s.left.length || doneHas(s.left[r])) return; if (!s.demo && note?.classList.contains('tip')) note.hidden = true; s.selL = r; s.cur = { c: 0, r }; K.sfx('pick'); tryPair(); }
function pickR(r) { if (r < 0 || r >= s.right.length || doneHas(s.right[r])) return; s.selR = r; s.cur = { c: 1, r }; K.sfx('pick'); tryPair(); }
function tryPair() {
  if (s.selL < 0 || s.selR < 0) return;
  const a = s.left[s.selL], b = s.right[s.selR];
  if (a === b) {
    s.done.push(a); s.last = a; K.sfx('good', 1 + s.done.length * .05); burst(s.selL, s.selR);
    showNote(a); s.selL = s.selR = -1;
    if (s.done.length === s.set.length) finish();
  } else {
    s.miss++; s.wrong = { l: s.selL, r: s.selR, t: .7 }; K.sfx('bad'); K.shake(.35);
    const m = PAIRS[a];
    K.say(`Not a pair<small>${esc(m.q ? 'That question' : `“${m.w}”`)} goes with something else. Try again.</small>`, 1900);
    s.selL = s.selR = -1;
  }
}
function finish() {
  const stars = s.miss === 0 ? 3 : s.miss <= 2 ? 2 : 1, list = s.set.map(i => PAIRS[i]);
  if (s.demo) { s.t = -2.5; s.after = 'again'; tell('demo-done'); return; }
  tell('end', { game: 'pair-lab', win: true, right: s.set.length, total: s.set.length, mistakes: s.miss, level: s.l, missed: [] });
  s.after = 'end'; s.t = -1.4;
  s.endo = { win: true, stars, perfect: s.miss === 0, title: s.miss === 0 ? 'No mistakes' : 'All matched', text: `${s.miss} wrong ${s.miss === 1 ? 'try' : 'tries'}.<br><small>${list.map(p => `<b>${esc(p.w)}</b>: ${esc(p.m)}`).join('<br>')}</small>`, names: ['All matched', 'Two slips or fewer', 'No mistakes'] };
}
function step(dt) {
  const I = K.input; s.t += dt; T += dt;
  if (s.wrong && (s.wrong.t -= dt) <= 0) s.wrong = null;
  if (s.after && s.t >= 0) { const a = s.after; s.after = null; if (a === 'again') { begin(0, true); cap('Tap a word on the left.'); } else K.end(s.endo); return; }
  // keyboard and gamepad: move a cursor, Space to choose
  if (I.hit('left')) s.cur.c = 0; if (I.hit('right')) s.cur.c = 1;
  if (I.hit('up')) s.cur.r = max(0, s.cur.r - 1); if (I.hit('down')) s.cur.r = min(s.set.length - 1, s.cur.r + 1);
  if (I.hit('a')) (s.cur.c ? pickR : pickL)(s.cur.r);
  for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; f.life -= dt; }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life <= 0) fx.splice(i, 1);
  K.hud(`<div class="chip">${s.demo ? 'How to play' : `${s.done.length} of ${s.set.length} pairs`}</div><div class="chip s">${s.miss ? '✕ ' + s.miss : '✓'}</div>`);
}
function cap(t) { if (!note) return; note.hidden = !t; note.classList.add('tip'); note.textContent = t; }
function showNote(i) { if (!note) return; const p = PAIRS[i]; note.hidden = false; note.classList.remove('tip'); note.innerHTML = `<b>${esc(p.w)}</b> ${p.q ? '→' : 'means'} ${esc(p.m)}${p.q ? '' : '.'}`; }
function burst(l, r) { const [x, y] = cellC(1, r); for (let i = 0; i < 20; i++) { const a = Math.random() * PI * 2, v = 60 + Math.random() * 180; fx.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 100, life: .6 + Math.random() * .4 }); } }

// ---------------------------------------------------------------- 2. PICTURE
function cell(c, r) { const y = V.y0 + r * (V.rh + V.gap); return c ? [V.x0 + V.cw + V.mid, y, V.mw, V.rh] : [V.x0, y, V.cw, V.rh]; }
function cellC(c, r) { const [x, y, w, h] = cell(c, r); return [x + w / 2, y + h / 2]; }
function draw(x, dt) {
  if (!s) return; const W = K.w, H = K.h;
  // a lab bench: wooden top with a paper sheet pinned on it
  x.fillStyle = '#c98f55'; x.fillRect(-20, -20, W + 40, H + 40);
  x.strokeStyle = 'rgba(90,50,20,.18)'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { x.beginPath(); const y = (i * 61) % (H + 40); x.moveTo(0, y); x.bezierCurveTo(W * .3, y + 14, W * .6, y - 10, W, y + 6); x.stroke(); }
  const px0 = V.x0 - 16, py0 = V.y0 - 18, pw = V.cw + V.mid + V.mw + 32, ph = s.set.length * (V.rh + V.gap) - V.gap + 36;
  x.fillStyle = 'rgba(0,0,0,.18)'; rr(x, px0 + 6, py0 + 8, pw, ph, 10); x.fill();
  x.fillStyle = '#fffaf0'; rr(x, px0, py0, pw, ph, 10); x.fill();
  x.strokeStyle = 'rgba(214,69,69,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px0 + 10, py0); x.lineTo(px0 + 10, py0 + ph); x.stroke();
  x.lineJoin = 'round'; x.lineCap = 'round';
  // strings joining finished pairs
  for (const i of s.done) { const a = cellC(0, s.left.indexOf(i)), b = cellC(1, s.right.indexOf(i)); x.strokeStyle = '#2f8a46'; x.lineWidth = 4; x.beginPath(); x.moveTo(a[0] + V.cw / 2, a[1]); x.bezierCurveTo(a[0] + V.cw / 2 + V.mid / 2, a[1], b[0] - V.mw / 2 - V.mid / 2, b[1], b[0] - V.mw / 2, b[1]); x.stroke(); }
  // a string from the chosen word to the pointer
  if (s.selL >= 0 && K.input.p && !V.touchNow) { const a = cellC(0, s.selL); x.strokeStyle = 'rgba(23,18,28,.35)'; x.setLineDash([6, 8]); x.lineWidth = 3; x.beginPath(); x.moveTo(a[0] + V.cw / 2, a[1]); x.lineTo(K.input.p.x || a[0] + V.cw, K.input.p.y || a[1]); x.stroke(); x.setLineDash([]); }
  for (let c = 0; c < 2; c++) for (let r = 0; r < s.set.length; r++) tile(x, c, r);
  for (const f of fx) { x.globalAlpha = max(0, min(1, f.life * 2)); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(f.x, f.y, 4, 0, 7); x.fill(); } x.globalAlpha = 1;
}
function tile(x, c, r) {
  const i = c ? s.right[r] : s.left[r], p = PAIRS[i], [X, Y, W, H] = cell(c, r), done = doneHas(i);
  const sel = c ? s.selR === r : s.selL === r, bad = s.wrong && (c ? s.wrong.r === r : s.wrong.l === r), cur = !V.mouse && s.cur.c === c && s.cur.r === r && !done;
  const dx = bad ? sin(T * 60) * 5 : 0;
  x.save(); x.translate(dx, sel ? -3 : 0);
  x.fillStyle = 'rgba(0,0,0,.2)'; rr(x, X + 3, Y + 5, W, H, 12); x.fill();
  x.fillStyle = done ? '#d4f3c4' : bad ? '#ffd2c8' : sel ? '#fff0a0' : c ? '#ffffff' : '#e6f0ff'; x.strokeStyle = '#17121c'; x.lineWidth = sel || cur ? 4.5 : 2.5;
  rr(x, X, Y, W, H, 12); x.fill(); x.stroke();
  if (cur) { x.strokeStyle = '#2f6fb2'; x.lineWidth = 3; x.setLineDash([5, 5]); rr(x, X - 5, Y - 5, W + 10, H + 10, 15); x.stroke(); x.setLineDash([]); }
  x.fillStyle = done ? '#245c32' : '#17121c'; x.textBaseline = 'middle'; x.textAlign = c ? 'left' : 'center';
  const fs = c ? V.fs * .9 : V.fs * (p.q ? .82 : 1.02), weight = c ? 500 : 700;
  const tw = W - (c ? 44 : 20); let lines, f = round(fs);
  for (; f >= 11; f--) { x.font = `${weight} ${f}px Rubik, sans-serif`; lines = wrap(x, c ? p.m : p.w, tw, 99); if (lines.length * f * 1.2 <= H - 8) break; }
  f = max(11, f); const tx = c ? X + 14 : X + W / 2; lines.forEach((ln, j) => x.fillText(ln, tx, Y + H / 2 + (j - (lines.length - 1) / 2) * f * 1.2));
  if (done && c) { x.strokeStyle = '#1f7a33'; x.lineWidth = 4; x.beginPath(); x.moveTo(X + W - 30, Y + H / 2); x.lineTo(X + W - 23, Y + H / 2 + 7); x.lineTo(X + W - 11, Y + H / 2 - 9); x.stroke(); }
  if (bad && c) { x.strokeStyle = '#b3261e'; x.lineWidth = 4; const mx = X + W - 20, my = Y + H / 2; x.beginPath(); x.moveTo(mx - 7, my - 7); x.lineTo(mx + 7, my + 7); x.moveTo(mx + 7, my - 7); x.lineTo(mx - 7, my + 7); x.stroke(); }
  x.restore();
}
function rr(x, a, b, w, h, r) { r = min(r, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

// ---------------------------------------------------------------- 3. ROBOT ('film' is the demo the hub shows)
function robot(r) {
  const film = r === 'film', sk = film ? .8 : r.s, R = film ? (robot.R ??= rng(9)) : (r.R ??= rng(r.seed || 1));
  const wait = film ? 1.6 : .15 + (1 - sk) * .4; if (s.after || s.t < wait) return;
  if (s.selL < 0) { const open = s.left.map((i, k) => k).filter(k => !doneHas(s.left[k])); if (!open.length) return; const k = open[0]; if (film) cap('Tap a word on the left…'); pickL(k); s.t = 0; return; }
  const want = s.right.indexOf(s.left[s.selL]); let k = want;
  const slip = film ? (filmN++ === 0) : R() > sk;
  if (slip) { const o = s.right.map((_, j) => j).filter(j => j !== want && !doneHas(s.right[j])); if (o.length) k = o[(R() * o.length) | 0]; }
  if (film) cap(k === want ? '…then tap what it means. Right pairs stay joined.' : '…then tap what it means. A wrong pair just shakes: try again.');
  pickR(k); s.t = 0;
}

// ---------------------------------------------------------------- the kit
function hitTest(p) { for (let c = 0; c < 2; c++) for (let r = 0; r < s.set.length; r++) { const [X, Y, W, H] = cell(c, r); if (p.x >= X - 4 && p.x <= X + W + 4 && p.y >= Y - 4 && p.y <= Y + H + 4) return { c, r }; } return null; }
let downAt = null;
function pointer(kind, p) {
  if (!s || s.after) return;
  if (kind === 'hover') { V.mouse = true; return; }
  if (kind === 'down') { V.mouse = true; V.touchNow = K.input.touch; downAt = hitTest(p); if (downAt) (downAt.c ? pickR : pickL)(downAt.r); }
  if (kind === 'up') { const h = hitTest(p); if (h && downAt && h.c !== downAt.c) (h.c ? pickR : pickL)(h.r); downAt = null; } // drag a word onto its meaning works too
  if (kind === 'cancel') downAt = null;
}
K = new Kit({
  slug: 'pl-' + P.id, name: 'Pair Lab', what: 'a matching game about ' + P.title, material: 'wood', ink: ['#ffe9a8', '#2a160c'], hook: P.title, music: { scale: [0, 3, 5, 7, 10, 12], beat: 600, wave: 'sine' },
  levels: LV.map(() => ({ chapter: P.title })), levelsName: 'Rounds',
  touch: { buttons: [] }, keys: { Enter: 'a' },
  how: ['Tap a word on the left, then tap what it means on the right. You can also drag a word onto its meaning.', 'A right pair joins with a green string, and the meaning is written out at the bottom.', 'A wrong pair shakes. Nothing is lost, just try again. No mistakes earns 3 stars.'],
  controls: [['Choose a word', 'Arrows|Space', 'Tap', 'D-pad A'], ['Choose a meaning', 'Arrows|Space', 'Tap', 'D-pad A']],
  challenges: [{ t: 'Finish a round with no mistakes', if: o => o.win && o.perfect }, { t: 'Finish every round', if: (o, M) => LV.every((_, i) => (M.stars[i] || 0) > 0) }],
  resize(w, h) {
    const port = h > w * 1.05, n = max(3, s ? s.set.length : PER), top = h < 480 ? 58 : 84, bot = (h < 480 ? 56 : 86);
    V.port = port; V.gap = h < 480 ? 8 : 14;
    V.rh = min(110, max(44, (h - top - bot - (n - 1) * V.gap - 20) / n));
    const side = h < 480 ? 130 : 0, inner = min(w - 40 - side, 980); V.mid = port ? 14 : min(90, inner * .09); V.cw = port ? inner * .36 : inner * .32; V.mw = inner - V.cw - V.mid;
    V.x0 = side ? side + 10 : (w - inner) / 2; V.y0 = top + 10; V.fs = max(14, min(22, V.rh * .26, w / 28));
  },
  draw, step, robot, pointer,
  start(l, o) { fx.length = 0; if (note) { note.hidden = true; } begin(l, o?.demo); K.size(); if (!l && !o?.demo) cap('Tap a word, then tap what it means.'); },
  demo() { begin(0, true); },
  state: () => s && !s.demo && !s.after ? s : null,
  load(q) { if (!q?.set || q.l !== K.level || q.set.some(i => !PAIRS[i])) return false; s = q; s.wrong = null; s.selL = s.selR = -1; },
  status: () => s ? `${s.done.length} pairs matched` : '',
  init() {
    note = document.createElement('div'); note.id = 'plnote'; note.hidden = true; note.setAttribute('role', 'status');
    const st = document.createElement('style');
    st.textContent = `#plnote{position:absolute;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));width:min(760px,calc(100% - 24px));background:#fff8e6;border:3px solid #2a160c;border-radius:12px;padding:8px 14px;font:500 clamp(15px,2vw,19px)/1.35 Rubik,sans-serif;color:#17121c;z-index:3;text-align:center;box-shadow:0 4px 0 #2a160c}#plnote b{color:#1f6b31}body:not(.playing) #plnote{display:none}#plnote.tip{background:#2a160c;color:#fff8e6;font-weight:600}`;
    document.head.append(st); document.querySelector('#stage').append(note);
  },
});
K.boot().then(() => {
  if (MODE === 'demo') { window.kitSkip = 1; K.start(0, { demo: true }); K.speed = .9; window.game.robot = 'film'; cap('Tap a word on the left…'); }
  else if (MODE === 'play') { window.kitSkip = 1; if (window.game.spot) K.carry(); else K.act('go'); tell('started'); }
  tell('ready');
});
