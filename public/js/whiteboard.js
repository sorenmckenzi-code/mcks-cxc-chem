// Whiteboard animator: plays a short lesson as hand-drawn writing and pictures on a whiteboard,
// read aloud by the browser's own voice. Runs entirely in the browser — free and unlimited to play.
// Script: { title, scenes: [{ say, draw: [{t:"title"|"text"|"equation"|"list"|"icon"|"arrow", v}] }] }
const NS = "http://www.w3.org/2000/svg";
const W = 960, H = 540;
const INK = ["#1f2a44", "#0d5c63", "#b91c1c", "#1d4ed8", "#7a5c1e"];

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
}
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") e.className = v; else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
let fontReady = null;
function loadFont() {
  if (!fontReady) {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap"; document.head.append(l);
    fontReady = new Promise(r => { l.onload = () => document.fonts?.load("40px 'Patrick Hand'").then(r, r); l.onerror = r; setTimeout(r, 2500); });
  }
  return fontReady;
}
// Free line icons from Iconify (open-source icon sets). Falls back to a labelled box.
const iconCache = new Map();
async function iconSvg(word) {
  const key = String(word || "").toLowerCase().trim().slice(0, 30);
  if (!key) return null;
  if (iconCache.has(key)) return iconCache.get(key);
  const p = (async () => {
    try {
      const r = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(key)}&limit=8&prefix=tabler`).then(r => r.json());
      const name = (r.icons || [])[0];
      if (!name) return null;
      const [prefix, icon] = name.split(":");
      const svg = await fetch(`https://api.iconify.design/${prefix}/${icon}.svg`).then(r => r.text());
      return /^<svg/.test(svg.trim()) ? svg : null;
    } catch (e) { return null; }
  })();
  iconCache.set(key, p);
  return p;
}
const wrap = (text, max) => {
  const words = String(text).split(/\s+/); const lines = []; let line = "";
  for (const w of words) { if ((line + " " + w).trim().length > max && line) { lines.push(line); line = w; } else line = (line + " " + w).trim(); }
  if (line) lines.push(line);
  return lines.slice(0, 4);
};
const sleep = (ms, run) => new Promise(r => { const t0 = performance.now(); const tick = () => { if (!run.alive) return r(); if (run.paused) { requestAnimationFrame(tick); return; } if (performance.now() - t0 >= ms) r(); else requestAnimationFrame(tick); }; tick(); });

/** Animates one element being "written": stroke draws on, then the fill appears. */
async function drawOn(node, ms, run, fill = true) {
  let len = 1200;
  try { len = Math.max(200, (node.getTotalLength ? node.getTotalLength() : 0) || node.getComputedTextLength?.() * 4 || 1200); } catch (e) {}
  node.style.strokeDasharray = len; node.style.strokeDashoffset = len;
  if (fill) node.style.fillOpacity = 0;
  node.getBoundingClientRect();
  node.style.transition = `stroke-dashoffset ${ms}ms ease-in-out, fill-opacity 400ms ease ${Math.round(ms * 0.7)}ms`;
  node.style.strokeDashoffset = 0; if (fill) node.style.fillOpacity = 1;
  await sleep(ms + 150, run);
}

export function createPlayer(container, script, opts = {}) {
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "wb-svg", role: "img", "aria-label": script.title || "Whiteboard animation" });
  const caption = h("div", { class: "wb-caption" });
  const playBtn = h("button", { class: "btn small", type: "button" }, "▶ Play");
  const voiceSel = h("select", { class: "wb-voice", "aria-label": "Voice" });
  const sceneLbl = h("span", { class: "muted small" });
  const wrapEl = h("div", { class: "wb" }, h("div", { class: "wb-board" }, svg), caption,
    h("div", { class: "wb-controls" }, playBtn, h("button", { class: "btn small ghost", type: "button", onclick: () => start(0) }, "↺ Restart"), sceneLbl, voiceSel));
  container.replaceChildren(wrapEl);
  let run = { alive: false, paused: false }, voices = [];
  const speechOK = "speechSynthesis" in window;
  const fillVoices = () => {
    voices = speechOK ? speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)) : [];
    voiceSel.replaceChildren(h("option", { value: "" }, voices.length ? "Voice: default" : "No voice (captions only)"), ...voices.map((v, i) => h("option", { value: i }, v.name.slice(0, 28))));
  };
  if (speechOK) { fillVoices(); speechSynthesis.onvoiceschanged = fillVoices; } else fillVoices();

  const speak = (text) => new Promise(res => {
    if (!speechOK || !text) return res(sleep(Math.min(9000, 1200 + String(text || "").length * 55), run));
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.rate = 0.98;
      const v = voices[Number(voiceSel.value)]; if (voiceSel.value !== "" && v) u.voice = v;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      speechSynthesis.speak(u);
      setTimeout(fin, 3000 + text.length * 90); // safety if the browser never says it finished
    } catch (e) { res(); }
  });

  function board() {
    svg.replaceChildren();
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#fdfdfb" }, svg);
    el("rect", { x: 8, y: 8, width: W - 16, height: H - 16, fill: "none", stroke: "#e5e7eb", "stroke-width": 3, rx: 10 }, svg);
  }
  const textNode = (x, y, str, size, color, anchor = "start") => {
    const t = el("text", { x, y, "font-family": "'Patrick Hand', 'Comic Sans MS', cursive", "font-size": size, fill: color, stroke: color, "stroke-width": 0.8, "text-anchor": anchor, "paint-order": "stroke" }, svg);
    t.textContent = str; return t;
  };

  async function drawScene(sc, i) {
    board();
    sceneLbl.textContent = `Scene ${i + 1} of ${script.scenes.length}`;
    caption.textContent = sc.say || "";
    const items = (sc.draw || []).slice(0, 5);
    const icons = items.filter(it => it.t === "icon").slice(0, 2);
    const words = items.filter(it => it.t !== "icon");
    const narr = speak(sc.say);
    let y = 70; const left = 60, textW = icons.length ? 560 : 840, perChar = icons.length ? 34 : 50;
    let color = 0;
    for (const it of words) {
      if (!run.alive) return;
      if (it.t === "title") { for (const ln of wrap(it.v, icons.length ? 26 : 38)) { await drawOn(textNode(left, y + 30, ln, 54, INK[0]), 900, run); y += 62; } el("path", { d: `M${left} ${y - 12} q ${textW / 2} 10 ${textW} 0`, stroke: INK[1], "stroke-width": 4, fill: "none", "stroke-linecap": "round" }, svg); y += 20; }
      else if (it.t === "text") { for (const ln of wrap(it.v, perChar)) { await drawOn(textNode(left, y + 26, ln, 38, INK[color % INK.length]), 700, run); y += 48; } y += 8; color++; }
      else if (it.t === "equation") { const t = textNode(W / 2 - (icons.length ? 130 : 0), y + 34, String(it.v).slice(0, 48), 44, INK[2], "middle"); await drawOn(t, 1000, run); const b = t.getBBox(); const r = el("rect", { x: b.x - 16, y: b.y - 8, width: b.width + 32, height: b.height + 16, rx: 12, fill: "none", stroke: INK[2], "stroke-width": 3 }, svg); await drawOn(r, 500, run, false); y += 76; }
      else if (it.t === "list") { for (const pt of (Array.isArray(it.v) ? it.v : [it.v]).slice(0, 4)) { const dot = el("circle", { cx: left + 10, cy: y + 16, r: 6, fill: INK[1], stroke: INK[1] }, svg); await drawOn(dot, 200, run); await drawOn(textNode(left + 30, y + 28, wrap(pt, perChar - 3)[0], 36, INK[0]), 600, run); y += 50; } y += 6; }
      else if (it.t === "arrow") { const a = el("path", { d: `M${left + 20} ${y + 20} L ${left + 220} ${y + 20} M ${left + 200} ${y + 6} L ${left + 222} ${y + 20} L ${left + 200} ${y + 34}`, stroke: INK[0], "stroke-width": 5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, svg); await drawOn(a, 500, run, false); y += 50; }
      if (y > H - 40) break;
    }
    for (const [k, it] of icons.entries()) {
      if (!run.alive) return;
      const box = { x: 660, y: 70 + k * 220, s: 200 };
      const svgText = await iconSvg(it.v);
      const g = el("g", { transform: `translate(${box.x} ${box.y}) scale(${box.s / 24})` }, svg);
      if (svgText) {
        const tmp = new DOMParser().parseFromString(svgText, "image/svg+xml").documentElement;
        for (const n of [...tmp.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse")]) {
          const c = document.importNode(n, true); c.setAttribute("fill", "none"); c.setAttribute("stroke", INK[1 + k]); c.setAttribute("stroke-width", "1.4");
          c.setAttribute("stroke-linecap", "round"); c.setAttribute("stroke-linejoin", "round"); g.append(c);
          await drawOn(c, 260, run, false);
        }
      } else {
        const r = el("rect", { x: 1, y: 3, width: 22, height: 16, rx: 2, fill: "none", stroke: INK[1], "stroke-width": 0.6 }, g); await drawOn(r, 400, run, false);
      }
      await drawOn(textNode(box.x + box.s / 2, box.y + box.s + 26, String(it.v).slice(0, 18), 30, INK[0], "middle"), 400, run);
    }
    await narr;
    await sleep(500, run);
  }

  async function start(from = 0) {
    run.alive = false; try { speechSynthesis.cancel(); } catch (e) {}
    await new Promise(r => setTimeout(r, 30));
    run = { alive: true, paused: false };
    const mine = run;
    playBtn.textContent = "❚❚ Pause";
    await loadFont();
    for (let i = from; i < script.scenes.length; i++) { if (!mine.alive) return; await drawScene(script.scenes[i], i); }
    if (mine.alive) { playBtn.textContent = "▶ Play again"; mine.alive = false; caption.textContent = "The end — press Play to watch again."; opts.onEnd && opts.onEnd(); }
  }
  playBtn.addEventListener("click", () => {
    if (!run.alive) return start(0);
    run.paused = !run.paused;
    playBtn.textContent = run.paused ? "▶ Resume" : "❚❚ Pause";
    try { run.paused ? speechSynthesis.pause() : speechSynthesis.resume(); } catch (e) {}
  });
  // first frame: title card
  board(); loadFont().then(() => { if (!run.alive) { textNode(W / 2, H / 2 - 10, script.title || "Whiteboard lesson", 58, INK[0], "middle"); textNode(W / 2, H / 2 + 50, "Press Play", 32, INK[1], "middle"); } });
  return { start, stop: () => { run.alive = false; try { speechSynthesis.cancel(); } catch (e) {} } };
}

/** Accepts the AI's JSON (or a teacher's simple text) and returns a clean script. */
export function cleanScript(x) {
  const ok = new Set(["title", "text", "equation", "list", "icon", "arrow"]);
  const scenes = (Array.isArray(x?.scenes) ? x.scenes : []).slice(0, 12).map(s => ({
    say: String(s?.say || "").slice(0, 400),
    draw: (Array.isArray(s?.draw) ? s.draw : []).filter(d => ok.has(d?.t)).slice(0, 5).map(d => ({ t: d.t, v: d.t === "list" ? (Array.isArray(d.v) ? d.v : [d.v]).map(v => String(v).slice(0, 80)).slice(0, 4) : String(d.v ?? "").slice(0, 120) })),
  })).filter(s => s.say || s.draw.length);
  return scenes.length ? { title: String(x.title || "Whiteboard lesson").slice(0, 80), scenes } : null;
}
/** Simple text format a teacher can type:  "# Title" then one scene per paragraph: first line is spoken,
 *  following lines are drawn (start a line with "- " for a bullet, "= " for an equation, "@ " for a picture). */
export function parseTextScript(text) {
  const blocks = String(text || "").split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  let title = "Whiteboard lesson";
  const scenes = [];
  for (const b of blocks) {
    const lines = b.split("\n").map(l => l.trim()).filter(Boolean);
    if (lines[0].startsWith("# ")) { title = lines.shift().slice(2); if (!lines.length) continue; }
    const say = lines.shift() || "";
    const draw = []; let list = null;
    for (const l of lines) {
      if (l.startsWith("- ")) { if (!list) { list = { t: "list", v: [] }; draw.push(list); } list.v.push(l.slice(2)); continue; }
      list = null;
      if (l.startsWith("= ")) draw.push({ t: "equation", v: l.slice(2) });
      else if (l.startsWith("@ ")) draw.push({ t: "icon", v: l.slice(2) });
      else if (l === "->") draw.push({ t: "arrow" });
      else if (l.startsWith("## ")) draw.push({ t: "title", v: l.slice(3) });
      else draw.push({ t: "text", v: l });
    }
    if (!draw.length) draw.push({ t: "text", v: say.split(/[.!?]/)[0].slice(0, 60) });
    scenes.push({ say, draw });
  }
  return cleanScript({ title, scenes });
}
export function scriptToText(s) {
  return [`# ${s.title}`, ...s.scenes.map(sc => [sc.say, ...sc.draw.map(d => d.t === "list" ? d.v.map(v => "- " + v).join("\n") : d.t === "equation" ? "= " + d.v : d.t === "icon" ? "@ " + d.v : d.t === "arrow" ? "->" : d.t === "title" ? "## " + d.v : d.v)].join("\n"))].join("\n\n");
}
