// GATE GLIDER: a learning game for any topic. Fly, catch sparks, then steer through the gate with the right answer.
// Wrong answers stop the game and explain why. The questions come from the hub's topic pack (games/_shared/pack.js).
import { Kit, rng, esc } from '../../core/kit.js';
import { getPack, MODE, tell, mix, wrap } from '../_shared/pack.js';
const { min, max, abs, sin, cos, PI, hypot, round, ceil } = Math;
const P = getPack(), ITEMS = P.items.length ? P.items : P.terms.map((t, i, all) => termQ(t, i, all));
// a pack with only key words still works: "What does X mean?"
function termQ([w, m], i, all) { const others = all.filter((_, j) => j !== i).slice(0, 3).map(t => t[1]); const o = [m, ...others]; return { q: `What does “${w}” mean?`, o, a: 0, why: `${w}: ${m}.` }; }
const PER = ITEMS.length <= 6 ? ITEMS.length : 5, LV = [];
for (let i = 0; i < ITEMS.length && LV.length < 8; i += PER) { const n = ITEMS.length - i; LV.push(i + PER > ITEMS.length && n < 3 && LV.length ? null : [...Array(min(PER, n)).keys()].map(k => i + k)); }
while (LV.length && !LV[LV.length - 1]) { LV.pop(); }
// any leftover questions join the last flight
{ const used = new Set(LV.flat()); const rest = ITEMS.map((_, i) => i).filter(i => !used.has(i)); if (rest.length && LV.length) LV[LV.length - 1].push(...rest); }
const LETTERS = 'ABCD', FLY = 5.2, SPD = .26; // FLY: seconds of open sky between questions; SPD: screen widths per second
let K, s = null, T = 0, V = { top: 150, bot: 600, gx: 60, r: 24, stop: .5, gxn: .1 }, fx = [], qbox, filmCards = 0;

// ---------------------------------------------------------------- 1. RULES (plain numbers only; x is 0..1 of the screen width, y is 0..1 of the sky band)
function begin(l, demo) {
  const R = rng(l * 131 + 7 + (demo ? 999 : 0));
  const list = demo ? [0, 1, 2].filter(i => i < ITEMS.length) : LV[l].slice();
  s = { l, demo: !!demo, list: mix(list, R), k: 0, phase: 'fly', t: 0, y: .5, vy: 0, sel: 0, ty: null, sp: [], cl: [], gx: 0, sparks: 0, right: 0, miss: [], perm: [], seed: (R() * 1e9) | 0, n: 0 };
  makeSky();
}
function makeSky() {
  const R = rng(s.seed + s.k * 17);
  s.sp = []; s.cl = [];
  for (let i = 0; i < 7; i++) s.sp.push({ x: 1.05 + i * .17 + R() * .06, y: .12 + R() * .76, got: 0 });
  for (let i = 0; i < 2; i++) s.cl.push({ x: 1.3 + i * .45 + R() * .2, y: .15 + R() * .7, hit: 0 });
  s.phase = 'fly'; s.t = 0; s.gx = 0;
}
const item = () => ITEMS[s.list[s.k]];
function ask() {
  const it = item(), R = rng(s.seed + s.k * 29);
  s.perm = mix(it.o.map((_, i) => i), R); s.phase = 'ask'; s.t = 0; s.bx = 1.15; s.sel = laneAt(s.y); s.pick = -1;
}
const lanes = () => (s.perm || []).length || 1;
const laneY = i => (i + .5) / lanes();
const laneAt = y => max(0, min(lanes() - 1, Math.floor(y * lanes())));
function go(i) { if (s.phase !== 'ask' || s.bx > V.stop + .07) return; s.sel = i; s.pick = i; s.phase = 'go'; s.t = 0; K.sfx('whoosh'); K.coach(''); }
function judge() {
  const it = item(), chosen = s.perm[s.pick], ok = chosen === it.a;
  s.phase = 'result'; s.t = 0; s.ok = ok;
  if (ok) { s.right++; K.sfx('good'); burst(); }
  else {
    s.miss.push(s.list[s.k]); K.sfx('bad'); K.shake(.5);
    K.card({ title: 'Not quite', html: `<p>You picked <b>${LETTERS[s.pick]}. ${esc(it.o[chosen])}</b></p><p>The answer is <b>${LETTERS[s.perm.indexOf(it.a)]}. ${esc(it.o[it.a])}</b></p>${it.why ? `<p>${esc(it.why)}</p>` : ''}`, buttons: [['Got it', null, 'go']] });
    if (s.demo) { const n = ++filmCards; setTimeout(() => { if (n === filmCards && K.cardOpen()) document.querySelector('#card .col button')?.click(); }, 5200); }
  }
}
function next() {
  s.k++;
  if (s.k < s.list.length) { makeSky(); return; }
  if (s.demo) { tell('demo-done'); begin(0, true); K.coach('Catch the sparks: steer up and down.'); return; }
  const n = s.list.length, pc = s.right / n, stars = s.right === n ? 3 : pc >= .8 ? 2 : pc >= .6 ? 1 : 0, win = pc >= .6;
  const missed = s.miss.map(i => ({ q: ITEMS[i].q, answer: ITEMS[i].o[ITEMS[i].a], why: ITEMS[i].why }));
  tell('end', { game: 'gate-glider', win, right: s.right, total: n, sparks: s.sparks, level: s.l, missed });
  K.end({ win, stars, perfect: s.right === n, sparks: s.sparks, title: win ? (stars === 3 ? 'Every gate right' : 'Flight done') : 'Not there yet',
    text: `${s.right} of ${n} right, ${s.sparks} sparks.` + (missed.length ? `<br><small>Look again at: ${missed.map(m => esc(m.q)).join(' · ')}</small>` : ''),
    names: ['6 in 10 right', '8 in 10 right', 'All right'] });
}
function step(dt) {
  const I = K.input; s.t += dt; T += dt;
  if (s.phase === 'fly') {
    // steer: keys, stick, or a finger/mouse held on the sky
    if (s.ty != null) s.vy += ((s.ty - s.y) * 9 - s.vy) * min(1, dt * 10);
    else s.vy += (I.y * 1.1 - s.vy) * min(1, dt * 9);
    s.y = max(.04, min(.96, s.y + s.vy * dt));
    for (const p of s.sp) { p.x -= SPD * dt; if (!p.got && abs(p.x - V.gxn) < .035 && abs(p.y - s.y) < .07) { p.got = 1; s.sparks++; K.sfx('coin', 1 + (s.sparks % 8) * .05); } }
    for (const c of s.cl) { c.x -= SPD * .8 * dt; if (!c.hit && abs(c.x - V.gxn) < .05 && abs(c.y - s.y) < .09) { c.hit = 1; s.sparks = max(0, s.sparks - 3); K.sfx('hit'); K.shake(.4); K.say('Storm cloud: 3 sparks lost', 1400); } }
    if (s.t > FLY) ask();
  } else if (s.phase === 'ask') {
    if (s.t < dt * 1.5 && !s.demo) K.coach('');
    s.bx = max(V.stop, s.bx - dt * .9);
    if (I.hit('up')) s.sel = max(0, s.sel - 1);
    if (I.hit('down')) s.sel = min(lanes() - 1, s.sel + 1);
    ['c', 'd', 'lb', 'rb'].forEach((a, i) => { if (I.hit(a) && i < lanes()) go(i); });
    if (I.hit('a')) go(s.sel);
    s.y += (laneY(s.sel) - s.y) * min(1, dt * 8);
  } else if (s.phase === 'go') {
    s.y += (laneY(s.pick) - s.y) * min(1, dt * 10); s.gx = min(1, s.t / .7);
    if (s.t > .7) judge();
  } else if (s.phase === 'result') {
    s.gx = min(1.4, s.gx + dt * 1.2);
    if (s.t > (s.ok ? (s.demo ? 4.2 : 3.2) : .4)) next();
  }
  for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; f.life -= dt; }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].life <= 0) fx.splice(i, 1);
  hud();
}
function burst() { const x = bannerX() + 20, y = py(laneY(s.pick)); for (let i = 0; i < 26; i++) { const a = Math.random() * PI * 2, v = 80 + Math.random() * 220; fx.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 120, life: .7 + Math.random() * .5 }); } }
function hud() {
  const n = s.list.length;
  K.hud(`<div class="chip">${s.demo ? 'How to play' : `Question ${min(s.k + 1, n)}/${n}`}</div><div class="chip s">✦ ${s.sparks}</div>`);
  const showQ = ['ask', 'go', 'result'].includes(s.phase) && !!item();
  if (qbox) { qbox.hidden = !showQ || game.mode !== 'play'; if (showQ) { const it = item(), done = s.phase === 'result' && s.ok, t = done ? `<b>Right.</b> ${esc(it.why || '')}` : esc(it.q); if (qbox.dataset.t !== t) { qbox.dataset.t = t; qbox.classList.toggle('ok', done); qbox.innerHTML = `<small>${done ? esc(it.o[it.a]) : esc(P.title)}</small>${t}`; } } }
}

// ---------------------------------------------------------------- 2. PICTURE
const px = x => x * K.w, py = y => V.top + y * (V.bot - V.top);
const bannerX = () => px(s.bx ?? 1.2);
function draw(x, dt) {
  if (!s) return; const w = K.w, h = K.h;
  // sky, hills and slow clouds behind everything
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd0ee'); g.addColorStop(.7, '#cdeefa'); g.addColorStop(1, '#f6f0d8'); x.fillStyle = g; x.fillRect(-20, -20, w + 40, h + 40);
  const drift = T * 14;
  x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const cx = ((i * 337 - drift * (1 + i % 3 * .4)) % (w + 300) + w + 300) % (w + 300) - 150, cy = 40 + (i * 97) % (h * .5); puff(x, cx, cy, 30 + i % 3 * 12, false); }
  x.fillStyle = '#9ccf7a'; hills(x, h * .88, 40, .002, drift * .6); x.fillStyle = '#76b35b'; hills(x, h * .94, 30, .004, drift);
  x.lineJoin = 'round'; x.lineCap = 'round';
  if (s.phase === 'fly') {
    for (const c of s.cl) if (c.x > -.1 && c.x < 1.15) { x.fillStyle = c.hit ? '#9aa3b5' : '#6f7891'; x.strokeStyle = '#17121c'; x.lineWidth = 3; puff(x, px(c.x), py(c.y), V.r * 1.25, true); x.fillStyle = '#ffd23f'; bolt(x, px(c.x), py(c.y) + V.r * .9, V.r * .5); }
    for (const p of s.sp) if (!p.got && p.x > -.05 && p.x < 1.1) star(x, px(p.x), py(p.y), V.r * .5, T * 3 + p.y * 9);
  }
  if (s.phase !== 'fly' && item()) banners(x);
  // glider
  const gx = V.gx + s.gx * (bannerX() - V.gx + 30), gy = py(s.y);
  x.save(); x.translate(gx, gy); x.rotate(max(-.5, min(.5, s.vy * .5)) + sin(T * 3) * .03);
  x.fillStyle = '#fff'; x.strokeStyle = '#17121c'; x.lineWidth = 3;
  const r = V.r; x.beginPath(); x.moveTo(r * 1.3, 0); x.lineTo(-r, -r * .8); x.lineTo(-r * .55, 0); x.lineTo(-r, r * .8); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ff7a4d'; x.beginPath(); x.moveTo(r * 1.3, 0); x.lineTo(-r * .55, 0); x.lineTo(-r, r * .8); x.closePath(); x.fill(); x.stroke();
  x.restore();
  // a dotted trail
  x.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 1; i < 6; i++) { x.beginPath(); x.arc(gx - V.r - i * V.r * .7, gy + sin(T * 6 - i) * 3, max(1.5, 5 - i * .7), 0, 7); x.fill(); }
  for (const f of fx) { x.globalAlpha = max(0, min(1, f.life * 2)); star(x, f.x, f.y, 6, f.life * 9); } x.globalAlpha = 1;
}
function banners(x) {
  const it = item(), n = lanes(), bx = bannerX(), bw = min(K.w - bx - 14, 760), lh = (V.bot - V.top) / n, pad = min(10, lh * .12);
  const fs = max(15, min(26, lh * .3, K.w / 30));
  for (let i = 0; i < n; i++) {
    const y0 = py(i / n) + pad, hh = lh - pad * 2, opt = s.perm[i], sel = (s.phase === 'ask' ? s.sel : s.pick) === i;
    const shown = s.phase === 'result' && (opt === it.a || i === s.pick);
    x.fillStyle = shown ? (opt === it.a ? '#c9f2b6' : '#ffd0c4') : sel ? '#fff2a8' : '#fff8e6'; x.strokeStyle = '#17121c'; x.lineWidth = sel ? 5 : 3;
    rr(x, bx, y0, bw, hh, 14); x.fill(); x.stroke();
    // the gate opening on the left edge of each card
    x.fillStyle = '#17121c'; x.fillRect(bx - 4, y0 + hh * .2, 8, hh * .6);
    const cr = min(hh * .32, 22), cx = bx + 14 + cr, cy = y0 + hh / 2;
    x.fillStyle = sel ? '#ff7a4d' : '#2f6fb2'; x.beginPath(); x.arc(cx, cy, cr, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.font = `800 ${round(cr * 1.1)}px Rubik, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(LETTERS[i], cx, cy + 1);
    x.fillStyle = '#17121c'; x.textAlign = 'left';
    const tx = cx + cr + 12, [lines, f] = fit(x, it.o[opt], bw - (tx - bx) - 40, hh - 8, fs);
    lines.forEach((ln, j) => x.fillText(ln, tx, cy + (j - (lines.length - 1) / 2) * f * 1.2));
    if (shown) { x.lineWidth = 5; x.strokeStyle = opt === it.a ? '#1f7a33' : '#b3261e'; const mx = bx + bw - 26, my = cy; x.beginPath(); if (opt === it.a) { x.moveTo(mx - 10, my); x.lineTo(mx - 3, my + 8); x.lineTo(mx + 11, my - 10); } else { x.moveTo(mx - 9, my - 9); x.lineTo(mx + 9, my + 9); x.moveTo(mx + 9, my - 9); x.lineTo(mx - 9, my + 9); } x.stroke(); }
  }
}
// the whole answer must always show: shrink the words until they fit, never cut them
function fit(x, text, w, hh, fs) {
  for (let f = round(fs); f >= 11; f--) { x.font = `600 ${f}px Rubik, sans-serif`; const L = wrap(x, text, w, 99); if (L.length * f * 1.2 <= hh) return [L, f]; }
  x.font = '600 11px Rubik, sans-serif'; return [wrap(x, text, w, 99), 11];
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function puff(x, cx, cy, r, line) { x.beginPath(); x.arc(cx - r * .6, cy + r * .15, r * .55, 0, 7); x.arc(cx, cy - r * .2, r * .7, 0, 7); x.arc(cx + r * .65, cy + r * .1, r * .5, 0, 7); x.fill(); if (line) { x.beginPath(); x.ellipse(cx, cy + r * .1, r * 1.15, r * .62, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(cx, cy + r * .1, r * 1.1, r * .58, 0, 0, 7); x.fill(); } }
function hills(x, base, amp, f, off) { x.beginPath(); x.moveTo(-10, K.h + 10); for (let i = -10; i <= K.w + 10; i += 12) x.lineTo(i, base - amp * (.6 + .4 * sin((i + off) * f * 6.28 / 3) * sin((i + off) * f * 2))); x.lineTo(K.w + 10, K.h + 10); x.fill(); }
function star(x, cx, cy, r, a) { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#ffd23f'; x.strokeStyle = '#17121c'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r; x.lineTo(cos(i * PI / 5 - PI / 2) * q, sin(i * PI / 5 - PI / 2) * q); } x.closePath(); x.fill(); x.stroke(); x.restore(); }
function bolt(x, cx, cy, r) { x.beginPath(); x.moveTo(cx, cy - r * .2); x.lineTo(cx - r * .5, cy + r * .5); x.lineTo(cx, cy + r * .4); x.lineTo(cx - r * .2, cy + r * 1.1); x.lineTo(cx + r * .5, cy + r * .2); x.lineTo(cx, cy + r * .3); x.closePath(); x.fill(); x.stroke(); }

// ---------------------------------------------------------------- 3. ROBOT (presses the same buttons as a person). 'film' is the demo the hub shows.
function robot(r) {
  const film = r === 'film', sk = film ? .9 : r.s, R = film ? (robot.R ??= rng(5)) : (r.R ??= rng(r.seed || 1)), I = K.input;
  if (s.phase === 'fly') {
    let best = null, bd = 9; for (const p of s.sp) if (!p.got && p.x > V.gxn) { const d = p.x - V.gxn; if (d < bd) { bd = d; best = p; } }
    const want = best ? best.y : .5, err = (1 - sk) * .25 * sin(s.t * 2 + (r.seed || 0));
    s.ty = null; I.y = max(-1, min(1, (want + err - s.y) * 6));
    if (film) { if (s.t < .1) K.coach('Catch the sparks: steer up and down. Keep away from storm clouds.'); }
  } else if (s.phase === 'ask') {
    I.y = 0;
    const think = film ? 3.2 : .3 + (1 - sk) * .8;
    if (film && s.t < .05) K.coach('Read the question at the top. Move to the gate you think is right.');
    if (s.t > think && s.bx <= V.stop + .07) {
      if (s.rpick == null || s.rk !== s.k) { const it = item(); s.rk = s.k; s.rpick = (film ? s.k !== 1 : R() < sk) ? s.perm.indexOf(it.a) : (s.perm.indexOf(it.a) + 1) % lanes(); }
      if (s.sel !== s.rpick) { if (s.t % .45 < 1 / 60 || !film) { K.press(s.sel < s.rpick ? 'down' : 'up', true); K.press(s.sel < s.rpick ? 'down' : 'up', false); } }
      else if (!film || s.t > think + 1.6) { if (film) K.coach('Then press Fly, or tap the gate.'); K.press('a', true); K.press('a', false); }
    }
  }
}

// ---------------------------------------------------------------- the kit
function pointer(kind, p) {
  if (!s) return;
  const yn = max(0, min(1, (p.y - V.top) / (V.bot - V.top)));
  if (s.phase === 'fly') { if (kind === 'down' || kind === 'move' && K.input.p.down) s.ty = yn; if (kind === 'up' || kind === 'cancel') s.ty = null; }
  else if (s.phase === 'ask' && kind === 'down') { const i = laneAt(yn); if (p.x >= bannerX() - 30) go(i); else { s.sel = i; } }
}
K = new Kit({
  slug: 'gg-' + P.id, name: 'Gate Glider', what: 'a flying quiz about ' + P.title, material: 'chalk', ink: ['#ffd23f', '#17121c'], hook: P.title, music: { scale: [0, 2, 4, 7, 9, 12], beat: 520 },
  levels: LV.map(() => ({ chapter: P.title })), levelsName: 'Flights',
  keys: { '1': 'c', '2': 'd', '3': 'lb', '4': 'rb', f: 'a' }, touch: { buttons: [['a', 'Fly']] },
  how: ['Steer up and down to catch sparks. Storm clouds take 3 sparks.', 'A question appears at the top. Gates slide in, one for each answer.', 'Move to the gate you think is right and press <b>Fly</b>, or just tap the gate.', 'Wrong gate? The game stops and explains the right answer. Nothing to lose by guessing.', 'Get 6 in 10 right to finish a flight. All right earns 3 stars.'],
  controls: [['Steer', 'W S|Up Down', 'Drag on the sky', 'Left stick'], ['Pick a gate', '1 2 3 4|Up Down', 'Tap the gate', 'D-pad'], ['Fly through', 'Space|Enter', 'Fly', 'A']],
  challenges: [{ t: 'Finish a flight with every answer right', if: o => o.win && o.perfect }, { t: 'Catch 25 sparks in one flight', if: o => (o.sparks || 0) >= 25 }, { t: 'Finish every flight', if: (o, M) => LV.every((_, i) => (M.stars[i] || 0) > 0) }],
  resize(w, h) {
    const port = h > w, small = h < 480; V.r = max(18, min(40, min(w, h) * .06));
    const qh = qbox && !qbox.hidden ? qbox.offsetHeight : (port ? 110 : 80);
    V.top = (small ? 6 : 64) + qh + 10; V.bot = h - (matchMedia('(pointer: coarse)').matches ? (port ? 110 : 70) : 30);
    if (V.bot - V.top < 160) V.top = max(60, V.bot - 160);
    V.gx = w * (port ? .1 : .12) + V.r; V.gxn = V.gx / w; V.stop = port ? max(.28, (V.gx + V.r * 2.4) / w) : .5;
  },
  draw(x, dt) { if (qbox && !qbox.hidden && abs(qbox.offsetHeight + (K.h < 480 ? 6 : 64) + 10 - V.top) > 4) K.size(); draw(x, dt); },
  step, robot, pointer,
  start(l, o) { fx.length = 0; begin(l, o?.demo); if (!l && !o?.demo) K.coach('Catch the sparks. A question comes next.'); },
  demo() { begin(0, true); },
  state: () => s && !s.demo ? s : null,
  load(q) { if (!q?.list || q.l !== K.level || q.list.some(i => !ITEMS[i])) return false; s = q; if (['go', 'result'].includes(s.phase)) { s.k = max(0, s.k); s.phase === 'result' ? next() : ask(); } },
  status: () => s ? `${s.right} right so far` : '',
  init() {
    qbox = document.createElement('div'); qbox.id = 'ggq'; qbox.hidden = true; qbox.setAttribute('role', 'status');
    const st = document.createElement('style');
    st.textContent = `#ggq{position:absolute;left:50%;transform:translateX(-50%);top:64px;width:min(760px,calc(100% - 24px));background:#fff8e6;border:3px solid #17121c;border-radius:14px;padding:10px 16px;font:600 clamp(16px,2.3vw,22px)/1.3 Rubik,sans-serif;color:#17121c;box-shadow:0 4px 0 #17121c;z-index:3;text-align:center}#ggq small{display:block;font-size:13px;font-weight:600;opacity:.65;margin-bottom:2px}#coach{top:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 104px)!important}@media (pointer:fine){#coach{bottom:28px!important}}#ggq.ok{background:#dcf5cf;border-color:#1f6b31;font-size:clamp(15px,2vw,19px);font-weight:500}#ggq.ok b{color:#1f6b31}@media (max-height:479px){#ggq{top:6px;left:150px;right:132px;width:auto;transform:none;padding:6px 12px;font-size:15px}#ggq.ok{font-size:14px}}.gg-say small{display:block;max-width:34em;font-size:.72em;line-height:1.35;margin-top:4px}`;
    document.head.append(st); document.querySelector('#stage').append(qbox);
  },
});
K.boot().then(() => {
  if (MODE === 'demo') { window.kitSkip = 1; K.start(0, { demo: true }); K.speed = .8; window.game.robot = 'film'; }
  else if (MODE === 'play') { window.kitSkip = 1; const g = window.game; if (g.spot) g.K.carry(); else K.act('go'); tell('started'); }
  tell('ready');
});
