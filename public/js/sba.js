// SBA helper: list each practical (lab), the skills it assesses and their maximum marks, enter every student's
// marks, see totals per skill, scale the total to the mark your syllabus asks for, print a summary sheet, download CSV.
// Saves by itself as you type.
import { subjectOf } from "./subjects.js";
import { SITE } from "./config.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "value") el.value = v; else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const SKILLS = {
  ORR: ["Observation, Recording and Reporting", "Clear, complete observations; results in tables with headings and units; method written in the past tense; neat, labelled drawings."],
  MM: ["Manipulation and Measurement", "Handles apparatus safely and correctly; reads scales accurately with suitable precision; follows the method."],
  AI: ["Analysis and Interpretation", "Calculations shown and correct; trends identified; results explained with theory; sources of error and limitations discussed."],
  PD: ["Planning and Design", "Testable hypothesis; aim; variables identified and controlled; workable method; expected results; limitations."],
  DR: ["Drawing", "Large, clear, labelled drawings with a title and magnification (where used in your syllabus)."],
};
const uid = () => "L" + Math.random().toString(36).slice(2, 8);

export async function render(root, ctx) {
  root.replaceChildren(h("p", { class: "muted" }, "Loading…"));
  const classes = (await ctx.api.listClasses().catch(() => [])).filter(c => !c.archived);
  if (!classes.length) { root.replaceChildren(h("h1", {}, "SBA helper"), h("p", { class: "empty" }, "Make a class first (Classes & students), then come back.")); return; }
  const classId = ctx.sbaClass && classes.some(c => c.id === ctx.sbaClass) ? ctx.sbaClass : classes[0].id;
  const cls = classes.find(c => c.id === classId);
  const [students, saved] = await Promise.all([ctx.api.listStudents(classId), ctx.api.getSba(classId).catch(() => null)]);
  const active = students.filter(s => s.status !== "graduated").sort((a, b) => (a.studentNo || 0) - (b.studentNo || 0));
  const S = saved || { labs: [], marks: {}, scaleTo: 0 };
  S.labs = S.labs || []; S.marks = S.marks || {};
  const status = h("span", { class: "muted small autosave-status", "aria-live": "polite" });
  let timer = null;
  const save = () => { status.textContent = "Saving…"; clearTimeout(timer); timer = setTimeout(async () => { try { await ctx.api.saveSba(classId, S); status.textContent = "All changes saved"; } catch (e) { status.textContent = "Couldn't save: " + e.message; } }, 900); };
  const classSel = h("select", { onchange: (e) => render(root, { ...ctx, sbaClass: e.target.value }) }, classes.map(c => h("option", { value: c.id, selected: c.id === classId }, c.name)));

  // ---- labs
  const labsBox = h("div");
  const drawLabs = () => labsBox.replaceChildren(S.labs.length ? h("div", { class: "scroll-x" }, h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["#", "Practical", "Date", ...Object.keys(SKILLS).map(k => `${k} max`), ""].map(x => h("th", {}, x)))),
    h("tbody", {}, S.labs.map((l, i) => h("tr", {}, h("td", {}, i + 1),
      h("td", {}, h("input", { type: "text", value: l.title, oninput: (e) => { l.title = e.target.value; save(); } })),
      h("td", {}, h("input", { type: "date", value: l.date || "", oninput: (e) => { l.date = e.target.value; save(); } })),
      Object.keys(SKILLS).map(k => h("td", {}, h("input", { type: "number", min: 0, max: 50, class: "narrow", value: l.skills?.[k] || "", placeholder: "—", oninput: (e) => { l.skills = l.skills || {}; const v = Number(e.target.value); if (v > 0) l.skills[k] = v; else delete l.skills[k]; save(); drawGrid(); drawSum(); } }))),
      h("td", {}, h("button", { class: "btn tiny danger", onclick: () => { if (!confirm(`Remove "${l.title}" and its marks?`)) return; S.labs.splice(i, 1); for (const u in S.marks) delete S.marks[u][l.id]; save(); drawLabs(); drawGrid(); drawSum(); } }, "Remove"))))))) : h("p", { class: "muted" }, "No practicals yet. Add your first one."));
  const addLab = () => { S.labs.push({ id: uid(), title: `Practical ${S.labs.length + 1}`, date: new Date().toISOString().slice(0, 10), skills: { ORR: 10 } }); save(); drawLabs(); drawGrid(); drawSum(); };

  // ---- marks grid for one practical
  const gridBox = h("div"); let labIdx = 0;
  const drawGrid = () => {
    if (!S.labs.length) { gridBox.replaceChildren(); return; }
    labIdx = Math.min(labIdx, S.labs.length - 1); const l = S.labs[labIdx]; const sk = Object.keys(l.skills || {});
    const pick = h("select", { onchange: (e) => { labIdx = Number(e.target.value); drawGrid(); } }, S.labs.map((x, i) => h("option", { value: i, selected: i === labIdx }, `${i + 1}. ${x.title}`)));
    gridBox.replaceChildren(h("div", { class: "row wrap" }, h("label", {}, "Practical", pick)),
      !sk.length ? h("p", { class: "muted" }, "Give this practical at least one skill with a maximum mark (table above).")
        : h("div", { class: "scroll-x" }, h("table", { class: "table sba-grid" }, h("thead", {}, h("tr", {}, h("th", {}, "Student"), sk.map(k => h("th", { title: SKILLS[k][0] }, `${k} /${l.skills[k]}`)))),
          h("tbody", {}, active.map(s => h("tr", {}, h("td", {}, s.name), sk.map(k => h("td", {}, h("input", { type: "number", min: 0, max: l.skills[k], step: "0.5", class: "narrow", value: S.marks[s.uid]?.[l.id]?.[k] ?? "",
            oninput: (e) => { const v = e.target.value === "" ? null : Math.max(0, Math.min(l.skills[k], Number(e.target.value))); S.marks[s.uid] = S.marks[s.uid] || {}; S.marks[s.uid][l.id] = S.marks[s.uid][l.id] || {}; if (v === null) delete S.marks[s.uid][l.id][k]; else S.marks[s.uid][l.id][k] = v; e.target.classList.toggle("over", Number(e.target.value) > l.skills[k]); save(); drawSum(); } })))))))));
  };

  // ---- summary
  const sumBox = h("div");
  const totals = (s) => { const out = {}; let got = 0, max = 0; for (const l of S.labs) for (const [k, m] of Object.entries(l.skills || {})) { const v = S.marks[s.uid]?.[l.id]?.[k]; out[k] = out[k] || [0, 0]; out[k][1] += m; max += m; if (v !== undefined && v !== null) { out[k][0] += v; got += v; } } return { out, got, max }; };
  const usedSkills = () => Object.keys(SKILLS).filter(k => S.labs.some(l => l.skills?.[k]));
  const scaleIn = h("input", { type: "number", min: 0, class: "narrow", value: S.scaleTo || "", placeholder: "e.g. 48", oninput: (e) => { S.scaleTo = Number(e.target.value) || 0; save(); drawSum(); } });
  const drawSum = () => {
    const sk = usedSkills();
    sumBox.replaceChildren(!S.labs.length ? h("p", { class: "muted" }, "Totals appear here.") : h("div", { class: "scroll-x" }, h("table", { class: "table" }, h("thead", {}, h("tr", {}, h("th", {}, "Student"), sk.map(k => h("th", {}, k)), h("th", {}, "Total"), h("th", {}, "%"), S.scaleTo ? h("th", {}, `Out of ${S.scaleTo}`) : null)),
      h("tbody", {}, active.map(s => { const t = totals(s); const p = t.max ? Math.round(t.got / t.max * 100) : 0; return h("tr", {}, h("td", {}, s.name), sk.map(k => h("td", {}, t.out[k] ? `${t.out[k][0]}/${t.out[k][1]}` : "—")), h("td", {}, `${t.got}/${t.max}`), h("td", {}, p + "%"), S.scaleTo ? h("td", { class: "strong" }, t.max ? (Math.round(t.got / t.max * S.scaleTo * 10) / 10) : "—") : null); })))));
  };
  const csv = () => { const sk = usedSkills(); const rows = [["Student", ...sk, "Total", "Max", "%", ...(S.scaleTo ? [`Out of ${S.scaleTo}`] : [])], ...active.map(s => { const t = totals(s); return [s.name, ...sk.map(k => t.out[k] ? `${t.out[k][0]}/${t.out[k][1]}` : ""), t.got, t.max, t.max ? Math.round(t.got / t.max * 100) : 0, ...(S.scaleTo ? [t.max ? Math.round(t.got / t.max * S.scaleTo * 10) / 10 : ""] : [])]; })];
    const text = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" })); a.download = `${cls.name} SBA.csv`; document.body.append(a); a.click(); a.remove(); };
  const print = () => {
    const sk = usedSkills(); const area = document.getElementById("print-area");
    area.replaceChildren(h("div", { class: "sheet qp" }, h("div", { class: "qp-head" }, h("div", { class: "qp-site" }, SITE.title), h("div", { class: "qp-title" }, `SBA summary: ${cls.name}`), h("div", { class: "qp-meta" }, `${subjectOf(ctx.subject).name} · ${S.labs.length} practicals · printed ${new Date().toLocaleDateString()}`)),
      h("table", { class: "table" }, h("thead", {}, h("tr", {}, h("th", {}, "Practical"), h("th", {}, "Date"), h("th", {}, "Skills (max)"))), h("tbody", {}, S.labs.map(l => h("tr", {}, h("td", {}, l.title), h("td", {}, l.date || ""), h("td", {}, Object.entries(l.skills || {}).map(([k, m]) => `${k} ${m}`).join(", ")))))),
      h("br"), sumBox.cloneNode(true), h("div", { class: "sheet-foot" }, h("span", {}, "Teacher: ______________________"), h("span", {}, "Moderator: ______________________"), h("span", {}, "Date: ____________"))));
    document.body.classList.add("printing"); const done = () => { document.body.classList.remove("printing"); area.replaceChildren(); window.removeEventListener("afterprint", done); }; window.addEventListener("afterprint", done); setTimeout(() => window.print(), 150);
  };

  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "SBA helper"), h("div", { class: "row" }, classSel, status)),
    h("p", { class: "muted" }, "Record your practicals, the skills each one assesses and the marks. It saves by itself. Check your subject's syllabus for how many practicals and which skills CXC samples, and the total to scale to."),
    h("section", { class: "card" }, h("h2", {}, "1. Practicals"), labsBox, h("div", { class: "demo-buttons" }, h("button", { class: "btn", onclick: addLab }, "+ Add a practical"),
      h("button", { class: "btn secondary", onclick: (e) => ctx.busy(e.target, async () => { const docs = await import("./docs.js"); const id = await docs.newFromTemplate(ctx.api, ctx.subject, "lab"); ctx.toast?.("Lab report template made. Edit it, then share it with your class or print it."); ctx.openDoc(id); }) }, "Lab report template for students"))),
    h("section", { class: "card" }, h("h2", {}, "2. Enter marks"), gridBox),
    h("section", { class: "card" }, h("h2", {}, "3. Summary"), h("div", { class: "row wrap" }, h("label", {}, "Scale the total to (optional)", scaleIn), h("span", { class: "grow" }), h("button", { class: "btn small", onclick: print }, "Print summary sheet"), h("button", { class: "btn small secondary", onclick: csv }, "Download CSV")), sumBox),
    h("section", { class: "card" }, h("h2", {}, "What each skill looks for"), h("dl", { class: "sba-skills" }, Object.entries(SKILLS).map(([k, [name, desc]]) => [h("dt", {}, `${k}: ${name}`), h("dd", {}, desc)]))));
  drawLabs(); drawGrid(); drawSum();
}
