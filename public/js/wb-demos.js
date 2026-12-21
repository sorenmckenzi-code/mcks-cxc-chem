// Accurate, built-in demonstrations for the whiteboard. Each one is drawn from real rules
// (lens formula, wave equation, plotted data) rather than a picture, and many of them move.
// draw(svg, spec, box, live) — live() returns false when the scene ends, so animations stop.
const NS = "http://www.w3.org/2000/svg";
const INK = "#1f2a44", TEAL = "#0b5d66", RED = "#c8423b", BLUE = "#2457c5", GOLD = "#b7791f", GREEN = "#2f7d32";
const FONT = "'WB Hand', 'Patrick Hand', 'Comic Sans MS', cursive";
function el(tag, attrs = {}, parent) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (parent) parent.append(e); return e; }
const txt = (g, x, y, s, size = 20, color = INK, anchor = "middle") => { const t = el("text", { x, y, "font-family": FONT, "font-size": size, fill: color, "text-anchor": anchor }, g); t.textContent = s; return t; };
const line = (g, x1, y1, x2, y2, color = INK, w = 3, extra = {}) => el("line", { x1, y1, x2, y2, stroke: color, "stroke-width": w, "stroke-linecap": "round", ...extra }, g);
const arrowHead = (g, x, y, ang, color = INK, s = 10) => el("path", { d: `M${x} ${y} L${x - s * Math.cos(ang - .45)} ${y - s * Math.sin(ang - .45)} M${x} ${y} L${x - s * Math.cos(ang + .45)} ${y - s * Math.sin(ang + .45)}`, stroke: color, "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, g);
const arrow = (g, x1, y1, x2, y2, color = INK, w = 3) => { line(g, x1, y1, x2, y2, color, w); arrowHead(g, x2, y2, Math.atan2(y2 - y1, x2 - x1), color); };
const loop = (live, fn) => { const t0 = performance.now(); const step = (t) => { if (!live()) return; fn((t - t0) / 1000); requestAnimationFrame(step); }; requestAnimationFrame(step); };

export const DEMO_LIST = {
  "particles:solid": "particles vibrating in fixed rows (solid)", "particles:liquid": "particles close together, sliding (liquid)", "particles:gas": "particles far apart, moving fast (gas)",
  "diffusion": "particles spreading from high to low concentration",
  "wave:transverse": "transverse wave with wavelength and amplitude labelled", "wave:longitudinal": "longitudinal wave (sound) with compressions and rarefactions",
  "circuit:series": "series circuit: cell, two bulbs, current flowing", "circuit:parallel": "parallel circuit: cell, two bulbs on separate branches",
  "lens:convex": "ray diagram for a converging lens (accurate image position)", "lens:concave": "ray diagram for a diverging lens",
  "reflection": "law of reflection on a plane mirror (angles equal)", "refraction": "light bending into glass (towards the normal)",
  "magnet": "magnetic field lines around a bar magnet (N to S)", "pendulum": "swinging pendulum (one oscillation = one period)",
  "orbit": "Earth orbiting the Sun, Moon orbiting Earth", "cell:plant": "labelled plant cell", "cell:animal": "labelled animal cell",
  "cycle:A,B,C,D": "a labelled cycle of steps (e.g. cycle:Evaporation,Condensation,Precipitation,Collection)",
  "flow:A,B,C": "a chain of arrows (e.g. flow:Grass,Goat,Human for a food chain)",
  "graph:Title|x label|y label|x1,y1;x2,y2;…": "an accurately plotted line graph from data points",
  "bar:Title|Label:value;Label:value": "a bar chart from values",
};
export const DEMO_HELP = Object.entries(DEMO_LIST).map(([k, v]) => `${k} (${v})`).join("; ");

export function draw(svg, spec, box, live) {
  const [kind, ...rest] = String(spec || "").split(":"); const arg = rest.join(":");
  const g = el("g", {}, svg);
  const f = BUILD[kind];
  if (!f) return false;
  try { f(g, arg, box, live); return true; } catch (e) { g.remove(); return false; }
}

const BUILD = {
  particles(g, state, b, live) {
    const st = ["solid", "liquid", "gas"].includes(state) ? state : "solid";
    el("rect", { x: b.x, y: b.y, width: b.w, height: b.h - 30, fill: "none", stroke: INK, "stroke-width": 3, rx: 6 }, g);
    const r = 12, gap = 2.15 * r, cols = Math.floor((b.w - 60) / gap), n = st === "gas" ? 14 : st === "solid" ? cols * 5 : Math.round(cols * 4.2), ps = [];
    const x0 = b.x + (b.w - (cols - 1) * gap) / 2, floor = b.y + b.h - 30 - r - 4;
    for (let i = 0; i < n; i++) {
      let x, y;
      if (st === "solid") { x = x0 + (i % cols) * gap; y = floor - Math.floor(i / cols) * gap; }                       // a neat, packed lattice
      else if (st === "liquid") { x = x0 + (i % cols) * gap + (Math.random() - .5) * 6; y = floor - Math.floor(i / cols) * gap * 1.05; } // touching, not in rows
      else { x = b.x + 30 + Math.random() * (b.w - 60); y = b.y + 30 + Math.random() * (b.h - 90); }
      const c = el("circle", { cx: x, cy: y, r, fill: BLUE, stroke: INK, "stroke-width": 1.5 }, g);
      ps.push({ c, x, y, hx: x, hy: y, vx: (Math.random() - .5) * (st === "gas" ? 260 : 60), vy: (Math.random() - .5) * (st === "gas" ? 260 : 30) });
    }
    txt(g, b.x + b.w / 2, b.y + b.h - 2, st === "solid" ? "Solid: fixed positions, vibrating" : st === "liquid" ? "Liquid: close together, sliding past" : "Gas: far apart, fast and random", 22);
    let last = 0;
    loop(live, (t) => { const dt = Math.min(.05, t - last); last = t;
      for (const p of ps) {
        if (st === "solid") { p.c.setAttribute("cx", p.hx + Math.sin(t * 20 + p.hy) * 3); p.c.setAttribute("cy", p.hy + Math.cos(t * 23 + p.hx) * 3); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const top = st === "liquid" ? floor - 4.6 * gap : b.y + r + 3;
        if (p.x < b.x + r + 3 || p.x > b.x + b.w - r - 3) p.vx *= -1;
        if (p.y < top || p.y > b.y + b.h - 30 - r - 3) p.vy *= -1;
        p.x = Math.max(b.x + r + 3, Math.min(b.x + b.w - r - 3, p.x)); p.y = Math.max(top, Math.min(b.y + b.h - 30 - r - 3, p.y));
        p.c.setAttribute("cx", p.x); p.c.setAttribute("cy", p.y);
      } });
  },
  diffusion(g, _a, b, live) {
    el("rect", { x: b.x, y: b.y, width: b.w, height: b.h - 30, fill: "none", stroke: INK, "stroke-width": 3, rx: 6 }, g);
    const ps = Array.from({ length: 26 }, () => ({ x: b.x + 20 + Math.random() * 60, y: b.y + 20 + Math.random() * (b.h - 80), vx: 0, vy: 0, c: el("circle", { r: 8, fill: RED, stroke: INK, "stroke-width": 1 }, g) }));
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "Particles spread from high to low concentration", 21);
    loop(live, () => { for (const p of ps) { p.vx += (Math.random() - .5) * 1.6; p.vy += (Math.random() - .5) * 1.6; p.vx *= .96; p.vy *= .96; p.x = Math.max(b.x + 10, Math.min(b.x + b.w - 10, p.x + p.vx)); p.y = Math.max(b.y + 10, Math.min(b.y + b.h - 42, p.y + p.vy)); p.c.setAttribute("cx", p.x); p.c.setAttribute("cy", p.y); } });
  },
  wave(g, type, b, live) {
    const cy = b.y + b.h / 2 - 20, A = 60, L = (b.w - 40) / 2, x0 = b.x + 20;
    line(g, x0, cy, x0 + b.w - 40, cy, "#9aa5b5", 2, { "stroke-dasharray": "6 6" });
    if (type === "longitudinal") {
      const lines = Array.from({ length: 34 }, (_, i) => line(g, 0, cy - 70, 0, cy + 70, BLUE, 3));
      txt(g, b.x + b.w / 2, b.y + b.h - 2, "Longitudinal wave: vibrations along the direction of travel", 20);
      txt(g, x0 + 60, cy - 85, "compression", 20, RED); txt(g, x0 + 60 + L / 2, cy - 85, "rarefaction", 20, TEAL);
      loop(live, (t) => lines.forEach((ln, i) => { const xr = x0 + i * ((b.w - 40) / 33); const x = xr + 14 * Math.sin(2 * Math.PI * (xr - x0) / L - t * 3); ln.setAttribute("x1", x); ln.setAttribute("x2", x); }));
      return;
    }
    const path = el("path", { fill: "none", stroke: BLUE, "stroke-width": 4 }, g);
    // wavelength and amplitude labels (fixed, on the first crest)
    arrow(g, x0 + L / 4, cy, x0 + L / 4, cy - A + 4, RED, 2.5); txt(g, x0 + L / 4 + 8, cy - A / 2, "amplitude", 18, RED, "start");
    line(g, x0 + L / 4, cy - A - 18, x0 + L / 4 + L, cy - A - 18, TEAL, 2.5); arrowHead(g, x0 + L / 4 + L, cy - A - 18, 0, TEAL, 8); arrowHead(g, x0 + L / 4, cy - A - 18, Math.PI, TEAL, 8);
    txt(g, x0 + L / 4 + L / 2, cy - A - 28, "wavelength (λ)", 20, TEAL);
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "Transverse wave: v = f × λ", 22);
    // two full cycles of movement, then it stops with a crest under the labels (4π ≡ 0)
    loop(live, (t) => { const ph = t * 3 < 4 * Math.PI ? t * 3 : 0; let d = ""; for (let x = 0; x <= b.w - 40; x += 4) d += (x ? "L" : "M") + (x0 + x) + " " + (cy - A * Math.sin(2 * Math.PI * x / L - ph)); path.setAttribute("d", d); });
  },
  circuit(g, type, b, live) {
    const L = b.x + 20, R = b.x + b.w - 20, T = b.y + 30, B = b.y + b.h - 70;
    const wire = (pts) => el("polyline", { points: pts.map(p => p.join(",")).join(" "), fill: "none", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, g);
    const bulb = (x, y) => { el("circle", { cx: x, cy: y, r: 18, fill: "#fff7cc", stroke: INK, "stroke-width": 3 }, g); line(g, x - 12, y - 12, x + 12, y + 12, INK, 2.5); line(g, x - 12, y + 12, x + 12, y - 12, INK, 2.5); };
    const cell = (x, y) => { line(g, x - 6, y - 22, x - 6, y + 22, INK, 3); line(g, x + 6, y - 12, x + 6, y + 12, INK, 6); txt(g, x - 6, y - 30, "+", 22, RED); };
    const path = [];
    if (type === "parallel") {
      wire([[L, B], [L, T], [R, T], [R, B], [L, B]]); const m = (T + B) / 2; wire([[L, m], [R, m]]);
      g.querySelectorAll("polyline").forEach(p => p.setAttribute("stroke", INK));
      el("rect", { x: (L + R) / 2 - 12, y: B - 26, width: 24, height: 52, fill: "#fdfdfb" }, g); cell((L + R) / 2, B);
      for (const y of [T, m]) { el("rect", { x: (L + R) / 2 - 20, y: y - 20, width: 40, height: 40, fill: "#fdfdfb" }, g); bulb((L + R) / 2, y); }
      txt(g, b.x + b.w / 2, b.y + b.h - 2, "Parallel: each bulb has its own branch", 21);
      path.push([L, B], [L, T], [R, T], [R, B], [L, B]);
    } else {
      wire([[L, B], [L, T], [R, T], [R, B], [L, B]]);
      el("rect", { x: (L + R) / 2 - 12, y: B - 26, width: 24, height: 52, fill: "#fdfdfb" }, g); cell((L + R) / 2, B);
      for (const x of [L + (R - L) / 3, L + 2 * (R - L) / 3]) { el("rect", { x: x - 20, y: T - 20, width: 40, height: 40, fill: "#fdfdfb" }, g); bulb(x, T); }
      txt(g, b.x + b.w / 2, b.y + b.h - 2, "Series: one path, same current through each bulb", 21);
      path.push([L, B], [L, T], [R, T], [R, B], [L, B]);
    }
    txt(g, (L + R) / 2, B + 44, "Current flows from + to − around the circuit", 18, RED);
    // moving charge dots along the outer loop (conventional current: + terminal round to −)
    const segs = []; let total = 0; for (let i = 0; i < path.length - 1; i++) { const [a, c] = [path[i], path[i + 1]]; const len = Math.hypot(c[0] - a[0], c[1] - a[1]); segs.push({ a, c, len, at: total }); total += len; }
    const dots = Array.from({ length: 12 }, () => el("circle", { r: 5, fill: RED }, g));
    loop(live, (t) => dots.forEach((d, i) => { let s = ((i / dots.length) * total + t * 70) % total; s = total - s; const seg = segs.find(q => s >= q.at && s <= q.at + q.len) || segs[0]; const k = (s - seg.at) / seg.len; d.setAttribute("cx", seg.a[0] + (seg.c[0] - seg.a[0]) * k); d.setAttribute("cy", seg.a[1] + (seg.c[1] - seg.a[1]) * k); }));
  },
  lens(g, type, b) {
    const ax = b.y + b.h / 2 - 20, cx = b.x + b.w / 2, conv = type !== "concave", f = conv ? 70 : -70, u = 150, ho = 50;
    line(g, b.x, ax, b.x + b.w, ax, "#9aa5b5", 2);
    if (conv) el("path", { d: `M${cx} ${ax - 110} Q ${cx + 26} ${ax} ${cx} ${ax + 110} Q ${cx - 26} ${ax} ${cx} ${ax - 110}`, fill: "#dbeafe", stroke: BLUE, "stroke-width": 3 }, g);
    else el("path", { d: `M${cx - 14} ${ax - 110} L${cx + 14} ${ax - 110} Q ${cx} ${ax} ${cx + 14} ${ax + 110} L${cx - 14} ${ax + 110} Q ${cx} ${ax} ${cx - 14} ${ax - 110}`, fill: "#dbeafe", stroke: BLUE, "stroke-width": 3 }, g);
    for (const s of [-1, 1]) { el("circle", { cx: cx + s * 70, cy: ax, r: 4, fill: INK }, g); txt(g, cx + s * 70, ax + 24, "F", 20); }
    const ox = cx - u; arrow(g, ox, ax, ox, ax - ho, GREEN, 4); txt(g, ox, ax + 24, "object", 18, GREEN);
    // thin-lens formula: 1/v − 1/(−u) = 1/f  →  v = 1 / (1/f − 1/u)   (v > 0: real, on the right)
    const v = 1 / (1 / f - 1 / u), hi = ho * (v / u);      // image height (+ = inverted, below the axis)
    const ix = cx + v, iy = conv ? ax + hi : ax - Math.abs(hi);
    const top = [ox, ax - ho], hit = [cx, ax - ho];
    const ext = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    line(g, top[0], top[1], hit[0], hit[1], RED, 2.5);                       // ray 1 in, parallel to the axis
    if (conv) {
      const e1 = ext(hit, [ix, iy], 1.5); line(g, hit[0], hit[1], e1[0], e1[1], RED, 2.5);   // …refracts through F
      const e2 = ext(top, [ix, iy], 1.15); line(g, top[0], top[1], e2[0], e2[1], TEAL, 2.5); // ray 2 straight through the centre
      arrow(g, ix, ax, ix, iy, GOLD, 4); txt(g, ix, iy + 26, "real, inverted, smaller image", 18, GOLD);
    } else {
      const Fl = [cx - 70, ax], out = ext(Fl, hit, 2.4); line(g, hit[0], hit[1], out[0], out[1], RED, 2.5);   // ray 1 spreads out as if from F
      line(g, Fl[0], Fl[1], hit[0], hit[1], RED, 2, { "stroke-dasharray": "6 5" });
      const e2 = ext(top, [cx, ax], 2.2); line(g, top[0], top[1], e2[0], e2[1], TEAL, 2.5);   // ray 2 through the centre
      arrow(g, ix, ax, ix, iy, GOLD, 3.5); g.lastChild.previousSibling.setAttribute("stroke-dasharray", "6 5");
      txt(g, ix - 30, ax + 50, "virtual, upright image", 18, GOLD);
    }
    txt(g, b.x + b.w / 2, b.y + b.h - 2, conv ? "Converging lens, object beyond 2F" : "Diverging lens: image is always virtual, upright and smaller", 19);
  },
  reflection(g, _a, b) {
    const my = b.y + b.h - 80, cx = b.x + b.w / 2;
    line(g, b.x + 20, my, b.x + b.w - 20, my, INK, 5); for (let x = b.x + 25; x < b.x + b.w - 20; x += 16) line(g, x, my + 2, x - 10, my + 14, INK, 2);
    line(g, cx, my, cx, b.y + 20, "#9aa5b5", 2, { "stroke-dasharray": "6 6" }); txt(g, cx, b.y + 14, "normal", 18, "#5b6577");
    const a = 40 * Math.PI / 180, Lr = 210;
    arrow(g, cx - Lr * Math.sin(a), my - Lr * Math.cos(a), cx - 3, my - 3, RED, 3); arrow(g, cx, my, cx + Lr * Math.sin(a), my - Lr * Math.cos(a), RED, 3);
    el("path", { d: `M${cx} ${my - 60} A60 60 0 0 0 ${cx - 60 * Math.sin(a)} ${my - 60 * Math.cos(a)}`, fill: "none", stroke: TEAL, "stroke-width": 2.5 }, g);
    el("path", { d: `M${cx} ${my - 60} A60 60 0 0 1 ${cx + 60 * Math.sin(a)} ${my - 60 * Math.cos(a)}`, fill: "none", stroke: TEAL, "stroke-width": 2.5 }, g);
    txt(g, cx - 40, my - 74, "i", 22, TEAL); txt(g, cx + 40, my - 74, "r", 22, TEAL);
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "Angle of incidence = angle of reflection", 21);
  },
  refraction(g, _a, b) {
    const my = b.y + b.h / 2 - 10, cx = b.x + b.w / 2;
    el("rect", { x: b.x + 10, y: my, width: b.w - 20, height: b.h / 2 - 40, fill: "#dbeafe", stroke: BLUE, "stroke-width": 2 }, g);
    txt(g, b.x + 60, my - 10, "air", 20); txt(g, b.x + 60, my + 30, "glass", 20, BLUE);
    line(g, cx, b.y + 10, cx, b.y + b.h - 40, "#9aa5b5", 2, { "stroke-dasharray": "6 6" });
    const i = 50 * Math.PI / 180, r = Math.asin(Math.sin(i) / 1.5), L = 170; // Snell's law, n = 1.5
    arrow(g, cx - L * Math.sin(i), my - L * Math.cos(i), cx - 2, my - 2, RED, 3);
    arrow(g, cx, my, cx + (b.h / 2 - 45) * Math.tan(r), my + b.h / 2 - 45, RED, 3);
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "Light slows in glass and bends towards the normal", 21);
  },
  magnet(g, _a, b) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - 20, w = 140, hgt = 46;
    for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) {
      const ry = 26 + k * 34, d = `M${cx - w / 2} ${cy} C ${cx - w / 2 - ry} ${cy + s * ry * 1.6}, ${cx + w / 2 + ry} ${cy + s * ry * 1.6}, ${cx + w / 2} ${cy}`;
      el("path", { d, fill: "none", stroke: "#7c8aa0", "stroke-width": 2 }, g);
      const mx = cx, my = cy + s * ry * 1.2; arrowHead(g, mx + 6, my, 0, "#7c8aa0", 8);
    }
    el("rect", { x: cx - w / 2, y: cy - hgt / 2, width: w / 2, height: hgt, fill: RED, stroke: INK, "stroke-width": 2 }, g);
    el("rect", { x: cx, y: cy - hgt / 2, width: w / 2, height: hgt, fill: BLUE, stroke: INK, "stroke-width": 2 }, g);
    txt(g, cx - w / 4, cy + 9, "N", 28, "#fff"); txt(g, cx + w / 4, cy + 9, "S", 28, "#fff");
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "Field lines go from N to S outside the magnet", 21);
  },
  pendulum(g, _a, b, live) {
    const px = b.x + b.w / 2, py = b.y + 20, Lp = b.h - 120;
    line(g, px - 80, py, px + 80, py, INK, 5);
    const rod = line(g, px, py, px, py + Lp, INK, 3), bob = el("circle", { r: 22, fill: GOLD, stroke: INK, "stroke-width": 2 }, g);
    for (const s of [-1, 1]) { const a = s * .45; el("circle", { cx: px + Lp * Math.sin(a), cy: py + Lp * Math.cos(a), r: 22, fill: "none", stroke: "#c5ccd6", "stroke-width": 2, "stroke-dasharray": "4 4" }, g); }
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "One full swing there and back = one period (T)", 21);
    loop(live, (t) => { const a = .45 * Math.cos(2 * Math.PI * t / 2); const x = px + Lp * Math.sin(a), y = py + Lp * Math.cos(a); rod.setAttribute("x2", x); rod.setAttribute("y2", y); bob.setAttribute("cx", x); bob.setAttribute("cy", y); });
  },
  orbit(g, _a, b, live) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - 20, R = Math.min(b.w, b.h) / 2 - 50;
    el("circle", { cx, cy, r: R, fill: "none", stroke: "#c5ccd6", "stroke-width": 2, "stroke-dasharray": "6 6" }, g);
    el("circle", { cx, cy, r: 34, fill: "#fbbf24", stroke: GOLD, "stroke-width": 3 }, g); txt(g, cx, cy + 7, "Sun", 20);
    const earth = el("circle", { r: 15, fill: BLUE, stroke: INK, "stroke-width": 2 }, g), moon = el("circle", { r: 6, fill: "#9ca3af", stroke: INK, "stroke-width": 1 }, g);
    const lab = txt(g, 0, 0, "Earth", 18);
    txt(g, b.x + b.w / 2, b.y + b.h - 24, "Earth orbits the Sun in a year;", 18);
    txt(g, b.x + b.w / 2, b.y + b.h - 2, "the Moon orbits Earth in about a month", 18);
    loop(live, (t) => { const a = t * .5, ex = cx + R * Math.cos(a), ey = cy + R * Math.sin(a); earth.setAttribute("cx", ex); earth.setAttribute("cy", ey); const m = t * 6; moon.setAttribute("cx", ex + 30 * Math.cos(m)); moon.setAttribute("cy", ey + 30 * Math.sin(m)); lab.setAttribute("x", ex); lab.setAttribute("y", ey - 24); });
  },
  cell(g, type, b) {
    const cx = b.x + b.w / 2 - 40, cy = b.y + b.h / 2 - 20, plant = type !== "animal";
    const labels = [];
    if (plant) {
      el("rect", { x: cx - 130, y: cy - 95, width: 260, height: 190, rx: 14, fill: "#ecfccb", stroke: GREEN, "stroke-width": 7 }, g); labels.push(["cell wall", cx - 130, cy - 95]);
      el("rect", { x: cx - 120, y: cy - 85, width: 240, height: 170, rx: 10, fill: "none", stroke: INK, "stroke-width": 2 }, g); labels.push(["cell membrane", cx + 120, cy + 70]);
      el("rect", { x: cx - 50, y: cy - 50, width: 120, height: 100, rx: 30, fill: "#dbeafe", stroke: BLUE, "stroke-width": 2 }, g); labels.push(["vacuole", cx + 30, cy]);
      for (const [x, y] of [[cx - 95, cy - 55], [cx - 90, cy + 50], [cx + 95, cy - 60], [cx + 90, cy + 55]]) el("ellipse", { cx: x, cy: y, rx: 16, ry: 9, fill: "#4ade80", stroke: GREEN, "stroke-width": 2 }, g);
      labels.push(["chloroplast", cx + 95, cy - 60]);
    } else {
      el("path", { d: `M${cx - 120} ${cy} C ${cx - 130} ${cy - 110}, ${cx + 110} ${cy - 120}, ${cx + 125} ${cy - 10} C ${cx + 140} ${cy + 100}, ${cx - 100} ${cy + 120}, ${cx - 120} ${cy}`, fill: "#fee2e2", stroke: INK, "stroke-width": 3 }, g);
      labels.push(["cell membrane", cx + 125, cy - 10]);
    }
    el("circle", { cx: cx - 60, cy: cy + (plant ? 0 : -10), r: 28, fill: "#c7d2fe", stroke: INK, "stroke-width": 2.5 }, g); labels.push(["nucleus", cx - 60, cy + (plant ? 0 : -10)]);
    for (const [x, y] of [[cx + 30, cy + (plant ? 70 : 40)], [cx - 10, cy - (plant ? 70 : 50)]]) el("ellipse", { cx: x, cy: y, rx: 14, ry: 7, fill: "#fdba74", stroke: GOLD, "stroke-width": 2 }, g);
    labels.push(["mitochondrion", cx + 30, cy + (plant ? 70 : 40)]);
    labels.push(["cytoplasm", cx + 60, cy + (plant ? 40 : 60)]);
    labels.sort((p, q) => p[2] - q[2]).forEach(([s, x, y], i) => { const ly = b.y + 30 + i * ((b.h - 80) / labels.length); const lx = b.x + b.w - 10; line(g, x, y, lx - 118, ly, "#5b6577", 1.5); txt(g, lx - 112, ly + 6, s, 19, INK, "start"); });
    txt(g, b.x + b.w / 2, b.y + b.h - 2, plant ? "Plant cell (has a cell wall, chloroplasts and a large vacuole)" : "Animal cell (no cell wall or chloroplasts)", 18);
  },
  cycle(g, list, b) {
    const items = String(list || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 6); if (items.length < 2) throw new Error("need items");
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - 10, R = Math.min(b.w, b.h) / 2 - 60;
    const pos = items.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / items.length; return [cx + R * Math.cos(a), cy + R * Math.sin(a), a]; });
    pos.forEach(([x, y, a], i) => { const a2 = a + 2 * Math.PI / items.length; const s = a + .32, e = a2 - .32;
      el("path", { d: `M${cx + R * Math.cos(s)} ${cy + R * Math.sin(s)} A${R} ${R} 0 0 1 ${cx + R * Math.cos(e)} ${cy + R * Math.sin(e)}`, fill: "none", stroke: TEAL, "stroke-width": 3 }, g);
      arrowHead(g, cx + R * Math.cos(e), cy + R * Math.sin(e), e + Math.PI / 2, TEAL);
      el("rect", { x: x - 70, y: y - 20, width: 140, height: 40, rx: 8, fill: "#fff", stroke: INK, "stroke-width": 2 }, g); txt(g, x, y + 7, items[i].slice(0, 16), 20); });
  },
  flow(g, list, b) {
    const items = String(list || "").split(",").map(s => s.trim()).filter(Boolean).slice(0, 5); if (items.length < 2) throw new Error("need items");
    const gap = (b.h - 40) / items.length, x = b.x + b.w / 2;
    items.forEach((s, i) => { const y = b.y + 30 + i * gap; el("rect", { x: x - 100, y: y - 20, width: 200, height: 40, rx: 8, fill: "#fff", stroke: INK, "stroke-width": 2 }, g); txt(g, x, y + 7, s.slice(0, 18), 21); if (i < items.length - 1) arrow(g, x, y + 22, x, y + gap - 24, TEAL, 3); });
  },
  graph(g, spec, b) {
    const [title, xl, yl, data] = String(spec || "").split("|");
    const pts = String(data || "").split(";").map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(isFinite));
    if (pts.length < 2) throw new Error("need points");
    const L = b.x + 60, R = b.x + b.w - 20, T = b.y + 30, B = b.y + b.h - 70;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const nice = (v) => { const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1))); return Math.ceil(v / p) * p; };
    const xmin = Math.min(0, ...xs), xmax = nice(Math.max(...xs)), ymin = Math.min(0, ...ys), ymax = nice(Math.max(...ys));
    const X = (v) => L + (v - xmin) / (xmax - xmin || 1) * (R - L), Y = (v) => B - (v - ymin) / (ymax - ymin || 1) * (B - T);
    arrow(g, L, B, R + 10, B); arrow(g, L, B, L, T - 10);
    for (let k = 0; k <= 4; k++) { const xv = xmin + k * (xmax - xmin) / 4, yv = ymin + k * (ymax - ymin) / 4; line(g, X(xv), B, X(xv), B + 6, INK, 2); txt(g, X(xv), B + 24, +xv.toFixed(2), 16); line(g, L - 6, Y(yv), L, Y(yv), INK, 2); txt(g, L - 10, Y(yv) + 5, +yv.toFixed(2), 16, INK, "end"); if (k) line(g, L, Y(yv), R, Y(yv), "#e5e7eb", 1); }
    el("polyline", { points: pts.map(p => `${X(p[0])},${Y(p[1])}`).join(" "), fill: "none", stroke: RED, "stroke-width": 3.5, "stroke-linejoin": "round" }, g);
    pts.forEach(p => el("circle", { cx: X(p[0]), cy: Y(p[1]), r: 4.5, fill: RED }, g));
    txt(g, (L + R) / 2, B + 48, (xl || "").slice(0, 30), 18); const yt = txt(g, b.x + 14, (T + B) / 2, (yl || "").slice(0, 30), 18); yt.setAttribute("transform", `rotate(-90 ${b.x + 14} ${(T + B) / 2})`);
    txt(g, (L + R) / 2, T - 12, (title || "").slice(0, 40), 21);
  },
  bar(g, spec, b) {
    const [title, data] = String(spec || "").split("|");
    const bars = String(data || "").split(";").map(p => { const i = p.lastIndexOf(":"); return [p.slice(0, i).trim(), Number(p.slice(i + 1))]; }).filter(p => p[0] && isFinite(p[1])).slice(0, 8);
    if (!bars.length) throw new Error("need bars");
    const L = b.x + 50, R = b.x + b.w - 10, T = b.y + 40, B = b.y + b.h - 70, max = Math.max(...bars.map(x => x[1])) || 1, bw = (R - L) / bars.length;
    line(g, L, B, R, B, INK, 3); line(g, L, B, L, T - 10, INK, 3);
    bars.forEach(([lab, v], i) => { const hh = v / max * (B - T); el("rect", { x: L + i * bw + bw * .15, y: B - hh, width: bw * .7, height: hh, fill: [TEAL, BLUE, GOLD, RED, GREEN][i % 5], stroke: INK, "stroke-width": 1.5 }, g); txt(g, L + i * bw + bw / 2, B - hh - 8, v, 17); txt(g, L + i * bw + bw / 2, B + 22, lab.slice(0, 10), 16); });
    txt(g, (L + R) / 2, T - 16, (title || "").slice(0, 40), 21);
  },
};
