// Whiteboard animator: plays a short lesson as hand-drawn writing, icons, photos and diagrams on a whiteboard,
// read aloud by the device's own voice. Everything it needs is built into the site:
//   • 5,600 line icons (Tabler, MIT) and a handwriting font (Patrick Hand, OFL) are stored in /vendor
//   • scripts can be written by Prof. Atom (AI), built from Wikipedia (free, no limit), built from the
//     chemistry lessons, or typed by hand
//   • photos come from Wikimedia Commons (free, credited); chemistry diagrams are drawn by the site
// Script: { title, scenes: [{ say, draw: [{ t: "title"|"text"|"equation"|"list"|"icon"|"arrow"|"photo"|"diagram"|"demo", v }] }] }
//   demo = an accurate built-in demonstration from wb-demos.js (moving particles, waves, circuits, ray diagrams, cells, graphs…)
import { createVoice } from "./voice.js";
import { hostNode } from "./cast.js";
const NS = "http://www.w3.org/2000/svg";
const W = 960, H = 540;
const INK = ["#1f2a44", "#0b5d66", "#c8423b", "#2457c5", "#7a5c1e"];
const FONT = "'WB Hand', 'Patrick Hand', 'Comic Sans MS', cursive";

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
const vendor = (f) => new URL(`../vendor/${f}`, import.meta.url).href;

// ------------------------------------------------------------------ built-in resources
let fontP = null, fontData = null;
function loadFont() {
  fontP ||= (async () => {
    try {
      const buf = await fetch(vendor("patrick-hand.woff2")).then(r => r.arrayBuffer());
      const face = new FontFace("WB Hand", buf); await face.load(); document.fonts.add(face);
      let bin = ""; const bytes = new Uint8Array(buf); for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
      fontData = "data:font/woff2;base64," + btoa(bin); // kept so downloaded videos use the same handwriting
    } catch (e) { /* falls back to a system handwriting-style font */ }
  })();
  return fontP;
}
let iconsP = null;
const loadIcons = () => (iconsP ||= fetch(vendor("icons-tabler.json")).then(r => r.json()).catch(() => ({ icons: {}, aliases: {} })));
// school words that don't match an icon name directly
const SYN = { cell: "microscope", cells: "microscope", atom: "atom", atoms: "atom", molecule: "atom-2", electron: "atom", plant: "plant", plants: "plant", tree: "tree", forest: "trees", leaf: "leaf", heart: "heart", blood: "droplet", water: "droplet", rain: "cloud-rain", sun: "sun", light: "bulb", energy: "bolt", electricity: "bolt", current: "bolt", battery: "battery", magnet: "magnet", force: "arrow-big-right", speed: "gauge", time: "clock", heat: "flame", fire: "flame", temperature: "temperature", cold: "snowflake", ice: "snowflake", gas: "cloud", air: "wind", wind: "wind", sound: "volume", wave: "wave-sine", waves: "wave-sine", lens: "eyeglass", eye: "eye", brain: "brain", lungs: "lungs", bone: "bone", tooth: "dental", virus: "virus", bacteria: "virus", disease: "virus", vaccine: "vaccine", medicine: "pill", drug: "pill", food: "apple", fruit: "apple", farm: "plant-2", crop: "plant-2", soil: "shovel", cow: "cow", pig: "pig", chicken: "egg", fish: "fish", sea: "ripple", ocean: "ripple", river: "ripple", earth: "world", planet: "planet", moon: "moon", star: "star", space: "rocket", rocket: "rocket", car: "car", money: "coin", recycle: "recycle", pollution: "building-factory-2", factory: "building-factory-2", acid: "flask", alkali: "flask", reaction: "flask-2", experiment: "flask", test: "test-pipe", metal: "hammer", iron: "hammer", salt: "salt", sugar: "candy", weight: "scale", mass: "scale", measure: "ruler-measure", volume: "beaker", graph: "chart-line", data: "chart-bar", dna: "dna", gene: "dna", genetics: "dna", baby: "baby-carriage", family: "users", people: "users", person: "user", house: "home", home: "home", school: "school", book: "book", idea: "bulb", question: "help", warning: "alert-triangle", danger: "alert-triangle", safety: "shield-check", clean: "spray", soap: "bath", hurricane: "tornado", storm: "cloud-storm", volcano: "mountain", mountain: "mountain", island: "beach", beach: "beach", climate: "temperature", carbon: "molecule", oxygen: "wind", circuit: "circuit-resistor", resistor: "circuit-resistor", switch: "toggle-left", motor: "engine", engine: "engine", pendulum: "clock", microscope: "microscope", bee: "bug", insect: "bug", mosquito: "bug", germ: "virus" };
const STOP = new Set("the and for are but not you all any can had her was one our out has his how its may new now old see two way who did get let put say she too use that with have this will your from they know want been good much some time very when come here just like long make many more only over such take than them well were what which their there these those then into about after again also could every first other would should because while where being through between under each most both same into onto upon".split(" "));
async function findIcon(word) {
  const set = await loadIcons();
  const has = (n) => set.icons[n] ? n : set.aliases[n] && set.icons[set.aliases[n]] ? set.aliases[n] : null;
  const w = String(word || "").toLowerCase().replace(/[^a-z0-9 -]/g, "").trim();
  if (!w) return null;
  const tries = [w, w.replace(/\s+/g, "-"), SYN[w], w.replace(/(es|s)$/, ""), SYN[w.replace(/(es|s)$/, "")], ...w.split(/\s+/).flatMap(x => [SYN[x], x, x.replace(/s$/, "")])];
  for (const t of tries) { const n = t && has(t); if (n) return set.icons[n]; }
  const first = w.split(/\s+/).find(x => x.length > 2) || w;
  const loose = Object.keys(set.icons).find(n => n.startsWith(first + "-")) || Object.keys(set.icons).find(n => n.includes(first));
  return loose ? set.icons[loose] : null;
}
/** Picks a word from a sentence that has a matching icon. */
export async function iconWordFor(sentence) {
  const set = await loadIcons();
  const words = String(sentence).toLowerCase().match(/[a-z]{3,}/g) || [];
  for (const w of words) { if (STOP.has(w)) continue; if (SYN[w] || set.icons[w] || set.icons[w.replace(/s$/, "")]) return w; }
  return null;
}
const photoCache = new Map();
// A slow phone connection must never leave the board waiting: give up on a web photo after 6 seconds.
const inTime = (p, ms, fallback = null) => Promise.race([p, new Promise(res => setTimeout(() => res(fallback), ms))]);
async function findPhoto(q) { return inTime(findPhotoSlow(q), 6000, null); }
async function findPhotoSlow(q) {
  const key = String(q || "").trim().toLowerCase();
  if (!key || document.documentElement.classList.contains("lite")) return null; // low-data mode: no web photos
  if (!photoCache.has(key)) photoCache.set(key, (async () => {
    try {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=12&gsrsearch=${encodeURIComponent("filetype:bitmap " + key)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=640`;
      const d = await fetch(url).then(r => r.json());
      // prefer a file whose name actually mentions the topic (search results can be loosely related)
      const words = key.split(/\s+/).filter(w => w.length > 3 && !STOP.has(w));
      const pages = Object.values(d.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).filter(x => x.imageinfo?.[0]?.thumburl);
      const p = pages.find(x => words.some(w => x.title.toLowerCase().includes(w.replace(/s$/, "")))) || (words.length ? null : pages[0]);
      if (!p) return null;
      const ii = p.imageinfo[0], m = ii.extmetadata || {};
      const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").trim();
      const blob = await fetch(ii.thumburl).then(r => r.blob());
      const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
      const img = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = data; });
      return img ? { data, w: img.width, h: img.height, credit: `${strip(m.Artist?.value).slice(0, 40) || "Wikimedia Commons"}, ${strip(m.LicenseShortName?.value) || "free licence"}` } : null;
    } catch (e) { return null; }
  })());
  return photoCache.get(key);
}
let demoMod = null;
const loadDemos = async () => (demoMod ||= await import("./wb-demos.js"));
let diagramMod = null;
async function findDiagram(id) { try { diagramMod ||= await import("./diagrams.js"); return diagramMod.diagram(id); } catch (e) { return null; } }

// Topics that have an accurate built-in demonstration.
const DEMO_FOR = [
  [/states? of matter|kinetic (particle )?theory|particle theory/i, ["particles:solid", "particles:liquid", "particles:gas"]],
  [/\bsolids?\b/i, ["particles:solid"]], [/\bliquids?\b/i, ["particles:liquid"]], [/\bgas(es)?\b|evaporat|boiling/i, ["particles:gas"]],
  [/diffusion|osmosis/i, ["diffusion"]],
  [/\bsound\b|longitudinal/i, ["wave:longitudinal"]], [/\bwaves?\b|wavelength|frequency|electromagnetic/i, ["wave:transverse"]],
  [/parallel circuit/i, ["circuit:parallel"]], [/circuit|electric current|ohm|resistance|voltage|electricity/i, ["circuit:series", "circuit:parallel"]],
  [/lens|lenses|magnif/i, ["lens:convex", "lens:concave"]], [/refraction/i, ["refraction"]], [/reflection|mirror/i, ["reflection"]],
  [/\bmagnet/i, ["magnet"]], [/pendulum|oscillat|simple harmonic/i, ["pendulum"]],
  [/solar system|\borbits?\b|\bplanets?\b|\bthe moon\b|universe|outer space|\bspace (and|travel|exploration)\b/i, ["orbit"]],
  [/plant cell|chloroplast/i, ["cell:plant"]], [/animal cell/i, ["cell:animal"]], [/\bcells?\b|cell structure/i, ["cell:plant", "cell:animal"]],
  [/water cycle|hydrological/i, ["cycle:Evaporation,Condensation,Precipitation,Collection"]],
  [/carbon cycle/i, ["cycle:Photosynthesis,Feeding,Respiration,Decay,Combustion"]],
  [/nitrogen cycle/i, ["cycle:Nitrogen fixation,Nitrification,Plants absorb,Decay,Denitrification"]],
  [/rock cycle/i, ["cycle:Igneous,Weathering,Sedimentary,Heat and pressure,Metamorphic,Melting"]],
  [/life cycle of (a )?(mosquito|insect)|mosquito/i, ["cycle:Egg,Larva,Pupa,Adult"]],
  [/food chain|food web|energy flow|trophic/i, ["flow:Sun,Grass,Goat,Human"]],
];
export function demosFor(topic) { for (const [re, list] of DEMO_FOR) if (re.test(topic)) return list; return []; }
/** Makes sure a script about a topic that has accurate demonstrations actually shows them. */
export function addDemos(script, topic) {
  const want = demosFor(topic + " " + script.title).filter(d => !script.scenes.some(sc => sc.draw.some(x => x.t === "demo" && x.v === d)));
  for (const sc of script.scenes.slice(1)) {
    if (!want.length) break;
    if (sc.draw.some(x => ["demo", "diagram", "photo"].includes(x.t))) continue;
    sc.draw = sc.draw.filter(x => x.t !== "icon"); sc.draw.push({ t: "demo", v: want.shift() });
  }
  return script;
}

// ------------------------------------------------------------------ making scripts without AI (free, unlimited)
// split on sentence ends only (keeps numbers like 6.0 × 10²³ and abbreviations like e.g. inside their sentence)
const sentences = (t) => String(t || "").replace(/\*\*/g, "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[A-Z0-9"(])/).map(s => s.trim()).filter(s => s.length > 25 && s.length < 260 && /[.!?]$/.test(s));
/** A short phrase for the board that keeps the meaning of the sentence (no "…" cut-offs). */
function keyPhrase(sentence, max = 9) {
  let t = String(sentence).replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim().replace(/[.!?]$/, "");
  const m = t.match(/^(.{2,60}?)\s+(is|are|was|were|means|has|have|can|helps|help|makes|make|uses|use|needs|need|gives|give|causes|cause|carries|carry)\s+(.+)$/i);
  if (m) {
    let subj = m[1].split(",")[0].trim();
    if (/^(it|they|this|these|that)$/i.test(subj)) subj = "";            // "It is…" says nothing on its own
    const words = subj ? subj.split(" ").slice(-4) : [];
    const rest = m[3].split(/[,;:]/)[0].split(" ").slice(0, Math.max(3, max - words.length - 1));
    t = [...words, m[2], ...rest].join(" ");
    if (!subj) t = m[3].split(/[,;:]/)[0].split(" ").slice(0, max).join(" ");
  } else t = t.split(/[,;:]/)[0].split(" ").slice(0, max).join(" ");
  for (let i = 0; i < 2; i++) t = t.replace(/\s+(of|the|a|an|and|or|to|in|on|for|with|by|as|at|from|which|that|is|are|its|their|over|into|through|goes|use|uses|make|makes)$/i, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
const shorten = (s, n = 7) => { const w = s.replace(/\([^)]*\)/g, "").replace(/[,;:].*$/, "").split(/\s+/).filter(Boolean); return w.slice(0, n).join(" ").replace(/[.,;:]$/, "") + (w.length > n ? "…" : ""); };
async function wikiText(topic, simple) {
  const host = simple ? "simple.wikipedia.org" : "en.wikipedia.org";
  const s = await fetch(`https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&srlimit=1&format=json&origin=*`).then(r => r.json());
  const title = s.query?.search?.[0]?.title; if (!title) return null;
  const e = await fetch(`https://${host}/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain&titles=${encodeURIComponent(title)}&format=json&origin=*&redirects=1`).then(r => r.json());
  const page = Object.values(e.query?.pages || {})[0];
  const text = String(page?.extract || "").split(/\n(?:See also|References|Other websites|Related pages|Notes|External links)\n/)[0];
  return text.length > 200 ? { title: page.title, text, url: `https://${host}/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}` } : null;
}
/** Builds a whiteboard script from Simple English Wikipedia (written for young readers), or English Wikipedia. */
export async function scriptFromWikipedia(topic, { scenes = 6 } = {}) {
  const src = (await wikiText(topic, true).catch(() => null)) || (await wikiText(topic, false).catch(() => null));
  if (!src) throw new Error("Couldn't find that topic on Wikipedia. Try other words.");
  const paras = src.text.split(/\n+/).map(p => p.trim()).filter(p => p.length > 60);
  const all = paras.flatMap(sentences);
  if (all.length < 2) throw new Error("Not enough to make an animation from. Try a broader topic.");
  const picked = all.slice(1, Math.max(3, scenes - 1) * 2 + 1);
  const out = [{ say: `Let's learn about ${src.title}. ${all[0]}`, draw: [{ t: "title", v: src.title }, { t: "text", v: keyPhrase(all[0], 8) }, { t: "photo", v: src.title }] }];
  const demos = demosFor(topic + " " + src.title).slice();
  for (let i = 0; i < picked.length && out.length < scenes; i += 2) {
    const a = picked[i], b = picked[i + 1];
    const say = [a, b].filter(Boolean).join(" ");
    const draw = [{ t: "text", v: keyPhrase(a) }];
    if (b) draw.push({ t: "text", v: keyPhrase(b) });
    if (demos.length) draw.push({ t: "demo", v: demos.shift() });          // an accurate demonstration where one exists
    else { const icon = await iconWordFor(say); if (icon) draw.push({ t: "icon", v: icon }); }
    out.push({ say, draw });
  }
  // finish with key words pulled from the scenes
  const keys = [...new Set(out.flatMap(s => s.draw.filter(d => d.t === "text").map(d => d.v.split(" ").slice(0, 4).join(" "))))].slice(0, 4);
  if (keys.length >= 2) out.push({ say: `So remember: ${keys.join(", ")}.`, draw: [{ t: "title", v: "Remember" }, { t: "list", v: keys }] });
  return cleanScript({ title: src.title, scenes: out, source: src.url });
}
/** Builds a script from one of the site's chemistry lessons (lesson object from lessons-*.js). */
export { keyPhrase };
export function scriptFromLesson(l) {
  const demos = demosFor(l.title + " " + (l.words || ""));
  const scenes = [{ say: l.hook || `Let's learn about ${l.title}.`, draw: [{ t: "title", v: l.title }, ...(l.sections[0]?.dia?.[0] ? [{ t: "diagram", v: l.sections[0].dia[0] }] : [])] }];
  for (const s of l.sections.slice(0, 6)) {
    const say = sentences(s.t).slice(0, 2).join(" ") || s.t.slice(0, 220);
    const draw = [{ t: "title", v: s.h }];
    if (s.tip) draw.push({ t: "text", v: shorten(s.tip.replace(/\*\*/g, ""), 9) });
    else if (s.like) draw.push({ t: "text", v: shorten(s.like.replace(/\*\*/g, ""), 9) });
    if (s.dia?.[0]) draw.push({ t: "diagram", v: s.dia[0] });
    else { const d = demosFor(s.h)[0] || demos.shift(); if (d) draw.push({ t: "demo", v: d }); } // match on the heading only, so a passing word in the text never brings in an unrelated demo
    scenes.push({ say: say.replace(/\*\*/g, ""), draw });
  }
  return cleanScript({ title: l.title, scenes });
}

// ------------------------------------------------------------------ the player
const wrap = (text, max) => {
  const words = String(text).split(/\s+/); const lines = []; let line = "";
  for (const w of words) { if ((line + " " + w).trim().length > max && line) { lines.push(line); line = w; } else line = (line + " " + w).trim(); }
  if (line) lines.push(line);
  return lines.slice(0, 4);
};
const sleep = (ms, run) => new Promise(r => { const t0 = performance.now(); const tick = () => { if (!run.alive) return r(); if (run.paused) { requestAnimationFrame(tick); return; } if (performance.now() - t0 >= ms) r(); else requestAnimationFrame(tick); }; tick(); });
// The marker pen that moves over the board while it writes (set by the player that is drawing).
let activePen = null;
function movePenAlong(node, ms, run) {
  const pen = activePen; if (!pen || !node.isConnected) return;
  let bb = null; try { bb = node.getBBox(); } catch (e) {}
  if (!bb || (!bb.width && !bb.height)) return;
  const isText = node.tagName === "text";
  let total = 0; try { total = !isText && node.getTotalLength ? node.getTotalLength() : 0; } catch (e) {}
  // where the drawing is, in board coordinates (nodes may sit inside scaled groups)
  const ctm = node.getCTM?.(), root = node.ownerSVGElement?.getCTM?.();
  const toBoard = (x, y) => { if (!ctm || !root) return [x, y]; const m = root.inverse().multiply(ctm); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
  const t0 = performance.now();
  const step = () => {
    if (!run.alive || activePen !== pen) return;
    const k = Math.min(1, (performance.now() - t0) / ms);
    let x, y;
    if (isText) { x = bb.x + bb.width * k; y = bb.y + bb.height * (0.72 + 0.12 * Math.sin(k * 40)); }
    else if (total && node.isConnected) { try { const pt = node.getPointAtLength(total * k); x = pt.x; y = pt.y; } catch {} }
    else { x = bb.x + bb.width * k; y = bb.y + bb.height / 2; }
    const [bx, by] = toBoard(x, y);
    pen.setAttribute("transform", `translate(${bx} ${by})`);
    if (k < 1) requestAnimationFrame(step);
  };
  pen.style.opacity = 1; step();
}
function parkPen() { if (activePen) activePen.setAttribute("transform", `translate(${W + 80} ${H + 80})`); }
async function drawOn(node, ms, run, fill = true) {
  movePenAlong(node, ms, run);
  let len = 1200;
  try { len = Math.max(200, (node.getTotalLength ? node.getTotalLength() : 0) || (node.getComputedTextLength ? node.getComputedTextLength() * 4 : 0) || 1200); } catch (e) {}
  node.style.strokeDasharray = len; node.style.strokeDashoffset = len;
  if (fill) node.style.fillOpacity = 0;
  node.getBoundingClientRect();
  node.style.transition = `stroke-dashoffset ${ms}ms ease-in-out, fill-opacity 400ms ease ${Math.round(ms * 0.7)}ms`;
  node.style.strokeDashoffset = 0; if (fill) node.style.fillOpacity = 1;
  await sleep(ms + 150, run);
}

export function createPlayer(container, script, opts = {}) {
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: "wb-svg", role: "img", "aria-label": script.title || "Whiteboard animation", xmlns: NS });
  const caption = h("div", { class: "wb-caption", "aria-live": "polite" });
  const playBtn = h("button", { class: "btn small", type: "button" }, "Play");
  const voice = createVoice(opts.api);
  voice.onNote = (msg) => { credit.textContent = msg; };
  const voiceSel = voice.picker();
  const speedSel = h("select", { class: "wb-voice", "aria-label": "Speed" }, [["0.85", "Slower"], ["1", "Normal speed"], ["1.15", "Faster"]].map(([v, l]) => h("option", { value: v, selected: v === "1" ? true : null }, l)));
  const sceneLbl = h("span", { class: "muted small" });
  const credit = h("div", { class: "muted small wb-credit" });
  const recBtn = typeof MediaRecorder !== "undefined" && HTMLCanvasElement.prototype.captureStream ? h("button", { class: "btn small ghost", type: "button" }, "Download video") : null;
  const wrapEl = h("div", { class: "wb" }, h("div", { class: "wb-board" }, svg), caption,
    h("div", { class: "wb-controls" }, playBtn, h("button", { class: "btn small ghost", type: "button", onclick: () => start(0) }, "Restart"), recBtn, sceneLbl, h("span", { class: "grow" }), speedSel, voiceSel), credit);
  container.replaceChildren(wrapEl);
  let run = { alive: false, paused: false }, credits = new Set();
  // The presenter: a cute animal host in the corner who talks along with the voice (script.host: "none" hides it).
  let host = null;
  if (opts.host !== false && script.host !== "none") { try { host = hostNode({ kind: script.host, subject: opts.subject || script.subject, x: W - 122, y: H - 122, size: 112 }); } catch (e) { host = null; } }
  const rate = () => Number(speedSel.value) || 1;
  speedSel.addEventListener("change", () => { voice.rate = rate(); });

  // Reads the scene aloud; with the voice off, waits about as long as reading the caption takes.
  const speak = async (text) => {
    if (!text) return;
    host?.react(text);
    host?.talk(true);
    try {
      if (voice.mode === "off") return await sleep(Math.min(9000, (1200 + String(text).length * 55) / rate()), run);
      const t0 = performance.now();
      await voice.speak(text);
      if (performance.now() - t0 < 400) { host?.talk(false); await sleep(Math.min(9000, (800 + String(text).length * 50) / rate()), run); } // voice failed quickly: give time to read
    } finally { host?.talk(false); }
  };

  let pen = null;
  function makePen() {
    pen = el("g", { class: "wb-pen", transform: `translate(${W + 80} ${H + 80})`, "pointer-events": "none" });
    const body = el("g", { transform: "rotate(-35)" }, pen);
    el("path", { d: "M0 0 L6 -14 L-6 -14 Z", fill: "#1f2a44" }, body);
    el("rect", { x: -9, y: -84, width: 18, height: 72, rx: 5, fill: "#0b5d66", stroke: "#083f45", "stroke-width": 1.5 }, body);
    el("rect", { x: -9, y: -98, width: 18, height: 18, rx: 4, fill: "#c8423b" }, body);
    el("rect", { x: -9, y: -24, width: 18, height: 10, fill: "#e5e7eb" }, body);
    activePen = pen;
  }
  async function erase(run) {
    if (!svg.childNodes.length || svg.childNodes.length < 4) return;
    const r = el("rect", { x: -W, y: 0, width: W, height: H, fill: "#fdfdfb" }, svg);
    const t0 = performance.now();
    await new Promise(res => { const step = () => { if (!run.alive) return res(); const k = Math.min(1, (performance.now() - t0) / 380); r.setAttribute("x", -W + W * 2 * k); if (k < 1) requestAnimationFrame(step); else res(); }; step(); });
  }
  function board() {
    svg.replaceChildren();
    if (fontData) el("style", {}, svg).textContent = `@font-face{font-family:'WB Hand';src:url(${fontData}) format('woff2')}`;
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#fdfdfb" }, svg);
    el("rect", { x: 8, y: 8, width: W - 16, height: H - 16, fill: "none", stroke: "#e5e7eb", "stroke-width": 3, rx: 10 }, svg);
    if (host) svg.append(host.node);
    if (pen) svg.append(pen);
  }
  // keep the pen on top of anything newly drawn
  const keepPenOnTop = new MutationObserver(() => { if (pen && svg.lastChild !== pen && pen.parentNode === svg) svg.append(pen); });
  keepPenOnTop.observe(svg, { childList: true });
  const textNode = (x, y, str, size, color, anchor = "start") => {
    const t = el("text", { x, y, "font-family": FONT, "font-size": size, fill: color, stroke: color, "stroke-width": 0.8, "text-anchor": anchor, "paint-order": "stroke" }, svg);
    t.textContent = str; return t;
  };
  async function sideVisual(it, k, run) {
    // kept left of the animal host in the bottom-right corner
    const box = { x: 600, y: 50 + k * 220, w: 230, hgt: 170 };
    if (it.t === "photo") {
      const ph = await findPhoto(it.v);
      if (!ph || !run.alive) return;
      const r = Math.min(box.w / ph.w, box.hgt / ph.h), w = ph.w * r, hh = ph.h * r, x = box.x + (box.w - w) / 2, y = box.y;
      const clipId = "c" + Math.random().toString(36).slice(2, 8);
      const cp = el("clipPath", { id: clipId }, svg); const cr = el("rect", { x, y, width: 0, height: hh }, cp);
      el("image", { href: ph.data, x, y, width: w, height: hh, "clip-path": `url(#${clipId})`, preserveAspectRatio: "xMidYMid slice" }, svg);
      const frame = el("rect", { x: x - 6, y: y - 6, width: w + 12, height: hh + 12, fill: "none", stroke: INK[0], "stroke-width": 2.5, rx: 4 }, svg);
      const t0 = performance.now();
      await new Promise(res => { const step = () => { if (!run.alive) return res(); const p = Math.min(1, (performance.now() - t0) / 900); cr.setAttribute("width", w * p); if (p < 1) requestAnimationFrame(step); else res(); }; step(); });
      await drawOn(frame, 400, run, false);
      credits.add("Photo: " + ph.credit + " (Wikimedia Commons)"); credit.textContent = [...credits].join(" · ");
      return;
    }
    if (it.t === "diagram") {
      const d = await findDiagram(it.v);
      if (!d || !run.alive) return;
      const tmp = new DOMParser().parseFromString(d.svg, "image/svg+xml").documentElement;
      const vb = (tmp.getAttribute("viewBox") || "0 0 300 200").split(/[ ,]+/).map(Number);
      const s = Math.min(box.w / vb[2], (box.hgt + 60) / vb[3]);
      const g = el("g", { transform: `translate(${box.x + (box.w - vb[2] * s) / 2} ${box.y}) scale(${s}) translate(${-vb[0]} ${-vb[1]})`, opacity: 0 }, svg);
      for (const n of [...tmp.childNodes]) g.append(document.importNode(n, true));
      g.style.transition = "opacity 700ms ease"; g.getBoundingClientRect(); g.setAttribute("opacity", 1);
      await sleep(800, run);
      return;
    }
    // icon
    const body = await findIcon(it.v);
    const g = el("g", { transform: `translate(${box.x + 40} ${box.y}) scale(${160 / 24})` }, svg);
    if (body) {
      const tmp = new DOMParser().parseFromString(`<svg xmlns="${NS}">${body}</svg>`, "image/svg+xml").documentElement;
      const parts = [...tmp.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse")];
      for (const n of parts) {
        const c = document.importNode(n, true); c.setAttribute("fill", "none"); c.setAttribute("stroke", INK[1 + k]); c.setAttribute("stroke-width", "1.4");
        c.setAttribute("stroke-linecap", "round"); c.setAttribute("stroke-linejoin", "round"); g.append(c);
        await drawOn(c, Math.max(120, 700 / parts.length), run, false);
      }
    } else { g.remove(); return; } // no matching picture: draw nothing rather than an empty box
    const label = String(it.v).trim(); if (label.length <= 20) await drawOn(textNode(box.x + 120, box.y + box.hgt + 14, label, 28, INK[0], "middle"), 400, run);
  }

  async function drawScene(sc, i) {
    await erase(run);
    board();
    if (script.scenes[i + 1]) voice.prefetch(script.scenes[i + 1].say);
    sceneLbl.textContent = `Scene ${i + 1} of ${script.scenes.length}`;
    caption.textContent = sc.say || "";
    const items = (sc.draw || []).slice(0, 6);
    const demo = items.find(it => it.t === "demo");
    const sides = demo ? [] : items.filter(it => ["icon", "photo", "diagram"].includes(it.t)).slice(0, 2);
    const words = items.filter(it => !sides.includes(it) && it !== demo && !(demo && ["icon", "photo", "diagram"].includes(it.t)));
    const narr = speak(sc.say);
    const token = {}; run.scene = token;
    const live = () => run.alive && run.scene === token;
    if (demo) {
      const dm = await loadDemos();
      const full = !words.length;
      const bx = full ? { x: 80, y: 30, w: 730, h: 470 } : { x: 440, y: 30, w: 380, h: 400 }; // clear of the host corner
      const holder = el("g", { opacity: 0 }, svg);
      const ok = dm.draw(holder, demo.v, bx, live);
      if (ok) { holder.style.transition = "opacity 700ms ease"; holder.getBoundingClientRect(); holder.setAttribute("opacity", 1); }
      else holder.remove();
    }
    let y = 70; const left = 60, wide = !sides.length && !demo, perChar = wide ? 48 : demo ? 20 : 30, textW = wide ? 840 : demo ? 360 : 540;
    let color = 0;
    for (const it of words) {
      if (!run.alive) return;
      if (it.t === "title") { for (const ln of wrap(it.v, wide ? 36 : demo ? 14 : 22)) { await drawOn(textNode(left, y + 30, ln, demo ? 46 : 54, INK[0]), 900 / rate(), run); y += demo ? 54 : 62; } const u = el("path", { d: `M${left} ${y - 12} q ${textW / 2} 10 ${textW} 0`, stroke: INK[2], "stroke-width": 4, fill: "none", "stroke-linecap": "round" }, svg); await drawOn(u, 400, run, false); y += 20; }
      else if (it.t === "text") { for (const ln of wrap(it.v, perChar)) { await drawOn(textNode(left, y + 26, ln, 38, INK[color % 2 ? 3 : 0]), 700 / rate(), run); y += 48; } y += 8; color++; }
      else if (it.t === "equation") { const t = textNode(wide ? W / 2 : demo ? 220 : 330, y + 34, String(it.v).slice(0, 44), 42, INK[2], "middle"); await drawOn(t, 1000 / rate(), run); let b; try { b = t.getBBox(); } catch (e) { b = null; } if (b && b.width) { const r = el("rect", { x: b.x - 16, y: b.y - 8, width: b.width + 32, height: b.height + 16, rx: 12, fill: "none", stroke: INK[2], "stroke-width": 3 }, svg); await drawOn(r, 500, run, false); } y += 76; }
      else if (it.t === "list") { for (const pt of (Array.isArray(it.v) ? it.v : [it.v]).slice(0, 4)) { const dot = el("circle", { cx: left + 10, cy: y + 16, r: 6, fill: INK[1], stroke: INK[1] }, svg); await drawOn(dot, 200, run); await drawOn(textNode(left + 30, y + 28, wrap(pt, perChar - 3)[0], 36, INK[0]), 600 / rate(), run); y += 50; } y += 6; }
      else if (it.t === "arrow") { const a = el("path", { d: `M${left + 20} ${y + 20} L ${left + 220} ${y + 20} M ${left + 200} ${y + 6} L ${left + 222} ${y + 20} L ${left + 200} ${y + 34}`, stroke: INK[0], "stroke-width": 5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, svg); await drawOn(a, 500, run, false); y += 50; }
      if (y > H - 40) break;
    }
    for (const [k, it] of sides.entries()) { if (!run.alive) return; await sideVisual(it, k, run); }
    parkPen();
    await narr;
    await sleep(500 / rate(), run);
  }

  async function start(from = 0, extra = {}) {
    run.alive = false; voice.stop();
    await new Promise(r => setTimeout(r, 30));
    run = { alive: true, paused: false, ...extra };
    const mine = run;
    playBtn.textContent = "Pause";
    makePen(); voice.rate = rate();
    voice.prefetch(script.scenes[from]?.say); voice.prefetch(script.scenes[from + 1]?.say);
    await Promise.all([loadFont(), loadIcons()]);
    for (let i = from; i < script.scenes.length; i++) { if (!mine.alive) return; await drawScene(script.scenes[i], i); }
    if (mine.alive) { host?.mood("cheer", 2500); playBtn.textContent = "Play again"; mine.alive = false; caption.textContent = "The end. Press Play to watch again."; opts.onEnd && opts.onEnd(); mine.onDone && mine.onDone(); }
  }
  playBtn.addEventListener("click", () => {
    if (!run.alive) return start(0);
    run.paused = !run.paused;
    playBtn.textContent = run.paused ? "Resume" : "Pause";
    run.paused ? voice.pause() : voice.resume();
  });

  // Download a video: the board is copied onto a canvas while it plays, with the captions written underneath.
  recBtn?.addEventListener("click", async () => {
    if (!confirm(voice.isNatural() ? "This plays the whole animation once while it records, then downloads it as a video with the voice and captions. Start?" : "This plays the whole animation once while it records, then downloads it as a video with captions. (Choose a Natural voice to include the voice.) Start?")) return;
    await loadFont();
    const c = document.createElement("canvas"); c.width = W; c.height = H + 90;
    const g = c.getContext("2d");
    const stream = c.captureStream(15);
    const voiceStream = voice.recordStream(); voiceStream?.getAudioTracks().forEach(t => stream.addTrack(t));
    const type = (voiceStream ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus"] : []).concat(["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"]).find(t => MediaRecorder.isTypeSupported?.(t)) || "";
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    let painting = true, busyFrame = false;
    const paint = async () => {
      if (!painting) return;
      if (!busyFrame) {
        busyFrame = true;
        try {
          const xml = new XMLSerializer().serializeToString(svg);
          const img = new Image(); const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
          await new Promise(r => { img.onload = r; img.onerror = r; img.src = url; });
          g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, W, H); URL.revokeObjectURL(url);
          g.fillStyle = "#14213d"; g.font = "26px 'WB Hand', sans-serif"; g.textAlign = "center";
          wrap(caption.textContent, 70).slice(0, 2).forEach((ln, i) => g.fillText(ln, W / 2, H + 36 + i * 30));
        } catch (e) {}
        busyFrame = false;
      }
      setTimeout(paint, 66);
    };
    recBtn.disabled = true; recBtn.textContent = "Recording…";
    rec.start(1000); paint();
    await new Promise(res => start(0, { onDone: res, silent: false }));
    painting = false; rec.stop();
    await new Promise(r => rec.onstop = r);
    const blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = (script.title || "whiteboard").replace(/[^\w\- ]+/g, "").slice(0, 50) + (blob.type.includes("mp4") ? ".mp4" : ".webm");
    document.body.append(a); a.click(); a.remove();
    recBtn.disabled = false; recBtn.textContent = "Download video";
  });

  board(); loadFont().then(() => { if (!run.alive) { board(); textNode(W / 2, H / 2 - 10, script.title || "Whiteboard lesson", 58, INK[0], "middle"); textNode(W / 2, H / 2 + 50, "Press Play", 32, INK[1], "middle"); } });
  if (script.source) credit.textContent = "Text based on " + script.source.replace(/^https:\/\//, "").replace(/\/wiki\/.*/, "") + " (CC BY-SA).";
  return { start, stop: () => { run.alive = false; voice.stop(); host?.stop(); } };
}

// demonstration names that are sometimes written as diagrams (only demos can draw these)
const DEMO_KINDS = /^(wave|circuit|lens|reflection|refraction|magnet|pendulum|orbit|cell|cycle|flow|graph|bar|diffusion)\b/;
/** Accepts the AI's JSON (or a teacher's simple text) and returns a clean script. */
export function cleanScript(x) {
  const ok = new Set(["title", "text", "equation", "list", "icon", "arrow", "photo", "diagram", "demo"]);
  const scenes = (Array.isArray(x?.scenes) ? x.scenes : []).slice(0, 14).map(s => ({
    say: String(s?.say || "").slice(0, 500),
    draw: (Array.isArray(s?.draw) ? s.draw : []).filter(d => ok.has(d?.t)).slice(0, 6).map(d => ({ t: d.t === "diagram" && DEMO_KINDS.test(String(d.v)) ? "demo" : d.t, v: d.t === "list" ? (Array.isArray(d.v) ? d.v : [d.v]).map(v => String(v).slice(0, 80)).slice(0, 4) : String(d.v ?? "").slice(0, 120) })),
  })).filter(s => s.say || s.draw.length);
  if (!scenes.length) return null;
  const out = { title: String(x.title || "Whiteboard lesson").slice(0, 80), scenes };
  if (x.source) out.source = String(x.source).slice(0, 300);
  if (typeof x.subject === "string") out.subject = x.subject.slice(0, 40);
  if (typeof x.host === "string") out.host = x.host.slice(0, 20);
  return out;
}
/** Simple text format a teacher can type: "# Title", then one scene per paragraph. The first line is spoken; lines below
 *  are written: "- " bullet, "= " equation, "@ " icon, "% " photo search, "! " diagram id, "## " heading, "->" arrow. */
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
      else if (l.startsWith("% ")) draw.push({ t: "photo", v: l.slice(2) });
      else if (l.startsWith("! ")) draw.push({ t: "diagram", v: l.slice(2) });
      else if (l.startsWith("& ")) draw.push({ t: "demo", v: l.slice(2) });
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
  return [`# ${s.title}`, ...s.scenes.map(sc => [sc.say, ...sc.draw.map(d => d.t === "list" ? d.v.map(v => "- " + v).join("\n") : d.t === "equation" ? "= " + d.v : d.t === "icon" ? "@ " + d.v : d.t === "photo" ? "% " + d.v : d.t === "diagram" ? "! " + d.v : d.t === "demo" ? "& " + d.v : d.t === "arrow" ? "->" : d.t === "title" ? "## " + d.v : d.v)].join("\n"))].join("\n\n");
}
