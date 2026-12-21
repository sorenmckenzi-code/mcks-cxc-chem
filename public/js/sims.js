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
  let stop = null, host = null, done = false, away = 0;
  const quietHost = { mood() { return quietHost; }, say() { return quietHost; }, talk() { return quietHost; }, react() { return quietHost; }, destroy() {} };
  const start = () => {
    try { stop && stop(); } catch (e) {} stop = null;
    if (host) { clearTimeout(host._tt); try { host.destroy(); } catch (e) {} host = null; }
    const hostBox = h("div", { class: "sim-host" }); const body = h("div", { class: "sim-body" });
    const again = h("button", { class: "btn tiny ghost sim-restart", type: "button", title: "Reset this simulation", onclick: () => start() }, "↺ Start again");
    box.replaceChildren(h("div", { class: "sim-head" }, h("h2", {}, sim.title), again), h("p", { class: "muted" }, sim.blurb), hostBox, body);
    // The animal host is a bonus: if it can't be drawn, the simulation still runs.
    try {
      host = createHost(hostBox, { subject: subject || sim.subjects[0], small: true });
      // The host only speaks when something changes, so its bubble always matches what's on screen.
      let last = ""; const quietSay = host.say; host.say = (t, ms) => { if (t && t !== last) { last = t; quietSay(t, ms); host.talk(true); clearTimeout(host._tt); host._tt = setTimeout(() => host.talk(false), Math.min(2600, 400 + t.length * 30)); } return host; };
    } catch (e) { console.error(e); host = null; hostBox.remove(); }
    try { stop = sim.render(body, { host: host || quietHost }) || null; }
    catch (e) { console.error(e); body.replaceChildren(h("p", { class: "muted" }, "Sorry, this simulation hit a problem. Press “Start again”, or try another one.")); }
    if (!body.childElementCount) body.replaceChildren(h("p", { class: "muted" }, "This simulation didn't draw. Press “Start again”."));
  };
  start();
  const end = () => { if (done) return; done = true; clearInterval(watch); try { stop && stop(); } catch (e) {} if (host) { clearTimeout(host._tt); try { host.destroy(); } catch (e) {} } };
  // Stop by itself once the page has moved on (the box has been off screen for two checks in a row).
  const watch = setInterval(() => { away = box.isConnected ? 0 : away + 1; if (away >= 2) end(); }, 2000);
  return end;
}
