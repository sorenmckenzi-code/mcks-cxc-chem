// Life-science simulations: Biology, Human & Social Biology, Integrated Science (and Environmental Science where they fit).
import { h, s, svg, slider, select, toggle, button, readout, rule, row, controls, loop, graph, arrow, fmt, clamp, INK, BLUE, RED, GREEN, ORANGE, GREY, TEAL, PURPLE } from "./sims-kit.js";

export const LIFE = {};

// ------------------------------------------------------------ Osmosis
LIFE.osmosis = { title: "Osmosis: potato cylinders", blurb: "Put potato cylinders in sugar solutions and measure the change in mass.",
  subjects: ["biology", "hsb", "integrated-science"], topics: ["BIO05", "HSB02", "INT02"],
  render(box, { host }) {
    const ISO = 0.3; // this model's potato cell sap is the same as a 0.3 mol/dm³ sucrose solution
    let c = 0.1, start = 5.0;
    const pct = (x) => x <= ISO ? 20 * (ISO - x) / ISO : -28 * (x - ISO) / (1 - ISO);
    const pic = svg(300, 240, "Beaker with potato"); const gr = graph({ w: 340, h: 240, x0: 0, x1: 1, y0: -30, y1: 25, xl: "sucrose concentration / (mol/dm³)", yl: "% change in mass", ticks: 5 }); const out = readout();
    const draw = () => {
      const p = pct(c), end = start * (1 + p / 100);
      pic.replaceChildren(); s("path", { d: "M40 40 V220 H260 V40", fill: "none", stroke: INK, "stroke-width": 3 }, pic);
      s("rect", { x: 43, y: 80, width: 214, height: 137, fill: `rgba(59,130,246,${0.15 + c * 0.35})` }, pic);
      const len = 120 * (1 + p / 100), wid = 30 * (1 + p / 200);
      s("rect", { x: 150 - len / 2, y: 150 - wid / 2, width: len, height: wid, rx: 8, fill: "#fde68a", stroke: "#a16207", "stroke-width": 2.5 }, pic);
      const inward = p > 0.5, outward = p < -0.5;
      if (inward || outward) for (const x of [80, 220]) arrow(pic, x, inward ? 110 : 150, x + (x < 150 ? 1 : -1) * (inward ? 1 : -1) * 22, inward ? 140 : 120, BLUE, 2.5);
      s("text", { x: 150, y: 30, "text-anchor": "middle", class: "sim-lbl", text: inward ? "Water moves IN: the cells become turgid" : outward ? "Water moves OUT: the cells become flaccid" : "No net movement of water" }, pic);
      gr.clear(); gr.plot(pct); gr.hline(0); gr.dot(c, p); gr.label(ISO + 0.02, 3, "no change");
      out.set([["Starting mass", `${start} g`], ["Mass after 1 hour", `${fmt(end)} g`], ["% change = (final − start) ÷ start × 100", `${fmt(p)}%`]]);
      host.say(inward ? "The solution has a higher water potential than the cells, so water enters by osmosis." : outward ? "The solution is more concentrated, so water leaves the cells by osmosis." : "Where the line crosses zero, the solution matches the concentration of the cell sap.");
    };
    box.append(row(pic, gr.el), controls(slider("Sucrose concentration", 0, 1, 0.05, c, v => { c = v; draw(); }, v => `${v} mol/dm³`), slider("Starting mass of potato", 2, 10, 0.5, start, v => { start = v; draw(); }, v => `${v} g`), out),
      rule("Osmosis: the movement of water molecules from a dilute solution (high water potential) to a more concentrated solution, through a partially permeable membrane.", "Where the graph crosses 0% change, the solution has the same concentration as the cell sap (in this model, 0.3 mol/dm³). Real potatoes vary, which is why we use % change, not mass change."));
    draw();
  } };

// ------------------------------------------------------------ Enzymes
LIFE.enzyme = { title: "Enzyme activity: temperature and pH", blurb: "Find the optimum for amylase, pepsin and trypsin.",
  subjects: ["biology", "hsb", "integrated-science"], topics: ["BIO06", "HSB04", "INT04"],
  render(box, { host }) {
    const ENZ = { amylase: ["Salivary amylase (mouth)", 7], pepsin: ["Pepsin (stomach)", 2], trypsin: ["Trypsin (small intestine)", 8] };
    let enz = "amylase", T = 37, pH = 7; const OPT = 37;
    const tf = (t) => t <= OPT ? 2 ** ((t - OPT) / 10) : Math.max(0, 1 - ((t - OPT) / 20) ** 2);
    const pf = (p) => Math.exp(-((p - ENZ[enz][1]) ** 2) / (2 * 1.3 ** 2));
    const g1 = graph({ w: 300, h: 210, x0: 0, x1: 70, y0: 0, y1: 100, xl: "temperature / °C", yl: "rate (% of max)" }), g2 = graph({ w: 300, h: 210, x0: 1, x1: 13, y0: 0, y1: 100, xl: "pH", yl: "rate (% of max)", ticks: 6 });
    const pic = svg(220, 160, "Enzyme and substrate"); const out = readout();
    const draw = () => {
      const r = 100 * tf(T) * pf(pH), denat = T > 45 || pf(pH) < 0.1;
      g1.clear(); g1.plot(x => 100 * tf(x) * pf(pH)); g1.dot(T, r); g2.clear(); g2.plot(x => 100 * tf(T) * pf(x), { stroke: GREEN }); g2.dot(pH, r);
      pic.replaceChildren();
      const site = denat ? "M40 60 Q70 30 110 60 Q90 70 120 80 Q80 110 40 100 Z" : "M40 50 H90 V70 H120 V50 H170 V110 H40 Z";
      s("path", { d: site, fill: "#c4b5fd", stroke: INK, "stroke-width": 2.5 }, pic); s("text", { x: 105, y: 140, "text-anchor": "middle", class: "sim-tick", text: denat ? "active site changed shape (denatured)" : "enzyme: active site fits the substrate" }, pic);
      s("rect", { x: 91, y: denat ? 10 : 52 + (1 - r / 100) * -30, width: 28, height: 18, fill: ORANGE, stroke: INK, "stroke-width": 2, rx: 3 }, pic);
      out.set([["Rate of reaction", `${fmt(r)}% of the maximum`], ["Optimum", `about ${OPT} °C, pH ${ENZ[enz][1]}`]]);
      host.mood(denat ? "sad" : r > 80 ? "wow" : "happy").say(T < 15 && !denat ? "Cold: the molecules move slowly, so there are fewer collisions. The enzyme is not destroyed; warm it and it works again." : denat ? "Too hot or the wrong pH: the active site changes shape and the substrate no longer fits. The enzyme is denatured, and that is permanent." : r > 80 ? "Near the optimum: the fastest rate!" : "Move closer to the optimum to speed it up.");
    };
    box.append(row(g1.el, g2.el), row(pic, controls(select("Enzyme", Object.entries(ENZ).map(([k, v]) => [k, `${v[0]}, best at pH ${v[1]}`]), enz, v => { enz = v; pH = ENZ[v][1]; draw(); }), slider("Temperature", 0, 70, 1, T, v => { T = v; draw(); }, v => `${v} °C`), slider("pH", 1, 13, 0.5, pH, v => { pH = v; draw(); }), out)),
      rule("Enzymes are biological catalysts made of protein. Each works best at an optimum temperature (about 37 °C in humans) and an optimum pH.", "Above the optimum the active site changes shape, so the enzyme is denatured. Low temperatures only slow the enzyme down."));
    draw();
  } };

// ------------------------------------------------------------ Photosynthesis limiting factors
LIFE.photosynthesis = { title: "Photosynthesis: pondweed bubbles", blurb: "Change light, carbon dioxide and temperature. Find the limiting factor.",
  subjects: ["biology", "integrated-science", "agriculture", "environmental-science"], topics: ["BIO06", "INT03", "AGR06", "ENV08"],
  render(box, { host }) {
    let light = 50, co2 = 0.04, T = 25; let bubbles = [], acc = 0;
    const tf = (t) => t <= 30 ? 2 ** ((t - 30) / 10) : Math.max(0, 1 - ((t - 30) / 15) ** 2);
    const rate = () => { const L = light / 100 * 60, C = co2 / 0.1 * 60; return { r: Math.min(L, C) * tf(T), L, C }; };
    const pic = svg(260, 280, "Pondweed in a beaker"); const out = readout();
    s("path", { d: "M50 60 V260 H210 V60", fill: "none", stroke: INK, "stroke-width": 3 }, pic); s("rect", { x: 53, y: 90, width: 154, height: 167, fill: "#dbeafe" }, pic);
    s("path", { d: "M130 250 Q120 200 130 150 Q140 120 130 100 M130 200 Q150 190 160 175 M130 170 Q110 160 102 145", fill: "none", stroke: GREEN, "stroke-width": 6, "stroke-linecap": "round" }, pic);
    const lamp = s("circle", { cx: 235, cy: 40, r: 16, stroke: INK, "stroke-width": 2 }, pic); const bl = s("g", {}, pic);
    const upd = () => {
      const { r, L, C } = rate(); lamp.setAttribute("fill", `rgba(250,204,21,${0.15 + light / 100 * 0.85})`);
      const lim = T > 38 ? "temperature (too hot: enzymes are denatured)" : tf(T) < 0.55 ? "temperature (too cold)" : L < C ? "light intensity" : "carbon dioxide concentration";
      out.set([["Bubbles of oxygen per minute", fmt(r, 2)], ["Limiting factor", lim]]);
      host.say(`Right now the limiting factor is ${lim}. Increase it to make more bubbles.`);
    };
    box.append(row(pic, controls(slider("Light intensity", 0, 100, 5, light, v => { light = v; upd(); }, v => `${v}%`), slider("Carbon dioxide", 0.01, 0.1, 0.01, co2, v => { co2 = v; upd(); }, v => `${v}%`), slider("Temperature", 5, 45, 1, T, v => { T = v; upd(); }, v => `${v} °C`), out)),
      rule("Photosynthesis: carbon dioxide + water → glucose + oxygen (using light energy, absorbed by chlorophyll).", "A limiting factor is the one in shortest supply: increasing it increases the rate. The oxygen bubbles show the rate of photosynthesis. Normal air is about 0.04% carbon dioxide."));
    upd();
    return loop((dt) => {
      acc += dt * rate().r / 60 * 6; while (acc > 1) { acc--; bubbles.push({ x: 120 + Math.random() * 30, y: 110 + Math.random() * 80, el: s("circle", { r: 3 + Math.random() * 2, fill: "#fff", stroke: "#60a5fa" }, bl) }); }
      bubbles = bubbles.filter(b => { b.y -= dt * 60; b.el.setAttribute("cx", b.x); b.el.setAttribute("cy", b.y); if (b.y < 92) { b.el.remove(); return false; } return true; });
    });
  } };

// ------------------------------------------------------------ Genetics
LIFE.genetics = { title: "Genetic cross: Punnett square", blurb: "Choose the parents' genotypes and predict the offspring.",
  subjects: ["biology", "hsb"], topics: ["BIO16", "HSB12"],
  render(box, { host }) {
    const MODES = {
      pea: { name: "Pea plant height (T tall is dominant over t short)", opts: ["TT", "Tt", "tt"], split: (g) => [g[0], g[1]], pheno: (a, b) => (a + b).includes("T") ? "tall" : "short", order: (a, b) => a === a.toUpperCase() ? a + b : b + a },
      albino: { name: "Albinism (A normal pigment is dominant over a albino)", opts: ["AA", "Aa", "aa"], split: (g) => [g[0], g[1]], pheno: (a, b) => (a + b).includes("A") ? "normal pigment" : "albino", order: (a, b) => a === a.toUpperCase() ? a + b : b + a },
      blood: { name: "ABO blood groups (A and B codominant, O recessive)", opts: ["AA", "AO", "BB", "BO", "AB", "OO"], split: (g) => [g[0], g[1]], pheno: (a, b) => { const s2 = new Set([a, b]); return s2.has("A") && s2.has("B") ? "group AB" : s2.has("A") ? "group A" : s2.has("B") ? "group B" : "group O"; }, order: (a, b) => [a, b].sort((x, y) => (x === "O") - (y === "O") || x.localeCompare(y)).join(""), show: (g) => g.replace(/A/g, "Iᴬ").replace(/B/g, "Iᴮ").replace(/O/g, "i") },
      sex: { name: "Boy or girl? (sex chromosomes XX and XY)", opts: ["XX", "XY"], fixed: ["XX", "XY"], split: (g) => [g[0], g[1]], pheno: (a, b) => (a + b).includes("Y") ? "boy" : "girl", order: (a, b) => (a === "Y" ? b + a : a + b) },
    };
    let mode = "pea", p1 = "Tt", p2 = "Tt"; const grid = h("div", { class: "sim-punnett" }); const out = readout(); const pSel = h("div", { class: "sim-controls" });
    const draw = () => {
      const M = MODES[mode], show = M.show || ((g) => g); if (M.fixed) [p1, p2] = M.fixed;
      const a = M.split(p1), b = M.split(p2); const kids = [];
      grid.replaceChildren(h("div", { class: "sim-pc head" }, ""), ...b.map(x => h("div", { class: "sim-pc head" }, show(x))), ...a.flatMap(x => [h("div", { class: "sim-pc head" }, show(x)), ...b.map(y => { const g = M.order(x, y); kids.push(g); const ph = M.pheno(x, y); return h("div", { class: "sim-pc" }, h("strong", {}, show(g)), h("span", { class: "muted small" }, ph)); })]));
      const count = (f) => { const m = {}; kids.forEach(k => { const key = f(k); m[key] = (m[key] || 0) + 1; }); return Object.entries(m).map(([k, n]) => `${n} ${k}`).join(" : "); };
      const pc = {}; a.forEach(x => b.forEach(y => { const ph = M.pheno(x, y); pc[ph] = (pc[ph] || 0) + 1; }));
      out.set([["Genotype ratio", count(g => show(g))], ["Phenotype ratio", Object.entries(pc).map(([k, n]) => `${n} ${k}`).join(" : ")], ["Chance of each phenotype", Object.entries(pc).map(([k, n]) => `${k}: ${n * 25}%`).join(", ")]]);
      host.say(mode === "sex" ? "Each child has a 50% chance of being a boy, because the father gives either an X or a Y." : p1 === p2 && p1[0] !== p1[1] ? "Two heterozygous parents give the famous 3 : 1 ratio (or 1 : 2 : 1 for genotypes)." : "Each parent passes on one allele of each gene in its gametes.");
    };
    const parents = () => { const M = MODES[mode]; pSel.replaceChildren(M.fixed ? h("p", { class: "muted" }, "Mother XX × Father XY") : h("div", {}, select("Parent 1", M.opts.map(o => [o, (M.show || (x => x))(o)]), p1, v => { p1 = v; draw(); }), select("Parent 2", M.opts.map(o => [o, (M.show || (x => x))(o)]), p2, v => { p2 = v; draw(); }))); };
    box.append(controls(select("Trait", Object.entries(MODES).map(([k, v]) => [k, v.name]), mode, v => { mode = v; const M = MODES[v]; p1 = M.opts[1] || M.opts[0]; p2 = M.opts[1] || M.opts[0]; parents(); draw(); })), row(pSel, h("div", {}, grid, out)),
      rule("Each parent has two alleles of a gene but passes only one to each gamete. The Punnett square shows every way the gametes can join.", "Dominant alleles (capital letter) show their effect even with one copy; recessive alleles only show when there are two copies. Ratios are chances, not exact counts."));
    parents(); draw();
  } };

// ------------------------------------------------------------ Food chain energy
LIFE.foodchain = { title: "Food chain: energy pyramid", blurb: "See how little energy reaches the top of a food chain.",
  subjects: ["biology", "environmental-science", "integrated-science", "hsb"], topics: ["BIO02", "ENV01", "INT03", "HSB01"],
  render(box, { host }) {
    let E = 10000, eff = 10; const CH = ["Grass (producer)", "Grasshopper (primary consumer)", "Lizard (secondary consumer)", "Hawk (tertiary consumer)"];
    const pic = svg(520, 260, "Energy pyramid"); const out = readout();
    const draw = () => {
      pic.replaceChildren(); const lv = CH.map((_, i) => E * (eff / 100) ** i);
      const lo = Math.log10(lv[3]), hi = Math.log10(E);
      lv.forEach((e, i) => { const w = 110 + 370 * (Math.log10(e) - lo) / Math.max(0.01, hi - lo); const y = 200 - i * 52; s("rect", { x: 260 - w / 2, y, width: w, height: 44, fill: [GREEN, "#84cc16", ORANGE, RED][i], stroke: INK, "stroke-width": 2, rx: 4 }, pic); s("text", { x: 260, y: y + 18, "text-anchor": "middle", class: "sim-lbl", text: CH[i].split(" (")[0] }, pic); s("text", { x: 260, y: y + 36, "text-anchor": "middle", class: "sim-tick", text: `${fmt(e)} kJ` }, pic); });
      out.set([...lv.map((e, i) => [CH[i], `${fmt(e)} kJ`]), ["Energy reaching the hawk", `${fmt(lv[3] / E * 100)}% of what the grass captured`]]);
      host.say("At each step most of the energy is lost as heat from respiration, in movement, and in waste that is not eaten or digested. That's why food chains rarely have more than four or five links.");
    };
    box.append(h("div", { class: "sim-wide" }, pic), controls(slider("Energy captured by the grass", 1000, 50000, 1000, E, v => { E = v; draw(); }, v => `${v} kJ`), slider("Energy passed on at each step", 5, 20, 1, eff, v => { eff = v; draw(); }, v => `${v}%`), out),
      rule("Only about 10% of the energy at one trophic level is passed to the next (it varies from about 5% to 20%).", "The rest is used in respiration and lost as heat, or lost in faeces and parts that are not eaten. The bars use a scale where each step down is many times smaller, so all four levels stay readable."));
    draw();
  } };

// ------------------------------------------------------------ Food tests
LIFE.foodtests = { title: "Food tests lab", blurb: "Test foods for starch, reducing sugar, protein and fat.",
  subjects: ["biology", "hsb", "integrated-science"], topics: ["BIO06", "HSB03", "INT04"],
  render(box, { host }) {
    const TESTS = {
      benedict: ["Benedict's test (heat in a water bath)", "reducing sugar", "#3b82f6", "#c2410c", "blue → green, yellow, orange or brick-red precipitate"],
      iodine: ["Iodine solution", "starch", "#b45309", "#1e1b4b", "yellow-brown → blue-black"],
      biuret: ["Biuret test", "protein", "#3b82f6", "#7e22ce", "blue → purple (lilac)"],
      ethanol: ["Ethanol emulsion test", "fat or oil", "#e0f2fe", "#f8fafc", "clear → cloudy white emulsion"],
    };
    const FOODS = { glucose: ["Glucose solution", ["benedict"]], bread: ["Bread", ["iodine", "biuret"]], egg: ["Egg white", ["biuret"]], oil: ["Cooking oil", ["ethanol"]], milk: ["Milk", ["benedict", "biuret", "ethanol"]], sucrose: ["Table sugar (sucrose)", []], rice: ["Cooked rice", ["iodine"]], water: ["Water (control)", []] };
    let food = "glucose", test = "benedict", done = false; const pic = svg(200, 260, "Test tube"); const out = readout(); let anim = null;
    const draw = (prog = done ? 1 : 0) => {
      pic.replaceChildren(); const T = TESTS[test], pos = FOODS[food][1].includes(test);
      const mix = (a, b, k) => { const p = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * k)).join(",")})`; };
      s("path", { d: "M70 20 V210 A30 30 0 0 0 130 210 V20", fill: "none", stroke: INK, "stroke-width": 3 }, pic);
      s("path", { d: "M73 110 V210 A27 27 0 0 0 127 210 V110 Z", fill: mix(T[2], pos ? T[3] : T[2], prog), opacity: test === "ethanol" && pos ? 0.6 + prog * 0.4 : 1 }, pic);
      if (test === "benedict" && pos && prog > 0.8) for (let i = 0; i < 12; i++) s("circle", { cx: 80 + Math.random() * 40, cy: 220 + Math.random() * 12, r: 2.5, fill: "#9a3412" }, pic);
      s("text", { x: 100, y: 255, "text-anchor": "middle", class: "sim-tick", text: FOODS[food][0] }, pic);
      if (done) { out.set([["Test for", T[1]], ["Positive result looks like", T[4]], ["Result", pos ? `Positive: ${FOODS[food][0].toLowerCase()} contains ${T[1]}` : `Negative: no ${T[1]} detected`]]); host.mood(pos ? "wow" : "think", 1500).say(food === "sucrose" && test === "benedict" ? "Sucrose is not a reducing sugar, so it stays blue. Boil it with dilute acid first, neutralise, then it tests positive." : pos ? `Positive for ${T[1]}!` : "No colour change: that's a negative result. Water is the control, to compare against."); }
      else out.set([["Test for", T[1]], ["", "Press “Do the test”."]]);
    };
    const run = () => { done = true; cancelAnimationFrame(anim); const t0 = performance.now(); const st = (t) => { const k = Math.min(1, (t - t0) / 1500); draw(k); if (k < 1) anim = requestAnimationFrame(st); }; anim = requestAnimationFrame(st); };
    box.append(row(pic, controls(select("Food", Object.entries(FOODS).map(([k, v]) => [k, v[0]]), food, v => { food = v; done = false; draw(); }), select("Test", Object.entries(TESTS).map(([k, v]) => [k, v[0]]), test, v => { test = v; done = false; draw(); }), h("div", { class: "demo-buttons" }, button("Do the test", run, "btn small")), out)),
      rule("Starch: iodine turns blue-black. Reducing sugars (glucose, maltose, lactose): Benedict's solution turns brick-red when heated. Protein: biuret turns purple. Fats: shake with ethanol, then add water: a cloudy white emulsion forms.", "Always do the same test on water as a control, and handle hot water baths with care."));
    draw();
    return () => cancelAnimationFrame(anim);
  } };

// ------------------------------------------------------------ Microscope and magnification
LIFE.magnification = { title: "Microscope and magnification", blurb: "Change the lenses; calculate magnification and real size.",
  subjects: ["biology", "hsb", "integrated-science"], topics: ["BIO04", "HSB02", "INT02"],
  render(box, { host }) {
    let eye = 10, obj = 10, cell = 50; // µm, a typical cheek cell is about 50–60 µm
    const pic = svg(280, 280, "View down the microscope"); const out = readout();
    const draw = () => {
      const M = eye * obj, fov = 20000 / M; // field of view in µm (2 mm at ×10)
      pic.replaceChildren(); s("circle", { cx: 140, cy: 140, r: 125, fill: "#fefce8", stroke: INK, "stroke-width": 4 }, pic);
      const px = cell / fov * 250; const n = clamp(Math.floor(250 / Math.max(px, 4)), 1, 14);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = 140 + (i - (n - 1) / 2) * px * 1.05, y = 140 + (j - (n - 1) / 2) * px * 1.05; if (Math.hypot(x - 140, y - 140) > 120 - px / 2) continue; s("ellipse", { cx: x, cy: y, rx: px / 2, ry: px * 0.42, fill: "#fbcfe8", stroke: "#be185d", "stroke-width": Math.max(1, px / 40) }, pic); s("circle", { cx: x + px * 0.08, cy: y, r: px * 0.1, fill: PURPLE }, pic); }
      const imgmm = cell * M / 1000;
      out.set([["Total magnification = eyepiece × objective", `${eye} × ${obj} = ×${M}`], ["Width of the field of view", `${fmt(fov)} µm (${fmt(fov / 1000)} mm)`], ["Real size of one cell", `${cell} µm`], ["Image size = real size × magnification", `${fmt(imgmm)} mm`]]);
      host.say(obj >= 40 ? "High power: you see more detail, but fewer cells and a smaller area." : "Low power first: it's easier to find what you're looking for.");
    };
    box.append(row(pic, controls(select("Eyepiece lens", [["5", "×5"], ["10", "×10"], ["15", "×15"]], eye, v => { eye = +v; draw(); }), select("Objective lens", [["4", "×4 (low power)"], ["10", "×10 (medium)"], ["40", "×40 (high power)"]], obj, v => { obj = +v; draw(); }), slider("Real size of the cells", 10, 120, 5, cell, v => { cell = v; draw(); }, v => `${v} µm`), out)),
      rule("Magnification = image size ÷ actual size. Total magnification of a light microscope = eyepiece × objective.", "Units: 1 mm = 1000 µm (micrometres). Convert both sizes to the same unit before dividing. A human cheek cell is roughly 50–60 µm across."));
    draw();
  } };

// ------------------------------------------------------------ Population growth
LIFE.population = { title: "Population growth", blurb: "Watch a population grow to the carrying capacity of its habitat.",
  subjects: ["biology", "environmental-science"], topics: ["BIO02", "ENV03", "ENV01"],
  render(box, { host }) {
    let r = 0.5, K = 800, N0 = 10, harvest = 0;
    const gr = graph({ w: 420, h: 250, x0: 0, x1: 40, y0: 0, y1: 1000, xl: "time / weeks", yl: "population size" }); const out = readout();
    const sim = () => { const pts = [[0, N0]]; let N = N0; for (let t = 1; t <= 40; t++) { N = Math.max(0, N + r * N * (1 - N / K) - harvest); pts.push([t, N]); } return pts; };
    const draw = () => { const p = sim(); gr.clear(); gr.hline(K, { stroke: RED }); gr.label(1, K + 25, "carrying capacity", { fill: RED }); gr.plot(p, { stroke: GREEN }); const end = p[p.length - 1][1];
      out.set([["Population after 40 weeks", fmt(end)], ["Phases", "lag → exponential (log) growth → stationary phase"]]);
      host.mood(end < 1 ? "sad" : "happy").say(end < 1 ? "The population has died out: too many were removed each week." : "Growth slows as food, space and water run short, and the population levels off at the carrying capacity."); };
    box.append(row(gr.el, controls(slider("Growth rate per week", 0.1, 1.2, 0.05, r, v => { r = v; draw(); }), slider("Carrying capacity", 200, 1000, 50, K, v => { K = v; draw(); }), slider("Starting population", 2, 200, 2, N0, v => { N0 = v; draw(); }), slider("Removed each week (hunting, disease)", 0, 120, 5, harvest, v => { harvest = v; draw(); }), out)),
      rule("Model: each week the population grows by r × N × (1 − N/K), where K is the carrying capacity: the largest population the habitat can support.", "Limiting factors (food, water, space, predators, disease) slow growth as the population gets bigger, giving an S-shaped (sigmoid) curve."));
    draw();
  } };

// ------------------------------------------------------------ Heart and exercise
LIFE.heart = { title: "The heart: cardiac output", blurb: "Change heart rate and stroke volume; see how much blood is pumped.",
  subjects: ["hsb", "biology", "integrated-science"], topics: ["HSB06", "BIO08", "INT06"],
  render(box, { host }) {
    let hr = 72, sv = 70; const pic = svg(220, 220, "Beating heart"); const out = readout(); let t = 0;
    const heart = s("path", { d: "M110 190 C40 140 20 100 40 70 C60 40 100 45 110 75 C120 45 160 40 180 70 C200 100 180 140 110 190 Z", fill: "#dc2626", stroke: INK, "stroke-width": 3 }, pic);
    const upd = () => { const co = hr * sv / 1000; out.set([["Cardiac output = heart rate × stroke volume", `${hr} × ${sv} cm³ = ${fmt(co)} litres per minute`], ["Time for one beat", `${fmt(60 / hr)} s`]]); host.say(hr > 120 ? "During exercise the heart beats faster and harder, so more oxygen and glucose reach the muscles." : "At rest the heart pumps about 5 litres of blood each minute."); };
    const sHr = slider("Heart rate", 40, 200, 1, hr, v => { hr = v; upd(); }, v => `${v} beats/min`), sSv = slider("Stroke volume", 40, 130, 5, sv, v => { sv = v; upd(); }, v => `${v} cm³`);
    box.append(row(pic, controls(sHr, sSv, h("div", { class: "demo-buttons" }, button("At rest", () => { sHr.set(72); sSv.set(70); }, "btn small ghost"), button("Running", () => { sHr.set(160); sSv.set(110); }, "btn small ghost")), out)),
      rule("Cardiac output (volume of blood pumped per minute) = heart rate × stroke volume (volume pumped per beat).", "Regular exercise makes the heart muscle stronger, so the stroke volume rises and the resting heart rate can fall."));
    upd();
    return loop((dt) => { t += dt; const ph = (t * hr / 60) % 1; const k = 1 + (ph < 0.15 ? Math.sin(ph / 0.15 * Math.PI) * 0.08 : 0); heart.setAttribute("transform", `translate(110 120) scale(${k}) translate(-110 -120)`); });
  } };
