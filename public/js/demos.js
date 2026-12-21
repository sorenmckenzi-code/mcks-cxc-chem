// Interactive demos ("virtual lab"). Each demo: { title, blurb, render(container) → cleanup fn or undefined }.
import { atomSVG, shells, ELEMENTS, NAMES, MASS, diagram } from "./diagrams.js";

function h(tag, attrs = {}, ...kids) {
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
const sub = (s) => String(s).replace(/(\d+)/g, (m) => [...m].map(d => "₀₁₂₃₄₅₆₇₈₉"[d]).join(""));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const round = (x, d = 3) => +(+x).toPrecision(d);
function canvas(w, hgt) { const c = h("canvas", { class: "demo-canvas" }); const dpr = window.devicePixelRatio || 1; c.width = w * dpr; c.height = hgt * dpr; c.style.aspectRatio = `${w}/${hgt}`; const g = c.getContext("2d"); g.scale(dpr, dpr); return [c, g]; }
function loop(fn) { let id, last = performance.now(), alive = true; const f = (t) => { if (!alive) return; fn(Math.min(0.05, (t - last) / 1000)); last = t; id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { alive = false; cancelAnimationFrame(id); }; }
const slider = (label, min, max, step, val, on, fmt = (v) => v) => { const out = h("strong", {}, fmt(val)); const inp = h("input", { type: "range", min, max, step, value: val, oninput: () => { out.textContent = fmt(+inp.value); on(+inp.value); } }); return h("label", { class: "demo-slider" }, h("span", {}, label, " ", out), inp); };

// ---------- formula mass parser (handles brackets, e.g. Ca(OH)2, CuSO4.5H2O) ----------
const AR = { H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39, Ca: 40, Cr: 52, Mn: 55, Fe: 56, Cu: 64, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137, Pb: 207 };
export function parseFormula(f) {
  f = String(f).replace(/[₀-₉]/g, (d) => "₀₁₂₃₄₅₆₇₈₉".indexOf(d)).replace(/\s/g, "");
  const parts = f.split(/[.·•*]/); const total = {};
  for (let part of parts) {
    let mult = 1; const m = part.match(/^(\d+)(.*)$/); if (m) { mult = +m[1]; part = m[2]; }
    let i = 0; const stack = [{}];
    while (i < part.length) {
      const ch = part[i];
      if (ch === "(" || ch === "[") { stack.push({}); i++; }
      else if (ch === ")" || ch === "]") { i++; let n = ""; while (/\d/.test(part[i] || "")) n += part[i++]; const top = stack.pop(); for (const [el, c] of Object.entries(top)) stack[stack.length - 1][el] = (stack[stack.length - 1][el] || 0) + c * (+n || 1); }
      else if (/[A-Z]/.test(ch)) { let el = ch; i++; if (/[a-z]/.test(part[i] || "")) el += part[i++]; let n = ""; while (/\d/.test(part[i] || "")) n += part[i++]; if (!(el in AR)) throw new Error(`I don't know the element "${el}".`); stack[stack.length - 1][el] = (stack[stack.length - 1][el] || 0) + (+n || 1); }
      else throw new Error(`I can't read "${ch}" in that formula.`);
    }
    if (stack.length !== 1) throw new Error("Check your brackets.");
    for (const [el, c] of Object.entries(stack[0])) total[el] = (total[el] || 0) + c * mult;
  }
  if (!Object.keys(total).length) throw new Error("Type a formula, e.g. H2SO4.");
  return total;
}
export const formulaMass = (f) => Object.entries(parseFormula(f)).reduce((s, [el, c]) => s + AR[el] * c, 0);

// =====================================================================
const DEMOS = {};

DEMOS.particles = { title: "Particle simulator", blurb: "Heat or cool a substance and watch its particles change state.",
  render(box) {
    const W = 520, H = 300; const [cv, g] = canvas(W, H); let temp = 20; const N = 36;
    const info = h("div", { class: "demo-readout" });
    const ps = Array.from({ length: N }, (_, i) => ({ hx: 150 + (i % 9) * 26, hy: 170 + Math.floor(i / 9) * 26, x: 150 + (i % 9) * 26, y: 170 + Math.floor(i / 9) * 26, vx: Math.random() - .5, vy: Math.random() - .5 }));
    const stateOf = (t) => (t < 0 ? "solid" : t < 100 ? "liquid" : "gas");
    const stop = loop((dt) => {
      const st = stateOf(temp), speed = 20 + Math.max(0, temp + 60) * 1.1;
      g.clearRect(0, 0, W, H); g.strokeStyle = "#c9d3de"; g.lineWidth = 2; g.strokeRect(10, 10, W - 20, H - 20);
      for (const p of ps) {
        if (st === "solid") { const a = 1 + (temp + 60) / 25; p.x = p.hx + (Math.random() - .5) * a; p.y = p.hy + (Math.random() - .5) * a; }
        else {
          p.vx += (Math.random() - .5) * speed * dt * 8; p.vy += (Math.random() - .5) * speed * dt * 8;
          if (st === "liquid") p.vy += 140 * dt;
          const v = Math.hypot(p.vx, p.vy) || 1, target = st === "gas" ? speed * 1.6 : speed * .5; p.vx *= target / v; p.vy *= target / v;
          p.x += p.vx * dt; p.y += p.vy * dt;
          const top = st === "liquid" ? 150 : 22; if (p.x < 22) { p.x = 22; p.vx = Math.abs(p.vx); } if (p.x > W - 22) { p.x = W - 22; p.vx = -Math.abs(p.vx); }
          if (p.y < top) { p.y = top; p.vy = Math.abs(p.vy); } if (p.y > H - 22) { p.y = H - 22; p.vy = -Math.abs(p.vy); }
        }
      }
      if (st === "liquid") for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = ps[i], b = ps[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 22) { const push = (22 - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; } }
      g.fillStyle = st === "solid" ? "#2a8c94" : st === "liquid" ? "#2f6fd6" : "#e8873a";
      for (const p of ps) { g.beginPath(); g.arc(p.x, p.y, 10, 0, 7); g.fill(); }
      info.innerHTML = `<b>${temp} °C → ${st.toUpperCase()}</b> · ${st === "solid" ? "particles vibrate in fixed positions" : st === "liquid" ? "particles touch but slide past each other" : "particles are far apart and move fast in all directions"}`;
    });
    box.append(h("p", { class: "muted small" }, "This substance behaves like water: it melts at 0 °C and boils at 100 °C."), cv, info,
      slider("Temperature:", -60, 200, 1, temp, (v) => (temp = v), (v) => v + " °C"));
    return stop;
  } };

function elementInfo(z) {
  const sh = shells(z), outer = sh[sh.length - 1], group = z === 2 ? 0 : outer === 8 ? 0 : outer, period = sh.length;
  const metal = [3, 4, 11, 12, 13, 19, 20].includes(z), noble = [2, 10, 18].includes(z);
  let ion = "none (stable)"; if (!noble && z !== 1) { if (metal) ion = `${ELEMENTS[z]}${outer > 1 ? outer : ""}⁺ (loses ${outer})`; else if (outer >= 5) ion = `${ELEMENTS[z]}${8 - outer > 1 ? 8 - outer : ""}⁻ (gains ${8 - outer})`; else ion = "usually shares electrons (covalent)"; } if (z === 1) ion = "H⁺ (or shares)";
  return h("div", { class: "demo-facts" },
    h("div", {}, h("b", {}, `${NAMES[z]} (${ELEMENTS[z]})`)),
    h("div", {}, `Protons ${z} · Electrons ${z} · Neutrons ${Math.round(MASS[z]) - z}`),
    h("div", {}, `Mass number ≈ ${Math.round(MASS[z])} · Ar = ${MASS[z]}`),
    h("div", {}, `Electron arrangement: ${sh.join(",")}`),
    h("div", {}, `Group ${group === 0 ? "0" : ["", "I", "II", "III", "IV", "V", "VI", "VII"][group]} · Period ${period} · ${noble ? "noble gas" : metal ? "metal" : [5, 14].includes(z) ? "semi-metal" : "non-metal"}`),
    h("div", {}, `Ion formed: ${ion}`));
}
DEMOS.atom = { title: "Atom builder", blurb: "Add protons, neutrons and electrons and see what you've made.",
  render(box) {
    let p = 3, n = 4, e = 3; const pic = h("div", { class: "demo-pic" }), facts = h("div");
    const draw = () => {
      const z = Math.max(1, Math.min(20, p));
      pic.innerHTML = p >= 1 && p <= 20 ? atomSVG(z) : "";
      // overwrite electrons count if ion
      const charge = p - e, name = p >= 1 && p <= 20 ? NAMES[p] : "?";
      facts.replaceChildren(h("div", { class: "demo-readout" },
        h("b", {}, p < 1 ? "Add at least one proton!" : p > 20 ? "This builder goes up to 20 protons." : `You built: ${name}${charge ? ` ION (${ELEMENTS[p]}${Math.abs(charge) > 1 ? Math.abs(charge) : ""}${charge > 0 ? "⁺" : "⁻"})` : " atom"}`),
        h("div", {}, `Protons ${p} · Neutrons ${n} · Electrons ${e} → mass number ${p + n}, charge ${charge > 0 ? "+" : ""}${charge}`),
        p >= 1 && p <= 20 && n !== Math.round(MASS[p]) - p ? h("div", { class: "muted small" }, `Most common ${name} has ${Math.round(MASS[p]) - p} neutrons — yours is an isotope.`) : null,
        charge ? h("div", { class: "muted small" }, charge > 0 ? "More protons than electrons → positive ion (it LOST electrons)." : "More electrons than protons → negative ion (it GAINED electrons).") : null));
      if (p >= 1 && p <= 20 && e !== p) pic.querySelector("text:last-of-type").textContent = `${NAMES[p]} with ${e} electrons`;
    };
    const btn = (label, f) => h("button", { class: "btn small secondary", onclick: () => { f(); draw(); } }, label);
    box.append(h("div", { class: "demo-row" }, pic, h("div", { class: "grow" },
      h("div", { class: "demo-buttons" }, btn("+ proton", () => p++), btn("− proton", () => (p = Math.max(1, p - 1)))),
      h("div", { class: "demo-buttons" }, btn("+ neutron", () => n++), btn("− neutron", () => (n = Math.max(0, n - 1)))),
      h("div", { class: "demo-buttons" }, btn("+ electron", () => e++), btn("− electron", () => (e = Math.max(0, e - 1)))),
      h("div", { class: "demo-buttons" }, h("label", {}, "Jump to element ", h("select", { onchange: (ev) => { p = e = +ev.target.value; n = Math.round(MASS[p]) - p; draw(); } },
        Array.from({ length: 20 }, (_, i) => h("option", { value: i + 1, selected: i + 1 === 3 }, `${i + 1} ${NAMES[i + 1]}`))))), facts)));
    draw();
  } };

DEMOS.periodic = { title: "Periodic table explorer", blurb: "Tap any of the first 20 elements to see its atom.",
  render(box) {
    const pic = h("div", { class: "demo-pic" }), info = h("div");
    const show = (z) => { pic.innerHTML = atomSVG(z); info.replaceChildren(elementInfo(z)); table.innerHTML = diagram("periodic:" + z).svg; hook(); };
    const table = h("div", { class: "demo-table" });
    const hook = () => table.querySelectorAll("rect").forEach((r, i) => { if (i < 20) { r.style.cursor = "pointer"; r.addEventListener("click", () => show(i + 1)); } });
    box.append(table, h("div", { class: "demo-row" }, pic, info)); show(11);
  } };

DEMOS.mole = { title: "Mole calculator", blurb: "Type any formula — see its Mr and convert grams ↔ moles step by step.",
  render(box) {
    const f = h("input", { type: "text", value: "CaCO3", placeholder: "e.g. H2SO4, Ca(OH)2" }), m = h("input", { type: "number", value: "50", step: "any", min: "0" });
    const out = h("div", { class: "demo-readout" });
    const calc = () => {
      try {
        const counts = parseFormula(f.value), Mr = formulaMass(f.value);
        const steps = Object.entries(counts).map(([el, c]) => `${c} × ${el} (${AR[el]})`).join(" + ");
        const mass = +m.value || 0, n = mass / Mr;
        out.replaceChildren(h("div", {}, h("b", {}, `Mr of ${sub(f.value)} = ${round(Mr, 4)}`)), h("div", { class: "muted small" }, steps + ` = ${round(Mr, 4)}`),
          h("div", {}, `moles = mass ÷ Mr = ${mass} ÷ ${round(Mr, 4)} = `, h("b", {}, `${round(n, 3)} mol`)),
          h("div", {}, `particles = ${round(n, 3)} × 6.0 × 10²³ = `, h("b", {}, `${round(n * 6.0, 3)} × 10²³`)),
          h("div", {}, `if it were a gas: volume at r.t.p. = ${round(n, 3)} × 24 = `, h("b", {}, `${round(n * 24, 3)} dm³`)));
      } catch (e) { out.replaceChildren(h("span", { class: "error" }, e.message)); }
    };
    f.addEventListener("input", calc); m.addEventListener("input", calc);
    box.append(h("div", { class: "demo-row" }, h("label", { class: "grow" }, "Formula", f), h("label", { class: "grow" }, "Mass (g)", m)), out,
      h("div", { class: "demo-buttons" }, ["H2O", "NaCl", "H2SO4", "Ca(OH)2", "C6H12O6", "CuSO4.5H2O"].map(x => h("button", { class: "btn tiny ghost", onclick: () => { f.value = x; calc(); } }, sub(x)))));
    calc();
  } };

const CATIONS = [["Na", 1, "sodium"], ["K", 1, "potassium"], ["NH4", 1, "ammonium"], ["H", 1, "hydrogen"], ["Ag", 1, "silver"], ["Mg", 2, "magnesium"], ["Ca", 2, "calcium"], ["Cu", 2, "copper(II)"], ["Zn", 2, "zinc"], ["Fe", 2, "iron(II)"], ["Pb", 2, "lead(II)"], ["Ba", 2, "barium"], ["Al", 3, "aluminium"], ["Fe", 3, "iron(III)"]];
const ANIONS = [["Cl", 1, "chloride"], ["Br", 1, "bromide"], ["I", 1, "iodide"], ["OH", 1, "hydroxide"], ["NO3", 1, "nitrate"], ["HCO3", 1, "hydrogencarbonate"], ["O", 2, "oxide"], ["S", 2, "sulfide"], ["SO4", 2, "sulfate"], ["CO3", 2, "carbonate"], ["SO3", 2, "sulfite"], ["N", 3, "nitride"], ["PO4", 3, "phosphate"]];
const isGroup = (s) => (s.match(/[A-Z]/g) || []).length > 1 || /\d/.test(s);
DEMOS.formula = { title: "Formula builder", blurb: "Pick two ions — watch the swap-and-drop method build the formula.",
  render(box) {
    const cs = h("select", {}, CATIONS.map((c, i) => h("option", { value: i, selected: i === 12 }, `${c[2]}  ${sub(c[0])}${c[1] > 1 ? c[1] : ""}⁺`)));
    const as = h("select", {}, ANIONS.map((a, i) => h("option", { value: i, selected: i === 6 }, `${a[2]}  ${sub(a[0])}${a[1] > 1 ? a[1] : ""}⁻`)));
    const out = h("div", { class: "demo-readout" });
    const go = () => {
      const [c, cv, cn] = CATIONS[cs.value], [a, av, an] = ANIONS[as.value];
      const gcd = (x, y) => (y ? gcd(y, x % y) : x), k = gcd(cv, av), nc = av / k, na = cv / k;
      const part = (s, n) => (n === 1 ? s : isGroup(s) ? `(${s})${n}` : `${s}${n}`);
      const formula = part(c, nc) + part(a, na);
      out.replaceChildren(h("div", {},
        h("div", { class: "swap" }, h("span", { class: "ion" }, sub(c), h("sup", {}, (cv > 1 ? cv : "") + "+")), h("span", { class: "swap-arrow" }, "⤨"), h("span", { class: "ion" }, sub(a), h("sup", {}, (av > 1 ? av : "") + "−"))),
        h("div", {}, `1. Write the charges: ${cn} is ${cv}+, ${an} is ${av}−.`),
        h("div", {}, `2. Swap them to the bottom: ${sub(c)} gets ${av}, ${sub(a)} gets ${cv}.`),
        k > 1 ? h("div", {}, `3. Simplify — divide both by ${k}.`) : h("div", {}, "3. Already in the simplest ratio."),
        isGroup(c) && nc > 1 || isGroup(a) && na > 1 ? h("div", {}, "4. Put brackets round a group when you need more than one of it.") : null,
        h("div", { class: "big-formula" }, sub(formula)), h("div", { class: "muted" }, `${cn} ${an} — charges balance: ${nc} × ${cv}+ = ${na} × ${av}−`)));
    };
    cs.onchange = go; as.onchange = go;
    box.append(h("div", { class: "demo-row" }, h("label", { class: "grow" }, "Positive ion", cs), h("label", { class: "grow" }, "Negative ion", as)), out); go();
  } };

DEMOS.titration = { title: "Virtual titration", blurb: "Titrate a mystery alkali with 0.100 mol/dm³ HCl and find its concentration.",
  render(box) {
    const W = 360, H = 360; const [cv, g] = canvas(W, H);
    let conc = round(0.06 + Math.random() * 0.1, 3), added = 0, start = round(Math.random() * 1.5, 2), runs = [];
    const endpoint = () => (conc * 25.0) / 0.100; // cm3 of acid needed
    const read = h("div", { class: "demo-readout" }); const ans = h("input", { type: "number", step: "any", placeholder: "your answer, mol/dm³" }); const fb = h("div");
    const draw = () => {
      g.clearRect(0, 0, W, H); const frac = Math.min(1, added / 50);
      g.strokeStyle = "#0f1b2d"; g.lineWidth = 2; g.strokeRect(160, 10, 30, 210); g.fillStyle = "#fde2e2"; g.fillRect(161, 11 + 208 * ((start + added) / 50), 28, 208 * (1 - (start + added) / 50));
      g.fillStyle = "#0f1b2d"; g.font = "11px Inter, sans-serif"; for (let i = 0; i <= 50; i += 5) { const y = 11 + 208 * i / 50; g.fillRect(160, y, 8, 1); g.fillText(i, 132, y + 4); }
      g.fillRect(170, 220, 10, 30);
      const pinkness = added < endpoint() - 0.05 ? 1 : added < endpoint() + 0.05 ? 0.35 : 0;
      g.beginPath(); g.moveTo(140, 345); g.lineTo(210, 345); g.lineTo(198, 290); g.lineTo(186, 272); g.lineTo(186, 255); g.lineTo(164, 255); g.lineTo(164, 272); g.lineTo(152, 290); g.closePath(); g.stroke();
      g.fillStyle = `rgba(236, 72, 153, ${0.15 + 0.55 * pinkness})`; g.beginPath(); g.moveTo(143, 343); g.lineTo(207, 343); g.lineTo(197, 305); g.lineTo(153, 305); g.closePath(); g.fill();
      g.fillStyle = "#5b6b7f"; g.fillText("0.100 mol/dm³ HCl", 200, 40); g.fillText("25.0 cm³ NaOH", 222, 320); g.fillText("+ phenolphthalein", 222, 335);
      read.innerHTML = `Burette reading: <b>${(start + added).toFixed(2)} cm³</b> (start ${start.toFixed(2)}) · acid added: <b>${added.toFixed(2)} cm³</b> · flask is <b>${pinkness > .5 ? "pink" : pinkness > 0 ? "pale pink — very close!" : "colourless — end point passed"}</b>`;
    };
    const add = (v) => { added = Math.min(50 - start, round(added + v, 4)); draw(); };
    const log = h("div", { class: "muted small" });
    box.append(h("div", { class: "demo-row" }, cv, h("div", { class: "grow" },
      h("p", { class: "small" }, "Add acid until the pink colour JUST disappears. Use big steps first, then single drops near the end."),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn small", onclick: () => add(1) }, "+1.00 cm³"), h("button", { class: "btn small", onclick: () => add(0.1) }, "+0.10 cm³"), h("button", { class: "btn small secondary", onclick: () => add(0.05) }, "1 drop (0.05)")),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn small ghost", onclick: () => { runs.push(added); log.textContent = "Your titres: " + runs.map(r => r.toFixed(2)).join(", ") + " cm³"; added = 0; start = round(Math.random() * 1.5, 2); draw(); } }, "Record titre & refill"),
        h("button", { class: "btn small ghost", onclick: () => { conc = round(0.06 + Math.random() * 0.1, 3); runs = []; added = 0; log.textContent = ""; fb.textContent = ""; draw(); } }, "New mystery alkali")),
      read, log,
      h("p", { class: "small" }, "HCl + NaOH → NaCl + H₂O (1 : 1). Work out the NaOH concentration:"),
      h("div", { class: "demo-buttons" }, ans, h("button", { class: "btn small", onclick: () => {
        const v = +ans.value; const ok = Math.abs(v - conc) / conc < 0.03;
        fb.innerHTML = ok ? `<b class="good-text">Correct!</b> The true value is ${conc} mol/dm³.` : `<b class="bad-text">Not yet.</b> Hint: moles HCl = 0.100 × titre ÷ 1000; moles NaOH = same; concentration = moles ÷ 0.0250.`;
      } }, "Check")), fb)));
    draw();
  } };

const PH_ITEMS = [["Stomach acid", 1.5], ["Lime juice", 2], ["Vinegar", 3], ["Soda (carbonated)", 3.5], ["Rain (clean)", 5.6], ["Milk", 6.5], ["Pure water", 7], ["Sea water", 8], ["Baking soda solution", 9], ["Milk of magnesia (antacid)", 10], ["Household ammonia", 11.5], ["Bleach", 12.5], ["Oven cleaner (NaOH)", 13.5], ["Hydrochloric acid (dilute)", 1], ["Sodium hydroxide (dilute)", 13]];
const PH_COL = ["#d62828", "#e4572e", "#f07c2e", "#f4a13a", "#f6c445", "#d8d84a", "#a6d05a", "#4caf50", "#2a9d8f", "#2a7bbf", "#2f5fb3", "#3d4aa8", "#5a3d9e", "#6d2f91", "#7a2585"];
DEMOS.ph = { title: "pH tester", blurb: "Dip universal indicator into everyday liquids.",
  render(box) {
    const tube = h("div", { class: "ph-tube" }), out = h("div", { class: "demo-readout" });
    const test = (name, ph) => { tube.style.setProperty("--c", PH_COL[Math.round(ph)]); out.innerHTML = `<b>${name}: pH ≈ ${ph}</b> — ${ph < 3 ? "strongly acidic" : ph < 7 ? "weakly acidic" : ph === 7 ? "neutral" : ph < 11 ? "weakly alkaline" : "strongly alkaline"}. Universal indicator turns <b>${["red", "red", "orange", "orange", "yellow", "yellow", "yellow-green", "green", "blue-green", "blue", "blue", "indigo", "violet", "purple", "purple"][Math.round(ph)]}</b>.`; };
    box.append(h("div", { class: "demo-row" }, tube, h("div", { class: "grow" }, h("div", { class: "demo-buttons" }, PH_ITEMS.map(([n, p]) => h("button", { class: "btn tiny ghost", onclick: () => test(n, p) }, n))), out)),
      h("div", { class: "demo-pic", html: diagram("ph-scale").svg }));
    test("Pure water", 7);
  } };

const ELECTRO = {
  "Molten lead(II) bromide (inert electrodes)": ["Pb²⁺ + 2e⁻ → Pb", "grey lead metal forms", "2Br⁻ → Br₂ + 2e⁻", "red-brown bromine vapour", "#9ca3af", "#b45309", "Molten compound: metal at the cathode, non-metal at the anode."],
  "Molten sodium chloride": ["Na⁺ + e⁻ → Na", "silvery sodium metal", "2Cl⁻ → Cl₂ + 2e⁻", "green-yellow chlorine gas", "#d1d5db", "#a3e635", "This is how sodium is made industrially."],
  "Dilute sulfuric acid": ["2H⁺ + 2e⁻ → H₂", "bubbles of hydrogen", "4OH⁻ → 2H₂O + O₂ + 4e⁻", "bubbles of oxygen (half as much)", "#ffffff", "#ffffff", "Really the electrolysis of water: H₂ : O₂ = 2 : 1."],
  "Dilute sodium chloride solution": ["2H⁺ + 2e⁻ → H₂", "bubbles of hydrogen", "4OH⁻ → 2H₂O + O₂ + 4e⁻", "bubbles of oxygen", "#ffffff", "#ffffff", "Dilute: OH⁻ is discharged, not Cl⁻."],
  "Concentrated sodium chloride (brine)": ["2H⁺ + 2e⁻ → H₂", "bubbles of hydrogen", "2Cl⁻ → Cl₂ + 2e⁻", "chlorine gas (bleaches damp litmus)", "#ffffff", "#a3e635", "Concentrated Cl⁻ wins at the anode. NaOH is left in solution — this makes chlorine, hydrogen and sodium hydroxide."],
  "Copper(II) sulfate (inert electrodes)": ["Cu²⁺ + 2e⁻ → Cu", "pink-brown copper coats the cathode", "4OH⁻ → 2H₂O + O₂ + 4e⁻", "bubbles of oxygen", "#c2410c", "#ffffff", "Blue colour fades as Cu²⁺ ions are used up; solution becomes acidic."],
  "Copper(II) sulfate (copper electrodes)": ["Cu²⁺ + 2e⁻ → Cu", "copper deposited — cathode gets heavier", "Cu → Cu²⁺ + 2e⁻", "copper anode dissolves — gets lighter", "#c2410c", "#c2410c", "Blue colour stays the same. Used to purify copper and to electroplate."],
};
DEMOS.electrolysis = { title: "Electrolysis lab", blurb: "Choose an electrolyte and see what forms at each electrode.",
  render(box) {
    const W = 460, H = 280; const [cv, g] = canvas(W, H); const sel = h("select", {}, Object.keys(ELECTRO).map(k => h("option", {}, k))); const out = h("div", { class: "demo-readout" });
    let t = 0, bub = [];
    const stop = loop((dt) => {
      const e = ELECTRO[sel.value]; t += dt; const blue = sel.value.includes("Copper") ? (sel.value.includes("inert") ? Math.max(.15, 1 - t / 30) : 1) : 0;
      g.clearRect(0, 0, W, H); g.fillStyle = blue ? `rgba(59,130,246,${.35 * blue})` : sel.value.startsWith("Molten") ? "#fde68a" : "#dbeafe"; g.fillRect(60, 110, 340, 150);
      g.strokeStyle = "#0f1b2d"; g.lineWidth = 2; g.beginPath(); g.moveTo(60, 80); g.lineTo(60, 260); g.lineTo(400, 260); g.lineTo(400, 80); g.stroke();
      const els = [[130, e[4], "CATHODE (−)", e[1]], [320, e[5], "ANODE (+)", e[3]]];
      els.forEach(([x, col, lab, prod], i) => { g.fillStyle = "#64748b"; g.fillRect(x - 9, 50, 18, 170);
        if (col !== "#ffffff" && !(i === 1 && sel.value.includes("copper electrodes"))) { g.fillStyle = col; g.fillRect(x - 12, 150, 24, Math.min(70, t * 6)); }
        g.fillStyle = "#0f1b2d"; g.font = "bold 12px Inter, sans-serif"; g.textAlign = "center"; g.fillText(lab, x, 40);
        if ((i === 0 && e[4] === "#ffffff") || (i === 1 && (e[5] === "#ffffff" || e[5] === "#a3e635")) || (i === 0 && e[4] === "#d1d5db" && false)) if (Math.random() < (i === 0 && sel.value.includes("sulfuric") ? .5 : .3)) bub.push({ x: x + (Math.random() - .5) * 18, y: 215, gas: i === 1 && e[5] === "#a3e635" }); });
      g.strokeStyle = "#0f1b2d"; g.beginPath(); g.moveTo(130, 50); g.lineTo(130, 20); g.lineTo(320, 20); g.lineTo(320, 50); g.stroke(); g.fillStyle = "#fff"; g.fillRect(205, 10, 50, 20); g.strokeRect(205, 10, 50, 20); g.fillStyle = "#0f1b2d"; g.fillText("battery", 230, 24);
      bub = bub.filter(b => (b.y -= 60 * dt) > 112); for (const b of bub) { g.strokeStyle = b.gas ? "#65a30d" : "#2563eb"; g.beginPath(); g.arc(b.x, b.y, 3, 0, 7); g.stroke(); }
      if (sel.value.includes("bromide") || sel.value.includes("Molten sodium")) { g.fillStyle = sel.value.includes("bromide") ? "rgba(180,83,9,.25)" : "rgba(163,230,53,.3)"; g.beginPath(); g.arc(320 + Math.sin(t) * 5, 90, 26, 0, 7); g.fill(); }
    });
    const show = () => { const e = ELECTRO[sel.value]; t = 0; bub = []; out.innerHTML = `<div><b>Cathode (−):</b> ${e[0]} → ${e[1]}</div><div><b>Anode (+):</b> ${e[2]} → ${e[3]}</div><div class="muted small">${e[6]}</div>`; };
    sel.onchange = show; box.append(h("label", {}, "Electrolyte ", sel), cv, out); show(); return stop;
  } };

DEMOS.rates = { title: "Collision lab (rates)", blurb: "Change temperature, concentration and particle size — count the successful collisions.",
  render(box) {
    const W = 520, H = 300; const [cv, g] = canvas(W, H); let temp = 25, conc = 12, lump = 1, cat = false, product = 0, hist = []; const out = h("div", { class: "demo-readout" });
    let ps = []; const reset = () => { ps = Array.from({ length: conc }, () => ({ x: 150 + Math.random() * 350, y: 20 + Math.random() * 260, a: Math.random() * 7 })); product = 0; hist = []; };
    reset(); let flashes = [], clock = 0, sample = 0;
    const stop = loop((dt) => {
      const sp = 40 + temp * 2.6, Ea = cat ? 70 : 120; clock += dt; sample += dt;
      g.clearRect(0, 0, W, H); g.strokeStyle = "#c9d3de"; g.strokeRect(1, 1, W - 2, H - 2);
      const pieces = lump === 1 ? [[60, 150, 46]] : lump === 2 ? [[50, 90, 24], [60, 160, 24], [55, 230, 24]] : Array.from({ length: 10 }, (_, i) => [40 + (i % 2) * 40, 40 + i * 24, 11]);
      g.fillStyle = "#94a3b8"; pieces.forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      for (const p of ps) { p.a += (Math.random() - .5) * 0.6; const v = sp * (0.6 + Math.random() * 0.8); p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt;
        if (p.x > W - 8) { p.x = W - 8; p.a = Math.PI - p.a; } if (p.y < 8 || p.y > H - 8) { p.y = Math.max(8, Math.min(H - 8, p.y)); p.a = -p.a; } if (p.x < 8) { p.x = 8; p.a = Math.PI - p.a; }
        for (const [x, y, r] of pieces) { const d = Math.hypot(p.x - x, p.y - y); if (d < r + 6) { const energy = v * (0.7 + Math.random() * 0.6); if (energy > Ea) { product++; flashes.push({ x: p.x, y: p.y, t: .4 }); } p.a = Math.atan2(p.y - y, p.x - x) + (Math.random() - .5); p.x = x + (r + 7) * Math.cos(p.a); p.y = y + (r + 7) * Math.sin(p.a); } }
        g.fillStyle = "#2f6fd6"; g.beginPath(); g.arc(p.x, p.y, 5, 0, 7); g.fill(); }
      flashes = flashes.filter(f => (f.t -= dt) > 0); for (const f of flashes) { g.fillStyle = `rgba(232,135,58,${f.t * 2})`; g.beginPath(); g.arc(f.x, f.y, 12, 0, 7); g.fill(); }
      if (sample > .5) { sample = 0; hist.push(product); if (hist.length > 60) hist.shift(); }
      const rate = hist.length > 4 ? (hist[hist.length - 1] - hist[hist.length - 5]) / 2 : 0;
      out.innerHTML = `Successful collisions: <b>${product}</b> · rate now ≈ <b>${rate.toFixed(1)} per second</b>${cat ? " · catalyst lowers the energy needed" : ""}`;
    });
    box.append(cv, out, h("div", { class: "demo-grid" },
      slider("Temperature:", 0, 100, 1, temp, v => { temp = v; reset(); }, v => v + " °C"),
      slider("Concentration (acid particles):", 4, 40, 1, conc, v => { conc = v; reset(); }),
      slider("Pieces (surface area):", 1, 3, 1, lump, v => { lump = v; reset(); }, v => ["", "one lump", "3 chips", "powder"][v]),
      h("label", { class: "demo-slider" }, h("span", {}, "Catalyst"), h("input", { type: "checkbox", onchange: (e) => { cat = e.target.checked; reset(); } }))),
      h("p", { class: "muted small" }, "Orange flashes = collisions with enough energy (above the activation energy). Blue dots = acid particles; grey = marble (CaCO₃)."));
    return stop;
  } };

const FAM = { alkane: ["ane", (n) => `C${n}H${2 * n + 2}`], alkene: ["ene", (n) => `C${n}H${2 * n}`], alcohol: ["anol", (n) => `C${n}H${2 * n + 1}OH`], acid: ["anoic acid", (n) => `C${n - 1 ? n - 1 : ""}H${2 * n - 1}COOH`] };
const STEM = ["", "meth", "eth", "prop", "but", "pent", "hex"];
function displayed(fam, n) {
  // returns svg of displayed formula
  const cell = 64, W = 80 + n * cell + (fam === "alcohol" ? 70 : fam === "acid" ? 30 : 0), H = 170, y = 85; let b = "";
  const T = (x, yy, s, c = "#0f1b2d") => `<text x="${x}" y="${yy + 6}" text-anchor="middle" font-size="18" font-weight="700" fill="${c}">${s}</text>`;
  const L = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f1b2d" stroke-width="2"/>`;
  const last = fam === "acid" ? n - 1 : n - 1;
  for (let i = 0; i < n; i++) {
    const x = 50 + i * cell; b += T(x, y, "C");
    const isAcidC = fam === "acid" && i === n - 1;
    if (i < n - 1) { b += L(x + 11, y, x + cell - 11, y); if (fam === "alkene" && i === 0) b += L(x + 11, y - 6, x + cell - 11, y - 6); }
    if (isAcidC) { b += L(x, y - 12, x, y - 38) + L(x + 6, y - 12, x + 6, y - 38) + T(x + 3, y - 50, "O", "#d64545") + L(x + 11, y, x + 34, y) + T(x + 46, y, "O", "#d64545") + L(x + 57, y, x + 78, y) + T(x + 90, y, "H", "#0d5c63"); continue; }
    const doubleC = fam === "alkene" && (i === 0 || i === 1);
    b += L(x, y - 12, x, y - 38) + T(x, y - 50, "H", "#0d5c63");
    if (!doubleC) b += L(x, y + 12, x, y + 38) + T(x, y + 50, "H", "#0d5c63");
    if (i === 0) b += L(x - 11, y, x - 30, y) + T(x - 40, y, "H", "#0d5c63");
    if (i === last && fam !== "acid") { if (fam === "alcohol") b += L(x + 11, y, x + 32, y) + T(x + 44, y, "O", "#d64545") + L(x + 55, y, x + 72, y) + T(x + 84, y, "H", "#0d5c63"); else b += L(x + 11, y, x + 30, y) + T(x + 40, y, "H", "#0d5c63"); }
  }
  return `<svg viewBox="0 0 ${W + 40} ${H}" width="${W + 40}" height="${H}" class="dia-svg">${b}</svg>`;
}
DEMOS.organic = { title: "Organic molecule builder", blurb: "Build alkanes, alkenes, alcohols and acids — see names, formulae and tests.",
  render(box) {
    let fam = "alkane", n = 2; const pic = h("div", { class: "demo-pic" }), out = h("div", { class: "demo-readout" });
    const draw = () => {
      if (fam === "alkene" && n < 2) n = 2;
      const name = fam === "alkene" ? (n > 3 ? STEM[n] + "-1-ene" : STEM[n] + "ene") : STEM[n] + FAM[fam][0];
      const mf = FAM[fam][1](n).replace("C1H", "CH").replace("H1C", "HC").replace(/C(?=H)/, "C"); const mr = formulaMass(mf);
      pic.innerHTML = displayed(fam, n);
      const test = { alkane: "Bromine water stays orange (no fast reaction). Burns: alkane + O₂ → CO₂ + H₂O. Reacts with Cl₂ only in UV light (substitution).",
        alkene: "Decolourises bromine water (orange → colourless) by ADDITION across the C=C. Can be polymerised.",
        alcohol: "Neutral. Fizzes with sodium (H₂). Turns acidified K₂Cr₂O₇ orange → green as it is oxidised to an acid. + acid → ester.",
        acid: "Weak acid: turns blue litmus red, fizzes with carbonates (CO₂), reacts with metals (H₂). + alcohol → sweet-smelling ester." }[fam];
      out.innerHTML = `<div class="big-formula">${name}</div><div>Molecular formula: <b>${sub(mf.replace(/^C1/, "C"))}</b> · Mr = ${mr}</div><div class="small">${test}</div>`;
    };
    const fsel = h("select", { onchange: (e) => { fam = e.target.value; draw(); } }, [["alkane", "Alkanes (CₙH₂ₙ₊₂)"], ["alkene", "Alkenes (CₙH₂ₙ)"], ["alcohol", "Alcohols (–OH)"], ["acid", "Carboxylic acids (–COOH)"]].map(([v, l]) => h("option", { value: v }, l)));
    pic.classList.add("demo-pic-wide"); box.append(h("div", { class: "demo-row" }, h("label", { class: "grow" }, "Family ", fsel), slider("Carbon atoms:", 1, 5, 1, n, v => { n = v; draw(); })), pic, out); draw();
  } };

const METALS = [["Potassium", "K", 10], ["Sodium", "Na", 9], ["Calcium", "Ca", 8], ["Magnesium", "Mg", 7], ["Zinc", "Zn", 5], ["Iron", "Fe", 4], ["Lead", "Pb", 2], ["Copper", "Cu", 0], ["Silver", "Ag", -1]];
DEMOS.reactivity = { title: "Metal reactivity lab", blurb: "Drop metals into water, acid or copper sulfate and compare.",
  render(box) {
    const W = 260, H = 260; const [cv, g] = canvas(W, H); let metal = METALS[3], test = "acid", bub = [], t = 0; const out = h("div", { class: "demo-readout" });
    const desc = () => { const [n, s, r] = metal;
      if (test === "water") return r >= 9 ? `${n} whizzes around on the surface, melts into a ball and fizzes violently${s === "K" ? " — burns with a lilac flame" : ""}. ${s}OH (alkali) + H₂.` : r === 8 ? "Calcium sinks and fizzes steadily. Ca(OH)₂ + H₂ (solution goes cloudy)." : r === 7 ? "Magnesium reacts very slowly with cold water (a few bubbles). It reacts well with STEAM." : "No visible reaction with cold water.";
      if (test === "acid") return r >= 8 ? `DANGEROUS — ${n} would react explosively with acid. Never do this!` : r >= 2 ? `${n} fizzes ${r >= 7 ? "rapidly" : r >= 5 ? "steadily" : r >= 4 ? "slowly" : "very slowly"} — salt + hydrogen (lighted splint: squeaky pop).` : `No reaction — ${n} is below hydrogen in the reactivity series.`;
      return r > 0 && r < 8 ? `${n} is more reactive than copper: it displaces it. A pink-brown coat of copper forms and the blue colour fades.` : r >= 8 ? `${n} reacts with the water first — not a fair test.` : `${n === "Copper" ? "Copper can't displace itself!" : "No reaction — silver is less reactive than copper."}`;
    };
    const stop = loop((dt) => { t += dt; const r = metal[2]; g.clearRect(0, 0, W, H);
      g.strokeStyle = "#0f1b2d"; g.lineWidth = 2; g.beginPath(); g.moveTo(50, 40); g.lineTo(50, 230); g.lineTo(210, 230); g.lineTo(210, 40); g.stroke();
      g.fillStyle = test === "displace" ? `rgba(59,130,246,${r > 0 && r < 8 ? Math.max(.08, .4 - t / 40) : .4})` : "#e0f2fe"; g.fillRect(51, 90, 158, 139);
      const rate = test === "water" ? (r >= 9 ? 9 : r === 8 ? 4 : r === 7 ? .4 : 0) : test === "acid" ? (r >= 8 ? 0 : Math.max(0, r * 1.2)) : 0;
      const mx = r >= 9 && test === "water" ? 130 + Math.sin(t * 6) * 50 : 130, my = r >= 9 && test === "water" ? 92 : 200;
      g.fillStyle = test === "displace" && r > 0 && r < 8 ? "#c2410c" : "#9ca3af"; g.fillRect(mx - 18, my - 12, 36, 24);
      if (r >= 9 && test === "water") { g.fillStyle = metal[1] === "K" ? "rgba(168,85,247,.5)" : "rgba(250,204,21,.4)"; g.beginPath(); g.arc(mx, my - 14, 14 + Math.random() * 4, 0, 7); g.fill(); }
      if (Math.random() < rate * dt * 6) bub.push({ x: mx + (Math.random() - .5) * 30, y: my - 10 });
      bub = bub.filter(b => (b.y -= 70 * dt) > 92); g.strokeStyle = "#2563eb"; for (const b of bub) { g.beginPath(); g.arc(b.x, b.y, 3, 0, 7); g.stroke(); }
      g.fillStyle = "#0f1b2d"; g.font = "bold 13px Inter, sans-serif"; g.textAlign = "center"; g.fillText({ water: "cold water", acid: "dilute HCl", displace: "CuSO₄ solution" }[test], 130, 25); });
    const msel = h("select", { onchange: (e) => { metal = METALS[e.target.value]; t = 0; bub = []; out.textContent = desc(); } }, METALS.map((m, i) => h("option", { value: i, selected: i === 3 }, m[0])));
    const tsel = h("select", { onchange: (e) => { test = e.target.value; t = 0; bub = []; out.textContent = desc(); } }, [["acid", "Dilute hydrochloric acid"], ["water", "Cold water"], ["displace", "Copper(II) sulfate solution"]].map(([v, l]) => h("option", { value: v }, l)));
    box.append(h("div", { class: "demo-row" }, cv, h("div", { class: "grow" }, h("label", {}, "Metal ", msel), h("label", {}, "Put it in ", tsel), out, h("div", { class: "demo-pic", html: diagram("reactivity-series").svg }))));
    out.textContent = desc(); return stop;
  } };

// ---------- Qualitative analysis detective ----------
const QA_CAT = {
  "Cu²⁺": { NaOH1: "blue precipitate", NaOHx: "blue precipitate stays", NH31: "pale blue precipitate", NH3x: "precipitate dissolves → deep blue solution", KI: "white ppt in brown solution", sol: "blue solution" },
  "Fe²⁺": { NaOH1: "dirty green precipitate", NaOHx: "green precipitate stays (turns brown at the top)", NH31: "dirty green precipitate", NH3x: "green precipitate stays", KI: "no change", sol: "pale green solution" },
  "Fe³⁺": { NaOH1: "red-brown precipitate", NaOHx: "red-brown precipitate stays", NH31: "red-brown precipitate", NH3x: "red-brown precipitate stays", KI: "brown solution", sol: "yellow-brown solution" },
  "Zn²⁺": { NaOH1: "white precipitate", NaOHx: "precipitate dissolves (colourless solution)", NH31: "white precipitate", NH3x: "precipitate dissolves", KI: "no change", sol: "colourless solution" },
  "Al³⁺": { NaOH1: "white precipitate", NaOHx: "precipitate dissolves (colourless solution)", NH31: "white precipitate", NH3x: "white precipitate stays", KI: "no change", sol: "colourless solution" },
  "Pb²⁺": { NaOH1: "white precipitate", NaOHx: "precipitate dissolves (colourless solution)", NH31: "white precipitate", NH3x: "white precipitate stays", KI: "bright yellow precipitate", sol: "colourless solution" },
  "Ca²⁺": { NaOH1: "white precipitate", NaOHx: "white precipitate stays", NH31: "no precipitate (or very slight)", NH3x: "no precipitate", KI: "no change", sol: "colourless solution" },
  "NH₄⁺": { NaOH1: "no precipitate; on warming, a pungent gas turns damp red litmus blue", NaOHx: "no precipitate; ammonia given off on warming", NH31: "no change", NH3x: "no change", KI: "no change", sol: "colourless solution" },
};
const QA_AN = {
  "Cl⁻": { Ag: "white precipitate (dissolves in aqueous ammonia)", Ba: "no change", acid: "no change", Al: "no gas" },
  "Br⁻": { Ag: "cream precipitate", Ba: "no change", acid: "no change", Al: "no gas" },
  "I⁻": { Ag: "yellow precipitate", Ba: "no change", acid: "no change", Al: "no gas" },
  "SO₄²⁻": { Ag: "no change (or slight white)", Ba: "white precipitate, insoluble in acid", acid: "no change", Al: "no gas" },
  "CO₃²⁻": { Ag: "no change after acidifying (fizzes when acid added)", Ba: "fizzes when acidified", acid: "effervescence; gas turns limewater milky", Al: "no gas" },
  "NO₃⁻": { Ag: "no change", Ba: "no change", acid: "no change", Al: "on warming, a gas turns damp red litmus blue (ammonia)" },
};
const QA_OK = { "Pb²⁺": ["Cl⁻", "Br⁻", "I⁻", "SO₄²⁻", "CO₃²⁻"], "Ca²⁺": ["CO₃²⁻", "SO₄²⁻"] };
DEMOS.qa = { title: "Chemistry detective (QA)", blurb: "Identify a mystery salt solution using real test results.",
  render(box) {
    let cat, an; const log = h("ol", { class: "qa-log" }); const result = h("div");
    const newCase = () => { do { cat = pick(Object.keys(QA_CAT)); an = pick(Object.keys(QA_AN)); } while ((cat === "Pb²⁺" && an !== "NO₃⁻") || (cat === "Ca²⁺" && !["Cl⁻", "Br⁻", "NO₃⁻"].includes(an)) || (["Fe²⁺", "Fe³⁺", "Al³⁺", "Cu²⁺", "Zn²⁺"].includes(cat) && an === "CO₃²⁻")); log.replaceChildren(h("li", {}, h("b", {}, "Appearance: "), QA_CAT[cat].sol)); result.textContent = ""; };
    const tests = [["NaOH(aq), a few drops", () => QA_CAT[cat].NaOH1], ["NaOH(aq), in excess", () => QA_CAT[cat].NaOHx], ["NH₃(aq), a few drops", () => QA_CAT[cat].NH31], ["NH₃(aq), in excess", () => QA_CAT[cat].NH3x], ["KI(aq)", () => QA_CAT[cat].KI],
      ["dilute HNO₃ then AgNO₃(aq)", () => QA_AN[an].Ag], ["dilute HNO₃ then Ba(NO₃)₂(aq)", () => QA_AN[an].Ba], ["dilute HCl (test gas with limewater)", () => QA_AN[an].acid], ["NaOH(aq) + aluminium foil, warm", () => cat === "NH₄⁺" ? "ammonia given off (from the NH₄⁺ ion!)" : QA_AN[an].Al]];
    const cs = h("select", {}, Object.keys(QA_CAT).map(c => h("option", {}, c))), as = h("select", {}, Object.keys(QA_AN).map(a => h("option", {}, a)));
    box.append(h("p", { class: "small" }, "A mystery solution contains ONE cation and ONE anion. Choose tests, read the observations, then make your inference."),
      h("div", { class: "demo-buttons" }, tests.map(([n, f]) => h("button", { class: "btn tiny ghost", onclick: () => log.append(h("li", {}, h("b", {}, n + ": "), f())) }, n))), log,
      h("div", { class: "demo-row" }, h("label", {}, "Cation ", cs), h("label", {}, "Anion ", as),
        h("button", { class: "btn small", onclick: () => { const ok1 = cs.value === cat, ok2 = as.value === an; result.innerHTML = ok1 && ok2 ? `<b class="good-text">Case solved!</b> It was ${cat} and ${an}.` : `<b class="bad-text">${ok1 ? "Cation right, anion wrong." : ok2 ? "Anion right, cation wrong." : "Not quite."}</b> Look at your observations again or do more tests.`; } }, "Check my answer"),
        h("button", { class: "btn small ghost", onclick: () => { result.innerHTML = `It was <b>${cat}</b> and <b>${an}</b>.`; } }, "Reveal"),
        h("button", { class: "btn small secondary", onclick: newCase }, "New case")), result);
    newCase();
  } };

export { DEMOS };
export const DEMO_HELP = Object.entries(DEMOS).map(([id, d]) => `demo:${id} (${d.title})`).join(", ");
