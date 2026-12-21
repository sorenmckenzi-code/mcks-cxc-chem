// Simulations for Mathematics, English A, Information Technology, Geography and Principles of Business.
// Same shape as the other sims: { title, blurb, subjects, topics, render(box, { host }) → cleanup }.
import { h, s, svg, slider, select, num, button, readout, rule, row, controls, graph, fmt, clamp, money, INK, BLUE, RED, GREEN, ORANGE, GREY, TEAL } from "./sims-kit.js";

export const MORE = {};

// ------------------------------------------------------------ y = mx + c
MORE.linegraph = { title: "Straight-line graphs: y = mx + c", blurb: "Change the gradient and the intercept and watch the line move.",
  subjects: ["mathematics"], topics: ["MTH09", "MTH10"],
  render(box, { host }) {
    let m = 2, c = 1; const out = readout();
    const g = graph({ w: 380, h: 300, x0: -5, x1: 5, y0: -10, y1: 10, xl: "x", yl: "y", ticks: 10 });
    const draw = () => {
      g.clear(); g.hline(0, { stroke: INK, "stroke-dasharray": "" }); g.vline(0, { stroke: INK, "stroke-dasharray": "" });
      g.plot(x => m * x + c); g.dot(0, c, { fill: GREEN });
      const xi = m !== 0 ? -c / m : null; if (xi !== null && xi >= -5 && xi <= 5) g.dot(xi, 0, { fill: ORANGE });
      out.set([["Equation", `y = ${fmt(m)}x ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c))}`], ["Gradient (m)", `${fmt(m)}: for every 1 step right, y changes by ${fmt(m)}`], ["y-intercept (c)", `(0, ${fmt(c)})`],
        ["x-intercept", m === 0 ? (c === 0 ? "every point" : "none (the line is horizontal)") : `(${fmt(-c / m)}, 0)`]]);
      host.mood(m > 0 ? "happy" : m < 0 ? "think" : "wow").say(m > 0 ? "A positive gradient slopes up to the right." : m < 0 ? "A negative gradient slopes down to the right." : "Gradient 0 makes a horizontal line.");
    };
    box.append(row(g.el, h("div", {}, controls(slider("Gradient m", -4, 4, 0.5, m, v => { m = v; draw(); }), slider("Intercept c", -6, 6, 1, c, v => { c = v; draw(); })), out)),
      rule("y = mx + c: m is the gradient (rise ÷ run) and c is where the line crosses the y-axis.", "Parallel lines have the same m. Perpendicular lines have gradients that multiply to −1."));
    draw();
  } };

// ------------------------------------------------------------ Pythagoras and SOH CAH TOA
MORE.triangle = { title: "Right-angled triangles: Pythagoras and trigonometry", blurb: "Change two sides of a right-angled triangle and see the hypotenuse and the angles.",
  subjects: ["mathematics"], topics: ["MTH11", "MTH13"],
  render(box, { host }) {
    let a = 3, b = 4; const out = readout(); const pic = svg(360, 260, "Right-angled triangle");
    const draw = () => {
      const c = Math.hypot(a, b), A = Math.atan2(a, b) * 180 / Math.PI, sc = Math.min(260 / b, 200 / a, 40);
      const x0 = 50, y0 = 230, x1 = x0 + b * sc, y1 = y0 - a * sc;
      pic.replaceChildren();
      s("polygon", { points: `${x0},${y0} ${x1},${y0} ${x1},${y1}`, fill: "#e0f2f1", stroke: INK, "stroke-width": 2.5 }, pic);
      s("rect", { x: x1 - 14, y: y0 - 14, width: 14, height: 14, fill: "none", stroke: INK }, pic);
      s("text", { x: (x0 + x1) / 2, y: y0 + 20, "text-anchor": "middle", class: "sim-tick", text: `adjacent = ${fmt(b)}` }, pic);
      s("text", { x: x1 + 8, y: (y0 + y1) / 2, class: "sim-tick", text: `opposite = ${fmt(a)}` }, pic);
      s("text", { x: (x0 + x1) / 2 - 18, y: (y0 + y1) / 2 - 8, "text-anchor": "end", class: "sim-tick", fill: RED, text: `hyp = ${fmt(c)}` }, pic);
      s("text", { x: x0 + 34, y: y0 - 6, class: "sim-tick", fill: BLUE, text: `θ = ${fmt(A)}°` }, pic);
      out.set([["Pythagoras", `hyp² = ${fmt(a)}² + ${fmt(b)}² = ${fmt(a * a + b * b)}, so hyp = ${fmt(c)}`], ["sin θ = opp ÷ hyp", fmt(a / c)], ["cos θ = adj ÷ hyp", fmt(b / c)], ["tan θ = opp ÷ adj", fmt(a / b)], ["θ", `${fmt(A)}°   (the other angle is ${fmt(90 - A)}°)`]]);
      host.mood(Number.isInteger(c) ? "wow" : "happy").say(Number.isInteger(c) ? `A Pythagorean triple: ${a}, ${b}, ${c}!` : "Try 3 and 4, 5 and 12, or 6 and 8 for whole-number answers.");
    };
    box.append(row(pic, h("div", {}, controls(slider("Opposite", 1, 12, 1, a, v => { a = v; draw(); }), slider("Adjacent", 1, 12, 1, b, v => { b = v; draw(); })), out)),
      rule("In a right-angled triangle, hypotenuse² = opposite² + adjacent² (Pythagoras).", "SOH CAH TOA: sin θ = opp/hyp, cos θ = adj/hyp, tan θ = opp/adj. The two acute angles add up to 90°."));
    draw();
  } };

// ------------------------------------------------------------ Probability: experiment vs theory
MORE.probability = { title: "Probability: throw dice and toss coins", blurb: "Run an experiment many times and watch the results get close to the theory.",
  subjects: ["mathematics"], topics: ["MTH06", "MTH05"],
  render(box, { host }) {
    let kind = "die", counts = [], n = 0; const out = readout(); const pic = svg(380, 230, "Results chart");
    const faces = () => (kind === "die" ? ["1", "2", "3", "4", "5", "6"] : kind === "coin" ? ["Heads", "Tails"] : ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]);
    const theory = (i) => kind === "die" ? 1 / 6 : kind === "coin" ? 1 / 2 : (6 - Math.abs(7 - (i + 2))) / 36;
    const reset = () => { counts = faces().map(() => 0); n = 0; draw(); };
    const roll = (times) => { for (let t = 0; t < times; t++) { let i; if (kind === "die") i = Math.floor(Math.random() * 6); else if (kind === "coin") i = Math.floor(Math.random() * 2); else i = Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); counts[i]++; n++; } draw(); };
    const draw = () => {
      const f = faces(), W = 340 / f.length; pic.replaceChildren();
      const top = Math.max(...f.map((_, i) => theory(i)), ...counts.map(c => (n ? c / n : 0))) * 1.15 || 1;
      f.forEach((lab, i) => {
        const p = n ? counts[i] / n : 0, hgt = p / top * 180, th = theory(i) / top * 180, x = 30 + i * W;
        s("rect", { x: x + 3, y: 200 - hgt, width: W - 6, height: hgt, fill: TEAL, opacity: .8 }, pic);
        s("line", { x1: x + 1, x2: x + W - 1, y1: 200 - th, y2: 200 - th, stroke: RED, "stroke-width": 3 }, pic);
        s("text", { x: x + W / 2, y: 218, "text-anchor": "middle", class: "sim-tick", text: lab }, pic);
      });
      s("line", { x1: 30, x2: 372, y1: 200, y2: 200, stroke: INK }, pic);
      const err = n ? Math.max(...f.map((_, i) => Math.abs(counts[i] / n - theory(i)))) : 0;
      out.set([["Trials", String(n)], ["Bars", "relative frequency = times it happened ÷ trials"], ["Red lines", "the theoretical probability"], ["Biggest difference", n ? fmt(err, 2) : "—"]]);
      host.mood(n > 500 ? "wow" : "happy").say(n === 0 ? "Press a button to start the experiment." : n < 100 ? "With few trials the bars jump about a lot." : "With many trials the bars settle near the red lines.");
    };
    box.append(row(pic, h("div", {}, controls(select("Experiment", [["die", "One die"], ["coin", "One coin"], ["two", "Total of two dice"]], kind, v => { kind = v; reset(); }),
      h("div", { class: "demo-buttons" }, button("Once", () => roll(1)), button("10 times", () => roll(10)), button("100 times", () => roll(100)), button("1 000 times", () => roll(1000)), button("Start again", reset))), out)),
      rule("Probability = favourable outcomes ÷ total equally likely outcomes. Relative frequency = times the event happened ÷ number of trials.", "The more trials you do, the closer the relative frequency usually gets to the probability. With two dice, 7 is the most likely total (6 of the 36 outcomes)."));
    reset();
  } };

// ------------------------------------------------------------ Interest
MORE.interest = { title: "Simple and compound interest", blurb: "Compare how savings or a loan grow with simple and compound interest.",
  subjects: ["mathematics", "principles-of-business"], topics: ["MTH02", "POB08", "POB09"],
  render(box, { host }) {
    let P = 50000, R = 8, T = 10; const out = readout();
    const g = graph({ w: 380, h: 260, x0: 0, x1: 10, y0: 0, y1: 120000, xl: "years", yl: "amount ($)", ticks: 5 });
    const draw = () => {
      const top = Math.max(P * Math.pow(1 + R / 100, T), P) * 1.1;
      const g2 = graph({ w: 380, h: 260, x0: 0, x1: T, y0: 0, y1: top, xl: "years", yl: "amount ($)", ticks: 5 });
      g.el.replaceWith(g2.el); Object.assign(g, g2);
      g.plot(t => P * (1 + R * t / 100), { stroke: ORANGE }); g.plot(t => P * Math.pow(1 + R / 100, t), { stroke: BLUE });
      const si = P * R * T / 100, ca = P * Math.pow(1 + R / 100, T);
      out.set([["Simple interest (orange)", `I = PRT ÷ 100 = ${money(si)}; amount ${money(P + si)}`], ["Compound amount (blue)", `A = P(1 + R/100)ⁿ = ${money(ca)}`], ["Compound interest", money(ca - P)], ["Difference", money(ca - P - si)]]);
      host.mood("happy").say(T > 1 ? "Compound interest earns interest on the interest, so it pulls ahead over time." : "After one year, simple and compound interest are the same.");
    };
    box.append(row(g.el, h("div", {}, controls(slider("Principal P", 5000, 200000, 5000, P, v => { P = v; draw(); }, money), slider("Rate R (% per year)", 1, 20, 0.5, R, v => { R = v; draw(); }), slider("Time (years)", 1, 30, 1, T, v => { T = v; draw(); })), out)),
      rule("Simple interest: I = P × R × T ÷ 100 (interest only on the original amount).", "Compound interest: A = P(1 + R/100)ⁿ, and interest = A − P (interest is added each year and then earns interest too)."));
    draw();
  } };

// ------------------------------------------------------------ Binary converter
MORE.binary = { title: "Binary numbers", blurb: "Switch the bits on and off and see the number in decimal, octal and hexadecimal.",
  subjects: ["information-technology", "mathematics"], topics: ["IT03", "MTH01"],
  render(box, { host }) {
    const bits = [0, 0, 1, 0, 1, 1, 0, 1]; const out = readout(); const wrap = h("div", { class: "bit-row" });
    const draw = () => {
      const v = bits.reduce((a, b) => a * 2 + b, 0);
      wrap.replaceChildren(...bits.map((b, i) => h("button", { class: "bit" + (b ? " on" : ""), type: "button", "aria-pressed": b ? "true" : "false", "aria-label": `Bit worth ${2 ** (7 - i)}`, onclick: () => { bits[i] = 1 - bits[i]; draw(); } },
        h("span", { class: "bit-val" }, String(b)), h("span", { class: "bit-place" }, String(2 ** (7 - i))))));
      const parts = bits.map((b, i) => b ? 2 ** (7 - i) : 0).filter(Boolean);
      out.set([["Binary", bits.join("")], ["Decimal", `${parts.length ? parts.join(" + ") : "0"} = ${v}`], ["Octal", v.toString(8)], ["Hexadecimal", v.toString(16).toUpperCase()], ["ASCII character", v >= 32 && v < 127 ? `'${String.fromCharCode(v)}'` : "(not a printable character)"]]);
      host.mood(v === 255 ? "wow" : "happy").say(v === 255 ? "All 8 bits on: 255, the biggest number one byte can hold." : `One byte = 8 bits, so it can hold 0 to 255. This is ${v}.`);
    };
    const dec = num("Type a decimal number (0–255)", 45, v => { v = clamp(Math.round(v), 0, 255); for (let i = 7; i >= 0; i--) { bits[i] = v % 2; v = Math.floor(v / 2); } draw(); }, { min: 0, max: 255, step: 1 });
    box.append(wrap, row(controls(dec, h("div", { class: "demo-buttons" }, button("All off", () => { bits.fill(0); draw(); }), button("All on", () => { bits.fill(1); draw(); }))), out),
      rule("Each bit is worth double the bit to its right: 128, 64, 32, 16, 8, 4, 2, 1. Add the place values of the bits that are on.", "Hexadecimal uses 0–9 and A–F (A = 10 … F = 15); each hex digit stands for 4 bits. ASCII gives each character a code, e.g. 'A' = 65."));
    draw();
  } };

// ------------------------------------------------------------ Break-even
MORE.breakeven = { title: "Break-even point", blurb: "Set the price and costs of a small business and find where it stops making a loss.",
  subjects: ["principles-of-business", "mathematics"], topics: ["POB04", "POB06", "POB08", "MTH02"],
  render(box, { host }) {
    let fixed = 60000, vc = 150, price = 400; const out = readout();
    const holder = h("div");
    const draw = () => {
      const be = price > vc ? fixed / (price - vc) : Infinity, xmax = isFinite(be) ? Math.max(50, Math.ceil(be * 2 / 50) * 50) : 600, ymax = Math.max(price * xmax, fixed + vc * xmax) * 1.05;
      const g = graph({ w: 380, h: 270, x0: 0, x1: xmax, y0: 0, y1: ymax, xl: "units sold", yl: "$", ticks: 5 });
      g.plot(q => fixed, { stroke: GREY, "stroke-dasharray": "6 4" }); g.plot(q => fixed + vc * q, { stroke: RED }); g.plot(q => price * q, { stroke: GREEN });
      if (isFinite(be)) { g.vline(be); g.dot(be, price * be, { fill: BLUE }); }
      holder.replaceChildren(g.el);
      out.set([["Contribution per unit", `price − variable cost = ${money(price - vc)}`], ["Break-even point", isFinite(be) ? `${money(fixed)} ÷ ${money(price - vc)} = ${fmt(be, 4)} units` : "never: the price must be higher than the variable cost"],
        ["Green", "total revenue = price × units"], ["Red", "total cost = fixed cost + variable cost × units"]]);
      host.mood(isFinite(be) ? "happy" : "sad").say(isFinite(be) ? `Sell more than ${Math.ceil(be)} units to make a profit.` : "Each sale loses money! Raise the price or cut the variable cost.");
    };
    box.append(row(holder, h("div", {}, controls(slider("Fixed costs (rent, wages)", 10000, 200000, 5000, fixed, v => { fixed = v; draw(); }, money), slider("Variable cost per unit", 0, 900, 10, vc, v => { vc = v; draw(); }, money), slider("Selling price per unit", 50, 1000, 10, price, v => { price = v; draw(); }, money)), out)),
      rule("Break-even point (units) = fixed costs ÷ (selling price − variable cost per unit).", "Below break-even the business makes a loss; above it, a profit. Lines cross where total revenue = total cost."));
    draw();
  } };

// ------------------------------------------------------------ Map scale
MORE.mapscale = { title: "Map scale and distance", blurb: "Measure on a map and convert to real distance using the scale.",
  subjects: ["geography"], topics: ["GEO01", "GEO02"],
  render(box, { host }) {
    let scale = 50000, cm = 6; const out = readout(); const pic = svg(380, 140, "Map distance");
    const draw = () => {
      const realCm = cm * scale, km = realCm / 100000;
      pic.replaceChildren();
      s("rect", { x: 10, y: 10, width: 360, height: 120, fill: "#f3f7ec", stroke: "#9ab07a", rx: 6 }, pic);
      const px = cm * 50; s("line", { x1: 30, x2: 30 + px, y1: 70, y2: 70, stroke: RED, "stroke-width": 4 }, pic);
      s("circle", { cx: 30, cy: 70, r: 6, fill: INK }, pic); s("circle", { cx: 30 + px, cy: 70, r: 6, fill: INK }, pic);
      s("text", { x: 30 + px / 2, y: 56, "text-anchor": "middle", class: "sim-tick", text: `${fmt(cm)} cm on the map` }, pic);
      s("text", { x: 30 + px / 2, y: 98, "text-anchor": "middle", class: "sim-tick", text: `${fmt(km)} km on the ground` }, pic);
      out.set([["Scale", `1 : ${scale.toLocaleString()} (1 cm on the map = ${scale.toLocaleString()} cm = ${fmt(scale / 100000)} km)`], ["Working", `${fmt(cm)} cm × ${scale.toLocaleString()} = ${realCm.toLocaleString()} cm`], ["Real distance", `${fmt(km)} km (${fmt(km * 1000)} m)`]]);
      host.mood("happy").say("Divide centimetres by 100 000 to get kilometres.");
    };
    box.append(pic, row(controls(select("Map scale", [[25000, "1 : 25 000"], [50000, "1 : 50 000"], [100000, "1 : 100 000"], [250000, "1 : 250 000"]], scale, v => { scale = +v; draw(); }), slider("Distance on the map (cm)", 0.5, 6.8, 0.1, cm, v => { cm = v; draw(); }, v => fmt(v) + " cm")), out),
      rule("Real distance = map distance × scale denominator. 100 cm = 1 m and 100 000 cm = 1 km.", "On a 1 : 50 000 map, 2 cm = 1 km. For a winding road, measure with string or a paper edge, then convert."));
    draw();
  } };

// ------------------------------------------------------------ Population pyramid
MORE.pyramid = { title: "Population pyramids", blurb: "Change birth and death rates and see the shape of a country's population pyramid.",
  subjects: ["geography"], topics: ["GEO11"],
  render(box, { host }) {
    let births = 25, life = 70; const out = readout(); const pic = svg(380, 280, "Population pyramid");
    const draw = () => {
      // stable-population model: each age band shrinks by growth (r = birth rate − death rate) and by survival to that age
      const r = births / 1000 - 1 / life, bands = 9;
      const sizes = Array.from({ length: bands }, (_, i) => { const age = i * 10 + 5; return Math.exp(-r * age) / (1 + Math.exp((age - life) / 6)); });
      const total = sizes.reduce((a, b) => a + b, 0), pct = sizes.map(x => x / total * 50), top = Math.max(...pct);
      pic.replaceChildren();
      pct.forEach((v, i) => { const w = v / top * 150, y = 250 - (i + 1) * 26;
        s("rect", { x: 190 - w, y, width: w, height: 22, fill: BLUE, opacity: .75 }, pic); s("rect", { x: 190, y, width: w, height: 22, fill: RED, opacity: .65 }, pic);
        s("text", { x: 190, y: y + 15, "text-anchor": "middle", class: "sim-tick", fill: "#fff", text: `${i * 10}–${i * 10 + 9}` }, pic); });
      s("text", { x: 90, y: 272, "text-anchor": "middle", class: "sim-tick", text: "Males" }, pic); s("text", { x: 290, y: 272, "text-anchor": "middle", class: "sim-tick", text: "Females" }, pic);
      const young = pct.slice(0, 2).reduce((a, b) => a + b, 0) * 2, old = pct.slice(6).reduce((a, b) => a + b, 0) * 2;
      const shape = young > 40 ? "wide base: a youthful, fast-growing population" : old > 20 ? "narrow base and wide top: an ageing population" : "straighter sides: a stable population";
      out.set([["Under 20", fmt(young, 2) + "%"], ["Over 60", fmt(old, 2) + "%"], ["Shape", shape]]);
      host.mood(old > 20 ? "think" : "happy").say(old > 20 ? "Fewer births and longer lives give an ageing population, like many Caribbean islands today." : "High birth rates give a wide base, with many children and young people.");
    };
    box.append(row(pic, h("div", {}, controls(slider("Birth rate (per 1 000)", 8, 45, 1, births, v => { births = v; draw(); }), slider("Life expectancy (years)", 45, 85, 1, life, v => { life = v; draw(); })), out)),
      rule("A population pyramid shows the percentage of males and females in each age group.", "A wide base means high birth rates; a narrow base with a wider top means low birth rates and people living longer. This model is simplified to show the shapes."));
    draw();
  } };

// ------------------------------------------------------------ English: parts of speech
const POS_SETS = [
  ["The tired fisherman slowly pulled his heavy net into the boat.", { tired: "adjective", fisherman: "noun", slowly: "adverb", pulled: "verb", heavy: "adjective", net: "noun", into: "preposition", boat: "noun" }],
  ["Wow, the bright fireworks lit the sky over Kingston and everyone cheered loudly.", { Wow: "interjection", bright: "adjective", fireworks: "noun", lit: "verb", sky: "noun", over: "preposition", Kingston: "noun", and: "conjunction", everyone: "pronoun", cheered: "verb", loudly: "adverb" }],
  ["Although she was nervous, Keisha sang beautifully at the concert.", { Although: "conjunction", she: "pronoun", nervous: "adjective", Keisha: "noun", sang: "verb", beautifully: "adverb", at: "preposition", concert: "noun" }],
  ["We quickly packed our bags because the hurricane was coming.", { We: "pronoun", quickly: "adverb", packed: "verb", bags: "noun", because: "conjunction", hurricane: "noun", coming: "verb" }],
];
MORE.partsofspeech = { title: "Parts of speech", blurb: "Tap a word, then choose its part of speech. Get them all right!",
  subjects: ["english-a"], topics: ["ENG01"],
  render(box, { host }) {
    let set = 0, pick = null, done = {}; const out = readout(); const sentence = h("p", { class: "pos-sentence" }); const choices = h("div", { class: "demo-buttons" });
    const KINDS = ["noun", "pronoun", "verb", "adjective", "adverb", "preposition", "conjunction", "interjection"];
    const draw = () => {
      const [text, key] = POS_SETS[set];
      sentence.replaceChildren(...text.split(/(\s+)/).map(tok => { const w = tok.replace(/[^A-Za-z]/g, ""); if (!key[w]) return tok;
        return h("button", { class: "pos-word" + (pick === w ? " on" : "") + (done[w] ? " ok" : ""), type: "button", onclick: () => { pick = w; draw(); } }, tok, done[w] ? h("small", {}, done[w]) : null); }));
      choices.replaceChildren(...KINDS.map(k => button(k, () => {
        if (!pick) return host.mood("think").say("Tap a word in the sentence first.");
        if (key[pick] === k) { done[pick] = k; host.mood("happy").say(`Yes! "${pick}" is a ${k}.`); pick = null; }
        else host.mood("sad").say(`Not quite. Ask yourself what "${pick}" is doing in the sentence.`);
        draw();
      })));
      const total = Object.keys(key).length, got = Object.keys(done).length;
      out.set([["Found", `${got} of ${total}`], [got === total ? "All correct!" : "Tip", got === total ? "Press Next sentence." : "Adverbs often end in -ly and tell how, when or where."]]);
      if (got === total) host.mood("cheer").say("Every word labelled. Brilliant!");
    };
    box.append(sentence, choices, row(controls(h("div", { class: "demo-buttons" }, button("Next sentence", () => { set = (set + 1) % POS_SETS.length; pick = null; done = {}; draw(); }), button("Start again", () => { pick = null; done = {}; draw(); }))), out),
      rule("Nouns name; pronouns replace nouns; verbs show action or being; adjectives describe nouns; adverbs describe verbs, adjectives or other adverbs.", "Prepositions show position or relation; conjunctions join words or clauses; interjections show feeling. A word's job in the sentence decides its part of speech."));
    draw();
  } };
