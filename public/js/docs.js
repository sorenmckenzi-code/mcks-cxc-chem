// Documents: editable, printable documents for teachers — lesson plans, worksheets, schemes of work, notes,
// SBA lab reports and letters. Word-processor editor, templates, a lesson plan generator built from the syllabus
// content, auto-save, Print, Save as Word / PDF, and "Share with my classes" (students can read and print it).
import { subjectOf, topicsFor, TOPIC_INDEX } from "./subjects.js";
import { draftKeeper } from "./autosave.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "value") el.value = v; else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const KINDS = { plan: "Lesson plan", worksheet: "Worksheet", scheme: "Scheme of work", notes: "Notes / handout", lab: "SBA lab report", letter: "Letter", other: "Document" };

// ---------- safe HTML: only simple formatting survives (no scripts, no event handlers)
const OK_TAGS = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "S", "H1", "H2", "H3", "H4", "UL", "OL", "LI", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "BLOCKQUOTE", "HR", "SUB", "SUP", "SPAN", "DIV", "IMG", "A", "FONT", "MARK"]);
export function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  const walk = (node) => {
    for (const el of [...node.children]) {
      if (!OK_TAGS.has(el.tagName)) { if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "LINK", "META"].includes(el.tagName)) { el.remove(); continue; } el.replaceWith(...el.childNodes); continue; }
      for (const at of [...el.attributes]) {
        const n = at.name.toLowerCase(), v = at.value;
        const keep = (n === "data-img") || (n === "colspan" || n === "rowspan") || (n === "href" && el.tagName === "A" && /^https?:/i.test(v)) || (n === "style" && !/url\(|expression|javascript/i.test(v)) || (n === "class" && /^doc-/.test(v));
        if (!keep) el.removeAttribute(at.name);
      }
      if (el.tagName === "A") { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener"); }
      if (el.tagName === "IMG" && !el.getAttribute("data-img")) { el.remove(); continue; }
      walk(el);
    }
  };
  walk(doc.body.firstChild);
  return doc.body.firstChild.innerHTML;
}
/** Pictures are stored separately (images collection); the document keeps <img data-img="id">. */
async function fillImages(root, api) {
  await Promise.all([...root.querySelectorAll("img[data-img]")].map(async img => { try { const u = await api.getImage(img.getAttribute("data-img")); if (u) img.src = u; } catch (e) {} }));
}

// ---------- templates
const lines = (n) => Array.from({ length: n }, () => "<p>&nbsp;</p>").join("");
const TEMPLATES = {
  blank: ["Blank document", "other", () => `<h1>Untitled document</h1><p>Start typing…</p>`],
  worksheet: ["Worksheet", "worksheet", (sj) => `<h1>Worksheet: [topic]</h1><p><b>${esc(sj.name)}</b> &nbsp; Name: ____________________ &nbsp; Class: ________ &nbsp; Date: ________</p><h2>Part A: Multiple choice</h2><ol><li>Question… (A) … (B) … (C) … (D) …</li><li>Question…</li></ol><h2>Part B: Structured questions</h2><ol><li>Question… <i>[3 marks]</i>${lines(3)}</li><li>Question… <i>[4 marks]</i>${lines(4)}</li></ol>`],
  scheme: ["Scheme of work (term)", "scheme", (sj) => `<h1>Scheme of work: ${esc(sj.name)}</h1><p>Class: ________ &nbsp; Term: ________ &nbsp; Teacher: ________</p><table><thead><tr><th>Week</th><th>Topic</th><th>Objectives</th><th>Activities</th><th>Resources</th><th>Assessment</th></tr></thead><tbody>${Array.from({ length: 12 }, (_, i) => `<tr><td>${i + 1}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table>`],
  lab: ["SBA lab report", "lab", (sj) => `<h1>Lab report</h1><p><b>${esc(sj.name)}</b> &nbsp; Name: ____________________ &nbsp; Date: ________</p><p><b>Skill(s) assessed:</b> ORR / MM / AI / PD (circle)</p><h2>Title</h2><p></p><h2>Aim</h2><p></p><h2>Hypothesis</h2><p>(for planning and design labs)</p><h2>Apparatus and materials</h2><ul><li></li></ul><h2>Method</h2><ol><li>Written in past tense, passive voice.</li></ol><h2>Variables</h2><p>Manipulated: &nbsp; Responding: &nbsp; Controlled:</p><h2>Results</h2><table><thead><tr><th>Trial</th><th>Reading 1</th><th>Reading 2</th><th>Average</th></tr></thead><tbody><tr><td>1</td><td></td><td></td><td></td></tr><tr><td>2</td><td></td><td></td><td></td></tr></tbody></table><h2>Calculations / graph</h2><p></p><h2>Discussion</h2><p>Explain the results using theory. Compare with expected values.</p><h2>Sources of error and precautions</h2><ul><li></li></ul><h2>Limitations</h2><p></p><h2>Conclusion</h2><p>Relate it back to the aim.</p>`],
  letter: ["Letter to parents", "letter", (sj) => `<p>${new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p><p>Dear Parent / Guardian,</p><p>I am writing to let you know about … in ${esc(sj.name)}.</p><p>…</p><p>Thank you for your support.</p><p>Yours sincerely,</p><p>____________________<br>${esc(sj.name)} teacher</p>`],
};

/** Makes a new document from a template and returns its id. */
export async function newFromTemplate(api, subject, tplKey) {
  const [name, kind, fn] = TEMPLATES[tplKey] || TEMPLATES.blank;
  return api.saveDoc({ title: tplKey === "blank" ? "Untitled document" : name, kind, html: fn(subjectOf(subject)), subject, published: false, classIds: [] });
}

/** Builds a full lesson plan from the syllabus content for a topic. */
export async function lessonPlanHtml({ subject, topicId, className, minutes, date, teacher, lessons }) {
  const lib = await import("./library.js"); const { simsForTopic } = await import("./sims.js");
  const d = await lib.topicData(subject, topicId); const sj = subjectOf(subject); const t = TOPIC_INDEX[topicId] || { title: "Topic" };
  if (!d) throw new Error("No content for that topic yet.");
  const sims = simsForTopic(topicId).filter(x => x.subjects.includes(subject)).slice(0, 2);
  const notes = (d.n || []).slice(0, 6), qs = (d.q || []).slice(0, 4), hw = (d.hw || []).slice(0, 2);
  const m = Number(minutes) || 60, starter = Math.max(5, Math.round(m * 0.12)), plenary = Math.max(5, Math.round(m * 0.13)), main = m - starter - plenary;
  const verb = (hd) => /cycle|process|how|transport|reproduction|digestion|respiration/i.test(hd) ? "describe" : /calcul|law|formula|equation|density|power|energy|moment|ratio/i.test(hd) ? "use and apply" : "explain";
  const obj = notes.map(([hd]) => `<li>${verb(hd)} ${esc(hd.toLowerCase())};</li>`).join("") + (qs.length ? `<li>answer CSEC-style questions on ${esc(t.title.toLowerCase())}.</li>` : "");
  const steps = notes.map(([hd, tx], i) => `<tr><td>${Math.round(main / Math.max(1, notes.length))} min</td><td><b>${esc(hd)}</b><br>${esc(tx)}</td><td>${i === 0 ? "Show the explainer animation, pause to question the class." : i === 1 && sims[0] ? `Pairs use the “${esc(sims[0].title)}” simulation (Virtual lab) and record what they observe.` : i % 2 ? "Think–pair–share: students explain the idea to a partner using one key word." : "Teacher explains with a labelled diagram on the board; students copy and annotate."}</td><td>Questioning; check understanding with a show of hands / mini whiteboards.</td></tr>`).join("");
  const mcq = qs.map(([q, o, a, why], i) => `<li>${esc(q)}<br>(A) ${esc(o[0])} &nbsp; (B) ${esc(o[1])} &nbsp; (C) ${esc(o[2])} &nbsp; (D) ${esc(o[3])}</li>`).join("");
  const key = qs.map(([q, o, a], i) => `${i + 1}: ${"ABCD"[a]}`).join(" &nbsp; ");
  return `<h1>Lesson plan: ${esc(t.title)}</h1>
<table><tbody><tr><th>Subject</th><td>${esc(sj.name)} (CSEC)</td><th>Class</th><td>${esc(className || "")}</td></tr><tr><th>Date</th><td>${esc(date || "")}</td><th>Duration</th><td>${m} minutes${lessons > 1 ? ` (lesson 1 of ${lessons})` : ""}</td></tr><tr><th>Teacher</th><td>${esc(teacher || "")}</td><th>Syllabus unit</th><td>${esc(t.unit || "")}</td></tr></tbody></table>
<h2>Summary</h2><p>${esc(d.s || "")}</p>
<h2>Specific objectives</h2><p>By the end of the lesson, students should be able to:</p><ol>${obj}</ol>
<h2>Prior knowledge</h2><p>Students should already know the basic ideas from the previous topic in ${esc(t.unit || "this unit")}. Ask two quick questions to check.</p>
${d.k?.length ? `<h2>Key vocabulary</h2><ul>${d.k.map(([w, mm]) => `<li><b>${esc(w)}</b>${mm ? ": " + esc(mm) : ""}</li>`).join("")}</ul>` : ""}
<h2>Materials and resources</h2><ul><li>Whiteboard, markers, textbook</li><li>Explainer animation: “${esc(t.title)}” (Ready-made library / Teacher tools → Whiteboard animator)</li>${sims.map(x => `<li>Virtual lab simulation: “${esc(x.title)}”</li>`).join("")}<li>Worksheet / quiz: “Quiz: ${esc(t.title)}” (Ready-made library)</li></ul>
<h2>Lesson procedure</h2>
<table><thead><tr><th>Time</th><th>Content</th><th>Teacher and student activities</th><th>Assessment</th></tr></thead><tbody>
<tr><td>${starter} min</td><td><b>Starter</b></td><td>Hook: ${esc(qs[0]?.[0] || "a real-life question about " + t.title.toLowerCase())} Students answer on mini whiteboards; discuss answers.</td><td>Prior knowledge check</td></tr>
${steps}
<tr><td>${plenary} min</td><td><b>Plenary</b></td><td>Exit ticket: the multiple-choice questions below. Recap the objectives; students rate their confidence (traffic lights).</td><td>Exit ticket</td></tr></tbody></table>
<h2>Differentiation</h2><ul><li><b>Support:</b> key-word list, labelled diagram to complete, pair with a confident partner.</li><li><b>Extension:</b> the structured homework question below in class, or explain the idea using a new Caribbean example.</li></ul>
${d.tip ? `<h2>Exam tip to share</h2><p>${esc(d.tip)}</p>` : ""}
${mcq ? `<h2>Assessment: exit ticket</h2><ol>${mcq}</ol><p><i>Answers: ${key}</i></p>` : ""}
${hw.length ? `<h2>Homework</h2><ol>${hw.map(([q, mk, sch]) => `<li>${esc(q)} <i>[${mk} marks]</i><br><small>Mark scheme: ${esc(sch)}</small></li>`).join("")}</ol>` : ""}
<h2>Evaluation (after the lesson)</h2><p>What went well: </p><p>What to change next time: </p><p>Students to follow up: </p>`;
}

// ---------- output: print and Word
const DOC_CSS = `body{font-family:Calibri,Arial,sans-serif;font-size:11pt}h1{font-size:18pt}h2{font-size:13pt;margin-top:12pt}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:4pt;vertical-align:top;text-align:left}th{background:#eef2f7}img{max-width:100%}`;
function printHtml(title, html) {
  const area = document.getElementById("print-area");
  area.replaceChildren(h("div", { class: "doc-print" }, h("div", { class: "doc-body", html })));
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); area.replaceChildren(); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done); setTimeout(() => window.print(), 150);
}
function wordHtml(title, html) {
  const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOC_CSS}</style></head><body>${html}</body></html>`;
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff", doc], { type: "application/msword" }));
  a.download = (title || "document").replace(/[^\w\- ]+/g, "").trim().slice(0, 60) + ".doc"; document.body.append(a); a.click(); a.remove();
}
async function renderedHtml(html, api) { const box = h("div", { html: cleanHtml(html) }); await fillImages(box, api); return box.innerHTML; }

// ---------- the pages
export async function render(root, ctx) {
  const teacher = ctx.user.role === "teacher";
  if (ctx.docId) return teacher ? editDoc(root, ctx, ctx.docId) : viewDoc(root, ctx, ctx.docId);
  if (ctx.newPlan) return planForm(root, ctx);
  root.replaceChildren(h("p", { class: "muted" }, "Loading…"));
  const list = (await ctx.api.listDocs().catch(e => { ctx.toast?.(e.message, "bad"); return []; })).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const sj = subjectOf(ctx.subject);
  if (!teacher) {
    root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Handouts"), h("p", { class: "muted" }, "Notes and worksheets from your teacher. Open one to read or print it.")),
      list.length ? h("div", { class: "lib-grid" }, list.map(d => h("button", { class: "lib-card lib-card-btn", onclick: () => ctx.openDoc(d.id) }, h("span", { class: "lib-kind" }, KINDS[d.kind] || "Document"), h("strong", {}, d.title || "Untitled")))) : h("p", { class: "empty" }, "No handouts yet."));
    return;
  }
  const create = async (tplKey) => { const [name, kind, fn] = TEMPLATES[tplKey]; const html = fn(sj); const id = await ctx.api.saveDoc({ title: tplKey === "blank" ? "Untitled document" : name, kind, html, subject: ctx.subject, published: false, classIds: [] }); ctx.openDoc(id); };
  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "Documents"), h("p", { class: "muted" }, `${sj.name}: lesson plans, worksheets, schemes of work, lab reports and letters. Edit them here, print them, or save them as Word or PDF. They save by themselves as you type.`)),
    h("section", { class: "card" }, h("h2", {}, "Make a new document"),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn", onclick: () => ctx.openDocPlan() }, "Lesson plan generator"),
        Object.entries(TEMPLATES).map(([k, [name]]) => h("button", { class: "btn secondary", onclick: (e) => ctx.busy(e.target, () => create(k)) }, name)))),
    h("section", { class: "card" }, h("h2", {}, `Your documents (${list.length})`),
      list.length ? h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Title", "Type", "Shared", "Changed", ""].map(x => h("th", {}, x)))),
        h("tbody", {}, list.map(d => h("tr", {}, h("td", {}, h("button", { class: "linkish", onclick: () => ctx.openDoc(d.id) }, d.title || "Untitled")), h("td", {}, KINDS[d.kind] || "Document"),
          h("td", {}, d.published ? h("span", { class: "chip green" }, "With students") : h("span", { class: "chip grey" }, "Only you")), h("td", { class: "muted small" }, d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : ""),
          h("td", { class: "actions" }, h("button", { class: "btn tiny ghost", onclick: async (e) => { if (!confirm(`Delete "${d.title}"?`)) return; await ctx.busy(e.target, async () => { await ctx.api.deleteDoc(d.id); render(root, ctx); }); } }, "Delete"))))))
        : h("p", { class: "muted" }, "No documents yet. Try the lesson plan generator.")));
}

function planForm(root, ctx) {
  const topics = topicsFor(ctx.subject);
  const topic = h("select", {}, topics.map(t => h("option", { value: t.id }, `${t.n}. ${t.title}`)));
  const cls = h("input", { type: "text", placeholder: "e.g. Grade 10 (10A)" });
  const mins = h("select", {}, [35, 40, 60, 70, 80, 120].map(m => h("option", { value: m, selected: m === 60 }, `${m} minutes`)));
  const date = h("input", { type: "date", value: new Date().toISOString().slice(0, 10) });
  const preview = h("div", { class: "doc-page" });
  const make = async () => { preview.innerHTML = await lessonPlanHtml({ subject: ctx.subject, topicId: topic.value, className: cls.value, minutes: mins.value, date: date.value, teacher: ctx.user.name }); };
  root.replaceChildren(h("button", { class: "linkish", onclick: () => ctx.openDocs() }, "← All documents"),
    h("div", { class: "page-head" }, h("h1", {}, "Lesson plan generator"), h("p", { class: "muted" }, "Pick a topic. The plan is filled in from the syllabus content: objectives, timed activities, the explainer animation, simulations, an exit ticket with answers, homework with a mark scheme and differentiation. You can edit every word afterwards.")),
    h("div", { class: "card" }, h("div", { class: "row wrap" }, h("label", { class: "grow" }, "Topic", topic), h("label", {}, "Class", cls), h("label", {}, "Length", mins), h("label", {}, "Date", date)),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn secondary", onclick: (e) => ctx.busy(e.target, make) }, "Preview the plan"),
        h("button", { class: "btn", onclick: (e) => ctx.busy(e.target, async () => { await make(); const t = TOPIC_INDEX[topic.value]; const id = await ctx.api.saveDoc({ title: `Lesson plan: ${t?.title || ""}`, kind: "plan", html: preview.innerHTML, subject: ctx.subject, topic: topic.value, published: false, classIds: [] }); ctx.toast?.("Lesson plan saved in Documents"); ctx.openDoc(id); }) }, "Make it and open the editor"))),
    preview);
}

async function viewDoc(root, ctx, id) {
  const d = await ctx.api.getDoc(id).catch(() => null);
  if (!d) { root.replaceChildren(h("p", { class: "empty" }, "That document isn't available.")); return; }
  const page = h("div", { class: "doc-page", html: cleanHtml(d.html) }); fillImages(page, ctx.api);
  root.replaceChildren(h("button", { class: "linkish", onclick: () => ctx.openDocs() }, "← All handouts"), h("div", { class: "demo-buttons doc-actions" }, h("button", { class: "btn small", onclick: async () => printHtml(d.title, await renderedHtml(d.html, ctx.api)) }, "Print"), h("button", { class: "btn small secondary", onclick: async () => wordHtml(d.title, await renderedHtml(d.html, ctx.api)) }, "Save as Word")), page);
}

async function editDoc(root, ctx, id) {
  root.replaceChildren(h("p", { class: "muted" }, "Opening…"));
  const [d, classes] = await Promise.all([ctx.api.getDoc(id).catch(() => null), ctx.api.listClasses().catch(() => [])]);
  if (!d) { root.replaceChildren(h("p", { class: "empty" }, "That document isn't available.")); return; }
  const status = h("span", { class: "muted small autosave-status", "aria-live": "polite" }, "Saved");
  const title = h("input", { type: "text", class: "doc-title-in", value: d.title || "", "aria-label": "Title", oninput: () => { d.title = title.value; changed(); } });
  const page = h("div", { class: "doc-page doc-edit", contenteditable: "true", spellcheck: "true", html: cleanHtml(d.html) });
  fillImages(page, ctx.api);
  const banner = h("div");
  const snapshot = () => { const c = page.cloneNode(true); c.querySelectorAll("img[data-img]").forEach(i => i.removeAttribute("src")); return cleanHtml(c.innerHTML); };
  const keeper = draftKeeper(`doc:${ctx.user.uid}:${id}`, () => ({ title: d.title, html: snapshot() }), {
    banner, status, isDifferent: (st) => st.html !== cleanHtml(d.html) || st.title !== d.title,
    onRestore: (st) => { d.title = st.title; title.value = st.title; page.innerHTML = cleanHtml(st.html); fillImages(page, ctx.api); },
    cloudSave: async () => { d.html = snapshot(); await ctx.api.saveDoc({ ...d }); }, cloudDelay: 4000, cloudText: "All changes saved",
  });
  function changed() { status.textContent = "Saving…"; keeper.changed(); }
  page.addEventListener("input", changed);
  const cmd = (c, v = null) => { page.focus(); document.execCommand(c, false, v); changed(); };
  const tb = (label, title, fn) => h("button", { class: "btn tiny ghost", type: "button", title, onmousedown: (e) => e.preventDefault(), onclick: fn }, label);
  const block = h("select", { "aria-label": "Text style", onchange: (e) => { cmd("formatBlock", e.target.value); e.target.value = ""; } }, [["", "Text style…"], ["P", "Normal text"], ["H1", "Big heading"], ["H2", "Heading"], ["H3", "Small heading"], ["BLOCKQUOTE", "Quote / note"]].map(([v, l]) => h("option", { value: v }, l)));
  const imgIn = h("input", { type: "file", accept: "image/*", class: "hidden", onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return; status.textContent = "Adding picture…";
    try { const data = await shrink(f); const iid = await ctx.api.saveImage(data); cmd("insertHTML", `<img data-img="${iid}" src="${data}" alt="">`); } catch (x) { ctx.toast?.("Couldn't add the picture: " + x.message, "bad"); }
    e.target.value = ""; } });
  const toolbar = h("div", { class: "doc-toolbar", role: "toolbar", "aria-label": "Formatting" }, block,
    tb(h("b", {}, "B"), "Bold", () => cmd("bold")), tb(h("i", {}, "I"), "Italic", () => cmd("italic")), tb(h("u", {}, "U"), "Underline", () => cmd("underline")),
    tb("x²", "Superscript", () => cmd("superscript")), tb("x₂", "Subscript", () => cmd("subscript")),
    tb("• List", "Bullet list", () => cmd("insertUnorderedList")), tb("1. List", "Numbered list", () => cmd("insertOrderedList")),
    tb("Table", "Insert a table", () => { const r = Math.min(20, Number(prompt("How many rows?", "3")) || 0), c = Math.min(8, Number(prompt("How many columns?", "3")) || 0); if (r && c) cmd("insertHTML", `<table><tbody>${Array.from({ length: r }, (_, i) => `<tr>${Array.from({ length: c }, () => i ? "<td>&nbsp;</td>" : "<th>&nbsp;</th>").join("")}</tr>`).join("")}</tbody></table><p></p>`); }),
    tb("Answer lines", "Lines for students to write on", () => cmd("insertHTML", `<p>&nbsp;</p>`.repeat(1) + `<div class="doc-lines">${"<p>________________________________________________________________</p>".repeat(3)}</div><p></p>`)),
    h("label", { class: "btn tiny ghost file-btn", title: "Insert a picture" }, "Picture", imgIn),
    tb("Line", "Horizontal line", () => cmd("insertHorizontalRule")), tb("Undo", "Undo", () => cmd("undo")), tb("Redo", "Redo", () => cmd("redo")));
  const share = h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!d.published, onchange: async (e) => { d.published = e.target.checked; d.html = snapshot(); await ctx.api.saveDoc({ ...d }); keeper.saved(); ctx.toast?.(d.published ? "Students in your classes can now read and print it" : "Only you can see it now"); } }), "Share with my classes (students can read and print it)");
  root.replaceChildren(h("button", { class: "linkish", onclick: async () => { if (keeper.dirty) { d.html = snapshot(); await ctx.api.saveDoc({ ...d }).catch(() => {}); keeper.saved(); } keeper.stop(); ctx.openDocs(); } }, "← All documents"),
    banner, h("div", { class: "doc-head" }, title, status),
    h("div", { class: "demo-buttons doc-actions" }, h("button", { class: "btn small", onclick: () => printHtml(d.title, snapshotWithImages()) }, "Print"), h("button", { class: "btn small secondary", onclick: () => wordHtml(d.title, snapshotWithImages()) }, "Save as Word"),
      h("button", { class: "btn small secondary", onclick: () => printHtml(d.title, snapshotWithImages()) }, "Save as PDF"), share),
    h("p", { class: "muted small" }, "Save as PDF: in the print window choose “Save as PDF” as the printer."),
    toolbar, page);
  function snapshotWithImages() { return cleanHtml(page.innerHTML).replace(/<img data-img="([^"]+)"[^>]*>/g, (m0, iid) => { const im = page.querySelector(`img[data-img="${iid}"]`); return im?.src ? `<img src="${im.src}">` : ""; }); }
}
async function shrink(file) {
  if (!/^image\//.test(file.type)) throw new Error("Please choose a picture (JPG or PNG).");
  const bmp = await createImageBitmap(file); let max = 1400, q = 0.82, out = "";
  for (let i = 0; i < 6; i++) { const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); out = c.toDataURL("image/jpeg", q); if (out.length < 700000) return out; max *= 0.75; q -= 0.08; }
  return out;
}
