// Labelled chemistry diagrams drawn as SVG. diagram("atom:11") → { svg, caption } or null.
const C = { ink: "#0f1b2d", muted: "#5b6b7f", line: "#c9d3de", teal: "#0d5c63", teal2: "#2a8c94", soft: "#e3f1f2",
  red: "#d64545", blue: "#2f6fd6", orange: "#e8873a", green: "#2f9e5b", purple: "#7a4cc2", yellow: "#e9b949", grey: "#94a3b8" };
const ELEMENTS = ["", "H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg", "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca"];
const NAMES = ["", "Hydrogen", "Helium", "Lithium", "Beryllium", "Boron", "Carbon", "Nitrogen", "Oxygen", "Fluorine", "Neon", "Sodium", "Magnesium", "Aluminium", "Silicon", "Phosphorus", "Sulfur", "Chlorine", "Argon", "Potassium", "Calcium"];
const MASS = [0, 1, 4, 7, 9, 11, 12, 14, 16, 19, 20, 23, 24, 27, 28, 31, 32, 35.5, 40, 39, 40];
export { ELEMENTS, NAMES, MASS };

export function shells(z) { const s = []; let left = z; for (const cap of [2, 8, 8, 2]) { if (left <= 0) break; s.push(Math.min(cap, left)); left -= cap; } return s; }

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="dia-svg" role="img" xmlns="http://www.w3.org/2000/svg" font-family="Inter, Segoe UI, Arial, sans-serif">${body}</svg>`;
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 13}" fill="${o.fill || C.ink}" text-anchor="${o.anchor || "middle"}" font-weight="${o.weight || 500}"${o.extra || ""}>${esc(s)}</text>`;
const L = (x1, y1, x2, y2, o = {}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.stroke || C.ink}" stroke-width="${o.w || 1.6}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.arrow ? ' marker-end="url(#ah)"' : ""}/>`;
const R = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 6}" fill="${o.fill || "none"}" stroke="${o.stroke || C.ink}" stroke-width="${o.w || 1.6}"/>`;
const Ci = (x, y, r, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.fill || "none"}" stroke="${o.stroke || "none"}" stroke-width="${o.w || 1.5}"/>`;
const P = (d, o = {}) => `<path d="${d}" fill="${o.fill || "none"}" stroke="${o.stroke || C.ink}" stroke-width="${o.w || 1.6}" stroke-linejoin="round" stroke-linecap="round"${o.arrow ? ' marker-end="url(#ah)"' : ""}${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
const DEFS = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.ink}"/></marker></defs>`;
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ---------------- individual diagrams ----------------
function particles(state) {
  const r = rng(state === "solid" ? 3 : state === "liquid" ? 7 : 11); let b = R(20, 20, 220, 170, { stroke: C.muted });
  if (state === "solid") { for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) b += Ci(46 + i * 34, 46 + j * 30, 13, { fill: C.teal2 }); }
  if (state === "liquid") { const pts = []; for (let k = 0; k < 4000 && pts.length < 18; k++) { const x = 40 + r() * 180, y = 75 + r() * 100; if (pts.every(p => Math.hypot(p[0] - x, p[1] - y) > 27)) pts.push([x, y]); } pts.forEach(p => b += Ci(p[0], p[1], 13, { fill: C.blue })); }
  if (state === "gas") { for (let i = 0; i < 7; i++) { const x = 45 + r() * 170, y = 45 + r() * 120; b += Ci(x, y, 12, { fill: C.orange }) + L(x + 14, y, x + 36, y - 10 + r() * 20, { stroke: C.muted, w: 1.2, arrow: true }); } }
  const lab = { solid: ["Solid", "Packed in a pattern, vibrate"], liquid: ["Liquid", "Close together, slide past"], gas: ["Gas", "Far apart, move fast"] }[state];
  return { svg: svg(260, 240, DEFS + b + T(130, 212, lab[0], { size: 15, weight: 700 }) + T(130, 231, lab[1], { size: 12, fill: C.muted })), caption: "" };
}
function heatingCurve() {
  let b = DEFS + L(50, 220, 470, 220, { arrow: true }) + L(50, 220, 50, 20, { arrow: true });
  b += P("M50 200 L120 150 L200 150 L250 80 L380 80 L440 30", { stroke: C.red, w: 3 });
  b += T(260, 245, "Time (heating) →", { fill: C.muted }) + `<text x="18" y="120" font-size="13" fill="${C.muted}" transform="rotate(-90 18 120)" text-anchor="middle">Temperature</text>`;
  b += T(160, 140, "melting (s + l)", { size: 12 }) + T(315, 70, "boiling (l + g)", { size: 12 });
  b += T(78, 178, "solid", { size: 12, fill: C.teal }) + T(215, 125, "liquid", { size: 12, fill: C.teal }) + T(420, 60, "gas", { size: 12, fill: C.teal });
  b += L(50, 150, 120, 150, { dash: "4 4", stroke: C.muted, w: 1 }) + T(46, 154, "m.p.", { anchor: "end", size: 11, fill: C.muted });
  b += L(50, 80, 250, 80, { dash: "4 4", stroke: C.muted, w: 1 }) + T(46, 84, "b.p.", { anchor: "end", size: 11, fill: C.muted });
  return { svg: svg(500, 255, b), caption: "Heating curve: the flat parts are where the state changes." };
}
function particleTable() {
  const rows = [["Particle", "Where", "Relative mass", "Charge"], ["Proton", "Nucleus", "1", "+1"], ["Neutron", "Nucleus", "1", "0"], ["Electron", "Shells", "1/1840 (≈0)", "−1"]];
  let b = ""; rows.forEach((r, i) => r.forEach((c, j) => { const x = 10 + j * 125, y = 10 + i * 38; b += R(x, y, 125, 38, { rx: 0, stroke: C.line, fill: i === 0 ? C.soft : "#fff", w: 1 }) + T(x + 62, y + 24, c, { weight: i === 0 ? 700 : 500 }); }));
  return { svg: svg(520, 172, b), caption: "The three sub-atomic particles." };
}
export function atomSVG(z, opts = {}) {
  const sh = shells(z), cx = 150, cy = 150; let b = "";
  sh.forEach((n, i) => { const rad = 42 + i * 30; b += Ci(cx, cy, rad, { stroke: C.line, w: 1.5 });
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 - Math.PI / 2 + i * 0.3; const x = cx + rad * Math.cos(a), y = cy + rad * Math.sin(a);
      b += Ci(x, y, 6.5, { fill: i === sh.length - 1 ? C.orange : C.blue, stroke: "#fff", w: 1.5 }); } });
  const neutrons = Math.round(MASS[z]) - z;
  b += Ci(cx, cy, 26, { fill: C.soft, stroke: C.teal2, w: 2 }) + T(cx, cy - 2, `${z}p`, { size: 13, weight: 700, fill: C.red }) + T(cx, cy + 14, `${neutrons}n`, { size: 12, weight: 600, fill: C.muted });
  const W = opts.compact ? 300 : 300, H = 330;
  b += T(150, 312, `${NAMES[z]} (${ELEMENTS[z]})  ·  ${sh.join(",")}`, { size: 15, weight: 700 });
  return svg(W, H, b);
}
function atom(z) { z = parseInt(z, 10); if (!(z >= 1 && z <= 20)) return null; return { svg: atomSVG(z), caption: `${NAMES[z]}: ${z} protons, ${z} electrons arranged ${shells(z).join(",")}. Outer electrons in orange.` }; }
function triangle(top, l, r) {
  const names = { m: "mass (g)", n: "moles", M: "molar mass", c: "concentration", V: "volume (dm³)" };
  let b = P("M150 20 L280 220 L20 220 Z", { fill: C.soft, stroke: C.teal, w: 2.5 }) + L(70, 140, 230, 140, { stroke: C.teal, w: 2.5 }) + L(150, 140, 150, 220, { stroke: C.teal, w: 2.5 });
  b += T(150, 112, top, { size: 30, weight: 800, fill: C.teal }) + T(100, 196, l, { size: 30, weight: 800, fill: C.teal }) + T(200, 196, r, { size: 30, weight: 800, fill: C.teal });
  b += T(150, 248, `${top} = ${l} × ${r}    ${l} = ${top} ÷ ${r}    ${r} = ${top} ÷ ${l}`, { size: 13 });
  return { svg: svg(300, 262, b), caption: `Cover the one you want: ${names[top] || top}, ${names[l] || l}, ${names[r] || r}.` };
}
function dotCross(atoms, bonds, w = 420, h = 200) {
  // atoms: [{x,y,sym,r, own:[angles] , mark:'x'|'•', color}] bonds: shared pairs drawn at positions
  let b = "";
  atoms.forEach(a => { b += Ci(a.x, a.y, a.r, { stroke: a.color || C.teal2, w: 2, fill: "#fff" }) + T(a.x, a.y + 6, a.sym, { size: 20, weight: 800 });
    (a.own || []).forEach(ang => { const x = a.x + a.r * Math.cos(ang), y = a.y + a.r * Math.sin(ang); b += a.mark === "x" ? T(x, y + 5, "×", { size: 16, weight: 700, fill: C.red }) : Ci(x, y, 4.5, { fill: C.blue }); }); });
  (bonds || []).forEach(p => { b += Ci(p[0], p[1], 4.5, { fill: C.blue }) + T(p[0], p[1] + 21, "×", { size: 16, weight: 700, fill: C.red }); });
  return svg(w, h, b);
}
function ionicNaCl() {
  const ring = (n, off = 0) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + off);
  let b = "";
  // Na+ (2,8) and Cl- (2,8,8) outer shells shown
  b += `<text x="20" y="20" font-size="12" fill="${C.muted}">Na (2,8,1) gives its 1 outer electron to Cl (2,8,7)</text>`;
  b += Ci(110, 120, 58, { stroke: C.teal2, w: 2 }) + T(110, 127, "Na", { size: 22, weight: 800 });
  ring(8, .2).forEach(a => b += Ci(110 + 58 * Math.cos(a), 120 + 58 * Math.sin(a), 4.5, { fill: C.blue }));
  b += `<text x="178" y="72" font-size="26" font-weight="700" fill="${C.ink}">+</text>`;
  b += Ci(330, 120, 66, { stroke: C.purple, w: 2 }) + T(330, 127, "Cl", { size: 22, weight: 800 });
  ring(8, .1).forEach((a, i) => { const x = 330 + 66 * Math.cos(a), y = 120 + 66 * Math.sin(a); b += i === 0 ? T(x, y + 5, "×", { size: 18, weight: 800, fill: C.red }) : Ci(x, y, 4.5, { fill: C.blue }); });
  b += `<text x="404" y="70" font-size="26" font-weight="700">−</text>`;
  b += T(110, 212, "Na⁺  (2,8)", { size: 14, weight: 700 }) + T(330, 212, "Cl⁻  (2,8,8)", { size: 14, weight: 700 });
  b += T(220, 236, "× = electron that came from sodium. Only outer shells shown.", { size: 12, fill: C.muted });
  return { svg: svg(440, 245, b), caption: "Ionic bonding in sodium chloride: electron transfer makes oppositely charged ions." };
}
function covalent(kind) {
  if (kind === "H2O") {
    const O = { x: 210, y: 110, r: 52, sym: "O", own: [-2.6, -0.55, 0.9, 2.25].map(a => a), mark: "•" };
    const H1 = { x: 110, y: 160, r: 32, sym: "H", color: C.orange }, H2 = { x: 310, y: 160, r: 32, sym: "H", color: C.orange };
    let s = dotCross([O, H1, H2], [], 420, 230);
    s = s.replace("</svg>", Ci(152, 134, 4.5, { fill: C.blue }) + T(140, 150, "×", { size: 16, weight: 800, fill: C.red }) + Ci(268, 134, 4.5, { fill: C.blue }) + T(280, 150, "×", { size: 16, weight: 800, fill: C.red }) + T(210, 220, "Water, H₂O: two shared pairs (H–O–H)", { size: 13, weight: 600 }) + "</svg>");
    return { svg: s, caption: "Oxygen shares one pair of electrons with each hydrogen; O keeps 2 lone pairs." };
  }
  if (kind === "CH4") {
    let b = Ci(210, 115, 48, { stroke: C.teal2, w: 2, fill: "#fff" }) + T(210, 122, "C", { size: 22, weight: 800 });
    [[210, 35], [290, 115], [210, 195], [130, 115]].forEach(([x, y]) => b += Ci(x, y, 28, { stroke: C.orange, w: 2, fill: "#fff" }) + T(x, y + 6, "H", { size: 18, weight: 800 }));
    [[203, 70], [252, 108], [203, 160], [165, 108]].forEach(([x, y]) => b += Ci(x, y, 4.5, { fill: C.blue }) + T(x + 14, y + 5, "×", { size: 15, weight: 800, fill: C.red }));
    b += T(210, 238, "Methane, CH₄: four single covalent bonds", { size: 13, weight: 600 });
    return { svg: svg(420, 248, b), caption: "Carbon shares one pair with each of four hydrogens. • from C, × from H." };
  }
}
function diamondGraphite() {
  let b = T(110, 20, "Diamond", { size: 15, weight: 700 }) + T(330, 20, "Graphite", { size: 15, weight: 700 });
  const pts = [[110, 60], [70, 100], [150, 100], [110, 140], [70, 180], [150, 180], [110, 100]];
  [[6, 0], [6, 1], [6, 2], [6, 3], [3, 4], [3, 5], [1, 4], [2, 5]].forEach(([a, c]) => b += L(pts[a][0], pts[a][1], pts[c][0], pts[c][1], { w: 2.5 }));
  pts.forEach(p => b += Ci(p[0], p[1], 8, { fill: C.ink }));
  for (let layer = 0; layer < 3; layer++) { const y = 60 + layer * 55; let d = "";
    for (let i = 0; i < 5; i++) { const x = 250 + i * 40; d += `M${x} ${y} L${x + 20} ${y - 12} L${x + 40} ${y}`; }
    b += P(d, { w: 2.5 }); for (let i = 0; i <= 10; i++) b += Ci(250 + i * 20, y - (i % 2 ? 12 : 0), 5, { fill: C.ink });
    if (layer < 2) b += L(450, y + 8, 450, y + 40, { dash: "3 4", stroke: C.muted, w: 1.2 }); }
  b += T(110, 215, "each C bonded to 4 → very hard", { size: 12, fill: C.muted }) + T(350, 215, "layers of C (3 bonds), weak forces between", { size: 12, fill: C.muted });
  return { svg: svg(480, 228, b), caption: "Two allotropes of carbon." };
}
function solubility() {
  let b = DEFS + L(50, 210, 440, 210, { arrow: true }) + L(50, 210, 50, 20, { arrow: true });
  b += P("M50 170 C150 160 250 120 420 40", { stroke: C.blue, w: 3 }) + T(400, 32, "KNO₃", { size: 12, fill: C.blue });
  b += P("M50 150 L420 140", { stroke: C.red, w: 3 }) + T(400, 132, "NaCl", { size: 12, fill: C.red });
  b += T(245, 235, "Temperature (°C) →", { fill: C.muted }) + `<text x="18" y="115" font-size="13" fill="${C.muted}" transform="rotate(-90 18 115)" text-anchor="middle">g per 100 g water</text>`;
  return { svg: svg(460, 245, b), caption: "Solubility curves: most solids dissolve more in hot water." };
}
function filtration() {
  let b = P("M60 40 L180 40 L130 110 L110 110 Z", { fill: "#fff" }) + P("M75 46 L165 46 L122 104 Z", { stroke: C.line, fill: C.soft }) + L(120, 110, 120, 150);
  b += P("M80 150 L80 230 L160 230 L160 150", {}) + R(81, 195, 78, 34, { rx: 0, stroke: "none", fill: "#d8ebff" });
  b += T(220, 70, "residue (solid) stays", { anchor: "start", size: 12 }) + L(215, 66, 140, 74, { stroke: C.muted, w: 1 });
  b += T(220, 215, "filtrate (liquid) passes", { anchor: "start", size: 12 }) + L(215, 211, 160, 211, { stroke: C.muted, w: 1 });
  b += T(220, 40, "filter paper in funnel", { anchor: "start", size: 12 });
  return { svg: svg(400, 250, b), caption: "Filtration separates an insoluble solid from a liquid." };
}
function distillation() {
  let b = DEFS + P("M60 200 C40 200 40 140 70 130 L90 130 C120 140 120 200 100 200 Z", { fill: "#d8ebff" }) + L(80, 130, 80, 70) + L(80, 80, 300, 150, { w: 2 });
  b += P("M140 92 L320 150 L314 168 L134 110 Z", { stroke: C.teal2 }) + T(230, 95, "Liebig condenser", { size: 12, fill: C.teal });
  b += L(300, 150, 330, 200) + P("M310 195 L350 195 L345 235 L315 235 Z", {}) + T(380, 230, "distillate", { size: 12, anchor: "start" });
  b += T(80, 225, "heat", { size: 12, fill: C.red }) + T(150, 140, "cold water in", { size: 11, fill: C.blue }) + T(300, 120, "out", { size: 11, fill: C.blue }) + R(70, 58, 20, 12, { rx: 2 }) + T(105, 62, "thermometer", { anchor: "start", size: 11, fill: C.muted });
  return { svg: svg(460, 245, b), caption: "Simple distillation: the solvent boils, condenses and is collected." };
}
function chromatography() {
  let b = R(150, 20, 120, 220, { stroke: C.muted, fill: "#fff" }) + L(160, 200, 260, 200, { dash: "4 3", stroke: C.muted }) + R(150, 215, 120, 25, { rx: 0, stroke: "none", fill: "#d8ebff" });
  b += Ci(185, 200, 6, { fill: C.ink }) + Ci(235, 200, 6, { fill: C.ink }) + Ci(185, 120, 8, { fill: C.blue }) + Ci(185, 80, 8, { fill: C.red }) + Ci(235, 120, 8, { fill: C.blue }) + L(150, 50, 270, 50, { stroke: C.blue, dash: "6 3" });
  b += T(280, 54, "solvent front", { anchor: "start", size: 12 }) + T(280, 204, "pencil start line", { anchor: "start", size: 12 }) + T(280, 230, "solvent", { anchor: "start", size: 12 });
  b += T(185, 258, "ink", { size: 12 }) + T(235, 258, "dye X", { size: 12 }) + T(80, 130, "Rf = spot ÷ solvent", { size: 12, weight: 700 });
  return { svg: svg(420, 268, b), caption: "Paper chromatography: the ink contains the blue dye X plus a red dye." };
}
function periodic(highlight) {
  const pos = { 1: [0, 0], 2: [7, 0] }; for (let z = 3; z <= 10; z++) pos[z] = [z - 3, 1]; for (let z = 11; z <= 18; z++) pos[z] = [z - 11, 2]; pos[19] = [0, 3]; pos[20] = [1, 3];
  const metals = new Set([3, 4, 11, 12, 13, 19, 20]), noble = new Set([2, 10, 18]), semi = new Set([5, 14]);
  let b = ["I", "II", "III", "IV", "V", "VI", "VII", "0"].map((g, i) => T(40 + i * 56, 18, g, { size: 12, weight: 700, fill: C.muted })).join("");
  for (let z = 1; z <= 20; z++) { const [gx, py] = pos[z], x = 14 + gx * 56, y = 26 + py * 56;
    const fill = z === +highlight ? C.yellow : metals.has(z) ? "#dbeafe" : noble.has(z) ? "#ede9fe" : semi.has(z) ? "#fef3c7" : "#dcfce7";
    b += R(x, y, 52, 52, { fill, stroke: C.line, w: 1, rx: 6 }) + T(x + 26, y + 30, ELEMENTS[z], { size: 18, weight: 700 }) + T(x + 26, y + 46, z, { size: 10, fill: C.muted }); }
  b += [["metal", "#dbeafe"], ["non-metal", "#dcfce7"], ["semi-metal", "#fef3c7"], ["noble gas", "#ede9fe"]].map(([n, c], i) => R(14 + i * 112, 256, 14, 14, { fill: c, stroke: C.line, w: 1, rx: 3 }) + T(34 + i * 112, 268, n, { anchor: "start", size: 12 })).join("");
  return { svg: svg(470, 280, b), caption: "The first 20 elements. Groups go down, periods go across." };
}
function phScale() {
  const cols = ["#d62828", "#e4572e", "#f07c2e", "#f4a13a", "#f6c445", "#d8d84a", "#a6d05a", "#4caf50", "#2a9d8f", "#2a7bbf", "#2f5fb3", "#3d4aa8", "#5a3d9e", "#6d2f91", "#7a2585"];
  let b = cols.map((c, i) => R(10 + i * 33, 40, 33, 46, { fill: c, stroke: "#fff", w: 1, rx: 0 }) + T(26 + i * 33, 70, i, { size: 13, weight: 700, fill: "#fff" })).join("");
  b += T(70, 30, "ACID", { weight: 800, fill: C.red }) + T(257, 30, "NEUTRAL", { weight: 800, fill: C.green }) + T(440, 30, "ALKALI", { weight: 800, fill: C.purple });
  const ex = [[1, "stomach acid"], [2, "lime juice"], [3, "vinegar, soda"], [7, "pure water"], [9, "baking soda"], [11, "ammonia cleaner"], [13, "bleach, oven cleaner"]];
  ex.forEach(([p, n], i) => { const x = 26 + p * 33, row = i % 3; b += L(x, 88, x, 98 + row * 17, { stroke: C.muted, w: 1 }) + T(x, 110 + row * 17, n, { size: 11, fill: C.muted }); });
  return { svg: svg(515, 152, b), caption: "The pH scale with universal-indicator colours." };
}
function titration() {
  let b = R(185, 10, 30, 170, { fill: "#fff" }) + R(186, 40, 28, 139, { rx: 0, stroke: "none", fill: "#fde2e2" }) + L(200, 180, 200, 205) + R(192, 150, 16, 8, { rx: 2, fill: C.ink });
  for (let i = 0; i < 8; i++) b += L(185, 50 + i * 16, 195, 50 + i * 16, { w: 1 });
  b += P("M165 290 L235 290 L222 240 L212 222 L212 208 L188 208 L188 222 L178 240 Z", { fill: "#fff" }) + P("M168 288 L232 288 L222 255 L178 255 Z", { stroke: "none", fill: "#f9c6dc" });
  b += T(240, 60, "burette (acid)", { anchor: "start", size: 12 }) + T(240, 158, "tap — add drop by drop", { anchor: "start", size: 12 }) + T(240, 275, "conical flask: alkali + indicator", { anchor: "start", size: 12 });
  b += T(80, 120, "Read the bottom", { size: 12, weight: 600 }) + T(80, 136, "of the meniscus", { size: 12, weight: 600 }) + T(80, 152, "at eye level", { size: 12, weight: 600 });
  return { svg: svg(460, 300, b), caption: "Titration set-up. Swirl the flask and stop at the first permanent colour change." };
}
function redoxTests() {
  const tube = (x, top, bottom, label, change) => P(`M${x} 30 L${x} 150 Q${x + 20} 175 ${x + 40} 150 L${x + 40} 30`, {}) + `<rect x="${x + 1}" y="80" width="38" height="70" fill="${top}"/>` + T(x + 20, 195, label, { size: 12, weight: 700 }) + T(x + 20, 212, change, { size: 11, fill: C.muted });
  let b = tube(30, "#7b2b8f", "", "KMnO₄(H⁺)", "purple → colourless") + tube(170, "#e8873a", "", "K₂Cr₂O₇(H⁺)", "orange → green") + tube(310, "#f1f5f9", "", "KI(aq)", "colourless → brown");
  b += T(120, 240, "tests for a REDUCING agent", { size: 12, fill: C.teal, weight: 700 }) + T(330, 240, "test for an OXIDISING agent", { size: 12, fill: C.teal, weight: 700 });
  return { svg: svg(440, 250, b), caption: "Colour-change tests for reducing and oxidising agents." };
}
function electrolysis() {
  let b = DEFS + P("M70 90 L70 240 L350 240 L350 90", { w: 2 }) + R(71, 130, 278, 109, { rx: 0, stroke: "none", fill: "#dbeafe" });
  b += R(120, 60, 18, 150, { rx: 2, fill: "#94a3b8" }) + R(282, 60, 18, 150, { rx: 2, fill: "#94a3b8" }) + P("M129 60 L129 25 L291 25 L291 60") + R(190, 12, 40, 26, { fill: "#fff" }) + T(210, 30, "+ −", { size: 12, weight: 700 });
  b += T(129, 80, "−", { size: 18, weight: 800, fill: "#fff" }) + T(291, 80, "+", { size: 18, weight: 800, fill: "#fff" });
  b += T(129, 262, "CATHODE (−)", { size: 12, weight: 700 }) + T(291, 262, "ANODE (+)", { size: 12, weight: 700 });
  b += Ci(230, 180, 12, { fill: C.red }) + T(230, 185, "+", { size: 14, weight: 800, fill: "#fff" }) + L(216, 180, 145, 180, { arrow: true }) + T(185, 172, "cation", { size: 11 });
  b += Ci(190, 215, 12, { fill: C.blue }) + T(190, 220, "−", { size: 14, weight: 800, fill: "#fff" }) + L(204, 215, 275, 215, { arrow: true }) + T(240, 208, "anion", { size: 11 });
  b += T(210, 150, "electrolyte", { size: 12, fill: C.muted });
  return { svg: svg(420, 275, b), caption: "Cations go to the cathode, anions go to the anode." };
}
function energy(kind) {
  const exo = kind === "exo"; let b = DEFS + L(50, 220, 460, 220, { arrow: true }) + L(50, 220, 50, 20, { arrow: true });
  const r = exo ? 140 : 180, p = exo ? 190 : 110;
  b += P(`M70 ${r} L160 ${r} C210 ${r} 220 60 255 60 C290 60 300 ${p} 350 ${p} L440 ${p}`, { stroke: exo ? C.red : C.blue, w: 3 });
  b += T(115, r - 10, "reactants", { size: 12, weight: 600 }) + T(395, p - 10, "products", { size: 12, weight: 600 });
  b += L(255, r, 255, 64, { arrow: true, stroke: C.muted, w: 1.3 }) + T(262, 100, "Ea", { anchor: "start", size: 13, weight: 700, fill: C.muted });
  b += L(440, r, 440, p + (exo ? -4 : 4), { arrow: true, stroke: exo ? C.red : C.blue, w: 2 }) + T(450, (r + p) / 2, exo ? "ΔH −" : "ΔH +", { anchor: "start", size: 13, weight: 700, fill: exo ? C.red : C.blue });
  b += T(250, 245, "Reaction pathway →", { fill: C.muted }) + `<text x="20" y="120" font-size="13" fill="${C.muted}" transform="rotate(-90 20 120)" text-anchor="middle">Energy</text>`;
  b += T(250, 16, exo ? "EXOTHERMIC — heat given out" : "ENDOTHERMIC — heat taken in", { size: 14, weight: 800, fill: exo ? C.red : C.blue });
  return { svg: svg(500, 255, b), caption: exo ? "Products have less energy than reactants." : "Products have more energy than reactants." };
}
function rateGraph() {
  let b = DEFS + L(50, 210, 440, 210, { arrow: true }) + L(50, 210, 50, 20, { arrow: true });
  b += P("M50 210 C90 80 130 60 430 55", { stroke: C.red, w: 3 }) + P("M50 210 C140 120 220 70 430 58", { stroke: C.blue, w: 3 });
  b += T(150, 60, "faster (hotter / powder / catalyst)", { size: 12, fill: C.red, anchor: "start" }) + T(240, 120, "slower", { size: 12, fill: C.blue, anchor: "start" });
  b += T(245, 235, "Time →", { fill: C.muted }) + `<text x="20" y="115" font-size="13" fill="${C.muted}" transform="rotate(-90 20 115)" text-anchor="middle">Volume of gas</text>`;
  b += T(380, 45, "same final amount", { size: 11, fill: C.muted });
  return { svg: svg(460, 245, b), caption: "Steeper curve = faster reaction. It levels off when a reactant runs out." };
}
function chainSVG(n, double) {
  const W = 70 + n * 70; let b = "";
  for (let i = 0; i < n; i++) { const x = 60 + i * 70, y = 90;
    b += T(x, y + 6, "C", { size: 20, weight: 800 });
    if (i < n - 1) { b += L(x + 12, y, x + 58, y, { w: 2 }); if (double && i === 0) b += L(x + 12, y - 6, x + 58, y - 6, { w: 2 }); }
    const hAbove = double && (i === 0 || i === 1) ? 1 : 1, hBelow = double && (i === 0 || i === 1) ? 0 : 1;
    if (hAbove) b += L(x, y - 12, x, y - 40, { w: 2 }) + T(x, y - 46, "H", { size: 18, weight: 700, fill: C.teal });
    if (hBelow) b += L(x, y + 12, x, y + 40, { w: 2 }) + T(x, y + 58, "H", { size: 18, weight: 700, fill: C.teal });
    if (i === 0) b += L(x - 12, y, x - 38, y, { w: 2 }) + T(x - 48, y + 6, "H", { size: 18, weight: 700, fill: C.teal });
    if (i === n - 1) b += L(x + 12, y, x + 38, y, { w: 2 }) + T(x + 48, y + 6, "H", { size: 18, weight: 700, fill: C.teal }); }
  return svg(Math.max(W + 20, 160), 170, b);
}
const ANAME = ["", "methane", "ethane", "propane", "butane", "pentane"], ENAME = ["", "", "ethene", "propene", "but-1-ene"];
function alkane(n) { n = parseInt(n, 10); if (!(n >= 1 && n <= 5)) return null; return { svg: chainSVG(n, false), caption: `${ANAME[n]}, C${n > 1 ? sub(n) : ""}H${sub(2 * n + 2)} — all single bonds (saturated).` }; }
function alkene(n) { n = parseInt(n, 10); if (!(n >= 2 && n <= 4)) return null; return { svg: chainSVG(n, true), caption: `${ENAME[n]}, C${sub(n)}H${sub(2 * n)} — one C=C double bond (unsaturated).` }; }
function sub(n) { return String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]); }
function isomers() {
  let b = T(110, 20, "butane", { size: 14, weight: 700 }) + T(340, 20, "2-methylpropane", { size: 14, weight: 700 });
  b += [0, 1, 2, 3].map(i => T(40 + i * 48, 80, "C", { size: 18, weight: 800 }) + (i < 3 ? L(52 + i * 48, 75, 76 + i * 48, 75, { w: 2 }) : "")).join("");
  b += [0, 1, 2].map(i => T(290 + i * 50, 80, "C", { size: 18, weight: 800 }) + (i < 2 ? L(302 + i * 50, 75, 328 + i * 50, 75, { w: 2 }) : "")).join("") + L(340, 86, 340, 115, { w: 2 }) + T(340, 132, "C", { size: 18, weight: 800 });
  b += T(110, 165, "straight chain", { size: 12, fill: C.muted }) + T(340, 165, "branched chain", { size: 12, fill: C.muted }) + T(225, 190, "Both C₄H₁₀ (H atoms left out to keep it clear)", { size: 12 });
  return { svg: svg(460, 200, b), caption: "Structural isomers: same molecular formula, different structure." };
}
function column() {
  const fr = [["refinery gas", "LPG cooking gas", "#e0f2fe"], ["petrol", "cars", "#e0f7f4"], ["naphtha", "chemicals", "#ecfccb"], ["kerosene", "jet fuel", "#fef9c3"], ["diesel", "buses, trucks", "#fde68a"], ["lubricating oil", "engines, wax", "#fdba74"], ["bitumen", "roads", "#a8a29e"]];
  let b = DEFS + R(150, 20, 90, 300, { fill: "#f8fafc" }) + T(195, 345, "crude oil vapour in (heated)", { size: 12, fill: C.red });
  fr.forEach(([n, u, c], i) => { const y = 40 + i * 40; b += L(240, y, 290, y, { arrow: true }) + R(295, y - 14, 150, 28, { fill: c, stroke: C.line, w: 1 }) + T(370, y + 5, `${n} — ${u}`, { size: 11 }); });
  b += T(110, 40, "cool ~25°C", { size: 11, fill: C.blue }) + T(110, 300, "hot ~350°C", { size: 11, fill: C.red });
  b += T(60, 160, "small molecules", { size: 11, fill: C.muted }) + T(60, 176, "rise higher", { size: 11, fill: C.muted });
  return { svg: svg(460, 355, b), caption: "Fractional distillation of crude oil." };
}
function polymerise() {
  let b = T(70, 30, "monomers: ethene", { size: 13, weight: 700 });
  for (let i = 0; i < 3; i++) { const x = 30 + i * 60; b += T(x, 80, "C", { size: 16, weight: 800 }) + L(x + 8, 74, x + 22, 74) + L(x + 8, 79, x + 22, 79) + T(x + 30, 80, "C", { size: 16, weight: 800 }); }
  b += `<text x="230" y="82" font-size="26">→</text>`;
  b += T(380, 30, "polymer: poly(ethene)", { size: 13, weight: 700 }) + T(278, 84, "(", { size: 40 }) + T(395, 84, ")", { size: 40 }) + T(408, 98, "n", { size: 14, weight: 700 });
  b += L(286, 75, 300, 75) + T(310, 80, "C", { size: 16, weight: 800 }) + L(320, 75, 344, 75) + T(354, 80, "C", { size: 16, weight: 800 }) + L(364, 75, 386, 75);
  [310, 354].forEach(x => b += L(x, 64, x, 50) + T(x, 46, "H", { size: 13, fill: C.teal }) + L(x, 86, x, 100) + T(x, 115, "H", { size: 13, fill: C.teal }));
  b += T(230, 150, "The C=C opens up and the units join in a long chain.", { size: 12, fill: C.muted });
  return { svg: svg(460, 160, b), caption: "Addition polymerisation." };
}
function alloy() {
  let b = T(110, 20, "pure metal", { size: 13, weight: 700 }) + T(340, 20, "alloy", { size: 13, weight: 700 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { b += Ci(50 + i * 30, 50 + j * 30, 14, { fill: "#cbd5e1", stroke: C.muted }); b += (i === 2 && j === 1) || (i === 3 && j === 3) ? "" : Ci(280 + i * 30, 50 + j * 30, 14, { fill: "#cbd5e1", stroke: C.muted }); }
  b += Ci(340, 80, 20, { fill: C.orange }) + Ci(370, 140, 9, { fill: C.orange });
  b += T(110, 185, "layers slide easily", { size: 12, fill: C.muted }) + T(340, 185, "odd atoms stop the layers sliding", { size: 12, fill: C.muted });
  return { svg: svg(460, 195, b), caption: "Why alloys are harder than pure metals." };
}
function reactivitySeries() {
  const m = [["K", "potassium"], ["Na", "sodium"], ["Ca", "calcium"], ["Mg", "magnesium"], ["Al", "aluminium"], ["C", "carbon"], ["Zn", "zinc"], ["Fe", "iron"], ["Pb", "lead"], ["H", "hydrogen"], ["Cu", "copper"], ["Ag", "silver"], ["Au", "gold"]];
  let b = DEFS; m.forEach(([s, n], i) => { const y = 14 + i * 26, ref = s === "C" || s === "H";
    b += R(60, y, 170, 22, { fill: ref ? "#f1f5f9" : i < 5 ? "#fee2e2" : i < 9 ? "#fef3c7" : "#dcfce7", stroke: C.line, w: 1, rx: 4 }) + T(80, y + 16, s, { size: 13, weight: 800 }) + T(105, y + 16, n, { anchor: "start", size: 12, fill: ref ? C.muted : C.ink }); });
  b += L(30, 20, 30, 340, { arrow: true, w: 2 }) + `<text x="18" y="180" font-size="12" transform="rotate(-90 18 180)" text-anchor="middle" fill="${C.muted}">less reactive</text>`;
  b += T(240, 60, "electrolysis", { anchor: "start", size: 12, fill: C.red, weight: 700 }) + T(240, 210, "reduce with carbon", { anchor: "start", size: 12, fill: C.orange, weight: 700 }) + T(240, 315, "found native / easy", { anchor: "start", size: 12, fill: C.green, weight: 700 });
  return { svg: svg(380, 355, b), caption: "The reactivity series and how each metal is extracted." };
}
function aluminiumCell() {
  let b = R(40, 80, 360, 140, { fill: "#f1f5f9" }) + R(50, 180, 340, 30, { rx: 0, stroke: "none", fill: "#cbd5e1" }) + T(220, 200, "molten aluminium (tapped off)", { size: 12 });
  [120, 200, 280].forEach(x => b += R(x, 30, 40, 110, { fill: "#334155", stroke: "#334155" }));
  b += T(220, 160, "alumina dissolved in molten cryolite (~950 °C)", { size: 12, fill: C.ink });
  b += T(220, 22, "carbon ANODES (+) — burn away: replace often", { size: 12, weight: 700 }) + T(220, 240, "carbon lining = CATHODE (−)", { size: 12, weight: 700 });
  return { svg: svg(440, 250, b), caption: "Electrolysis of alumina to make aluminium." };
}
function blastFurnace() {
  let b = DEFS + P("M150 30 L250 30 L290 220 L270 300 L130 300 L110 220 Z", { fill: "#fff7ed", w: 2 });
  b += R(130, 275, 140, 24, { rx: 0, stroke: "none", fill: "#9a3412" }) + R(130, 255, 140, 20, { rx: 0, stroke: "none", fill: "#d6d3d1" });
  b += T(200, 18, "iron ore + coke + limestone in", { size: 12, weight: 700 }) + L(300, 290, 350, 290, { arrow: true }) + T(355, 294, "molten iron", { anchor: "start", size: 12 }) + L(300, 266, 350, 266, { arrow: true }) + T(355, 270, "slag", { anchor: "start", size: 12 });
  b += L(60, 230, 115, 230, { arrow: true, stroke: C.red }) + T(20, 222, "hot air", { anchor: "start", size: 12, fill: C.red });
  b += T(200, 80, "Fe₂O₃ + 3CO → 2Fe + 3CO₂", { size: 12 }) + T(200, 140, "CO₂ + C → 2CO", { size: 12 }) + T(200, 210, "C + O₂ → CO₂ (very hot)", { size: 12 }) + T(200, 245, "CaO + SiO₂ → CaSiO₃", { size: 11, fill: C.muted });
  return { svg: svg(440, 310, b), caption: "The blast furnace." };
}
function rustTest() {
  const tube = (x, label, note, rust) => P(`M${x} 30 L${x} 160 Q${x + 20} 185 ${x + 40} 160 L${x + 40} 30`, {}) + L(x + 20, 40, x + 20, 150, { stroke: rust ? "#b45309" : C.grey, w: 5 }) + T(x + 20, 205, label, { size: 12, weight: 700 }) + T(x + 20, 222, note, { size: 11, fill: rust ? C.red : C.green });
  let b = tube(40, "air + water", "RUSTS", true) + R(41, 110, 38, 55, { rx: 0, stroke: "none", fill: "rgba(59,130,246,.25)" });
  b += tube(180, "boiled water + oil", "no rust (no air)", false) + R(181, 90, 38, 75, { rx: 0, stroke: "none", fill: "rgba(59,130,246,.25)" }) + R(181, 82, 38, 8, { rx: 0, stroke: "none", fill: "#fde68a" });
  b += tube(320, "dry air (CaCl₂)", "no rust (no water)", false);
  return { svg: svg(400, 232, b), caption: "Iron needs BOTH water and oxygen to rust." };
}
function gasTests() {
  const rows = [["H₂", "lighted splint", "squeaky pop"], ["O₂", "glowing splint", "relights"], ["CO₂", "limewater", "turns milky"], ["NH₃", "damp red litmus", "turns blue"], ["Cl₂", "damp litmus", "bleached"], ["SO₂", "acidified K₂Cr₂O₇", "orange → green"]];
  let b = ""; [["Gas", "Test", "Result"], ...rows].forEach((r, i) => r.forEach((c, j) => { const x = 10 + [0, 70, 230][j], w = [70, 160, 160][j], y = 10 + i * 32;
    b += R(x, y, w, 32, { rx: 0, stroke: C.line, w: 1, fill: i === 0 ? C.soft : "#fff" }) + T(x + w / 2, y + 21, c, { size: 13, weight: i === 0 || j === 0 ? 700 : 500 }); }));
  return { svg: svg(410, 238, b), caption: "Tests for common gases." };
}
function cationColours() {
  const t = [["Cu²⁺", "#3b82f6", "blue"], ["Fe²⁺", "#6b8e23", "dirty green"], ["Fe³⁺", "#a0522d", "red-brown"], ["Zn²⁺/Al³⁺/Pb²⁺", "#f8fafc", "white"], ["Ca²⁺", "#f8fafc", "white"]];
  let b = ""; t.forEach(([ion, col, name], i) => { const x = 20 + i * 88;
    b += P(`M${x} 20 L${x} 140 Q${x + 20} 165 ${x + 40} 140 L${x + 40} 20`, {}) + `<rect x="${x + 1}" y="90" width="38" height="58" fill="${col}"/>` + T(x + 20, 185, ion, { size: 11, weight: 700 }) + T(x + 20, 201, name, { size: 11, fill: C.muted }); });
  return { svg: svg(460, 210, b), caption: "Precipitates with sodium hydroxide solution. (White Zn, Al, Pb ppts dissolve in excess NaOH.)" };
}
function gasCollect() {
  let b = T(80, 20, "over water", { size: 13, weight: 700 }) + T(240, 20, "upward delivery", { size: 13, weight: 700 }) + T(390, 20, "downward delivery", { size: 13, weight: 700 });
  b += R(30, 120, 100, 60, { fill: "#dbeafe" }) + R(65, 50, 30, 100, { fill: "#fff" }) + R(66, 100, 28, 49, { rx: 0, stroke: "none", fill: "#dbeafe" }) + P("M10 165 L80 165 L80 150", {});
  b += T(80, 205, "H₂, O₂ (insoluble)", { size: 11, fill: C.muted });
  b += P("M225 40 L225 150 L255 150 L255 40") + P("M240 190 L240 60", { w: 2.5 }) + T(240, 205, "NH₃ (lighter than air)", { size: 11, fill: C.muted });
  b += P("M375 190 L375 80 L405 80 L405 190") + P("M390 40 L390 170", { w: 2.5 }) + T(390, 205, "CO₂, Cl₂ (denser than air)", { size: 11, fill: C.muted });
  return { svg: svg(480, 215, b), caption: "Choosing how to collect a gas." };
}
function cycle(items, title) {
  const n = items.length, cx = 230, cy = 150, rad = 110; let b = DEFS;
  const pos = items.map((_, i) => [cx + rad * Math.cos(i / n * 2 * Math.PI - Math.PI / 2), cy + rad * Math.sin(i / n * 2 * Math.PI - Math.PI / 2)]);
  pos.forEach((p, i) => { const q = pos[(i + 1) % n]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    b += P(`M${p[0] + (q[0] - p[0]) * .25} ${p[1] + (q[1] - p[1]) * .25} Q${mx + (mx - cx) * .25} ${my + (my - cy) * .25} ${p[0] + (q[0] - p[0]) * .75} ${p[1] + (q[1] - p[1]) * .75}`, { arrow: true, stroke: C.muted, w: 1.5 });
    b += T((mx + (mx - cx) * .45), (my + (my - cy) * .45) + 4, items[i][1], { size: 11, fill: C.teal, weight: 600 }); });
  pos.forEach((p, i) => b += R(p[0] - 62, p[1] - 16, 124, 32, { fill: "#fff", stroke: C.teal2, rx: 16 }) + T(p[0], p[1] + 5, items[i][0], { size: 12, weight: 700 }));
  return svg(460, 305, b);
}
function flow(nodes, edges, W, H) {
  // nodes: {id:[x,y,label]}; edges: [from, to, label, labelX, labelY, shift] (shift moves the arrow sideways so two-way arrows don't overlap)
  let b = DEFS; const box = {};
  for (const [id, [x, y, lab]] of Object.entries(nodes)) box[id] = { x, y, w: Math.max(96, lab.length * 7.2 + 24), h: 32, lab };
  const clip = (n, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0; let t = 1;
    const hw = n.w / 2 + 5, hh = n.h / 2 + 5; if (dx) t = Math.min(t, Math.abs(hw / dx)); if (dy) t = Math.min(t, Math.abs(hh / dy)); return [x0 + dx * t, y0 + dy * t]; };
  for (const [f, t, lab, lx, ly, sh = 0] of edges) { const A = box[f], B = box[t];
    const len = Math.hypot(B.x - A.x, B.y - A.y), nx = -(B.y - A.y) / len * sh, ny = (B.x - A.x) / len * sh;
    const p1 = clip(A, A.x + nx, A.y + ny, B.x + nx, B.y + ny), p2 = clip(B, B.x + nx, B.y + ny, A.x + nx, A.y + ny);
    b += L(p1[0], p1[1], p2[0], p2[1], { arrow: true, stroke: C.muted, w: 1.6 });
    if (lab) b += T(lx, ly, lab, { size: 11, fill: C.teal, weight: 600, anchor: "middle" }); }
  for (const n of Object.values(box)) b += R(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h, { fill: "#fff", stroke: C.teal2, rx: 16 }) + T(n.x, n.y + 5, n.lab, { size: 12, weight: 700 });
  return svg(W, H, b);
}
function carbonCycle() {
  const s = flow({ air: [280, 30, "CO₂ in the air"], pl: [90, 170, "green plants"], an: [470, 170, "animals"], dead: [280, 290, "dead matter & waste"], fos: [90, 370, "fossil fuels"] },
    [["air", "pl", "photosynthesis", 118, 90, -8], ["pl", "air", "respiration", 222, 118, -8], ["pl", "an", "eaten", 280, 162], ["an", "air", "respiration", 420, 92],
     ["pl", "dead", "death", 160, 240], ["an", "dead", "death, waste", 410, 240], ["dead", "air", "decay", 300, 205], ["dead", "fos", "millions of years", 225, 348], ["fos", "air", "combustion", 222, 300, 0]], 560, 395);
  return { svg: s.replace(L(0,0,0,0),""), caption: "The carbon cycle. Burning fossil fuels and cutting down forests add extra CO₂ to the air." };
}
function nitrogenCycle() {
  const s = flow({ air: [280, 30, "N₂ in the air (78%)"], nit: [280, 185, "nitrates in soil"], amm: [90, 320, "ammonium compounds"], pl: [480, 185, "plants (protein)"], an: [480, 320, "animals (protein)"] },
    [["air", "nit", "fixation (bacteria,", 175, 100, -10], ["nit", "air", "denitrifying", 375, 100, -10], ["nit", "pl", "absorbed", 380, 175], ["pl", "an", "eaten", 510, 257],
     ["an", "amm", "death & waste → decomposers", 290, 340], ["pl", "amm", "", 0, 0], ["amm", "nit", "nitrifying bacteria", 120, 245]], 580, 350);
  const extra = T(175, 114, "lightning)", { size: 11, fill: C.teal, weight: 600 }) + T(375, 114, "bacteria", { size: 11, fill: C.teal, weight: 600 });
  return { svg: s.replace("</svg>", extra + "</svg>"), caption: "The nitrogen cycle. Plants can only use nitrogen as nitrates (or ammonium), not N₂ gas." };
}
function micelle() {
  let b = Ci(230, 110, 48, { fill: "#fde68a", stroke: "#d97706" }) + T(230, 115, "grease", { size: 13, weight: 700 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x1 = 230 + 30 * Math.cos(a), y1 = 110 + 30 * Math.sin(a), x2 = 230 + 78 * Math.cos(a), y2 = 110 + 78 * Math.sin(a);
    b += L(x1, y1, x2, y2, { stroke: C.ink, w: 2 }) + Ci(x2, y2, 8, { fill: C.blue }); }
  b += T(230, 215, "tails (hydrophobic) in the grease · heads (hydrophilic) face the water", { size: 12, fill: C.muted });
  return { svg: svg(460, 225, b), caption: "Soap molecules surround grease and lift it into the water." };
}

const TABLE = {
  "particles": (a) => particles(a), "heating-curve": heatingCurve, "particle-table": particleTable, "atom": atom,
  "triangle": (a, b2, c) => triangle(a, b2, c), "ionic": ionicNaCl, "covalent": covalent, "diamond-graphite": diamondGraphite,
  "solubility-curve": solubility, "filtration": filtration, "distillation": distillation, "chromatography": chromatography,
  "periodic": periodic, "ph-scale": phScale, "titration": titration, "redox-tests": redoxTests, "electrolysis": electrolysis,
  "energy": energy, "rate-graph": rateGraph, "alkane": alkane, "alkene": alkene, "isomers": isomers, "fractionating-column": column,
  "polymerise": polymerise, "alloy": alloy, "reactivity-series": reactivitySeries, "aluminium-cell": aluminiumCell,
  "blast-furnace": blastFurnace, "rust-test": rustTest, "gas-tests": gasTests, "cation-colours": cationColours,
  "gas-collect": gasCollect, "carbon-cycle": carbonCycle, "nitrogen-cycle": nitrogenCycle, "micelle": micelle,
};
export function diagram(id) {
  const [name, ...args] = String(id).split(":");
  const f = TABLE[name]; if (!f) return null;
  try { return f(...args); } catch (e) { console.error("diagram", id, e); return null; }
}
/** List shown to the AI teacher so it can ask for pictures. */
export const DIAGRAM_HELP = "diagram:atom:1..20 (electron shells of any of the first 20 elements), diagram:particles:solid|liquid|gas, diagram:heating-curve, diagram:ionic:NaCl, diagram:covalent:H2O, diagram:covalent:CH4, diagram:diamond-graphite, diagram:periodic, diagram:ph-scale, diagram:titration, diagram:electrolysis, diagram:energy:exo, diagram:energy:endo, diagram:rate-graph, diagram:alkane:1..5, diagram:alkene:2..4, diagram:isomers:C4H10, diagram:fractionating-column, diagram:polymerise, diagram:alloy, diagram:reactivity-series, diagram:blast-furnace, diagram:aluminium-cell, diagram:rust-test, diagram:gas-tests, diagram:cation-colours, diagram:chromatography, diagram:distillation, diagram:filtration, diagram:carbon-cycle, diagram:nitrogen-cycle, diagram:micelle, diagram:triangle:m:n:M, diagram:triangle:n:c:V, diagram:redox-tests, diagram:solubility-curve, diagram:gas-collect, diagram:particle-table";
