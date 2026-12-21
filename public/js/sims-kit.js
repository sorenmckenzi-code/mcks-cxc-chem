// Small shared toolkit for the simulations (sims-*.js). Plain DOM + SVG, no libraries.
export const NS = "http://www.w3.org/2000/svg";
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "value") el.value = v; else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
/** Create an SVG element; attrs may include `text`. */
export function s(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) { if (v === null || v === undefined) continue; if (k === "text") e.textContent = v; else e.setAttribute(k, v); }
  if (parent) parent.append(e);
  return e;
}
export function svg(w, hgt, label = "") { const e = s("svg", { viewBox: `0 0 ${w} ${hgt}`, width: w, height: hgt, class: "sim-svg", role: "img", "aria-label": label }); return e; }
export const INK = "#14213d", BLUE = "#1d4ed8", RED = "#c8423b", GREEN = "#2f7d32", ORANGE = "#d97706", GREY = "#94a3b8", TEAL = "#0b5d66", PURPLE = "#6d28d9";
export const fmt = (x, d = 3) => { if (!isFinite(x)) return "—"; const r = +(+x).toPrecision(d); return Math.abs(r) >= 1e5 ? r.toExponential(2) : String(r); };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const money = (x) => (x < 0 ? "−" : "") + "$" + Math.abs(Math.round(x)).toLocaleString();

export function slider(label, min, max, step, val, on, f = (v) => v) {
  const out = h("strong", {}, f(val));
  const inp = h("input", { type: "range", min, max, step, value: val, "aria-label": label, oninput: () => { out.textContent = f(+inp.value); on(+inp.value); } });
  const el = h("label", { class: "demo-slider" }, h("span", {}, label, " ", out), inp);
  el.set = (v) => { inp.value = v; out.textContent = f(+inp.value); on(+inp.value); };
  return el;
}
export function select(label, options, val, on) {
  const sel = h("select", { "aria-label": label, onchange: () => on(sel.value) }, options.map(([v, l]) => h("option", { value: v, selected: String(v) === String(val) ? true : null }, l)));
  return h("label", { class: "sim-select" }, h("span", {}, label), sel);
}
export function toggle(label, val, on) {
  const cb = h("input", { type: "checkbox", checked: val ? true : null, onchange: () => on(cb.checked) });
  return h("label", { class: "sim-toggle" }, cb, " ", label);
}
export function num(label, val, on, attrs = {}) {
  const inp = h("input", { type: "number", value: val, step: "any", ...attrs, oninput: () => on(+inp.value || 0) });
  return h("label", { class: "sim-num" }, h("span", {}, label), inp);
}
export function button(label, on, cls = "btn small secondary") { return h("button", { class: cls, type: "button", onclick: on }, label); }
/** A results box. set([["Current", "2 A"], ...]) or set(["line", ...]). */
export function readout() {
  const el = h("div", { class: "demo-readout sim-readout", "aria-live": "polite" });
  el.set = (rows) => el.replaceChildren(...rows.map(r => Array.isArray(r) ? h("div", {}, h("span", { class: "muted" }, r[0] + ": "), h("strong", {}, r[1])) : h("div", {}, r)));
  return el;
}
/** "The rule" box shown under every simulation, so students can check the numbers themselves. */
export function rule(...lines) { return h("div", { class: "sim-rule" }, h("div", { class: "sim-rule-title" }, "The science behind it"), lines.map(l => h("p", {}, l))); }
export function row(...kids) { return h("div", { class: "sim-row" }, ...kids); }
export function controls(...kids) { return h("div", { class: "sim-controls" }, ...kids); }
export function loop(fn) { let id, last = performance.now(), alive = true; const f = (t) => { if (!alive) return; fn(Math.min(0.05, (t - last) / 1000), t / 1000); last = t; id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { alive = false; cancelAnimationFrame(id); }; }

/** A labelled x–y graph in SVG. */
export function graph({ w = 360, h: hh = 240, x0 = 0, x1 = 10, y0 = 0, y1 = 10, xl = "", yl = "", ticks = 5, title = "" } = {}) {
  const el = svg(w, hh, title || `${yl} against ${xl}`);
  const L = 46, R = 12, T = title ? 26 : 12, B = 38;
  const X = (x) => L + (x - x0) / (x1 - x0) * (w - L - R), Y = (y) => hh - B - (y - y0) / (y1 - y0) * (hh - T - B);
  const axes = s("g", {}, el), layer = s("g", {}, el);
  if (title) s("text", { x: w / 2, y: 16, "text-anchor": "middle", class: "sim-gtitle", text: title }, axes);
  for (let i = 0; i <= ticks; i++) {
    const xv = x0 + (x1 - x0) * i / ticks, yv = y0 + (y1 - y0) * i / ticks;
    s("line", { x1: X(xv), y1: T, x2: X(xv), y2: hh - B, stroke: "#e5e7eb" }, axes);
    s("line", { x1: L, y1: Y(yv), x2: w - R, y2: Y(yv), stroke: "#e5e7eb" }, axes);
    s("text", { x: X(xv), y: hh - B + 14, "text-anchor": "middle", class: "sim-tick", text: fmt(xv, 3) }, axes);
    s("text", { x: L - 5, y: Y(yv) + 4, "text-anchor": "end", class: "sim-tick", text: fmt(yv, 3) }, axes);
  }
  s("path", { d: `M${L} ${T} V${hh - B} H${w - R}`, fill: "none", stroke: INK, "stroke-width": 1.5 }, axes);
  s("text", { x: (L + w - R) / 2, y: hh - 6, "text-anchor": "middle", class: "sim-axis", text: xl }, axes);
  s("text", { x: 12, y: (T + hh - B) / 2, "text-anchor": "middle", class: "sim-axis", transform: `rotate(-90 12 ${(T + hh - B) / 2})`, text: yl }, axes);
  const g = {
    el, X, Y,
    clear() { layer.replaceChildren(); return g; },
    /** Plot a function f(x) or an array of [x,y]. */
    plot(f, attrs = {}) {
      const pts = typeof f === "function" ? Array.from({ length: 121 }, (_, i) => { const x = x0 + (x1 - x0) * i / 120; return [x, f(x)]; }) : f;
      const d = pts.filter(p => isFinite(p[1])).map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(clamp(p[1], y0 - (y1 - y0) * .05, y1 + (y1 - y0) * .05)).toFixed(1)}`).join(" ");
      return s("path", { d, fill: "none", stroke: BLUE, "stroke-width": 2.5, "stroke-linejoin": "round", ...attrs }, layer);
    },
    dot(x, y, attrs = {}) { return s("circle", { cx: X(x), cy: Y(clamp(y, y0, y1)), r: 6, fill: RED, stroke: "#fff", "stroke-width": 2, ...attrs }, layer); },
    vline(x, attrs = {}) { return s("line", { x1: X(x), x2: X(x), y1: T, y2: hh - B, stroke: GREY, "stroke-dasharray": "4 4", ...attrs }, layer); },
    hline(y, attrs = {}) { return s("line", { x1: L, x2: w - R, y1: Y(y), y2: Y(y), stroke: GREY, "stroke-dasharray": "4 4", ...attrs }, layer); },
    label(x, y, text, attrs = {}) { return s("text", { x: X(x), y: Y(y), class: "sim-tick", text, ...attrs }, layer); },
    area(f, xa, xb, attrs = {}) { const n = 60, pts = Array.from({ length: n + 1 }, (_, i) => { const x = xa + (xb - xa) * i / n; return `${X(x).toFixed(1)} ${Y(clamp(f(x), y0, y1)).toFixed(1)}`; }); return s("path", { d: `M${X(xa)} ${Y(Math.max(0, y0))} L${pts.join(" L")} L${X(xb)} ${Y(Math.max(0, y0))} Z`, fill: BLUE, opacity: .15, ...attrs }, layer); },
  };
  return g;
}
/** Draw a simple arrow line in an SVG. */
export function arrow(parent, x1, y1, x2, y2, color = INK, wdt = 3, dash) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = 10;
  const g = s("g", {}, parent);
  s("line", { x1, y1, x2, y2, stroke: color, "stroke-width": wdt, "stroke-linecap": "round", "stroke-dasharray": dash || null }, g);
  s("path", { d: `M${x2} ${y2} L${x2 - L * Math.cos(a - .4)} ${y2 - L * Math.sin(a - .4)} L${x2 - L * Math.cos(a + .4)} ${y2 - L * Math.sin(a + .4)} Z`, fill: color }, g);
  return g;
}
