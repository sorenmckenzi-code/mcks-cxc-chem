// Agriculture, Environmental Science and Integrated Science simulations.
import { h, s, svg, slider, select, toggle, button, readout, rule, row, controls, loop, graph, arrow, fmt, clamp, money, INK, BLUE, RED, GREEN, ORANGE, GREY, TEAL, PURPLE } from "./sims-kit.js";

export const LAND = {};

// ------------------------------------------------------------ Pearson square
LAND.pearson = { title: "Feed mixing: Pearson square", blurb: "Mix two feeds to get the protein level your animals need.",
  subjects: ["agriculture"], topics: ["AGR13", "AGR10", "AGR11"],
  render(box, { host }) {
    const FEEDS = { corn: ["Corn (maize) meal", 9], wheat: ["Wheat middlings", 16], soy: ["Soybean meal", 44], fish: ["Fish meal", 60], copra: ["Coconut (copra) meal", 21] };
    let A = "corn", B = "soy", target = 18, batch = 100;
    const pic = svg(320, 240, "Pearson square"); const out = readout();
    const draw = () => {
      const a = FEEDS[A][1], b = FEEDS[B][1]; pic.replaceChildren();
      s("rect", { x: 100, y: 60, width: 120, height: 120, fill: "none", stroke: INK, "stroke-width": 3 }, pic); s("line", { x1: 100, y1: 60, x2: 220, y2: 180, stroke: GREY }, pic); s("line", { x1: 220, y1: 60, x2: 100, y2: 180, stroke: GREY }, pic);
      s("text", { x: 160, y: 126, "text-anchor": "middle", class: "sim-lbl", text: `${target}%` }, pic);
      s("text", { x: 92, y: 56, "text-anchor": "end", class: "sim-lbl", text: `${FEEDS[A][0].split(" ")[0]} ${a}%` }, pic); s("text", { x: 92, y: 196, "text-anchor": "end", class: "sim-lbl", text: `${FEEDS[B][0].split(" ")[0]} ${b}%` }, pic);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      if (target <= lo || target >= hi) { out.set([["", `The target must be between ${lo}% and ${hi}%. Choose a feed with more (or less) protein.`]]); host.mood("sad").say("We can't reach that protein level by mixing these two feeds."); return; }
      const pa = Math.abs(b - target), pb = Math.abs(target - a), tot = pa + pb;
      s("text", { x: 228, y: 56, class: "sim-lbl", text: `${fmt(pa)} parts` }, pic); s("text", { x: 228, y: 196, class: "sim-lbl", text: `${fmt(pb)} parts` }, pic);
      const ka = batch * pa / tot, kb = batch * pb / tot;
      out.set([[FEEDS[A][0], `${fmt(pa)} parts → ${fmt(ka)} kg (${fmt(pa / tot * 100)}%)`], [FEEDS[B][0], `${fmt(pb)} parts → ${fmt(kb)} kg (${fmt(pb / tot * 100)}%)`], ["Check", `(${fmt(ka)} × ${a}% + ${fmt(kb)} × ${b}%) ÷ ${batch} = ${fmt((ka * a + kb * b) / batch)}% protein`]]);
      host.mood("happy").say("Subtract across the diagonals, ignoring minus signs. The answers are the parts of each feed.");
    };
    box.append(row(pic, controls(select("Feed 1 (lower protein)", Object.entries(FEEDS).map(([k, v]) => [k, `${v[0]} (${v[1]}% crude protein)`]), A, v => { A = v; draw(); }), select("Feed 2 (higher protein)", Object.entries(FEEDS).map(([k, v]) => [k, `${v[0]} (${v[1]}% crude protein)`]), B, v => { B = v; draw(); }),
      slider("Protein needed", 10, 30, 0.5, target, v => { target = v; draw(); host.say(v >= 20 ? "Young broiler chicks need a high-protein starter feed." : "Older animals need less protein."); }, v => `${v}%`), slider("Batch size", 10, 1000, 10, batch, v => { batch = v; draw(); }, v => `${v} kg`), out)),
      rule("Pearson square: write the target in the middle and each feed's protein % on the left. Subtract diagonally (ignore minus signs). Each answer is the number of parts of the feed on that row.", "The protein figures are typical values; check the bag label for your own feed."));
    draw();
  } };

// ------------------------------------------------------------ Soil pH
LAND.soilph = { title: "Soil pH and liming", blurb: "Test the soil, choose a crop and see if you need lime.",
  subjects: ["agriculture", "integrated-science", "environmental-science", "chemistry"], topics: ["AGR03", "INT16", "ENV06", "AGR17", "C29", "C10"],
  render(box, { host }) {
    const CROPS = { tomato: ["Tomato", 6.0, 6.8], cabbage: ["Cabbage", 6.0, 7.5], pineapple: ["Pineapple", 4.5, 5.5], potato: ["Irish potato", 5.0, 6.0], carrot: ["Carrot", 6.0, 6.8], banana: ["Banana", 5.5, 7.0], sugarcane: ["Sugar cane", 5.5, 7.5] };
    let pH = 5.0, crop = "tomato";
    const strip = svg(520, 110, "Universal indicator"); const out = readout();
    const COL = ["#dc2626", "#ef4444", "#f97316", "#fb923c", "#facc15", "#fde047", "#a3e635", "#22c55e", "#14b8a6", "#0ea5e9", "#3b82f6", "#4f46e5", "#6d28d9", "#7e22ce"];
    const draw = () => {
      strip.replaceChildren(); const C = CROPS[crop];
      COL.forEach((c, i) => { s("rect", { x: 10 + i * 35.7, y: 30, width: 35.7, height: 34, fill: c }, strip); s("text", { x: 28 + i * 35.7, y: 80, "text-anchor": "middle", class: "sim-tick", text: i + 1 }, strip); });
      s("rect", { x: 10 + (C[1] - 1) * 35.7, y: 24, width: (C[2] - C[1]) * 35.7, height: 46, fill: "none", stroke: GREEN, "stroke-width": 3, rx: 4 }, strip); s("text", { x: 10 + ((C[1] + C[2]) / 2 - 1) * 35.7, y: 18, "text-anchor": "middle", class: "sim-tick", text: `best for ${C[0].toLowerCase()}` }, strip);
      const x = 10 + (pH - 0.5) * 35.7; s("path", { d: `M${x} 66 l-8 14 h16 Z`, fill: INK }, strip); s("text", { x, y: 100, "text-anchor": "middle", class: "sim-lbl", text: `pH ${pH.toFixed(1)}` }, strip);
      const need = pH < C[1] ? "Too acidic: add agricultural lime (calcium carbonate) to raise the pH." : pH > C[2] ? "Too alkaline: add sulphur or acidic organic matter (or use ammonium fertilisers) to lower the pH." : "Just right for this crop.";
      out.set([["Soil is", pH < 6.5 ? "acidic" : pH > 7.5 ? "alkaline" : "about neutral"], [`Best pH for ${C[0].toLowerCase()}`, `${C[1]} to ${C[2]}`], ["What to do", need], ["Nutrients", pH < 5.5 ? "Phosphorus, calcium and magnesium are less available; aluminium can become toxic." : pH > 7.5 ? "Iron, manganese and phosphorus are less available." : "Most nutrients are easily available between pH 6 and 7."]]);
      host.mood(pH >= C[1] && pH <= C[2] ? "happy" : "think").say(need);
    };
    const sp = slider("Soil pH (from a soil test kit)", 3.5, 9, 0.1, pH, v => { pH = v; draw(); }, v => v.toFixed(1));
    box.append(h("div", { class: "sim-wide" }, strip), controls(sp, select("Crop", Object.entries(CROPS).map(([k, v]) => [k, v[0]]), crop, v => { crop = v; draw(); }), h("div", { class: "demo-buttons" }, button("Add lime", () => sp.set(Math.min(9, +(pH + 0.3).toFixed(1))), "btn small"), button("Add sulphur", () => sp.set(Math.max(3.5, +(pH - 0.3).toFixed(1))), "btn small ghost")), out),
      rule("pH below 7 is acidic, 7 is neutral, above 7 is alkaline. Each crop grows best in a certain pH range.", "Lime (calcium carbonate) neutralises soil acidity. How much lime is needed depends on the soil, so test it first. Each button press here is just a step in the model, not a real amount."));
    draw();
  } };

// ------------------------------------------------------------ Germination
LAND.germination = { title: "Germination experiment", blurb: "What do seeds need to germinate? Run the classic four-tube test.",
  subjects: ["agriculture", "biology", "integrated-science"], topics: ["AGR04", "BIO12", "INT07"],
  render(box, { host }) {
    let water = true, air = true, warm = true, light = false, day = 0, running = false;
    const pic = svg(520, 230, "Seeds"); const out = readout();
    const ok = () => water && air && warm;
    const draw = () => {
      pic.replaceChildren(); s("rect", { x: 0, y: 170, width: 520, height: 60, fill: "#a16207" }, pic);
      const g = ok() ? Math.min(1, day / 7) : 0;
      for (let i = 0; i < 5; i++) { const x = 60 + i * 100; s("ellipse", { cx: x, cy: 176, rx: 14, ry: 9, fill: "#fde68a", stroke: INK, "stroke-width": 2 }, pic);
        if (g > 0.15) { s("path", { d: `M${x} 180 q-6 18 2 34`, fill: "none", stroke: "#f5f5f4", "stroke-width": 3 }, pic); }
        if (g > 0.35) { const hh = (g - 0.35) * 150; s("path", { d: `M${x} 170 C${x - 4} ${170 - hh / 2} ${x + 4} ${170 - hh / 2} ${x} ${170 - hh}`, fill: "none", stroke: GREEN, "stroke-width": 4 }, pic); if (g > 0.6) { s("ellipse", { cx: x - 12, cy: 170 - hh, rx: 12, ry: 6, fill: "#4ade80", stroke: GREEN, transform: `rotate(-25 ${x - 12} ${170 - hh})` }, pic); s("ellipse", { cx: x + 12, cy: 170 - hh, rx: 12, ry: 6, fill: "#4ade80", stroke: GREEN, transform: `rotate(25 ${x + 12} ${170 - hh})` }, pic); } } }
      if (!water) s("text", { x: 260, y: 30, "text-anchor": "middle", class: "sim-lbl", text: "dry cotton wool" }, pic); if (!air) s("text", { x: 260, y: 50, "text-anchor": "middle", class: "sim-lbl", text: "boiled water with oil on top (no oxygen)" }, pic); if (!warm) s("text", { x: 260, y: 70, "text-anchor": "middle", class: "sim-lbl", text: "in the fridge (about 4 °C)" }, pic);
      out.set([["Day", Math.floor(day)], ["Result", ok() ? (day > 1 ? "Germinating: the radicle (root) comes out first, then the plumule (shoot)." : "Waiting…") : "No germination"], ["Light", light ? "in the light" : "in the dark: most seeds still germinate, light isn't needed yet"]]);
    };
    const play = button("Start: watch 7 days", () => { day = 0; running = true; host.say("Let's see what happens…"); });
    box.append(h("div", { class: "sim-wide" }, pic), controls(toggle("Water", water, v => { water = v; day = 0; draw(); }), toggle("Oxygen (air)", air, v => { air = v; day = 0; draw(); }), toggle("Warmth (about 25 °C)", warm, v => { warm = v; day = 0; draw(); }), toggle("Light", light, v => { light = v; draw(); }), h("div", { class: "demo-buttons" }, play), out),
      rule("Seeds need water, oxygen and a suitable temperature to germinate. Water activates the enzymes, oxygen is needed for respiration, and enzymes work best when warm.", "Change one condition at a time and keep the rest the same: that makes it a fair test."));
    draw();
    return loop((dt) => { if (!running) return; day += dt * 1.4; draw(); if (day >= 7) { running = false; host.mood(ok() ? "cheer" : "think", 2000).say(ok() ? "They germinated! Water, oxygen and warmth were all there." : "No germination. Which condition is missing?"); } });
  } };

// ------------------------------------------------------------ Gross margin
LAND.grossmargin = { title: "Farm budget: gross margin", blurb: "Work out the gross margin for a crop. Type your own figures.",
  subjects: ["agriculture"], topics: ["AGR02", "AGR06"],
  render(box, { host }) {
    const rows = [["Seeds / seedlings", 15000], ["Fertiliser", 22000], ["Pesticides", 12000], ["Hired labour", 40000], ["Water / irrigation", 8000], ["Transport to market", 6000]].map(([n, v]) => ({ n, v }));
    let yieldKg = 2500, price = 60; const out = readout(); const bars = svg(360, 180, "Income and costs");
    const draw = () => {
      const inc = yieldKg * price, cost = rows.reduce((a, r) => a + r.v, 0), gm = inc - cost;
      bars.replaceChildren(); const mx = Math.max(inc, cost, 1);
      [["Income", inc, GREEN], ["Variable costs", cost, RED], ["Gross margin", Math.abs(gm), gm >= 0 ? BLUE : ORANGE]].forEach(([l, v, c], i) => { const w = v / mx * 220; s("text", { x: 4, y: 40 + i * 52, class: "sim-tick", text: l }, bars); s("rect", { x: 110, y: 24 + i * 52, width: w, height: 26, fill: c, rx: 3 }, bars); s("text", { x: 116 + w, y: 42 + i * 52, class: "sim-tick", text: (l === "Gross margin" && gm < 0 ? "loss " : "") + money(v) }, bars); });
      out.set([["Income = yield × price", `${yieldKg} kg × $${price} = ${money(inc)}`], ["Total variable costs", money(cost)], ["Gross margin = income − variable costs", money(gm)], ["Break-even price", `$${fmt(cost / Math.max(1, yieldKg))} per kg`]]);
      host.mood(gm >= 0 ? "happy" : "sad").say(gm >= 0 ? "A positive gross margin. Remember that fixed costs (land rent, tools) still have to be paid from it." : "A loss! Try a higher yield, a better price, or lower costs.");
    };
    const tb = h("tbody", {}, rows.map(r => h("tr", {}, h("td", {}, r.n), h("td", {}, h("input", { type: "number", min: 0, step: 500, value: r.v, oninput: (e) => { r.v = +e.target.value || 0; draw(); } })))));
    box.append(row(h("div", {}, h("table", { class: "table sim-table" }, h("thead", {}, h("tr", {}, h("th", {}, "Variable cost"), h("th", {}, "$"))), tb)), h("div", {}, bars, controls(slider("Yield", 0, 6000, 100, yieldKg, v => { yieldKg = v; draw(); }, v => `${v} kg`), slider("Farm-gate price", 10, 200, 5, price, v => { price = v; draw(); }, v => `$${v}/kg`), out))),
      rule("Gross margin = gross income (output × price) − variable costs. Variable costs change with the amount produced (seed, fertiliser, labour); fixed costs do not.", "The figures shown are only a sample. Type in the real figures from your farm records."));
    draw();
  } };

// ------------------------------------------------------------ Plant population
LAND.spacing = { title: "Plant spacing and plant population", blurb: "Choose row and plant spacing; see how many plants fit.",
  subjects: ["agriculture"], topics: ["AGR06", "AGR07"],
  render(box, { host }) {
    let rowS = 90, plantS = 45, area = 0.25;
    const pic = svg(300, 300, "Plot from above"); const out = readout();
    const draw = () => {
      const perHa = 10000 / (rowS / 100 * plantS / 100); pic.replaceChildren(); s("rect", { x: 10, y: 10, width: 280, height: 280, fill: "#a16207", opacity: .35, stroke: INK }, pic);
      const k = 280 / 1000; // 10 m × 10 m shown (cm → px)
      for (let x = rowS / 2; x < 1000; x += rowS) for (let y = plantS / 2; y < 1000; y += plantS) s("circle", { cx: 10 + x * k, cy: 10 + y * k, r: clamp(plantS * k * 0.35, 1.5, 9), fill: GREEN }, pic);
      out.set([["Area per plant", `${rowS} cm × ${plantS} cm = ${fmt(rowS * plantS / 10000)} m²`], ["Plants per hectare = 10 000 m² ÷ area per plant", fmt(perHa, 4)], [`Plants for ${area} ha`, fmt(perHa * area, 4)], ["Shown", "a 10 m × 10 m corner of the field"]]);
      host.say(plantS < 30 && rowS < 60 ? "Very close spacing: more plants, but they compete for light, water and nutrients, and disease spreads more easily." : "Wider spacing: fewer plants, but each gets more light and nutrients, and weeding is easier.");
    };
    box.append(row(pic, controls(slider("Between rows", 30, 200, 5, rowS, v => { rowS = v; draw(); }, v => `${v} cm`), slider("Between plants in a row", 15, 150, 5, plantS, v => { plantS = v; draw(); }, v => `${v} cm`), slider("Size of the field", 0.05, 5, 0.05, area, v => { area = v; draw(); }, v => `${v} ha`), out)),
      rule("Plant population = area ÷ area for one plant. 1 hectare = 10 000 m² (100 m × 100 m). Convert cm to m first (90 cm = 0.9 m).", "Example: 0.9 m × 0.45 m = 0.405 m² per plant, so 10 000 ÷ 0.405 ≈ 24 690 plants per hectare."));
    draw();
  } };

// ------------------------------------------------------------ Broiler feed conversion
LAND.broilers = { title: "Broiler growth and feed conversion", blurb: "Track feed and weight gain; calculate the feed conversion ratio.",
  subjects: ["agriculture"], topics: ["AGR10", "AGR13"],
  render(box, { host }) {
    let birds = 100, feed = 4.2, start = 0.04, end = 2.3, price = 140, sellPrice = 450; const out = readout();
    const draw = () => { const gain = end - start, fcr = feed / gain;
      out.set([["Weight gain per bird", `${fmt(gain)} kg`], ["Feed conversion ratio (FCR) = feed eaten ÷ weight gain", fmt(fcr)], [`Feed for ${birds} birds`, `${fmt(feed * birds, 4)} kg, costing ${money(feed * birds * price)}`], ["Feed cost per kg of chicken", money(fcr * price)], [`Sales (live weight × $${sellPrice}/kg)`, money(end * birds * sellPrice)], ["Sales minus feed cost", money(end * birds * sellPrice - feed * birds * price)]]);
      host.mood(fcr < 2 ? "happy" : "think").say(fcr < 2 ? "A low FCR: the birds turn feed into meat efficiently." : "A high FCR: lots of feed for little gain. Check for disease, wasted feed, or heat stress."); };
    box.append(controls(slider("Number of birds", 10, 1000, 10, birds, v => { birds = v; draw(); }), slider("Feed eaten per bird", 2, 7, 0.1, feed, v => { feed = v; draw(); }, v => `${v} kg`), slider("Starting weight (day-old chick)", 0.03, 0.06, 0.005, start, v => { start = v; draw(); }, v => `${v} kg`), slider("Weight at sale", 1.2, 3.2, 0.1, end, v => { end = v; draw(); }, v => `${v} kg`),
      slider("Feed price", 50, 300, 5, price, v => { price = v; draw(); }, v => `$${v}/kg`), slider("Selling price", 200, 900, 10, sellPrice, v => { sellPrice = v; draw(); }, v => `$${v}/kg`), out),
      rule("Feed conversion ratio = mass of feed eaten ÷ gain in body mass. A lower FCR means more efficient production.", "Prices here are samples only; type your own."));
    draw();
  } };

// ------------------------------------------------------------ Greenhouse effect
LAND.greenhouse = { title: "The greenhouse effect", blurb: "Change the carbon dioxide in the air and see the long-term warming.",
  subjects: ["environmental-science", "integrated-science", "biology"], topics: ["ENV10", "INT17", "BIO03"],
  render(box, { host }) {
    let C = 420; const S = 3; // °C per doubling (best estimate)
    const pic = svg(440, 260, "Earth and atmosphere"); const gr = graph({ w: 320, h: 220, x0: 180, x1: 1000, y0: -2, y1: 8, xl: "CO₂ / ppm", yl: "warming / °C" }); const out = readout(); let t = 0; let rays = [];
    const draw = () => {
      pic.replaceChildren(); s("circle", { cx: 220, cy: 330, r: 180, fill: "#60a5fa", stroke: INK, "stroke-width": 2 }, pic); s("path", { d: "M90 210 Q150 180 200 200 Q260 220 330 190", fill: "none", stroke: GREEN, "stroke-width": 16, "stroke-linecap": "round" }, pic);
      s("circle", { cx: 220, cy: 330, r: 250, fill: "none", stroke: `rgba(148,163,184,${0.2 + (C - 180) / 820 * 0.7})`, "stroke-width": 26 }, pic);
      s("circle", { cx: 40, cy: 40, r: 22, fill: "#facc15", stroke: INK, "stroke-width": 2 }, pic);
      rays = [s("path", { stroke: ORANGE, "stroke-width": 3, fill: "none" }, pic), s("path", { stroke: RED, "stroke-width": 3, fill: "none", "stroke-dasharray": "6 5" }, pic), s("path", { stroke: RED, "stroke-width": 3, fill: "none", "stroke-dasharray": "6 5" }, pic)];
      const dT = S * Math.log2(C / 280); gr.clear(); gr.plot(c => S * Math.log2(c / 280), { stroke: RED }); gr.dot(C, dT); gr.vline(280); gr.label(285, 7, "pre-industrial");
      out.set([["Carbon dioxide", `${C} ppm (parts per million)`], ["Long-term warming compared with 1850", `about ${fmt(dT, 2)} °C`], ["Effects", dT > 1.5 ? "sea-level rise, stronger hurricanes, coral bleaching, droughts and floods" : "small changes"]]);
      host.mood(dT > 2 ? "sad" : "think").say(C < 300 ? "Before factories and cars, carbon dioxide was about 280 ppm." : "More carbon dioxide traps more heat (infrared) near the Earth's surface.");
    };
    box.append(row(pic, gr.el), controls(slider("Carbon dioxide in the air", 180, 1000, 10, C, v => { C = v; draw(); }, v => `${v} ppm`), out),
      rule("Sunlight passes through the atmosphere and warms the Earth. The Earth gives off infrared radiation; greenhouse gases (carbon dioxide, methane, water vapour) absorb some of it and send it back down.", "Model: warming ≈ 3 °C × log₂(CO₂ ÷ 280). Scientists' best estimate is about 3 °C of long-term warming for each doubling of carbon dioxide (likely range 2.5–4 °C). In the 2020s the level passed 420 ppm."));
    draw();
    return loop((dt) => { t = (t + dt * 0.5) % 1; const k = t; rays[0]?.setAttribute("d", `M50 50 L${50 + 150 * Math.min(1, k * 2)} ${50 + 130 * Math.min(1, k * 2)}`); const k2 = Math.max(0, k * 2 - 1); rays[1]?.setAttribute("d", k2 ? `M200 180 L${200 + 60 * k2} ${180 - 110 * k2}` : ""); rays[2]?.setAttribute("d", k2 > 0.6 && C > 300 ? `M236 114 L${236 + 40 * (k2 - .6) / .4} ${114 + 60 * (k2 - .6) / .4}` : ""); });
  } };

// ------------------------------------------------------------ Eutrophication
LAND.eutrophication = { title: "Eutrophication: fertiliser in a pond", blurb: "See what fertiliser run-off does to a pond over a few weeks.",
  subjects: ["environmental-science", "agriculture", "biology", "hsb"], topics: ["ENV09", "AGR17", "BIO03", "HSB17"],
  render(box, { host }) {
    let F = 60, day = 0;
    const model = (f, d) => { const algae = clamp(f / 100 * (d < 10 ? d / 10 : d < 20 ? 1 : 1 - (d - 20) / 30), 0, 1); const dead = d > 14 ? clamp(f / 100 * (d - 14) / 10, 0, 1) : 0; const o2 = clamp(9 - dead * 8 + (d < 14 ? algae * 1.5 : 0), 0.5, 11); return { algae, dead, o2, fish: o2 < 3 ? 0 : o2 < 5 ? 0.4 : 1 }; };
    const pic = svg(440, 230, "Pond"); const gr = graph({ w: 340, h: 210, x0: 0, x1: 40, y0: 0, y1: 12, xl: "days after fertiliser washed in", yl: "oxygen / (mg/L)" }); const out = readout();
    const draw = () => {
      const m = model(F, day); pic.replaceChildren();
      s("path", { d: "M10 60 Q220 250 430 60 Z", fill: `rgb(${96 - m.algae * 40},${165 + m.algae * 40},${250 - m.algae * 170})`, stroke: INK, "stroke-width": 2 }, pic);
      s("rect", { x: 40, y: 56, width: 360 * m.algae, height: 10, fill: "#16a34a", opacity: .85 }, pic);
      for (let i = 0; i < Math.round(5 * m.fish); i++) s("path", { d: `M${130 + i * 45} ${120 + (i % 2) * 22} q12 -10 24 0 q-12 10 -24 0 l-8 -6 v12 z`, fill: ORANGE, stroke: INK }, pic);
      if (m.fish < 1 && day > 14) for (let i = 0; i < 3; i++) s("path", { d: `M${170 + i * 50} 70 q12 -10 24 0 q-12 10 -24 0`, fill: "#cbd5e1", stroke: INK, transform: `rotate(180 ${182 + i * 50} 70)` }, pic);
      gr.clear(); gr.plot(d => model(F, d).o2); gr.dot(day, m.o2); gr.hline(5); gr.label(1, 5.6, "fish need about 5 mg/L");
      const stage = day < 4 ? "Nitrates and phosphates wash into the pond." : day < 14 ? "Algae grow fast (an algal bloom) and cover the surface, blocking light." : day < 22 ? "Plants below die without light; algae die too. Bacteria decompose them, using up oxygen." : "Oxygen is very low: fish and other animals die.";
      out.set([["Day", Math.round(day)], ["What is happening", F < 15 ? "Very little fertiliser: the pond stays healthy." : stage], ["Dissolved oxygen", `${fmt(m.o2, 2)} mg/L`]]);
      host.mood(m.fish < 1 ? "sad" : "happy").say(F < 15 ? "Use fertiliser carefully and keep a strip of plants beside rivers to stop run-off." : stage);
    };
    box.append(row(pic, gr.el), controls(slider("Fertiliser washed in", 0, 100, 5, F, v => { F = v; draw(); }, v => `${v}%`), slider("Day", 0, 40, 1, day, v => { day = v; draw(); }), out),
      rule("Eutrophication: extra nutrients (nitrates, phosphates) from fertilisers or sewage cause an algal bloom. When the algae and plants die, decomposing bacteria use up the dissolved oxygen, so fish die.", "This is a simple model to show the order of events, not exact numbers."));
    draw();
  } };

// ------------------------------------------------------------ Carbon footprint
LAND.footprint = { title: "My carbon footprint", blurb: "Estimate how much carbon dioxide your household's daily habits add.",
  subjects: ["environmental-science", "integrated-science"], topics: ["ENV07", "ENV10", "ENV13", "INT12"],
  render(box, { host }) {
    const F = { elec: ["Electricity used per day", 0, 30, 1, 8, "kWh", 0.65], car: ["Car travel per day", 0, 100, 1, 15, "km", 0.19], bus: ["Bus or taxi travel per day", 0, 100, 1, 10, "km", 0.1], meat: ["Beef or pork meals per week", 0, 14, 1, 4, "meals", 3 / 7], gas: ["Cooking gas per month", 0, 50, 1, 10, "kg LPG", 3 / 30], waste: ["Bags of rubbish per week", 0, 10, 1, 3, "bags", 2 / 7] };
    const vals = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v[4]])); const out = readout(); const bars = svg(420, 220, "Footprint");
    const draw = () => {
      const parts = Object.entries(F).map(([k, v]) => [v[0].split(" ")[0], vals[k] * v[6]]); const tot = parts.reduce((a, p) => a + p[1], 0);
      bars.replaceChildren(); const mx = Math.max(...parts.map(p => p[1]), 0.1); parts.forEach(([l, v], i) => { const w = v / mx * 260; s("text", { x: 4, y: 26 + i * 32, class: "sim-tick", text: l }, bars); s("rect", { x: 100, y: 12 + i * 32, width: w, height: 20, fill: [ORANGE, RED, BLUE, PURPLE, TEAL, GREY][i], rx: 3 }, bars); s("text", { x: 106 + w, y: 27 + i * 32, class: "sim-tick", text: `${fmt(v, 2)} kg` }, bars); });
      const top = parts.slice().sort((a, b) => b[1] - a[1])[0];
      out.set([["Total per day", `about ${fmt(tot, 2)} kg of CO₂`], ["Per year", `about ${fmt(tot * 365 / 1000, 2)} tonnes`], ["Biggest part", top[0]]]);
      host.say(`Your biggest part is ${top[0].toLowerCase()}. Small changes, like LED bulbs, walking short trips or eating less red meat, add up.`);
    };
    box.append(row(bars, controls(...Object.entries(F).map(([k, v]) => slider(v[0], v[1], v[2], v[3], v[4], x => { vals[k] = x; draw(); }, x => `${x} ${v[5]}`)), out)),
      rule("A carbon footprint is the total greenhouse gas released by our activities, measured in kg of carbon dioxide.", "Rough factors used in this model: electricity 0.65 kg per kWh (mostly from oil and gas), car 0.19 kg per km, bus 0.1 kg per passenger-km, a beef or pork meal about 3 kg, 1 kg of cooking gas about 3 kg, a bag of rubbish about 2 kg. Real values vary."));
    draw();
  } };

// ------------------------------------------------------------ Fishing and sustainable yield
LAND.fishing = { title: "Fishing: sustainable yield", blurb: "Set the yearly catch and see if the fish stock survives.",
  subjects: ["environmental-science", "agriculture"], topics: ["ENV04", "AGR16", "ENV13"],
  render(box, { host }) {
    let r = 0.4, K = 1000, catchY = 80;
    const gr = graph({ w: 420, h: 240, x0: 0, x1: 30, y0: 0, y1: 1100, xl: "years", yl: "fish stock / tonnes" }); const out = readout();
    const draw = () => { const pts = [[0, K * 0.8]]; let N = K * 0.8, caught = 0; for (let t = 1; t <= 30; t++) { const c = Math.min(N, catchY); N = Math.max(0, N + r * N * (1 - N / K) - c); caught += c; pts.push([t, N]); }
      const msy = r * K / 4; gr.clear(); gr.hline(K / 2); gr.label(0.5, K / 2 + 30, "stock for maximum sustainable yield"); gr.plot(pts, { stroke: TEAL });
      out.set([["Maximum sustainable yield = rK ÷ 4", `${fmt(msy)} tonnes a year`], ["Your catch", `${catchY} tonnes a year`], ["Stock after 30 years", `${fmt(N)} tonnes`], ["Total caught in 30 years", `${fmt(caught, 4)} tonnes`]]);
      host.mood(N < 10 ? "sad" : catchY <= msy ? "happy" : "think").say(N < 10 ? "The fishery has collapsed. Over-fishing took the fish faster than they could breed." : catchY <= msy ? "A sustainable catch: the stock stays healthy year after year." : "Careful: the catch is above the sustainable yield."); };
    box.append(row(gr.el, controls(slider("Yearly catch", 0, 200, 5, catchY, v => { catchY = v; draw(); }, v => `${v} t`), slider("Breeding rate of the fish", 0.1, 0.8, 0.05, r, v => { r = v; draw(); }), out)),
      rule("A fish stock grows fastest at half its carrying capacity. The largest catch that can be taken every year without shrinking the stock is the maximum sustainable yield, rK/4 in this model.", "Conservation measures: closed seasons, minimum mesh sizes, catch limits, and marine protected areas."));
    draw();
  } };

// ------------------------------------------------------------ Household acids and bases
LAND.acids = { title: "Household acids and alkalis", blurb: "Test everyday substances with universal indicator.",
  subjects: ["integrated-science", "chemistry", "hsb"], topics: ["INT14", "C10", "HSB15"],
  render(box, { host }) {
    const SUB = { lemon: ["Lemon juice", 2.2], vinegar: ["Vinegar", 2.8], soda: ["Soft drink", 3], tomato: ["Tomato juice", 4.2], rain: ["Rain water", 5.6], milk: ["Milk", 6.6], water: ["Pure water", 7], blood: ["Blood", 7.4], bakingsoda: ["Baking soda solution", 8.3], toothpaste: ["Toothpaste", 9], antacid: ["Milk of magnesia (antacid)", 10.5], ammonia: ["Household ammonia", 11.5], bleach: ["Bleach", 12.5], drain: ["Drain cleaner", 13.5] };
    const COL = ["#dc2626", "#ef4444", "#f97316", "#fb923c", "#facc15", "#fde047", "#a3e635", "#22c55e", "#14b8a6", "#0ea5e9", "#3b82f6", "#4f46e5", "#6d28d9", "#7e22ce"];
    let sub = "lemon"; const pic = svg(200, 240, "Test tube"); const out = readout();
    const draw = () => { const [n, p] = SUB[sub]; const col = COL[clamp(Math.round(p) - 1, 0, 13)]; pic.replaceChildren();
      s("path", { d: "M70 20 V190 A30 30 0 0 0 130 190 V20", fill: "none", stroke: INK, "stroke-width": 3 }, pic); s("path", { d: "M73 90 V190 A27 27 0 0 0 127 190 V90 Z", fill: col }, pic);
      const kind = p < 6.5 ? "acidic" : p > 7.5 ? "alkaline" : "neutral";
      out.set([["pH", p], ["It is", `${kind}${p < 3 || p > 11 ? " (strongly)" : p < 6.5 || p > 7.5 ? " (weakly)" : ""}`], ["Litmus paper", p < 6.5 ? "blue litmus turns red" : p > 7.5 ? "red litmus turns blue" : "no change"]]);
      host.mood(p < 3 || p > 11.5 ? "sad" : "happy").say(p > 11.5 ? "Strong alkalis like bleach and drain cleaner burn skin and eyes: wear gloves and never mix bleach with other cleaners." : sub === "antacid" ? "Antacids are weak alkalis: they neutralise extra stomach acid." : `${n} is ${kind}.`); };
    box.append(row(pic, controls(select("Substance", Object.entries(SUB).map(([k, v]) => [k, v[0]]), sub, v => { sub = v; draw(); }), out)),
      rule("pH scale: 0–6 acidic (red/orange/yellow with universal indicator), 7 neutral (green), 8–14 alkaline (blue/purple).", "Neutralisation: acid + base → salt + water. Examples: an antacid for indigestion, baking soda for a bee sting (acidic), vinegar for a wasp sting (alkaline), lime for acidic soil. The pH values are typical."));
    draw();
  } };

// ------------------------------------------------------------ Simple machines
LAND.machines = { title: "Simple machines: pulleys", blurb: "Lift a load with more rope strands. Find MA, VR and efficiency.",
  subjects: ["integrated-science", "physics", "agriculture"], topics: ["INT13", "PHY04", "AGR14"],
  render(box, { host }) {
    let load = 400, n = 2, friction = 10; const pic = svg(260, 300, "Pulley system"); const out = readout();
    const draw = () => {
      const effort = load / n + friction * n / 2, MA = load / effort, VR = n, eff = MA / VR * 100; pic.replaceChildren();
      s("rect", { x: 30, y: 10, width: 200, height: 10, fill: GREY }, pic);
      for (let i = 0; i < n; i++) s("line", { x1: 80 + i * 100 / Math.max(1, n - 1 || 1), y1: 20, x2: 80 + i * 100 / Math.max(1, n - 1 || 1), y2: 200, stroke: "#a16207", "stroke-width": 3 }, pic);
      s("circle", { cx: 130, cy: 40, r: 24, fill: "#e5e7eb", stroke: INK, "stroke-width": 3 }, pic); if (n > 1) s("circle", { cx: 130, cy: 200, r: 24, fill: "#e5e7eb", stroke: INK, "stroke-width": 3 }, pic);
      s("rect", { x: 100, y: 228, width: 60, height: 48, fill: "#64748b", stroke: INK, "stroke-width": 2, rx: 4 }, pic); s("text", { x: 130, y: 258, "text-anchor": "middle", fill: "#fff", class: "sim-lbl", text: `${load} N` }, pic);
      arrow(pic, 215, 60, 215, 140, RED, 3); s("text", { x: 252, y: 160, "text-anchor": "end", class: "sim-tick", text: `effort ${fmt(effort)} N` }, pic);
      out.set([["Supporting rope strands (velocity ratio, VR)", n], ["Effort needed", `${fmt(effort)} N`], ["Mechanical advantage MA = load ÷ effort", fmt(MA)], ["Efficiency = MA ÷ VR × 100", `${fmt(eff)}%`], ["Pull the rope", `${n} m to raise the load 1 m`]]);
      host.say(eff < 100 ? "Efficiency is always below 100%: some work is wasted against friction and in lifting the lower pulley." : "A perfect machine, with no friction!");
    };
    box.append(row(pic, controls(slider("Load", 100, 1000, 50, load, v => { load = v; draw(); }, v => `${v} N`), slider("Rope strands holding the load", 1, 6, 1, n, v => { n = v; draw(); }), slider("Friction (and pulley weight)", 0, 40, 5, friction, v => { friction = v; draw(); }, v => `${v} N`), out)),
      rule("Mechanical advantage MA = load ÷ effort. Velocity ratio VR = distance moved by effort ÷ distance moved by load (for pulleys, the number of supporting strands).", "Efficiency = useful work out ÷ work in × 100% = MA ÷ VR × 100%. A machine makes work easier, but you never get more work out than you put in."));
    draw();
  } };
