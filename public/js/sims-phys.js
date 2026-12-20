// Physics simulations (also used by Integrated Science). Each: { title, blurb, subjects, topics, render(box, kit) → cleanup }.
import { h, s, svg, slider, select, toggle, button, readout, rule, row, controls, loop, graph, arrow, fmt, clamp, money, INK, BLUE, RED, GREEN, ORANGE, GREY, TEAL, PURPLE } from "./sims-kit.js";

export const PHYS = {};
const G = 10; // CSEC uses g = 10 N/kg

// ------------------------------------------------------------ Ohm's law and circuits
PHYS.ohm = { title: "Circuit builder: Ohm's law", blurb: "Change the voltage and resistors. Watch the current in series and parallel.",
  subjects: ["physics", "integrated-science"], topics: ["PHY12", "PHY13", "INT12"],
  render(box, { host }) {
    let V = 6, R1 = 4, R2 = 8, mode = "series", phase = 0;
    const pic = svg(420, 250, "Circuit diagram"); const out = readout();
    const calc = () => {
      if (mode === "series") { const R = R1 + R2, I = V / R; return { R, I, I1: I, I2: I, V1: I * R1, V2: I * R2 }; }
      const R = 1 / (1 / R1 + 1 / R2), I1 = V / R1, I2 = V / R2; return { R, I: I1 + I2, I1, I2, V1: V, V2: V };
    };
    const resistor = (x, y, label) => { s("rect", { x: x - 30, y: y - 11, width: 60, height: 22, fill: "#fff", stroke: INK, "stroke-width": 3, rx: 3 }, pic); s("text", { x, y: y - 18, "text-anchor": "middle", class: "sim-lbl", text: label }, pic); };
    let dots = [];
    const draw = () => {
      pic.replaceChildren(); const c = calc(); dots = [];
      // battery on the left
      s("path", { d: "M60 60 V105 M60 145 V190", stroke: INK, "stroke-width": 3 }, pic);
      s("line", { x1: 40, y1: 110, x2: 80, y2: 110, stroke: INK, "stroke-width": 4 }, pic); s("line", { x1: 50, y1: 125, x2: 70, y2: 125, stroke: INK, "stroke-width": 7 }, pic);
      s("line", { x1: 40, y1: 135, x2: 80, y2: 135, stroke: INK, "stroke-width": 4 }, pic); s("line", { x1: 50, y1: 150, x2: 70, y2: 150, stroke: INK, "stroke-width": 7 }, pic);
      s("text", { x: 92, y: 132, class: "sim-lbl", text: `${V} V` }, pic); s("text", { x: 36, y: 104, class: "sim-tick", text: "+" }, pic);
      if (mode === "series") {
        s("path", { d: "M60 60 H360 V190 H60", fill: "none", stroke: INK, "stroke-width": 3 }, pic);
        resistor(170, 60, `R₁ = ${R1} Ω`); resistor(280, 60, `R₂ = ${R2} Ω`);
        dots.push({ path: [[60, 60], [360, 60], [360, 190], [60, 190], [60, 60]], I: c.I });
      } else {
        s("path", { d: "M60 60 H140 M300 60 H360 V190 H60 M140 30 V90 M300 30 V90 M140 30 H300 M140 90 H300", fill: "none", stroke: INK, "stroke-width": 3 }, pic);
        resistor(220, 30, `R₁ = ${R1} Ω`); resistor(220, 90, `R₂ = ${R2} Ω`);
        dots.push({ path: [[140, 30], [300, 30]], I: c.I1 }, { path: [[140, 90], [300, 90]], I: c.I2 }, { path: [[300, 60], [360, 60], [360, 190], [60, 190], [60, 60], [140, 60]], I: c.I });
      }
      // ammeter
      s("circle", { cx: 210, cy: 190, r: 17, fill: "#fff", stroke: INK, "stroke-width": 3 }, pic); s("text", { x: 210, y: 196, "text-anchor": "middle", class: "sim-lbl", text: "A" }, pic);
      s("text", { x: 210, y: 228, "text-anchor": "middle", class: "sim-lbl", text: `${fmt(c.I)} A` }, pic);
      dots.forEach(d => { d.len = d.path.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - d.path[i][0], p[1] - d.path[i][1]), 0); d.els = Array.from({ length: Math.max(3, Math.round(d.len / 34)) }, () => s("circle", { r: 4, fill: ORANGE }, pic)); });
      out.set([["Total resistance", `${fmt(c.R)} Ω`], ["Current from the battery", `${fmt(c.I)} A`], ["Current through R₁ / R₂", `${fmt(c.I1)} A / ${fmt(c.I2)} A`], ["Voltage across R₁ / R₂", `${fmt(c.V1)} V / ${fmt(c.V2)} V`], ["Power used", `${fmt(V * c.I)} W`]]);
      host.react(c.I > 2 ? "That's a big current!" : ""); host.say(mode === "series" ? "In series the same current flows through both resistors, and the voltages add up to the battery voltage." : "In parallel each resistor gets the full battery voltage, and the branch currents add up.");
    };
    const at = (d, dist) => { let left = ((dist % d.len) + d.len) % d.len; for (let i = 1; i < d.path.length; i++) { const [ax, ay] = d.path[i - 1], [bx, by] = d.path[i]; const L = Math.hypot(bx - ax, by - ay); if (left <= L) return [ax + (bx - ax) * left / L, ay + (by - ay) * left / L]; left -= L; } return d.path[0]; };
    box.append(row(pic, controls(slider("Battery voltage", 0, 12, 1, V, v => { V = v; draw(); }, v => `${v} V`), slider("R₁", 1, 20, 1, R1, v => { R1 = v; draw(); }, v => `${v} Ω`), slider("R₂", 1, 20, 1, R2, v => { R2 = v; draw(); }, v => `${v} Ω`),
      select("Connect the resistors in", [["series", "Series"], ["parallel", "Parallel"]], mode, v => { mode = v; draw(); }), out)),
      rule("Ohm's law: V = I × R (voltage in volts, current in amps, resistance in ohms).", "Series: R = R₁ + R₂. Parallel: 1/R = 1/R₁ + 1/R₂, so the total is smaller than either resistor.", "The orange dots show conventional current flowing from + to −. They move faster when the current is bigger."));
    draw();
    return loop((dt) => { phase += dt * 40; for (const d of dots) d.els.forEach((e, i) => { const [x, y] = at(d, phase * Math.min(4, d.I) + i * d.len / d.els.length); e.setAttribute("cx", x); e.setAttribute("cy", y); }); });
  } };

// ------------------------------------------------------------ Pendulum
PHYS.pendulum = { title: "Simple pendulum", blurb: "Change the length, the mass or the planet and time the swings.",
  subjects: ["physics"], topics: ["PHY01", "PHY03", "PHY04"],
  render(box, { host }) {
    let L = 1, g = 9.81, m = 0.2, amp = 10, t = 0, swings = 0, lastSign = 1;
    const pic = svg(340, 300, "Pendulum"); const out = readout();
    const pivot = [170, 20];
    s("rect", { x: 110, y: 8, width: 120, height: 12, fill: GREY }, pic);
    const str = s("line", { stroke: INK, "stroke-width": 2 }, pic), bob = s("circle", { fill: BLUE, stroke: INK, "stroke-width": 2 }, pic);
    const T = () => 2 * Math.PI * Math.sqrt(L / g);
    const upd = () => { out.set([["Time for one swing (period) T", `${fmt(T())} s`], ["Time for 10 swings", `${fmt(10 * T())} s`], ["Frequency", `${fmt(1 / T())} Hz`], ["Swings counted", swings]]); };
    const reset = () => { t = 0; swings = 0; upd(); };
    box.append(row(pic, controls(slider("Length", 0.1, 2, 0.05, L, v => { L = v; reset(); host.say("A longer string gives a longer period."); }, v => `${v} m`),
      slider("Mass of the bob", 0.05, 1, 0.05, m, v => { m = v; reset(); host.mood("think", 1500).say("Notice: the period did not change. Mass does not affect a pendulum's period."); }, v => `${v} kg`),
      slider("Starting angle", 2, 20, 1, amp, v => { amp = v; reset(); }, v => `${v}°`),
      select("Planet", [["9.81", "Earth (g = 9.81 N/kg)"], ["1.62", "Moon (g = 1.62 N/kg)"], ["3.71", "Mars (g = 3.71 N/kg)"], ["24.8", "Jupiter (g = 24.8 N/kg)"]], g, v => { g = +v; reset(); host.say(g < 9 ? "Weaker gravity: the pendulum swings more slowly." : "Stronger gravity: faster swings."); }), out)),
      rule("For small swings, the period is T = 2π√(L / g). It depends only on the length L and gravity g, not on the mass.", "To measure T in the lab, time 10 swings and divide by 10. This reduces the error from your reaction time."));
    upd();
    return loop((dt) => {
      t += dt; const th = amp * Math.PI / 180 * Math.cos(2 * Math.PI * t / T());
      const len = 40 + L * 120, x = pivot[0] + len * Math.sin(th), y = pivot[1] + len * Math.cos(th);
      str.setAttribute("x1", pivot[0]); str.setAttribute("y1", pivot[1]); str.setAttribute("x2", x); str.setAttribute("y2", y);
      bob.setAttribute("cx", x); bob.setAttribute("cy", y); bob.setAttribute("r", 8 + m * 10);
      const sign = Math.sign(Math.cos(2 * Math.PI * t / T())); if (sign > 0 && lastSign < 0) { swings++; upd(); } lastSign = sign;
    });
  } };

// ------------------------------------------------------------ Waves
PHYS.waves = { title: "Wave machine", blurb: "Change frequency and wavelength; see v = fλ. Switch between transverse and longitudinal.",
  subjects: ["physics", "integrated-science"], topics: ["PHY08", "PHY10"],
  render(box, { host }) {
    let f = 1, lam = 2, A = 1, kind = "transverse", t = 0;
    const W = 560, pic = svg(W, 220, "Wave"); const out = readout();
    const N = 40, dots = Array.from({ length: N }, (_, i) => s("circle", { r: 5, fill: i === 10 ? RED : BLUE }, pic));
    const lamMark = s("g", {}, pic);
    const scale = 80; // px per metre (screen shows 6.5 m)
    const upd = () => {
      out.set([["Wave speed v = f × λ", `${fmt(f)} × ${fmt(lam)} = ${fmt(f * lam)} m/s`], ["Period T = 1/f", `${fmt(1 / f)} s`]]);
      lamMark.replaceChildren(); const x0 = 20; arrow(lamMark, x0, 200, x0 + lam * scale, 200, RED, 2); arrow(lamMark, x0 + lam * scale, 200, x0, 200, RED, 2); s("text", { x: x0 + lam * scale / 2, y: 192, "text-anchor": "middle", class: "sim-lbl", text: `λ = ${lam} m` }, lamMark);
    };
    box.append(h("div", { class: "sim-wide" }, pic), controls(
      slider("Frequency", 0.2, 3, 0.1, f, v => { f = v; upd(); host.say("Higher frequency: more waves pass each second."); }, v => `${v} Hz`),
      slider("Wavelength", 0.5, 4, 0.1, lam, v => { lam = v; upd(); }, v => `${v} m`),
      slider("Amplitude", 0.2, 1.5, 0.1, A, v => { A = v; host.say("A bigger amplitude carries more energy. For sound it is louder; for light, brighter."); }, v => `${v}`),
      select("Type of wave", [["transverse", "Transverse (like light, water waves)"], ["longitudinal", "Longitudinal (like sound)"]], kind, v => { kind = v; host.say(v === "transverse" ? "The particles move up and down, at right angles to the direction the wave travels." : "The particles move back and forth along the direction the wave travels, making compressions and rarefactions."); }), out),
      rule("Wave equation: v = f λ (speed = frequency × wavelength). Frequency f = 1 / period T.", "The red particle only vibrates about one place: a wave carries energy, not the material."));
    upd();
    return loop((dt) => {
      t += dt;
      dots.forEach((d, i) => { const x0 = 20 + i * (W - 40) / (N - 1), xm = (x0 - 20) / scale, ph = 2 * Math.PI * (xm / lam - f * t);
        if (kind === "transverse") { d.setAttribute("cx", x0); d.setAttribute("cy", 100 - A * 45 * Math.sin(ph)); }
        else { d.setAttribute("cx", x0 + A * 9 * Math.sin(ph)); d.setAttribute("cy", 100); } });
    });
  } };

// ------------------------------------------------------------ Lenses
PHYS.lens = { title: "Converging lens: image finder", blurb: "Move the object and see where the image forms and what it is like.",
  subjects: ["physics"], topics: ["PHY10"],
  render(box, { host }) {
    let f = 10, u = 25, ho = 4;
    const W = 560, H = 260, pic = svg(W, H, "Ray diagram"); const out = readout();
    const cx = 280, cy = 140, k = 7; // px per cm
    const draw = () => {
      pic.replaceChildren();
      s("line", { x1: 0, y1: cy, x2: W, y2: cy, stroke: GREY }, pic);
      s("path", { d: `M${cx} ${cy - 110} Q${cx + 16} ${cy} ${cx} ${cy + 110} Q${cx - 16} ${cy} ${cx} ${cy - 110}`, fill: "#dbeafe", stroke: BLUE, "stroke-width": 2 }, pic);
      for (const sx of [-1, 1]) { s("circle", { cx: cx + sx * f * k, cy, r: 4, fill: INK }, pic); s("text", { x: cx + sx * f * k, y: cy + 18, "text-anchor": "middle", class: "sim-tick", text: "F" }, pic); s("text", { x: cx + sx * 2 * f * k, y: cy + 18, "text-anchor": "middle", class: "sim-tick", text: "2F" }, pic); }
      const ox = cx - u * k; arrow(pic, ox, cy, ox, cy - ho * k, INK, 4);
      const inv = 1 / f - 1 / u; let rows;
      if (Math.abs(u - f) < 0.05) {
        rows = [["Image", "none — the rays come out parallel (image at infinity)"]];
        s("line", { x1: ox, y1: cy - ho * k, x2: cx, y2: cy - ho * k, stroke: RED, "stroke-width": 2 }, pic); s("line", { x1: cx, y1: cy - ho * k, x2: W, y2: cy - ho * k + (W - cx) * ho / f, stroke: RED, "stroke-width": 2 }, pic);
        host.mood("think", 1500).say("With the object exactly at F, no image forms. This is how a lens makes a parallel beam.");
      } else {
        const v = 1 / inv, m = v / u, hi = -m * ho, ix = cx + v * k, real = v > 0;
        // ray 1: parallel then through F ; ray 2: through centre
        const ty = cy - ho * k;
        s("line", { x1: ox, y1: ty, x2: cx, y2: ty, stroke: RED, "stroke-width": 2 }, pic);
        const slope1 = (ho * k) / (f * k); s("line", { x1: cx, y1: ty, x2: W, y2: ty + slope1 * (W - cx), stroke: RED, "stroke-width": 2 }, pic);
        const slope2 = (ho * k) / (u * k); s("line", { x1: ox, y1: ty, x2: W, y2: ty + slope2 * (W - ox), stroke: ORANGE, "stroke-width": 2 }, pic);
        if (!real) { s("line", { x1: cx, y1: ty, x2: ix, y2: cy - hi * k, stroke: RED, "stroke-width": 1.5, "stroke-dasharray": "5 4" }, pic); s("line", { x1: ox, y1: ty, x2: ix, y2: cy - hi * k, stroke: ORANGE, "stroke-width": 1.5, "stroke-dasharray": "5 4" }, pic); }
        if (ix > -50 && ix < W + 50) arrow(pic, ix, cy, ix, cy - clamp(hi, -18, 18) * k, real ? GREEN : PURPLE, 4, real ? null : "6 4");
        const desc = [real ? "real" : "virtual", hi < 0 ? "inverted" : "upright", Math.abs(m) > 1.01 ? "magnified" : Math.abs(m) < 0.99 ? "diminished" : "same size"].join(", ");
        rows = [["Image distance v", `${fmt(Math.abs(v))} cm ${real ? "(on the other side of the lens)" : "(same side as the object)"}`], ["Magnification m = v/u", fmt(Math.abs(m))], ["Image height", `${fmt(Math.abs(hi))} cm`], ["The image is", desc]];
        const use = !real ? "a magnifying glass" : u > 2 * f + 0.1 ? "a camera or the eye" : Math.abs(u - 2 * f) <= 0.1 ? "an inverting lens (same size)" : "a projector";
        rows.push(["Used in", use]); host.say(`The image is ${desc}. That's how ${use} works.`);
      }
      out.set([["Object distance u", `${u} cm`], ["Focal length f", `${f} cm`], ...rows]);
    };
    box.append(h("div", { class: "sim-wide" }, pic), controls(slider("Object distance u", 3, 38, 0.5, u, v => { u = v; draw(); }, v => `${v} cm`), slider("Focal length f", 5, 15, 0.5, f, v => { f = v; draw(); }, v => `${v} cm`), slider("Object height", 1, 8, 0.5, ho, v => { ho = v; draw(); }, v => `${v} cm`), out),
      rule("Lens formula: 1/f = 1/u + 1/v (real-is-positive). Magnification m = image height / object height = v / u.", "Ray rules: a ray parallel to the axis passes through F after the lens; a ray through the centre of the lens goes straight on.", "Beyond 2F: diminished (camera). Between F and 2F: magnified (projector). Inside F: virtual and upright (magnifying glass)."));
    draw();
  } };

// ------------------------------------------------------------ Motion
PHYS.motion = { title: "Motion: speed–time graph", blurb: "Set a starting speed and acceleration. The area under the graph is the distance.",
  subjects: ["physics", "integrated-science"], topics: ["PHY01", "PHY03", "INT13"],
  render(box, { host }) {
    let u = 5, a = 1.5, T = 8, t = 0, running = false;
    const gr = graph({ w: 380, h: 230, x0: 0, x1: 10, y0: 0, y1: 30, xl: "time / s", yl: "speed / (m/s)" });
    const road = svg(560, 70, "Car on a road"); s("rect", { x: 0, y: 40, width: 560, height: 24, fill: "#475569" }, road);
    for (let x = 10; x < 560; x += 40) s("rect", { x, y: 50, width: 20, height: 3, fill: "#fff" }, road);
    const car = s("g", {}, road); s("rect", { x: -26, y: 18, width: 52, height: 18, rx: 6, fill: RED, stroke: INK, "stroke-width": 2 }, car); s("rect", { x: -14, y: 8, width: 28, height: 14, rx: 4, fill: "#bfdbfe", stroke: INK, "stroke-width": 2 }, car); s("circle", { cx: -14, cy: 38, r: 6, fill: INK }, car); s("circle", { cx: 14, cy: 38, r: 6, fill: INK }, car);
    const out = readout();
    const vAt = (tt) => Math.max(0, u + a * tt), tStop = a < 0 ? -u / a : Infinity;
    const sAt = (tt) => { const te = Math.min(tt, tStop); return u * te + 0.5 * a * te * te; };
    const draw = () => {
      gr.clear(); gr.area(vAt, 0, t); gr.plot(vAt); gr.dot(t, vAt(t)); gr.vline(t);
      const dist = sAt(t); car.setAttribute("transform", `translate(${30 + (dist % 500)} 0)`);
      out.set([["Time", `${fmt(t)} s`], ["Speed v = u + at", `${fmt(vAt(t))} m/s`], ["Distance s = ut + ½at²", `${fmt(dist)} m`], ["Acceleration (gradient of the graph)", `${a} m/s²`], ...(isFinite(tStop) && t >= tStop ? [["", `The car stopped at t = ${fmt(tStop)} s`]] : [])]);
    };
    const play = button("Play", () => { if (running) { running = false; play.textContent = "Play"; return; } if (t >= T) t = 0; running = true; play.textContent = "Pause"; });
    box.append(h("div", { class: "sim-wide" }, road), row(gr.el, controls(slider("Starting speed u", 0, 20, 1, u, v => { u = v; t = 0; draw(); }, v => `${v} m/s`),
      slider("Acceleration a", -3, 3, 0.5, a, v => { a = v; t = 0; draw(); host.say(v < 0 ? "Negative acceleration means slowing down (deceleration). The graph slopes down." : v === 0 ? "Zero acceleration: constant speed, a flat line on the graph." : "Positive acceleration: speeding up. The steeper the line, the bigger the acceleration."); }, v => `${v} m/s²`),
      slider("Time", 0, 10, 0.1, t, v => { t = v; running = false; play.textContent = "Play"; draw(); }, v => `${v} s`), h("div", { class: "demo-buttons" }, play), out)),
      rule("Equations of motion (constant acceleration): v = u + at and s = ut + ½at².", "On a speed–time graph, the gradient is the acceleration and the area under the line is the distance travelled (the shaded part)."));
    draw();
    return loop((dt) => { if (!running) return; t = Math.min(10, t + dt); draw(); if (t >= 10) { running = false; play.textContent = "Play"; host.mood("cheer", 1500); } });
  } };

// ------------------------------------------------------------ Density and floating
PHYS.density = { title: "Will it float? Density", blurb: "Change the mass and volume of a block, and the liquid.",
  subjects: ["physics", "integrated-science"], topics: ["PHY05", "INT01"],
  render(box, { host }) {
    let m = 150, V = 200, rhoL = 1.0;
    const pic = svg(300, 260, "Tank"); const out = readout();
    const LIQ = [["1.00", "Fresh water (1.00 g/cm³)"], ["1.03", "Sea water (1.03 g/cm³)"], ["0.92", "Cooking oil (0.92 g/cm³)"], ["0.79", "Ethanol (0.79 g/cm³)"], ["13.6", "Mercury (13.6 g/cm³)"]];
    const draw = () => {
      pic.replaceChildren(); const rho = m / V, surf = 90, bottom = 240;
      s("rect", { x: 40, y: surf, width: 220, height: bottom - surf, fill: rhoL > 5 ? "#cbd5e1" : rhoL < 0.95 ? "#fde68a" : "#bfdbfe", opacity: .8 }, pic);
      s("path", { d: `M40 30 V${bottom} H260 V30`, fill: "none", stroke: INK, "stroke-width": 3 }, pic);
      const side = clamp(Math.cbrt(V) * 9, 30, 90); let top;
      const floats = rho < rhoL, frac = floats ? rho / rhoL : 1;
      top = floats ? surf - side * (1 - frac) : bottom - side;
      s("rect", { x: 150 - side / 2, y: top, width: side, height: side, fill: rho > 2 ? "#78716c" : "#d97706", stroke: INK, "stroke-width": 2.5, rx: 3 }, pic);
      s("text", { x: 150, y: 20, "text-anchor": "middle", class: "sim-lbl", text: floats ? `Floats — ${fmt(frac * 100)}% under the surface` : Math.abs(rho - rhoL) < 0.005 ? "Just floats (same density)" : "Sinks" }, pic);
      if (floats) { arrow(pic, 150, top + side + 30, 150, top + side + 2, GREEN, 3); s("text", { x: 158, y: top + side + 26, class: "sim-tick", text: "upthrust" }, pic); }
      arrow(pic, 150 - side / 2 - 14, top + side / 2 - 20, 150 - side / 2 - 14, top + side / 2 + 20, RED, 3); s("text", { x: 46, y: top + side / 2 + 4, class: "sim-tick", text: "weight" }, pic);
      out.set([["Density of block ρ = m / V", `${m} ÷ ${V} = ${fmt(rho)} g/cm³`], ["Density of liquid", `${rhoL} g/cm³`], ["Weight of block", `${fmt(m / 1000 * G)} N`], ["Upthrust", `${fmt(Math.min(V, V * frac) / 1000 * rhoL * G)} N`]]);
      host.say(floats ? "The block is less dense than the liquid, so it floats. Upthrust equals its weight." : "The block is denser than the liquid, so it sinks. The upthrust is less than its weight.");
    };
    box.append(row(pic, controls(slider("Mass of block", 10, 600, 10, m, v => { m = v; draw(); }, v => `${v} g`), slider("Volume of block", 20, 600, 10, V, v => { V = v; draw(); }, v => `${v} cm³`),
      select("Liquid", LIQ, String(rhoL.toFixed(2)), v => { rhoL = +v; draw(); }), out)),
      rule("Density ρ = mass ÷ volume (g/cm³ or kg/m³; 1 g/cm³ = 1000 kg/m³).", "An object floats if its density is less than the liquid's. Archimedes' principle: the upthrust equals the weight of liquid displaced.", "Here g = 10 N/kg, as used in CSEC."));
    draw();
  } };

// ------------------------------------------------------------ Specific heat capacity
PHYS.heat = { title: "Heating things up: Q = mcΔT", blurb: "Heat water, aluminium or copper with an electric heater and watch the temperature.",
  subjects: ["physics", "integrated-science"], topics: ["PHY06", "PHY07", "INT10"],
  render(box, { host }) {
    const MAT = { water: ["Water", 4200], aluminium: ["Aluminium", 900], iron: ["Iron", 450], copper: ["Copper", 390] };
    let mat = "water", m = 1, P = 1000, t = 0, running = false;
    const pic = svg(200, 260, "Thermometer"); const gr = graph({ w: 340, h: 230, x0: 0, x1: 300, y0: 20, y1: 120, xl: "time / s", yl: "temperature / °C" }); const out = readout();
    const temp = (tt) => { const c = MAT[mat][1]; const T = 25 + P * tt / (m * c); return mat === "water" ? Math.min(100, T) : T; };
    const draw = () => {
      pic.replaceChildren(); const T = temp(t);
      s("rect", { x: 90, y: 20, width: 20, height: 200, rx: 10, fill: "#fff", stroke: INK, "stroke-width": 2 }, pic); s("circle", { cx: 100, cy: 228, r: 18, fill: RED, stroke: INK, "stroke-width": 2 }, pic);
      const hgt = clamp((T - 0) / 120, 0, 1) * 190; s("rect", { x: 95, y: 220 - hgt, width: 10, height: hgt + 8, fill: RED }, pic);
      for (let v = 0; v <= 120; v += 20) { const y = 220 - v / 120 * 190; s("line", { x1: 110, x2: 118, y1: y, y2: y, stroke: INK }, pic); s("text", { x: 122, y: y + 4, class: "sim-tick", text: `${v}` }, pic); }
      s("text", { x: 100, y: 14, "text-anchor": "middle", class: "sim-lbl", text: `${fmt(T)} °C` }, pic);
      gr.clear(); gr.plot(temp); gr.dot(t, T);
      const Q = P * t; out.set([["Energy supplied Q = P × t", `${fmt(Q)} J`], ["Temperature rise ΔT = Q ÷ (m c)", `${fmt(T - 25)} °C`], ["Specific heat capacity c", `${MAT[mat][1]} J/(kg °C)`], ...(mat === "water" && temp(t) >= 100 ? [["", "The water is boiling: the extra energy is latent heat, so the temperature stays at 100 °C."]] : [])]);
    };
    const play = button("Switch heater on", () => { running = !running; play.textContent = running ? "Switch heater off" : "Switch heater on"; if (running && t >= 300) t = 0; });
    box.append(row(pic, gr.el), controls(select("Material", Object.entries(MAT).map(([k, v]) => [k, `${v[0]} (c = ${v[1]} J/kg °C)`]), mat, v => { mat = v; t = 0; draw(); host.say(v === "water" ? "Water has a very high specific heat capacity, so it heats up slowly. That's why the sea stays warm at night." : "Metals have low specific heat capacities, so they heat up quickly."); }),
      slider("Mass", 0.2, 3, 0.1, m, v => { m = v; t = 0; draw(); }, v => `${v} kg`), slider("Heater power", 200, 3000, 100, P, v => { P = v; t = 0; draw(); }, v => `${v} W`), h("div", { class: "demo-buttons" }, play, button("Reset", () => { t = 0; running = false; play.textContent = "Switch heater on"; draw(); }, "btn small ghost")), out),
      rule("Energy Q = m c ΔT, where m is mass (kg), c is specific heat capacity and ΔT the temperature change.", "An electric heater supplies Q = P × t joules (power in watts × time in seconds). This model starts at 25 °C and ignores heat lost to the surroundings."));
    draw();
    return loop((dt) => { if (!running) return; t = Math.min(300, t + dt * 20); draw(); if (t >= 300) { running = false; play.textContent = "Switch heater on"; } });
  } };

// ------------------------------------------------------------ Hooke's law
PHYS.hooke = { title: "Stretching a spring: Hooke's law", blurb: "Hang masses on a spring and plot force against extension.",
  subjects: ["physics"], topics: ["PHY02"],
  render(box, { host }) {
    let k = 20, m = 0.2; const LIMIT = 0.3; // m
    const pic = svg(200, 300, "Spring"); const gr = graph({ w: 340, h: 240, x0: 0, x1: 50, y0: 0, y1: 12, xl: "extension / cm", yl: "force / N" }); const out = readout();
    const draw = () => {
      const F = m * G; let e = F / k; const past = e > LIMIT; if (past) e = LIMIT + (e - LIMIT) * 1.8;
      pic.replaceChildren(); s("rect", { x: 40, y: 10, width: 120, height: 10, fill: GREY }, pic);
      const top = 20, len = 60 + e * 300, n = 12; let d = `M100 ${top}`; for (let i = 1; i <= n; i++) d += ` L${100 + (i % 2 ? 14 : -14)} ${top + len * (i - .5) / n}`; d += ` L100 ${top + len}`;
      s("path", { d, fill: "none", stroke: past ? RED : INK, "stroke-width": 2.5 }, pic);
      s("rect", { x: 78, y: top + len, width: 44, height: 18 + m * 30, fill: "#64748b", stroke: INK, "stroke-width": 2, rx: 3 }, pic); s("text", { x: 100, y: top + len + 14, "text-anchor": "middle", fill: "#fff", class: "sim-tick", text: `${m} kg` }, pic);
      gr.clear(); gr.plot((x) => x / 100 <= LIMIT ? k * x / 100 : k * LIMIT + (x / 100 - LIMIT) * k / 1.8, { stroke: GREY, "stroke-dasharray": "5 4" }); gr.dot(e * 100, F);
      out.set([["Force (weight) F = mg", `${fmt(F)} N`], ["Extension e", `${fmt(e * 100)} cm`], ["Spring constant k = F / e", `${k} N/m`], ["", past ? "Past the elastic limit! The spring will not go back to its original length." : "Within the elastic limit: the spring returns to its length when the mass is removed."]]);
      host.mood(past ? "sad" : "happy").say(past ? "Oh no, we stretched it too far. The graph is no longer a straight line." : "Double the force, double the extension. That's Hooke's law.");
    };
    box.append(row(pic, gr.el), controls(slider("Mass hung on the spring", 0, 1.2, 0.05, m, v => { m = v; draw(); }, v => `${v} kg`), slider("Spring constant k", 10, 60, 5, k, v => { k = v; draw(); }, v => `${v} N/m`), out),
      rule("Hooke's law: F = k e. The extension is proportional to the force, up to the limit of proportionality.", "Beyond the elastic limit the spring is permanently stretched. Here g = 10 N/kg, and this spring's limit is an extension of 30 cm."));
    draw();
  } };

// ------------------------------------------------------------ Half-life
PHYS.halflife = { title: "Radioactive decay and half-life", blurb: "Watch 400 nuclei decay at random and see the half-life pattern.",
  subjects: ["physics"], topics: ["PHY17"],
  render(box, { host }) {
    let T = 4, t = 0, running = false; const N0 = 400; let nuc = [];
    const pic = svg(300, 300, "Nuclei"); const gr = graph({ w: 340, h: 240, x0: 0, x1: 20, y0: 0, y1: 400, xl: "time / minutes", yl: "undecayed nuclei" }); const out = readout();
    const hist = [];
    const reset = () => { pic.replaceChildren(); nuc = Array.from({ length: N0 }, (_, i) => ({ alive: true, el: s("circle", { cx: 12 + (i % 20) * 14, cy: 12 + Math.floor(i / 20) * 14, r: 5.5, fill: GREEN }, pic) })); t = 0; hist.length = 0; hist.push([0, N0]); draw(); };
    const left = () => nuc.filter(n => n.alive).length;
    const draw = () => { gr.clear(); gr.plot((x) => N0 / 2 ** (x / T), { stroke: GREY, "stroke-dasharray": "5 4" }); gr.plot(hist, { stroke: RED }); for (let k = 1; k * T <= 20; k++) gr.vline(k * T); out.set([["Time", `${fmt(t)} min`], ["Undecayed", `${left()} of ${N0}`], ["Expected N₀ ÷ 2^(t/T)", fmt(N0 / 2 ** (t / T))], ["Half-lives passed", fmt(t / T)]]); };
    const play = button("Start the clock", () => { running = !running; play.textContent = running ? "Pause" : "Start the clock"; if (running && t >= 20) reset(); });
    box.append(row(pic, gr.el), controls(slider("Half-life T", 1, 10, 0.5, T, v => { T = v; reset(); }, v => `${v} min`), h("div", { class: "demo-buttons" }, play, button("Reset", () => { running = false; play.textContent = "Start the clock"; reset(); }, "btn small ghost")), out),
      rule("Half-life: the time for half of the radioactive nuclei in a sample to decay. After n half-lives, N = N₀ ÷ 2ⁿ.", "Decay is random: you cannot say when one nucleus will decay, but a large number follows the curve. Run it twice and the red line is a little different each time."));
    reset();
    return loop((dt) => { if (!running) return; const step = dt * 2; t += step; const p = 1 - 2 ** (-step / T); for (const n of nuc) if (n.alive && Math.random() < p) { n.alive = false; n.el.setAttribute("fill", "#e2e8f0"); } hist.push([t, left()]); draw(); if (t >= 20) { running = false; play.textContent = "Start the clock"; host.mood("wow", 1500).say(`After 20 minutes, ${left()} nuclei are left. The curve halves every ${T} minutes.`); } });
  } };

// ------------------------------------------------------------ Refraction and total internal reflection
PHYS.refraction = { title: "Refraction and total internal reflection", blurb: "Shine a ray between air, water and glass. Find the critical angle.",
  subjects: ["physics", "integrated-science"], topics: ["PHY09"],
  render(box, { host }) {
    let i = 40, n1 = 1.5, n2 = 1.0;
    const W = 420, H = 300, pic = svg(W, H, "Ray"); const out = readout(); const cx = W / 2, cy = H / 2, R = 130;
    const name = (n) => ({ 1: "air", 1.33: "water", 1.5: "glass" })[n];
    const draw = () => {
      pic.replaceChildren(); const col = (n) => n === 1 ? "#f8fafc" : n === 1.33 ? "#dbeafe" : "#e0f2fe";
      s("rect", { x: 0, y: 0, width: W, height: cy, fill: col(n1) }, pic); s("rect", { x: 0, y: cy, width: W, height: H - cy, fill: col(n2) }, pic);
      s("text", { x: 8, y: 18, class: "sim-lbl", text: `${name(n1)} (n = ${n1})` }, pic); s("text", { x: 8, y: H - 8, class: "sim-lbl", text: `${name(n2)} (n = ${n2})` }, pic);
      s("line", { x1: cx, y1: 10, x2: cx, y2: H - 10, stroke: GREY, "stroke-dasharray": "5 4" }, pic);
      const ir = i * Math.PI / 180; arrow(pic, cx - R * Math.sin(ir), cy - R * Math.cos(ir), cx, cy, ORANGE, 3);
      const sr = n1 * Math.sin(ir) / n2, crit = n1 > n2 ? Math.asin(n2 / n1) * 180 / Math.PI : null;
      let rows = [["Angle of incidence i", `${i}°`]];
      if (sr <= 1) {
        const r = Math.asin(sr); arrow(pic, cx, cy, cx + R * Math.sin(r), cy + R * Math.cos(r), ORANGE, 3);
        s("line", { x1: cx, y1: cy, x2: cx + R * Math.sin(ir), y2: cy - R * Math.cos(ir), stroke: ORANGE, "stroke-width": 1.5, opacity: .35 }, pic);
        rows.push(["Angle of refraction r", `${fmt(r * 180 / Math.PI)}°`]);
        host.mood("happy").say(n2 < n1 ? "Going into a less dense medium, the ray bends away from the normal." : n2 > n1 ? "Going into a denser medium, the ray slows down and bends towards the normal." : "Same medium: no bending.");
      } else {
        arrow(pic, cx, cy, cx + R * Math.sin(ir), cy - R * Math.cos(ir), ORANGE, 3);
        rows.push(["What happens", "Total internal reflection! No ray escapes."]);
        host.mood("wow", 1500).say("Total internal reflection! This is how optical fibres carry light.");
      }
      if (crit !== null) rows.push(["Critical angle c (sin c = n₂ / n₁)", `${fmt(crit)}°`]);
      out.set(rows);
    };
    const MED = [["1", "Air (n = 1.00)"], ["1.33", "Water (n = 1.33)"], ["1.5", "Glass (n = 1.50)"]];
    box.append(row(pic, controls(slider("Angle of incidence", 0, 89, 1, i, v => { i = v; draw(); }, v => `${v}°`), select("Ray starts in", MED, String(n1), v => { n1 = +v; draw(); }), select("Ray goes into", MED, String(n2), v => { n2 = +v; draw(); }), out)),
      rule("Snell's law: n₁ sin i = n₂ sin r. Refractive index n = speed of light in a vacuum ÷ speed in the material.", "Going from a denser to a less dense medium, if i is bigger than the critical angle c, all the light reflects: total internal reflection. sin c = 1/n for glass or water to air."));
    draw();
  } };

// ------------------------------------------------------------ Moments
PHYS.moments = { title: "See-saw: principle of moments", blurb: "Balance the beam by moving the masses.",
  subjects: ["physics", "integrated-science"], topics: ["PHY02", "INT13"],
  render(box, { host }) {
    let m1 = 3, d1 = 1.2, m2 = 2, d2 = 1.5;
    const W = 520, pic = svg(W, 220, "See-saw"); const out = readout();
    const draw = () => {
      pic.replaceChildren(); const M1 = m1 * G * d1, M2 = m2 * G * d2; const ang = clamp((M2 - M1) / 40, -0.22, 0.22);
      s("path", { d: `M${W / 2 - 24} 200 L${W / 2} 140 L${W / 2 + 24} 200 Z`, fill: GREY, stroke: INK, "stroke-width": 2 }, pic);
      const beam = s("g", { transform: `rotate(${ang * 180 / Math.PI} ${W / 2} 140)` }, pic);
      s("rect", { x: W / 2 - 230, y: 132, width: 460, height: 10, fill: "#a16207", stroke: INK, "stroke-width": 2, rx: 3 }, beam);
      for (let m = -2; m <= 2; m += 0.5) s("line", { x1: W / 2 + m * 100, x2: W / 2 + m * 100, y1: 142, y2: 150, stroke: INK }, beam);
      const block = (x, mass, c) => { const sz = 16 + mass * 5; s("rect", { x: x - sz / 2, y: 132 - sz, width: sz, height: sz, fill: c, stroke: INK, "stroke-width": 2, rx: 3 }, beam); s("text", { x, y: 126 - sz, "text-anchor": "middle", class: "sim-tick", text: `${mass} kg` }, beam); };
      block(W / 2 - d1 * 100, m1, BLUE); block(W / 2 + d2 * 100, m2, RED);
      const bal = Math.abs(M1 - M2) < 0.01;
      out.set([["Anticlockwise moment (left)", `${m1 * G} N × ${d1} m = ${fmt(M1)} N m`], ["Clockwise moment (right)", `${m2 * G} N × ${d2} m = ${fmt(M2)} N m`], ["", bal ? "Balanced! Clockwise moments = anticlockwise moments." : M1 > M2 ? "The left side goes down." : "The right side goes down."]]);
      host.mood(bal ? "cheer" : "think").say(bal ? "Balanced! You've used the principle of moments." : "Can you balance it? Try moving a mass further from the pivot.");
    };
    box.append(h("div", { class: "sim-wide" }, pic), controls(slider("Left mass", 1, 6, 0.5, m1, v => { m1 = v; draw(); }, v => `${v} kg`), slider("Left distance from pivot", 0.5, 2, 0.1, d1, v => { d1 = v; draw(); }, v => `${v} m`), slider("Right mass", 1, 6, 0.5, m2, v => { m2 = v; draw(); }, v => `${v} kg`), slider("Right distance from pivot", 0.5, 2, 0.1, d2, v => { d2 = v; draw(); }, v => `${v} m`), out),
      rule("Moment of a force = force × perpendicular distance from the pivot (N m).", "Principle of moments: for a balanced object, the sum of clockwise moments equals the sum of anticlockwise moments. g = 10 N/kg here."));
    draw();
  } };

// ------------------------------------------------------------ Electricity bill
PHYS.energycost = { title: "Electricity bill calculator", blurb: "Add appliances and hours of use. Work out kWh and the cost.",
  subjects: ["physics", "integrated-science", "environmental-science"], topics: ["PHY13", "INT12", "ENV07"],
  render(box, { host }) {
    const APP = [["Fridge", 150, 24], ["Electric kettle", 2000, 0.3], ["TV", 100, 5], ["LED bulb (×6)", 60, 6], ["Fan", 60, 8], ["Air conditioner", 1200, 0], ["Washing machine", 500, 0.5], ["Clothes iron", 1000, 0.2], ["Phone charger", 10, 3], ["Water heater", 3000, 0]];
    let price = 60; const rows = APP.map(([n, p, hrs]) => ({ n, p, hrs })); const out = readout();
    const tb = h("tbody"); const table = h("table", { class: "table sim-table" }, h("thead", {}, h("tr", {}, h("th", {}, "Appliance"), h("th", {}, "Power (W)"), h("th", {}, "Hours a day"), h("th", {}, "kWh a day"))), tb);
    const draw = () => {
      tb.replaceChildren(...rows.map(r => { const cell = h("td", {}, fmt(r.p * r.hrs / 1000)); const mk = (key, st) => h("input", { type: "number", min: 0, step: st, value: r[key], oninput: (e) => { r[key] = +e.target.value || 0; cell.textContent = fmt(r.p * r.hrs / 1000); total(); } }); return h("tr", {}, h("td", {}, r.n), h("td", {}, mk("p", 10)), h("td", {}, mk("hrs", 0.1)), cell); }));
      total();
    };
    const total = () => { const day = rows.reduce((a, r) => a + r.p * r.hrs / 1000, 0); const top = [...rows].sort((a, b) => b.p * b.hrs - a.p * a.hrs)[0];
      out.set([["Energy used per day", `${fmt(day)} kWh`], ["Per 30-day month", `${fmt(day * 30)} kWh`], ["Cost per month (energy only)", money(day * 30 * price)], ["Biggest user", top.n]]);
      host.say(`The ${top.n.toLowerCase()} uses the most energy. Appliances that heat or cool use the most power.`); };
    const priceIn = h("input", { type: "number", min: 0, step: 1, value: price, oninput: (e) => { price = +e.target.value || 0; total(); } });
    box.append(h("div", { class: "sim-scroll" }, table), controls(h("label", { class: "sim-num" }, h("span", {}, "Price per kWh (type the price from your bill)"), priceIn), out),
      rule("Energy (kWh) = power (kW) × time (hours). 1 kWh = 3.6 million joules, the energy a 1000 W appliance uses in 1 hour.", "Cost = number of kWh × price per kWh. A real bill also adds fixed charges and fuel charges, so it will be higher."));
    draw();
  } };

// ------------------------------------------------------------ Transformer
PHYS.transformer = { title: "Transformer", blurb: "Change the turns on each coil and step the voltage up or down.",
  subjects: ["physics"], topics: ["PHY16"],
  render(box, { host }) {
    let Vp = 240, Np = 500, Ns = 25, Is = 2;
    const pic = svg(420, 220, "Transformer"); const out = readout();
    const draw = () => {
      pic.replaceChildren(); const Vs = Vp * Ns / Np, Ip = Vs * Is / Vp;
      s("rect", { x: 140, y: 30, width: 140, height: 160, fill: "none", stroke: "#64748b", "stroke-width": 18 }, pic);
      const coil = (x, n, c) => { const k = clamp(Math.round(n / 50), 2, 20); for (let i = 0; i < k; i++) s("ellipse", { cx: x, cy: 50 + i * 120 / k, rx: 18, ry: 5, fill: "none", stroke: c, "stroke-width": 3 }, pic); };
      coil(140, Np, RED); coil(280, Ns, BLUE);
      s("text", { x: 60, y: 110, "text-anchor": "middle", class: "sim-lbl", text: `${Vp} V AC` }, pic); s("text", { x: 60, y: 128, "text-anchor": "middle", class: "sim-tick", text: `${Np} turns` }, pic);
      s("text", { x: 360, y: 110, "text-anchor": "middle", class: "sim-lbl", text: `${fmt(Vs)} V` }, pic); s("text", { x: 360, y: 128, "text-anchor": "middle", class: "sim-tick", text: `${Ns} turns` }, pic);
      out.set([["Secondary voltage Vs = Vp × Ns ÷ Np", `${fmt(Vs)} V`], ["Type", Vs > Vp ? "Step-up transformer" : Vs < Vp ? "Step-down transformer" : "Same voltage (1 : 1)"], ["Primary current (100% efficient: Vp Ip = Vs Is)", `${fmt(Ip)} A`], ["Power", `${fmt(Vs * Is)} W`]]);
      host.say(Vs > Vp ? "More turns on the secondary: the voltage goes up and the current goes down. Power stations do this to cut energy losses in cables." : "Fewer turns on the secondary: the voltage goes down. Phone chargers do this.");
    };
    box.append(row(pic, controls(slider("Primary voltage Vp", 12, 240, 12, Vp, v => { Vp = v; draw(); }, v => `${v} V`), slider("Primary turns Np", 50, 1000, 25, Np, v => { Np = v; draw(); }), slider("Secondary turns Ns", 10, 2000, 5, Ns, v => { Ns = v; draw(); }), slider("Secondary current Is", 0.1, 5, 0.1, Is, v => { Is = v; draw(); }, v => `${v} A`), out)),
      rule("Vs / Vp = Ns / Np. For an ideal (100% efficient) transformer, Vp × Ip = Vs × Is.", "A transformer only works with alternating current (AC): the changing magnetic field in the iron core induces a voltage in the secondary coil."));
    draw();
  } };

// ------------------------------------------------------------ Logic gates
PHYS.logic = { title: "Logic gates", blurb: "Switch the inputs and see the output and the truth table.",
  subjects: ["physics"], topics: ["PHY14"],
  render(box, { host }) {
    const GATES = { AND: (a, b) => a && b, OR: (a, b) => a || b, NOT: (a) => !a, NAND: (a, b) => !(a && b), NOR: (a, b) => !(a || b) };
    let gate = "AND", A = false, B = false; const pic = svg(360, 180, "Gate"); const out = h("div");
    const draw = () => {
      pic.replaceChildren(); const one = gate === "NOT", Q = GATES[gate](A, B);
      const inp = (y, v, l) => { s("line", { x1: 40, y1: y, x2: 130, y2: y, stroke: v ? GREEN : GREY, "stroke-width": 4 }, pic); s("text", { x: 20, y: y + 5, class: "sim-lbl", text: `${l} = ${v ? 1 : 0}` }, pic); };
      if (one) inp(90, A, "A"); else { inp(60, A, "A"); inp(120, B, "B"); }
      const body = { AND: "M130 40 H180 A50 50 0 0 1 180 140 H130 Z", NAND: "M130 40 H180 A50 50 0 0 1 180 140 H130 Z", OR: "M125 40 Q200 40 240 90 Q200 140 125 140 Q155 90 125 40 Z", NOR: "M125 40 Q200 40 240 90 Q200 140 125 140 Q155 90 125 40 Z", NOT: "M130 50 L220 90 L130 130 Z" }[gate];
      s("path", { d: body, fill: "#fff", stroke: INK, "stroke-width": 3 }, pic);
      const bubble = gate === "NAND" || gate === "NOR" || gate === "NOT"; const x0 = gate === "AND" ? 230 : gate === "NAND" ? 230 : gate === "NOT" ? 220 : 240;
      if (bubble) s("circle", { cx: x0 + 7, cy: 90, r: 7, fill: "#fff", stroke: INK, "stroke-width": 3 }, pic);
      s("line", { x1: x0 + (bubble ? 14 : 0), y1: 90, x2: 300, y2: 90, stroke: Q ? GREEN : GREY, "stroke-width": 4 }, pic);
      s("circle", { cx: 318, cy: 90, r: 16, fill: Q ? "#fde047" : "#e5e7eb", stroke: INK, "stroke-width": 2 }, pic); s("text", { x: 318, y: 130, "text-anchor": "middle", class: "sim-lbl", text: `Q = ${Q ? 1 : 0}` }, pic);
      const combos = one ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
      out.replaceChildren(h("table", { class: "table sim-table" }, h("thead", {}, h("tr", {}, h("th", {}, "A"), one ? null : h("th", {}, "B"), h("th", {}, "Q"))), h("tbody", {}, combos.map(c => h("tr", { class: (c[0] === +A && (one || c[1] === +B)) ? "sim-hl" : "" }, h("td", {}, c[0]), one ? null : h("td", {}, c[1]), h("td", {}, +GATES[gate](!!c[0], !!c[1])))))));
      host.say({ AND: "AND: the output is 1 only when both inputs are 1.", OR: "OR: the output is 1 when either input is 1.", NOT: "NOT: the output is the opposite of the input.", NAND: "NAND: NOT AND. The output is 0 only when both inputs are 1.", NOR: "NOR: NOT OR. The output is 1 only when both inputs are 0." }[gate]);
    };
    box.append(row(pic, controls(select("Gate", Object.keys(GATES).map(g => [g, g]), gate, v => { gate = v; draw(); }), toggle("Input A on", A, v => { A = v; draw(); }), toggle("Input B on", B, v => { B = v; draw(); }), out)),
      rule("Logic gates work with two states: 1 (high, on) and 0 (low, off). A truth table lists the output for every combination of inputs."));
    draw();
  } };
