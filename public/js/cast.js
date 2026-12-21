// The cast: cute animal hosts drawn entirely in code (SVG), one per subject.
// Flat colours, thick dark outline, dot eyes, rosy cheeks. Each host can blink, change mood and talk.
// Usage: const host = createHost(el, { subject: "physics" }); host.say("Hi!"); host.talk(true); host.mood("wow");

const INK = "#3b2a24";
const S = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

// Each animal: back (ears etc.), head shape, face patches, eye placement and colours.
const ANIMALS = {
  fox: { name: "Fennec", col: "#f08a3c",
    back: `<path d="M22 40 L28 6 L52 28 Z" fill="#f08a3c" ${S}/><path d="M28 14 L31 26 L42 28 Z" fill="#3b2a24"/>
           <path d="M98 40 L92 6 L68 28 Z" fill="#f08a3c" ${S}/><path d="M92 14 L89 26 L78 28 Z" fill="#3b2a24"/>`,
    head: `<path d="M60 24 C92 24 106 46 104 70 C102 94 84 108 60 108 C36 108 18 94 16 70 C14 46 28 24 60 24 Z" fill="#f08a3c" ${S}/>`,
    patch: `<path d="M18 74 C30 70 46 76 60 92 C74 76 90 70 102 74 C98 96 82 106 60 106 C38 106 22 96 18 74 Z" fill="#fff8ef"/>`,
    eyeY: 66, nose: true },
  owl: { name: "Hoot", col: "#a0724a",
    back: `<path d="M24 34 L22 10 L44 26 Z" fill="#8a5e38" ${S}/><path d="M96 34 L98 10 L76 26 Z" fill="#8a5e38" ${S}/>`,
    head: `<ellipse cx="60" cy="66" rx="44" ry="42" fill="#a0724a" ${S}/>`,
    patch: `<circle cx="42" cy="62" r="17" fill="#fff8ef" ${S}/><circle cx="78" cy="62" r="17" fill="#fff8ef" ${S}/>
            <path d="M40 92 Q60 104 80 92" fill="none" stroke="#7a5233" stroke-width="3"/><path d="M46 99 Q60 108 74 99" fill="none" stroke="#7a5233" stroke-width="3"/>`,
    eyeY: 62, eyeX: 18, beak: true },
  frog: { name: "Ribbit", col: "#7cc36a",
    back: `<circle cx="36" cy="34" r="17" fill="#7cc36a" ${S}/><circle cx="84" cy="34" r="17" fill="#7cc36a" ${S}/>`,
    head: `<ellipse cx="60" cy="70" rx="46" ry="36" fill="#7cc36a" ${S}/>`,
    patch: `<ellipse cx="60" cy="88" rx="30" ry="14" fill="#c8eab4"/>`,
    eyeY: 34, eyeX: 24, eyeWhite: true },
  cow: { name: "Moo", col: "#fdfaf4",
    back: `<path d="M30 30 Q24 12 34 8 Q36 22 40 28 Z" fill="#f1e2b8" ${S}/><path d="M90 30 Q96 12 86 8 Q84 22 80 28 Z" fill="#f1e2b8" ${S}/>
           <ellipse cx="14" cy="50" rx="14" ry="8" fill="#fdfaf4" ${S} transform="rotate(-20 14 50)"/><ellipse cx="106" cy="50" rx="14" ry="8" fill="#fdfaf4" ${S} transform="rotate(20 106 50)"/>`,
    head: `<path d="M60 24 C90 24 100 44 98 66 C96 92 82 108 60 108 C38 108 24 92 22 66 C20 44 30 24 60 24 Z" fill="#fdfaf4" ${S}/>`,
    patch: `<path d="M30 34 C40 28 52 34 48 46 C44 56 30 54 26 46 Z" fill="#6b4a36"/><path d="M84 40 C92 40 96 50 90 54 C84 58 78 50 84 40 Z" fill="#6b4a36"/>
            <ellipse cx="60" cy="90" rx="26" ry="15" fill="#f6b8b8" ${S}/><ellipse cx="51" cy="90" rx="3" ry="4" fill="${INK}"/><ellipse cx="69" cy="90" rx="3" ry="4" fill="${INK}"/>`,
    eyeY: 60, mouthY: 97, noBlush: false, cowMouth: true },
  panda: { name: "Bao", col: "#ffffff",
    back: `<circle cx="28" cy="32" r="15" fill="#2e2a2b" ${S}/><circle cx="92" cy="32" r="15" fill="#2e2a2b" ${S}/>`,
    head: `<ellipse cx="60" cy="68" rx="46" ry="40" fill="#ffffff" ${S}/>`,
    patch: `<ellipse cx="41" cy="66" rx="12" ry="15" fill="#2e2a2b" transform="rotate(25 41 66)"/><ellipse cx="79" cy="66" rx="12" ry="15" fill="#2e2a2b" transform="rotate(-25 79 66)"/>`,
    eyeY: 64, eyeLight: true, nose: true },
  cat: { name: "Ginger", col: "#f4a64a",
    back: `<path d="M20 46 L24 10 L50 30 Z" fill="#f4a64a" ${S}/><path d="M28 20 L30 32 L40 31 Z" fill="#f6b8b8"/>
           <path d="M100 46 L96 10 L70 30 Z" fill="#f4a64a" ${S}/><path d="M92 20 L90 32 L80 31 Z" fill="#f6b8b8"/>`,
    head: `<ellipse cx="60" cy="68" rx="46" ry="40" fill="#f4a64a" ${S}/>`,
    patch: `<path d="M52 30 L54 42 M60 28 L60 42 M68 30 L66 42" stroke="#c9752a" stroke-width="4" stroke-linecap="round"/>
            <path d="M40 84 Q60 100 80 84 Q80 104 60 104 Q40 104 40 84 Z" fill="#fff8ef"/>
            <path d="M14 76 L32 78 M14 86 L32 84 M106 76 L88 78 M106 86 L88 84" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    eyeY: 66, nose: true },
  turtle: { name: "Shelly", col: "#8fcf7f",
    back: `<path d="M8 80 C8 40 32 16 60 16 C88 16 112 40 112 80 Z" fill="#c58f4a" ${S}/>
           <path d="M30 40 L44 30 L60 36 L76 30 L90 40 M44 30 L46 18 M76 30 L74 18 M60 36 L60 16" fill="none" stroke="#8a5e2a" stroke-width="3"/>`,
    head: `<ellipse cx="60" cy="74" rx="38" ry="34" fill="#8fcf7f" ${S}/>`,
    patch: `<ellipse cx="60" cy="92" rx="20" ry="10" fill="#c8eab4"/>`,
    eyeY: 70 },
  rabbit: { name: "Digit", col: "#f3ede6",
    back: `<ellipse cx="42" cy="26" rx="11" ry="27" fill="#f3ede6" ${S} transform="rotate(-10 42 26)"/><ellipse cx="42" cy="28" rx="5" ry="18" fill="#f6b8b8" transform="rotate(-10 42 28)"/>
           <ellipse cx="78" cy="26" rx="11" ry="27" fill="#f3ede6" ${S} transform="rotate(10 78 26)"/><ellipse cx="78" cy="28" rx="5" ry="18" fill="#f6b8b8" transform="rotate(10 78 28)"/>`,
    head: `<ellipse cx="60" cy="72" rx="44" ry="37" fill="#f3ede6" ${S}/>`,
    patch: `<ellipse cx="60" cy="90" rx="19" ry="12" fill="#ffffff"/>`,
    eyeY: 66, nose: true },
  parrot: { name: "Polly", col: "#3fb85f",
    back: `<path d="M50 34 Q44 6 58 2 Q58 18 62 30 Z" fill="#e2463b" ${S}/><path d="M60 32 Q64 4 78 6 Q70 20 68 34 Z" fill="#f2b705" ${S}/>`,
    head: `<ellipse cx="60" cy="70" rx="42" ry="38" fill="#3fb85f" ${S}/>`,
    patch: `<ellipse cx="40" cy="62" rx="13" ry="12" fill="#ffffff"/><ellipse cx="80" cy="62" rx="13" ry="12" fill="#ffffff"/><ellipse cx="60" cy="96" rx="22" ry="9" fill="#f2b705"/>`,
    eyeY: 62, eyeX: 20, beak: true, noBlush: true },
  mouse: { name: "Byte", col: "#b9bcc7",
    back: `<circle cx="24" cy="38" r="21" fill="#b9bcc7" ${S}/><circle cx="24" cy="38" r="12" fill="#f6b8b8"/><circle cx="96" cy="38" r="21" fill="#b9bcc7" ${S}/><circle cx="96" cy="38" r="12" fill="#f6b8b8"/>`,
    head: `<ellipse cx="60" cy="72" rx="40" ry="36" fill="#b9bcc7" ${S}/>`,
    patch: `<ellipse cx="60" cy="90" rx="20" ry="13" fill="#e6e8ee"/><path d="M18 84 L36 86 M18 94 L36 90 M102 84 L84 86 M102 94 L84 90" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    eyeY: 68, nose: true },
  bear: { name: "Atlas", col: "#a86b3c",
    back: `<circle cx="30" cy="32" r="15" fill="#a86b3c" ${S}/><circle cx="30" cy="32" r="7" fill="#e0b48a"/><circle cx="90" cy="32" r="15" fill="#a86b3c" ${S}/><circle cx="90" cy="32" r="7" fill="#e0b48a"/>`,
    head: `<ellipse cx="60" cy="70" rx="45" ry="39" fill="#a86b3c" ${S}/>`,
    patch: `<ellipse cx="60" cy="88" rx="22" ry="15" fill="#e8c9a0"/>`,
    eyeY: 64, nose: true },
  lion: { name: "Leo", col: "#f2b544",
    back: `<path d="M60 8 L70 20 L86 14 L88 30 L104 32 L98 46 L112 58 L100 68 L110 82 L94 88 L96 104 L80 102 L72 116 L60 106 L48 116 L40 102 L24 104 L26 88 L10 82 L20 68 L8 58 L22 46 L16 32 L32 30 L34 14 L50 20 Z" fill="#c9722e" ${S}/><circle cx="32" cy="38" r="9" fill="#f2b544" ${S}/><circle cx="88" cy="38" r="9" fill="#f2b544" ${S}/>`,
    head: `<ellipse cx="60" cy="66" rx="38" ry="35" fill="#f2b544" ${S}/>`,
    patch: `<ellipse cx="60" cy="84" rx="18" ry="12" fill="#fff1d6"/>`,
    eyeY: 62, nose: true },
};

export const SUBJECT_HOST = { chemistry: "fox", biology: "frog", agriculture: "cow", hsb: "panda", physics: "owl", "integrated-science": "cat", "environmental-science": "turtle", mathematics: "rabbit", "english-a": "parrot", "information-technology": "mouse", geography: "bear", "principles-of-business": "lion" };
export const HOSTS = Object.fromEntries(Object.entries(ANIMALS).map(([k, a]) => [k, a.name]));
export const MOODS = ["happy", "talk", "wow", "think", "sad", "wink", "cheer"];

function eyes(a, mood, blink) {
  const y = a.eyeY, dx = a.eyeX || 17, L = 60 - dx, R = 60 + dx;
  const ink = a.eyeLight ? "#fff" : INK;
  let out = "";
  if (a.eyeWhite) out += `<circle cx="${L}" cy="${y}" r="11" fill="#fff" ${S}/><circle cx="${R}" cy="${y}" r="11" fill="#fff" ${S}/>`;
  const arc = (x, up = true) => `<path d="M${x - 6} ${y + (up ? 2 : -2)} Q${x} ${y + (up ? -6 : 6)} ${x + 6} ${y + (up ? 2 : -2)}" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`;
  const dot = (x, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink === "#fff" ? INK : ink}"/>${ink === "#fff" ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="2"/>` : ""}<circle cx="${x + 1.8}" cy="${y - 1.8}" r="${r * 0.34}" fill="#fff"/>`;
  if (blink) return out + `<path d="M${L - 6} ${y} H${L + 6} M${R - 6} ${y} H${R + 6}" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>`;
  if (mood === "happy" || mood === "cheer") return out + arc(L) + arc(R);
  if (mood === "wink") return out + dot(L) + arc(R);
  if (mood === "wow") return out + dot(L, 7) + dot(R, 7);
  if (mood === "sad") return out + dot(L) + dot(R) + `<path d="M${L - 7} ${y - 11} L${L + 5} ${y - 8} M${R + 7} ${y - 11} L${R - 5} ${y - 8}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  if (mood === "think") return out + `<circle cx="${L + 2}" cy="${y - 2}" r="5" fill="${ink === "#fff" ? INK : ink}"/><circle cx="${R + 2}" cy="${y - 2}" r="5" fill="${ink === "#fff" ? INK : ink}"/>` + `<path d="M${R - 7} ${y - 13} Q${R} ${y - 17} ${R + 7} ${y - 12}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  return out + dot(L) + dot(R);
}
function mouth(a, mood, open) {
  const y = a.mouthY || (a.beak ? 84 : (a.eyeY + 20)); const x = 60;
  let nose = "";
  if (a.nose) nose = `<path d="M${x - 5} ${y - 9} Q${x} ${y - 4} ${x + 5} ${y - 9} Q${x} ${y - 12} ${x - 5} ${y - 9} Z" fill="${INK}"/>`;
  if (a.beak) nose = `<path d="M${x - 7} ${y - 10} L${x + 7} ${y - 10} L${x} ${y - 1} Z" fill="#f2a33a" ${S}/>`;
  if (open || mood === "wow" || mood === "cheer") {
    const r = mood === "wow" ? 6 : open === 2 ? 7 : 5;
    return nose + `<ellipse cx="${x}" cy="${y + 3}" rx="${mood === "cheer" ? 9 : r}" ry="${r}" fill="#7a2e2e" ${S}/><ellipse cx="${x}" cy="${y + 6}" rx="${r * 0.55}" ry="${r * 0.35}" fill="#f28c8c"/>`;
  }
  if (mood === "sad") return nose + `<path d="M${x - 7} ${y + 5} Q${x} ${y - 1} ${x + 7} ${y + 5}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  if (mood === "think") return nose + `<path d="M${x - 5} ${y + 2} H${x + 6}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  return nose + `<path d="M${x - 8} ${y} Q${x - 4} ${y + 5} ${x} ${y} Q${x + 4} ${y + 5} ${x + 8} ${y}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
}
function cheeks(a) {
  if (a.noBlush === true) return "";
  const y = a.eyeY + 13, dx = (a.eyeX || 17) + 12;
  return `<ellipse cx="${60 - dx}" cy="${y}" rx="7" ry="4" fill="#f28c8c" opacity=".55"/><ellipse cx="${60 + dx}" cy="${y}" rx="7" ry="4" fill="#f28c8c" opacity=".55"/>`;
}

/** Static SVG markup of a host (for icons, cards, thumbnails). */
export function hostSVG(kind = "fox", mood = "happy", size = 96) {
  const a = ANIMALS[kind] || ANIMALS.fox;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="host-svg" role="img" aria-label="${a.name}">${a.back}${a.head}${a.patch}${cheeks(a)}<g class="hf">${eyes(a, mood)}${mouth(a, mood)}</g></svg>`;
}

// Shared face animation: blink, moods, lip-sync. `face` is the <g class="hf">, `fig` gets CSS classes.
function animateFace(a, face, fig) {
  let mood = "happy", open = 0, blink = false, talking = false, alive = true, tTalk = null, tBlink = null, tMood = null;
  const draw = () => { face.innerHTML = eyes(a, mood, blink) + mouth(a, mood, open); };
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doBlink = () => { if (!alive) return; blink = true; draw(); setTimeout(() => { blink = false; if (alive) draw(); }, 130); tBlink = setTimeout(doBlink, 2400 + Math.random() * 3000); };
  tBlink = setTimeout(doBlink, 1500 + Math.random() * 2000);
  const flap = () => { if (!alive || !talking) return; open = open ? 0 : (Math.random() < 0.3 ? 2 : 1); draw(); tTalk = setTimeout(flap, 90 + Math.random() * 110); };
  draw();
  const api = {
    mood(m, ms) { if (!MOODS.includes(m)) return api; mood = m === "talk" ? "happy" : m; draw(); fig.classList.remove("host-pop"); void fig.getBoundingClientRect(); if (!reduced && (m === "wow" || m === "cheer")) fig.classList.add("host-pop"); clearTimeout(tMood); if (ms) tMood = setTimeout(() => { mood = "happy"; if (alive) draw(); }, ms); return api; },
    talk(on) { on = !!on; if (on === talking) return api; talking = on; clearTimeout(tTalk); fig.classList.toggle("host-talking", talking && !reduced); if (talking) flap(); else { open = 0; draw(); } return api; },
    react(text) { const t = String(text || ""); if (/!\s*$|amazing|wow|great|well done|correct|excellent/i.test(t)) api.mood("wow", 1600); else if (/\?\s*$|\bwhy\b|think|imagine|suppose/i.test(t)) api.mood("think", 1800); else if (/careful|danger|wrong|warning|never /i.test(t)) api.mood("sad", 1400); return api; },
    stop() { alive = false; clearTimeout(tTalk); clearTimeout(tBlink); clearTimeout(tMood); },
  };
  return api;
}

/** A live host in the page: blinks, bobs, changes mood, lip-syncs while talking, and shows a speech bubble. */
export function createHost(container, opts = {}) {
  const kind = opts.kind || SUBJECT_HOST[opts.subject] || "fox";
  const a = ANIMALS[kind] || ANIMALS.fox;
  const wrap = document.createElement("div");
  wrap.className = "host" + (opts.small ? " host-small" : "") + (opts.side === "right" ? " host-right" : "");
  wrap.innerHTML = `<div class="host-fig">${hostSVG(kind, "happy", opts.size || 96)}</div><div class="host-bubble" hidden></div>`;
  container.append(wrap);
  const bubble = wrap.querySelector(".host-bubble"), fig = wrap.querySelector(".host-fig");
  const f = animateFace(a, wrap.querySelector(".hf"), fig);
  const api = { kind, name: a.name, el: wrap,
    mood: (m, ms) => (f.mood(m, ms), api), talk: (on) => (f.talk(on), api), react: (t) => (f.react(t), api),
    say(text, ms) { if (!text) { bubble.hidden = true; return api; } bubble.textContent = text; bubble.hidden = false; if (ms) setTimeout(() => { if (bubble.textContent === text) bubble.hidden = true; }, ms); return api; },
    destroy() { f.stop(); wrap.remove(); } };
  return api;
}

/** A host drawn inside another SVG (e.g. the whiteboard), so it is part of the picture and of recorded videos. */
export function hostNode(opts = {}) {
  const kind = opts.kind || SUBJECT_HOST[opts.subject] || "fox";
  const a = ANIMALS[kind] || ANIMALS.fox;
  const doc = new DOMParser().parseFromString(hostSVG(kind, "happy", opts.size || 110).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '), "image/svg+xml");
  const node = document.importNode(doc.documentElement, true);
  node.setAttribute("x", opts.x ?? 0); node.setAttribute("y", opts.y ?? 0); node.setAttribute("class", "host-svg host-in-board");
  const f = animateFace(a, node.querySelector(".hf"), node);
  return { kind, name: a.name, node, ...f };
}

// ---------------------------------------------------------------- stick-figure actor (SVG)
// A simple rigged stick person for demonstrations: poses are joint angles; pose() eases between them.
// Angles in degrees from straight down; positive = outward/up on that side (left side is mirrored).
const POSES = {
  stand: { la: [15, 5], ra: [15, 5], ll: [8, 0], rl: [8, 0] },
  wave: { la: [15, 5], ra: [140, 30], ll: [8, 0], rl: [8, 0] },
  point: { la: [15, 5], ra: [92, 0], ll: [8, 0], rl: [8, 0] },
  cheer: { la: [150, 15], ra: [150, 15], ll: [14, 0], rl: [14, 0] },
  think: { la: [15, 5], ra: [20, 145], ll: [8, 0], rl: [8, 0] },
  push: { la: [-80, 0], ra: [95, 0], ll: [-20, 0], rl: [25, 0], lean: 14 },
  walk1: { la: [-20, 0], ra: [-15, 0], ll: [-18, 0], rl: [22, 0] },
  walk2: { la: [20, 0], ra: [20, 0], ll: [22, 0], rl: [-18, 0] },
  lift: { la: [165, 0], ra: [165, 0], ll: [16, 0], rl: [16, 0] },
  shrug: { la: [60, 100], ra: [60, 100], ll: [8, 0], rl: [8, 0] },
};
export const STICK_POSES = Object.keys(POSES);
export function stickFigure(svgNS = "http://www.w3.org/2000/svg", { color = "#2f63c9", head = "#fff8ef", face = "happy" } = {}) {
  const g = document.createElementNS(svgNS, "g");
  const mk = (tag, attrs) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); g.append(e); return e; };
  const limb = () => mk("polyline", { fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const parts = { ll: limb(), rl: limb(), body: mk("rect", { x: -11, y: -62, width: 22, height: 34, rx: 10, fill: color, stroke: INK, "stroke-width": 3 }), la: limb(), ra: limb(),
    head: mk("circle", { cx: 0, cy: -78, r: 15, fill: head, stroke: INK, "stroke-width": 3 }) };
  const f = mk("g", {}); f.innerHTML = face === "sad" ? `<circle cx="-5" cy="-80" r="2" fill="${INK}"/><circle cx="5" cy="-80" r="2" fill="${INK}"/><path d="M-5 -70 Q0 -74 5 -70" fill="none" stroke="${INK}" stroke-width="2"/>`
    : `<circle cx="-5" cy="-80" r="2" fill="${INK}"/><circle cx="5" cy="-80" r="2" fill="${INK}"/><path d="M-5 -73 Q0 -68 5 -73" fill="none" stroke="${INK}" stroke-width="2"/>`;
  let cur = { ...POSES.stand }, raf = 0;
  const rad = (d) => d * Math.PI / 180;
  const seg = (ox, oy, [a1, a2], l1, l2, sd) => { const ex = ox + sd * Math.sin(rad(a1)) * l1, ey = oy + Math.cos(rad(a1)) * l1; const hx = ex + sd * Math.sin(rad(a1 + a2)) * l2, hy = ey + Math.cos(rad(a1 + a2)) * l2; return `${ox},${oy} ${ex},${ey} ${hx},${hy}`; };
  const apply = (p) => {
    parts.la.setAttribute("points", seg(-8, -56, p.la, 16, 15, -1)); parts.ra.setAttribute("points", seg(8, -56, p.ra, 16, 15, 1));
    parts.ll.setAttribute("points", seg(-6, -30, p.ll, 16, 15, -1)); parts.rl.setAttribute("points", seg(6, -30, p.rl, 16, 15, 1));
    [parts.body, parts.head, f].forEach(e => e.setAttribute("transform", `rotate(${p.lean || 0} 0 -30)`));
  };
  apply(cur);
  g.pose = (name, ms = 350) => {
    const to = POSES[name] || POSES.stand, from = JSON.parse(JSON.stringify(cur)); cancelAnimationFrame(raf);
    const t0 = performance.now(); const lerp = (x, y, k) => x + (y - x) * k;
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const p = {}; for (const key of ["la", "ra", "ll", "rl"]) p[key] = [lerp(from[key][0], to[key][0], e), lerp(from[key][1], to[key][1], e)]; p.lean = lerp(from.lean || 0, to.lean || 0, e);
      cur = p; apply(p); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return g;
  };
  return g;
}
