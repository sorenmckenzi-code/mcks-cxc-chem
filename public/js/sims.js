// Simulation library for every subject. Each simulation states the rule or formula it uses, so students can check the numbers.
// SIMS[id] = { title, blurb, subjects:[…], topics:[…], render(box, { host }) → cleanup }
import { PHYS } from "./sims-phys.js";
import { LIFE } from "./sims-life.js";
import { LAND } from "./sims-land.js";
import { MORE } from "./sims-more.js";
import { createHost } from "./cast.js";
import { h } from "./sims-kit.js";

export const SIMS = { ...PHYS, ...LIFE, ...LAND, ...MORE };
// a few existing sims also suit the newer subjects
for (const [id, subj, topics] of [["energycost", "mathematics", ["MTH02"]], ["footprint", "geography", ["GEO15"]], ["fishing", "geography", ["GEO14"]], ["grossmargin", "principles-of-business", ["POB08"]]])
  if (SIMS[id] && !SIMS[id].subjects.includes(subj)) { SIMS[id].subjects.push(subj); SIMS[id].topics.push(...topics); }
export const simsFor = (subject) => Object.entries(SIMS).filter(([, s]) => s.subjects.includes(subject || "chemistry")).map(([id, s]) => ({ id, ...s }));
export const simsForTopic = (topicId) => Object.entries(SIMS).filter(([, s]) => s.topics.includes(topicId)).map(([id, s]) => ({ id, ...s }));

/** Render one simulation (with its animal host) into `box`. Returns a cleanup function. */
export function renderSim(box, id, { subject } = {}) {
  const sim = SIMS[id]; if (!sim) { box.replaceChildren(h("p", { class: "muted" }, "That simulation could not be found.")); return () => {}; }
  const hostBox = h("div", { class: "sim-host" }); const body = h("div", { class: "sim-body" });
  box.replaceChildren(h("h2", {}, sim.title), h("p", { class: "muted" }, sim.blurb), hostBox, body);
  const host = createHost(hostBox, { subject: subject || sim.subjects[0], small: true });
  // The host only speaks when something changes, so its bubble always matches what's on screen.
  let last = ""; const quietSay = host.say; host.say = (t, ms) => { if (t && t !== last) { last = t; quietSay(t, ms); host.talk(true); clearTimeout(host._tt); host._tt = setTimeout(() => host.talk(false), Math.min(2600, 400 + t.length * 30)); } return host; };
  let stop = null;
  try { stop = sim.render(body, { host }) || null; }
  catch (e) { console.error(e); body.replaceChildren(h("p", { class: "muted" }, "Sorry, this simulation hit a problem. Please try another one.")); }
  let done = false;
  const end = () => { if (done) return; done = true; clearInterval(watch); try { stop && stop(); } catch (e) {} clearTimeout(host._tt); host.destroy(); };
  // Stop by itself once the page moves on (the box is no longer on screen).
  const watch = setInterval(() => { if (!box.isConnected) end(); }, 2000);
  return end;
}
