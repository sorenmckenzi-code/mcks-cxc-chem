// Teacher reports: weak-topics report for a class, question analysis for one test, printable parent reports.
import { markSubmission } from "./marking.js";
import { TOPIC_INDEX } from "./subjects.js";
import { SITE } from "./config.js";

const L = "ABCDEFGH";
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const pc = (g, t) => (t ? Math.round(g / t * 100) : null);
const band = (p) => (p === null ? "" : p >= 75 ? "g-hi" : p >= 50 ? "g-mid" : "g-lo");
const topicName = (q) => TOPIC_INDEX[q.lesson]?.title || String(q.topic || "").trim() || "Other";
function modal(title, ...content) {
  const back = h("div", { class: "modal-back", role: "dialog", "aria-modal": "true" }); const close = () => back.remove();
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  back.append(h("div", { class: "modal modal-wide" }, h("div", { class: "modal-head" }, h("h2", {}, title), h("button", { class: "btn tiny ghost", onclick: close }, "Close")), ...content));
  document.body.append(back); return back;
}
function printNodes(nodes) {
  const area = document.getElementById("print-area"); area.replaceChildren(...nodes); document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); area.replaceChildren(); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done); setTimeout(() => window.print(), 150);
}

/** Per-question results for one quiz or test. */
export function questionAnalysis(a, key, subs) {
  const done = subs.filter(s => s.status === "submitted" && !s.manual);
  const rows = (a.questions || []).map((q, i) => {
    const full = Number(q.marks) || 1; let right = 0, gotSum = 0; const picks = {};
    for (const s of done) {
      const m = s.marks?.[q.id] ?? (s._m || markSubmission(a, key, s)).marks?.[q.id] ?? 0;
      gotSum += m; if (m >= full) right++;
      if (q.type === "mcq" && Number.isInteger(Number(s.answers?.[q.id])) && s.answers?.[q.id] !== "") picks[s.answers[q.id]] = (picks[s.answers[q.id]] || 0) + 1;
    }
    const k = key?.answers?.[q.id] || key?.[q.id] || {};
    const wrong = Object.entries(picks).filter(([o]) => Number(o) !== Number(k.answer)).sort((x, y) => y[1] - x[1])[0];
    return { i, q, p: pc(right, done.length), avg: done.length ? (gotSum / done.length).toFixed(1) : "—", full, wrong: wrong ? `${L[wrong[0]]} (${wrong[1]} students)` : "—" };
  });
  const hard = rows.filter(r => r.p !== null && r.p < 40);
  return modal(`Question analysis: ${a.title}`,
    h("p", { class: "muted" }, `${done.length} submitted. Questions most students got wrong may need re-teaching, or may be worded confusingly.`),
    hard.length ? h("div", { class: "callout warn" }, h("div", { class: "callout-title" }, `Re-teach: ${hard.length} question${hard.length === 1 ? "" : "s"} under 40% correct`), h("ul", {}, hard.map(r => h("li", {}, `Question ${r.i + 1} (${topicName(r.q)}): ${r.p}% correct`)))) : null,
    h("div", { class: "scroll-x" }, h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["#", "Question", "Topic", "Fully correct", "Average mark", "Most common wrong answer"].map(x => h("th", {}, x)))),
      h("tbody", {}, rows.map(r => h("tr", {}, h("td", {}, r.i + 1), h("td", {}, String(r.q.text || "").slice(0, 110)), h("td", { class: "small" }, topicName(r.q)),
        h("td", { class: "center " + band(r.p) }, r.p === null ? "—" : r.p + "%"), h("td", { class: "center" }, `${r.avg} / ${r.full}`), h("td", { class: "small" }, r.wrong)))))));
}

/** Gathers per-student, per-topic results for a class (marks new work on the fly using the answer keys). */
async function topicData(api, assigns, students, map) {
  const keys = {}; await Promise.all(assigns.filter(a => a.type !== "paper").map(async a => { keys[a.id] = await api.getKey(a.id).catch(() => null); }));
  const per = {}; const cls = {};
  for (const a of assigns) {
    if (a.type === "paper") continue;
    for (const s of students) {
      const sub = map[a.id + "_" + s.uid]; if (!sub || sub.status !== "submitted" || sub.manual) continue;
      const marks = sub.marks || (keys[a.id] ? markSubmission(a, keys[a.id], sub).marks : null); if (!marks) continue;
      for (const q of a.questions || []) {
        const t = topicName(q), full = Number(q.marks) || 1, got = Math.min(full, Number(marks[q.id]) || 0);
        ((per[s.uid] = per[s.uid] || {})[t] = per[s.uid][t] || [0, 0]); per[s.uid][t][0] += got; per[s.uid][t][1] += full;
        (cls[t] = cls[t] || [0, 0]); cls[t][0] += got; cls[t][1] += full;
      }
    }
  }
  return { per, cls };
}

export async function topicReport(api, { cls, assigns, students, map }) {
  const back = modal(`Topic report: ${cls.name}`, h("p", { class: "muted" }, "Working it out…"));
  const box = back.querySelector(".modal");
  const { per, cls: totals } = await topicData(api, assigns, students, map);
  const topics = Object.entries(totals).map(([t, [g, f]]) => [t, pc(g, f)]).sort((x, y) => x[1] - y[1]);
  const active = students.filter(s => s.status !== "graduated");
  box.querySelector("p.muted")?.remove();
  if (!topics.length) { box.append(h("p", {}, "No marked work yet. Topics come from each question's “Lesson to revise” or “Topic”.")); return; }
  box.append(
    h("p", { class: "muted" }, "Based on every marked quiz and test for this class. Weakest topics first. Topics come from each question's “Lesson to revise” or “Topic”."),
    h("div", { class: "topic-bars" }, topics.map(([t, p]) => h("div", { class: "use-row topic-row" }, h("span", { class: "use-label" }, t), h("div", { class: "use-bar" }, h("span", { style: `width:${p}%`, class: p < 50 ? "hot" : p < 75 ? "warm" : "" })), h("span", { class: "use-num" }, p + "%")))),
    h("h3", {}, "Each student"),
    h("div", { class: "scroll-x" }, h("table", { class: "table gradebook" }, h("thead", {}, h("tr", {}, h("th", { class: "sticky-col" }, "Student"), topics.map(([t]) => h("th", { class: "small" }, t)))),
      h("tbody", {}, active.map(s => h("tr", {}, h("td", { class: "sticky-col" }, s.name), topics.map(([t]) => { const v = per[s.uid]?.[t]; const p = v ? pc(v[0], v[1]) : null; return h("td", { class: "center " + band(p) }, p === null ? "—" : p + "%"); })))))),
    h("div", { class: "demo-buttons" }, h("button", { class: "btn", onclick: () => parentReports(api, { cls, assigns, students: active, map, per }) }, "Print parent reports for the whole class")));
}

/** One printable report per student, for parents. */
export async function parentReports(api, { cls, assigns, students, map, per }) {
  if (!per) per = (await topicData(api, assigns, students, map)).per;
  const date = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const sheets = students.map(s => {
    const rows = assigns.map(a => { const x = map[a.id + "_" + s.uid]; const p = x?.status === "submitted" && x.total ? pc(x.score, x.total) : null; return { a, x, p }; });
    const done = rows.filter(r => r.p !== null), avg = done.length ? Math.round(done.reduce((t, r) => t + r.p, 0) / done.length) : null;
    const tp = Object.entries(per[s.uid] || {}).map(([t, [g, f]]) => [t, pc(g, f)]);
    const strong = tp.filter(([, p]) => p >= 75).map(([t]) => t), weak = tp.filter(([, p]) => p < 50).sort((x, y) => x[1] - y[1]).map(([t]) => t);
    return h("div", { class: "sheet report" },
      h("div", { class: "qp-head" }, h("div", { class: "qp-site" }, SITE.title), h("div", { class: "qp-title" }, "Progress report"), h("div", {}, h("strong", {}, s.name), `   Class: ${cls.name}   ·   ${date}`)),
      h("div", { class: "report-sum" }, h("div", {}, h("div", { class: "muted small" }, "Average"), h("div", { class: "score-big" }, avg === null ? "—" : avg + "%")), h("div", {}, h("div", { class: "muted small" }, "Work completed"), h("div", { class: "score-big" }, `${done.length}/${rows.length}`))),
      h("table", { class: "table" }, h("thead", {}, h("tr", {}, h("th", {}, "Work"), h("th", {}, "Score"), h("th", {}, "%"))),
        h("tbody", {}, rows.map(r => h("tr", {}, h("td", {}, r.a.title), h("td", {}, r.x?.status === "submitted" ? `${r.x.score ?? "?"} / ${r.x.total ?? "?"}` : r.x ? "started, not handed in" : "not done"), h("td", {}, r.p === null ? "—" : r.p + "%"))))),
      strong.length ? h("p", {}, h("strong", {}, "Doing well in: "), strong.join(", ")) : null,
      weak.length ? h("p", {}, h("strong", {}, "Needs more practice: "), weak.join(", ")) : null,
      h("p", {}, h("strong", {}, "Teacher's comment:")), h("div", { class: "qp-lines-box" }, h("div", { class: "qp-line" }), h("div", { class: "qp-line" }), h("div", { class: "qp-line" })),
      h("div", { class: "sheet-foot" }, h("span", {}, "Teacher's signature: ______________________"), h("span", {}, "Parent's signature: ______________________")));
  });
  printNodes(sheets);
}
