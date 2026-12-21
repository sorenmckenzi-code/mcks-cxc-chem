// Past CXC papers: a teacher adds a paper (upload the PDF or paste its text), the site splits it into questions,
// links each question to a syllabus topic, and those questions then appear on the matching lesson pages.
// Past papers are CXC's copyright, so they are only ever shown to the teacher's own students.
import { subjectOf, topicsFor, TOPIC_INDEX } from "./subjects.js";
import { draftKeeper } from "./autosave.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "value") el.value = v; else if (k === "checked") el.checked = !!v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const LET = "ABCDEFGH";
const SESSIONS = ["May/June", "January"];
const PAPERS = [["01", "Paper 01 (multiple choice)"], ["02", "Paper 02 (structured / essay)"], ["032", "Paper 032 (alternative to SBA)"], ["other", "Other / specimen paper"]];
const paperTitle = (p) => `CXC ${p.year || ""} ${p.session || ""} Paper ${p.paper || ""}`.replace(/\s+/g, " ").trim();
const qid = () => "pq" + Math.random().toString(36).slice(2, 9);

// ------------------------------------------------------------------ reading the paper
/** Reads the text out of a PDF in the browser (no upload anywhere). */
export async function pdfText(file, onPage) {
  const pdfjs = await import("../vendor/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    let line = "", lastY = null; const lines = [];
    for (const it of tc.items) {
      const y = it.transform ? Math.round(it.transform[5]) : lastY;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3 && line.trim()) { lines.push(line.trim()); line = ""; }
      line += (line && !line.endsWith(" ") && it.str && !it.str.startsWith(" ") ? " " : "") + it.str;
      if (it.hasEOL) { lines.push(line.trim()); line = ""; }
      lastY = y;
    }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.filter(Boolean).join("\n"));
    onPage && onPage(i, doc.numPages);
  }
  return pages.join("\n");
}

const JUNK = /^(page \d+|\d+\s*$|go on to the next page|turn over|end of test|copyright|©|-\s*\d+\s*-|if you finish before|02\d{6}|please turn over|do not write)/i;

/** Splits paper text into questions. Questions must be numbered 1, 2, 3… in order, which avoids
 *  mistaking numbers inside a question for new questions. Multiple choice options (A)–(D) are pulled out. */
export function parsePaperText(text, type = "mcq") {
  const clean = String(text || "").replace(/\r/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .split("\n").map(l => l.trim()).filter(l => l && !JUNK.test(l)).join("\n");
  const out = [];
  let pos = 0, n = 1;
  const findNum = (num, from) => {
    const re = new RegExp(`(^|\\n|\\s{2,})(${num})\\s*[.)]?\\s+(?=\\S)`, "g");
    re.lastIndex = from;
    const m = re.exec(clean);
    return m ? { at: m.index + m[1].length, body: m.index + m[0].length } : null;
  };
  let cur = findNum(1, 0);
  if (!cur) return [];
  while (cur && n <= 120) {
    const next = findNum(n + 1, cur.body);
    const chunk = clean.slice(cur.body, next ? next.at : undefined).trim();
    out.push(type === "mcq" ? splitOptions(n, chunk) : { id: qid(), n, type: "structured", text: chunk.slice(0, 6000), marks: null, topic: "", answerText: "" });
    pos = cur.body; n++; cur = next;
  }
  return out;
}
function splitOptions(n, chunk) {
  const tries = [/\(([A-D])\)\s*/g, /(?:^|\n)\s*([A-D])[.)]\s+/g, /\s([A-D])[.)]\s+/g];
  for (const re of tries) {
    const marks = [...chunk.matchAll(re)];
    // need A, B, C, D in order
    const seq = [];
    for (const m of marks) if (m[1] === LET[seq.length]) seq.push(m);
    if (seq.length >= 4) {
      const stem = chunk.slice(0, seq[0].index).trim();
      const options = seq.map((m, i) => chunk.slice(m.index + m[0].length, seq[i + 1] ? seq[i + 1].index : undefined).replace(/\s+/g, " ").trim());
      return { id: qid(), n, type: "mcq", text: stem, options: options.slice(0, 4), answer: null, marks: 1, topic: "", explanation: "" };
    }
  }
  return { id: qid(), n, type: "mcq", text: chunk, options: ["", "", "", ""], answer: null, marks: 1, topic: "", explanation: "", needsFix: true };
}
/** "1 B 2 D 3. A …" or "BDAC…" → { 1: 1, 2: 3, 3: 0 } (0 = A) */
export function parseAnswerKey(text) {
  const s = String(text || "").toUpperCase();
  const pairs = [...s.matchAll(/(\d{1,3})\s*[.):=-]?\s*([A-D])\b/g)];
  const key = {};
  if (pairs.length) for (const [, num, l] of pairs) key[Number(num)] = LET.indexOf(l);
  else [...s.replace(/[^A-D]/g, "")].forEach((l, i) => { key[i + 1] = LET.indexOf(l); });
  return key;
}

async function shrinkImage(file) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  let w = img.width, hh = img.height; const max = 1400;
  if (Math.max(w, hh) > max) { const r = max / Math.max(w, hh); w = Math.round(w * r); hh = Math.round(hh * r); }
  const c = document.createElement("canvas"); c.width = w; c.height = hh;
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, hh); g.drawImage(img, 0, 0, w, hh);
  let q = 0.85, out = c.toDataURL("image/jpeg", q);
  while (out.length > 900000 && q > 0.3) { q -= 0.1; out = c.toDataURL("image/jpeg", q); }
  return out;
}

// ------------------------------------------------------------------ screens
export async function render(root, ctx) {
  if (ctx.paperId === "new" || (ctx.paperId && ctx.user.role === "teacher")) return editor(root, ctx, ctx.paperId === "new" ? null : ctx.paperId);
  if (ctx.paperId) return practice(root, ctx, ctx.paperId);
  return list(root, ctx);
}

async function list(root, ctx) {
  const sj = subjectOf(ctx.subject), teacherView = ctx.user.role === "teacher";
  root.append(h("p", { class: "muted" }, "Loading…"));
  const papers = (await ctx.api.listPapers().catch(() => [])).sort((a, b) => (b.year || 0) - (a.year || 0) || String(a.paper).localeCompare(String(b.paper)));
  const topics = topicsFor(sj.id);
  const qs = papers.flatMap(p => (p.questions || []).map(q => ({ ...q, paper: p })));
  const count = Object.fromEntries(topics.map(t => [t.id, qs.filter(q => q.topic === t.id)]));
  const ranked = topics.filter(t => count[t.id].length).sort((a, b) => count[b.id].length - count[a.id].length);
  const card = (p) => {
    const n = (p.questions || []).length, tagged = (p.questions || []).filter(q => q.topic).length;
    const keyed = (p.questions || []).filter(q => q.type !== "mcq" || Number.isInteger(q.answer)).length;
    return h("div", { class: "card assign-row" },
      h("div", { class: "grow" },
        h("div", { class: "assign-title" }, p.title || paperTitle(p), teacherView ? h("span", { class: "chip " + (p.published ? "green" : "grey") }, p.published ? "Students can see it" : "Draft") : null),
        h("div", { class: "muted small" }, `${n} question${n === 1 ? "" : "s"}`, teacherView ? ` · ${tagged} linked to topics · ${keyed} with answers` : "")),
      h("div", { class: "row" },
        h("button", { class: "btn small", onclick: () => ctx.openPaper(p.id) }, teacherView ? "Open / edit" : "Practise"),
        teacherView ? h("button", { class: "btn small ghost", onclick: () => practiceAsTeacher(p) }, "Preview") : null,
        teacherView ? h("button", { class: "btn small danger", onclick: async (e) => {
          if (confirm(`Delete "${p.title || paperTitle(p)}" and its questions? Quizzes you already made from it stay.`)) ctx.busy(e.target, async () => { await ctx.api.deletePaper(p.id); ctx.lessonsChanged?.(); ctx.openPapers(); });
        } }, "Delete") : null));
  };
  const practiceAsTeacher = (p) => { root.replaceChildren(); practice(root, ctx, p.id, p); };
  root.replaceChildren(
    h("div", { class: "page-head" }, h("div", {}, h("h1", {}, `Past CXC papers · ${sj.name}`),
      h("p", { class: "muted" }, teacherView ? "Add past papers once — every question shows up on the right lesson page for your students, and you can build quizzes from them." : "Practise real CXC questions. They also appear on each lesson's page.")),
      teacherView ? h("button", { class: "btn", onclick: () => ctx.openPaper("new") }, "+ Add a past paper") : null),
    teacherView ? h("p", { class: "muted small" }, "Past papers are CXC's copyright, so they're only shown to students in your own classes, never on the public site.") : null,
    teacherView && ctx.openLibrary ? h("div", { class: "callout tip" }, h("div", { class: "callout-title" }, "Practice papers for every subject"),
      "Original CSEC-style Paper 1 (two sets) and Paper 2 (two sets) with full answer sheets are ready in the library. Add them to your space, then print or set them online. CXC's official free papers are on the CXC store (cxc.org).",
      h("div", { class: "demo-buttons" }, h("button", { class: "btn small", onclick: () => ctx.openLibrary() }, "Open the practice papers"))) : null,
    papers.length ? h("div", {}, papers.map(card)) : h("p", { class: "empty" }, teacherView ? "No past papers yet. Click “+ Add a past paper” — you can upload the PDF and the site splits it into questions for you." : "Your teacher hasn't added any past papers yet."),
    ranked.length ? h("section", { class: "card" }, h("h2", {}, "Which topics come up most"),
      h("p", { class: "muted small" }, `From the ${papers.length} paper${papers.length === 1 ? "" : "s"} here. Click a topic to revise it with its past questions.`),
      h("div", { class: "pp-topics" }, ranked.map(t => {
        const years = [...new Set(count[t.id].map(q => q.paper.year).filter(Boolean))].sort();
        return h("button", { class: "pp-topic", onclick: () => ctx.openLesson(t.id, "past-papers") },
          h("span", { class: "pp-bar", style: `width:${Math.round(count[t.id].length / count[ranked[0].id].length * 100)}%;background:${sj.color}` }),
          h("span", { class: "pp-t" }, `${t.n}. ${t.title}`), h("span", { class: "muted small" }, `${count[t.id].length} Q · ${years.join(", ")}`));
      }))) : null);
}

async function practice(root, ctx, id, given) {
  const p = given || (await ctx.api.listPapers()).find(x => x.id === id);
  if (!p) { root.replaceChildren(h("p", { class: "empty" }, "This paper isn't available.")); return; }
  let score = 0, tried = 0;
  const scoreLine = h("p", { class: "score-line" });
  const upd = () => { scoreLine.textContent = tried ? `${score} / ${tried} correct so far` : ""; };
  const ask = (q, extra) => ctx.openTeacher({ question: `CXC past-paper question (${paperTitle(p)}, Q${q.n}): "${q.text}"${q.options?.length ? " Options: " + q.options.map((o, i) => `${LET[i]}. ${o}`).join("; ") : ""}. ${extra}`, style: "normal", lesson: q.topic });
  const qCard = (q) => {
    const fb = h("div", { class: "pp-fb" }), imgBox = h("div");
    if (q.imageId) ctx.api.getImage(q.imageId).then(u => u && imgBox.append(h("img", { class: "q-img", src: u, alt: "Diagram" }))).catch(() => {});
    return h("div", { class: "card pp-q" },
      h("div", { class: "muted small" }, `Question ${q.n}`, q.topic && TOPIC_INDEX[q.topic] ? ` · ${TOPIC_INDEX[q.topic].title}` : ""),
      h("p", {}, q.text), imgBox,
      q.type === "mcq" ? h("div", { class: "quiz-opts" }, (q.options || []).map((o, i) => h("button", { class: "quiz-opt", onclick: (e) => {
        if (!Number.isInteger(q.answer)) { fb.replaceChildren(h("span", { class: "muted" }, "No answer added for this one yet. "), h("button", { class: "btn tiny ghost", onclick: () => ask(q, "Help me work out the answer step by step.") }, "Work it out with Prof. Atom")); return; }
        e.currentTarget.parentNode.querySelectorAll(".quiz-opt").forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add("right"); });
        tried++; if (i === q.answer) score++; else e.currentTarget.classList.add("wrong"); upd();
        fb.replaceChildren(h("strong", {}, i === q.answer ? "Correct! " : `Not quite — it's ${LET[q.answer]}. `), q.explanation || "",
          h("button", { class: "btn tiny ghost", onclick: () => ask(q, i === q.answer ? "Explain why this is right." : `I chose ${LET[i]}, but the answer is ${LET[q.answer]}. Why?`) }, "Ask Prof. Atom why"),
          q.topic && TOPIC_INDEX[q.topic] ? h("button", { class: "btn tiny ghost", onclick: () => ctx.openLesson(q.topic) }, "Revise the topic") : null);
      } }, h("b", {}, LET[i] + " "), o))) :
      h("details", {}, h("summary", {}, "Show the mark scheme"), h("p", {}, q.answerText || "No mark scheme added yet."),
        h("button", { class: "btn tiny ghost", onclick: () => ask(q, "Show me how to answer this for full marks, step by step.") }, "How do I answer this?")),
      fb);
  };
  root.replaceChildren(h("button", { class: "linkish", onclick: () => ctx.openPapers() }, "← All past papers"),
    h("div", { class: "page-head" }, h("div", {}, h("h1", {}, p.title || paperTitle(p)), scoreLine)),
    p.link ? h("p", {}, h("a", { href: p.link, target: "_blank", rel: "noopener" }, "Open the original paper")) : null,
    h("div", {}, (p.questions || []).map(qCard)));
}

let paperKeeper = null;
async function editor(root, ctx, id) {
  const sj = subjectOf(ctx.subject), topics = topicsFor(sj.id);
  root.append(h("p", { class: "muted" }, "Loading…"));
  const [papers, classes] = await Promise.all([ctx.api.listPapers().catch(() => []), ctx.api.listClasses().catch(() => [])]);
  const P = id ? JSON.parse(JSON.stringify(papers.find(x => x.id === id) || {})) : { year: new Date().getFullYear() - 1, session: "May/June", paper: "01", title: "", link: "", classIds: [], published: false, questions: [] };
  if (id && !P.id) { root.replaceChildren(h("p", { class: "empty" }, "Paper not found.")); return; }
  let dirty = false, status = "";
  const touch = () => { dirty = true; window.onbeforeunload = () => "You have unsaved changes."; keeper.changed(); };
  // Auto-save: a copy is kept on this device every few seconds; unpublished papers also save online by themselves.
  const draftBanner = h("div"), autoStatus = h("span", { class: "muted small autosave-status", "aria-live": "polite" });
  paperKeeper?.stop();
  const keeper = paperKeeper = draftKeeper(`paper:${ctx.user?.uid || "me"}:${P.id || "new"}`, () => P, {
    banner: draftBanner, status: autoStatus,
    isDifferent: (st) => JSON.stringify(st) !== JSON.stringify(P),
    onRestore: (st) => { for (const k of Object.keys(P)) delete P[k]; Object.assign(P, st); dirty = true; draw(); },
    canCloudSave: () => !!P.id && !P.published && (P.questions || []).length > 0,
    cloudSave: async () => { await ctx.api.savePaper(P); dirty = false; window.onbeforeunload = null; },
    cloudText: "Draft saved automatically",
  });
  const pasteBox = h("textarea", { rows: 6, placeholder: "Paste the text of the paper here (copy it from the PDF or a website)…" });
  const keyBox = h("textarea", { rows: 2, placeholder: "e.g. 1 B 2 D 3 A 4 C …   or just   BDAC…" });
  const fileIn = h("input", { type: "file", accept: "application/pdf,.pdf", class: "hidden" });
  const isMcq = () => P.paper === "01";

  const importText = (text) => {
    const qs = parsePaperText(text, isMcq() ? "mcq" : "structured");
    if (!qs.length) { ctx.toast("Couldn't find numbered questions (1, 2, 3 …) in that text. Check it, or add questions by hand.", "bad"); return; }
    if (P.questions.length && !confirm(`Replace the ${P.questions.length} questions already here with the ${qs.length} found?`)) { P.questions.push(...qs); }
    else P.questions = qs;
    const fix = qs.filter(q => q.needsFix).length;
    status = `Found ${qs.length} questions.` + (fix ? ` ${fix} need their options checked (marked in orange).` : "") + (ctx.api.tutorAvailable ? " Next: link them to topics." : "");
    touch(); draw();
  };
  fileIn.addEventListener("change", async () => {
    const f = fileIn.files[0]; if (!f) return;
    status = "Reading the PDF…"; draw();
    try {
      const text = await pdfText(f, (i, n) => { status = `Reading page ${i} of ${n}…`; drawStatus(); });
      if (text.replace(/\s/g, "").length < 80) { status = "This PDF looks like scanned pictures, so the text can't be read. Paste the text instead, or add the questions by hand and attach pictures."; draw(); return; }
      pasteBox.value = text; importText(text);
    } catch (e) { console.error(e); status = "Couldn't read that PDF. Try pasting the text instead."; draw(); }
    fileIn.value = "";
  });

  async function tagTopics(btn) {
    const todo = P.questions.filter(q => !q.topic);
    if (!todo.length) return ctx.toast("Every question already has a topic", "good");
    await ctx.busy(btn, async () => {
      const list = topics.map(t => `${t.id}: ${t.title}`).join("\n");
      for (let i = 0; i < todo.length; i += 15) {
        status = `Linking questions to topics… ${Math.min(i + 15, todo.length)} of ${todo.length}`; drawStatus();
        const chunk = todo.slice(i, i + 15);
        const text = await ctx.api.askTutor({ mode: "tagtopics", topics: list,
          items: chunk.map(q => `${q.n}. ${String(q.text).slice(0, 260)}${q.options?.some(Boolean) ? " | " + q.options.join(" / ").slice(0, 160) : ""}`).join("\n") });
        let map = {};
        try { const a = text.indexOf("{"), b = text.lastIndexOf("}"); map = JSON.parse(text.slice(a, b + 1)); } catch (e) { map = {}; }
        for (const q of chunk) { const t = String(map[q.n] || map[String(q.n)] || "").trim().toUpperCase(); if (TOPIC_INDEX[t] && TOPIC_INDEX[t].subject === sj.id) q.topic = t; }
      }
      const done = P.questions.filter(q => q.topic).length;
      status = `${done} of ${P.questions.length} questions linked to topics. Check them below — change any that look wrong.`;
      touch(); draw();
    });
  }

  async function save(btn, publish) {
    if (!P.questions.length) return ctx.toast("Add at least one question", "bad");
    if (publish !== undefined) P.published = publish;
    P.title = P.title?.trim() || paperTitle(P);
    for (const q of P.questions) { if (q.type === "mcq") q.options = (q.options || []).map(o => String(o || "").trim()); delete q.needsFix; }
    await ctx.busy(btn, async () => {
      const newId = await ctx.api.savePaper(P);
      P.id = newId; dirty = false; keeper.saved(); window.onbeforeunload = null; ctx.lessonsChanged?.();
      ctx.toast(P.published ? "Saved — your students can see these questions on their lessons" : "Saved as a draft", "good");
      draw();
    });
  }

  const statusEl = h("div");
  const drawStatus = () => statusEl.replaceChildren(status ? h("div", { class: "pp-status" }, status) : "");

  const qCard = (q, i) => {
    const imgBox = h("div", { class: "row" });
    if (q.imageId) ctx.api.getImage(q.imageId).then(u => u && imgBox.prepend(h("img", { class: "q-img small", src: u, alt: "" }))).catch(() => {});
    const imgIn = h("input", { type: "file", accept: "image/*", class: "hidden", onchange: async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const data = await shrinkImage(f); if (q.imageId) await ctx.api.deleteImage(q.imageId).catch(() => {}); q.imageId = await ctx.api.saveImage(data); touch(); draw(); }
      catch (err) { ctx.toast("Couldn't add that picture: " + (err.message || err), "bad"); }
    } });
    return h("div", { class: "card q-edit" + (q.needsFix ? " pp-fix" : "") },
      h("div", { class: "q-edit-head" },
        h("strong", {}, "Q"), h("input", { type: "number", class: "narrow", value: q.n, min: 1, oninput: (e) => { q.n = Number(e.target.value) || q.n; touch(); } }),
        h("select", { onchange: (e) => { q.type = e.target.value; if (q.type === "mcq" && !q.options) q.options = ["", "", "", ""]; touch(); draw(); } },
          [["mcq", "Multiple choice"], ["structured", "Structured / essay"]].map(([v, l]) => h("option", { value: v, selected: q.type === v }, l))),
        h("label", { class: "inline" }, "Marks", h("input", { type: "number", min: 0, class: "narrow", value: q.marks ?? "", oninput: (e) => { q.marks = e.target.value === "" ? null : Number(e.target.value); touch(); } })),
        h("div", { class: "row tight" }, h("button", { class: "btn tiny danger", type: "button", onclick: () => { if (confirm("Delete this question?")) { P.questions.splice(i, 1); touch(); draw(); } } }, "Delete"))),
      h("label", {}, "Question", h("textarea", { rows: q.type === "mcq" ? 2 : 4, value: q.text || "", oninput: (e) => { q.text = e.target.value; touch(); } })),
      q.type === "mcq" ? h("div", { class: "options-edit" }, (q.options || []).map((o, j) => h("div", { class: "opt-row" },
        h("label", { class: "radio", title: "Correct answer" }, h("input", { type: "radio", name: "pp-" + q.id, checked: q.answer === j, onchange: () => { q.answer = j; touch(); } }), LET[j]),
        h("input", { type: "text", value: o, oninput: (e) => { q.options[j] = e.target.value; touch(); } }))),
        h("p", { class: "muted small" }, Number.isInteger(q.answer) ? `Answer: ${LET[q.answer]}` : "Tick the correct answer (or paste the answer key above).")) :
        h("label", {}, "Mark scheme / model answer (optional)", h("textarea", { rows: 3, value: q.answerText || "", oninput: (e) => { q.answerText = e.target.value; touch(); } })),
      h("div", { class: "row wrap" },
        h("label", { class: "grow" }, "Topic (lesson it appears on)", h("select", { onchange: (e) => { q.topic = e.target.value; touch(); } },
          h("option", { value: "" }, "— not linked —"), topics.map(t => h("option", { value: t.id, selected: q.topic === t.id }, `${t.n}. ${t.title}`)))),
        q.type === "mcq" ? h("label", { class: "grow" }, "Why the answer is right (optional)", h("input", { type: "text", value: q.explanation || "", oninput: (e) => { q.explanation = e.target.value; touch(); } })) : null),
      h("div", { class: "row" }, imgBox, imgIn, h("button", { class: "btn tiny ghost", type: "button", onclick: () => imgIn.click() }, q.imageId ? "Change picture" : "Add a picture (diagram, graph, table)"),
        q.imageId ? h("button", { class: "btn tiny ghost", type: "button", onclick: async () => { await ctx.api.deleteImage(q.imageId).catch(() => {}); delete q.imageId; touch(); draw(); } }, "Remove picture") : null));
  };

  function draw() {
    const mcqs = P.questions.filter(q => q.type === "mcq" && Number.isInteger(q.answer));
    root.replaceChildren(
      h("button", { class: "linkish", onclick: () => { if (!dirty || confirm("Leave without saving?")) { window.onbeforeunload = null; ctx.openPapers(); } } }, "← All past papers"),
      draftBanner,
      h("div", { class: "page-head" }, h("h1", {}, P.id ? (P.title || paperTitle(P)) : `Add a past paper · ${sj.name}`), autoStatus),
      h("div", { class: "card" },
        h("div", { class: "row wrap" },
          h("label", {}, "Year", h("input", { type: "number", min: 1990, max: 2100, class: "narrow", value: P.year, oninput: (e) => { P.year = Number(e.target.value); touch(); } })),
          h("label", {}, "Sitting", h("select", { onchange: (e) => { P.session = e.target.value; touch(); } }, SESSIONS.map(s => h("option", { value: s, selected: P.session === s }, s)))),
          h("label", {}, "Paper", h("select", { onchange: (e) => { P.paper = e.target.value; touch(); draw(); } }, PAPERS.map(([v, l]) => h("option", { value: v, selected: P.paper === v }, l)))),
          h("label", { class: "grow" }, "Title (optional)", h("input", { type: "text", value: P.title || "", placeholder: paperTitle(P), oninput: (e) => { P.title = e.target.value; touch(); } }))),
        h("label", {}, "Link to the original PDF (optional — e.g. a Google Drive link shared with your students)", h("input", { type: "url", value: P.link || "", placeholder: "https://drive.google.com/…", oninput: (e) => { P.link = e.target.value.trim(); touch(); } })),
        h("fieldset", {}, h("legend", {}, "Which classes can see it? (none ticked = all your classes)"),
          classes.filter(c => !c.archived).map(c => h("label", { class: "check" }, h("input", { type: "checkbox", checked: (P.classIds || []).includes(c.id), onchange: (e) => {
            P.classIds = e.target.checked ? [...new Set([...(P.classIds || []), c.id])] : (P.classIds || []).filter(x => x !== c.id); touch(); } }), c.name)))),
      h("div", { class: "card" }, h("h2", {}, "1. Put the questions in"),
        h("p", { class: "muted small" }, "Upload the PDF and the site reads the questions out of it (the file stays on your computer). Or paste the text. Questions must be numbered 1, 2, 3 …"),
        h("div", { class: "row" }, h("button", { class: "btn", type: "button", onclick: () => fileIn.click() }, "Upload the PDF"), fileIn,
          h("button", { class: "btn secondary", type: "button", onclick: () => { P.questions.push(isMcq() ? { id: qid(), n: P.questions.length + 1, type: "mcq", text: "", options: ["", "", "", ""], answer: null, marks: 1, topic: "" } : { id: qid(), n: P.questions.length + 1, type: "structured", text: "", marks: null, topic: "", answerText: "" }); touch(); draw(); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 0); } }, "+ Add a question by hand")),
        h("details", {}, h("summary", {}, "Paste the text instead"), pasteBox, h("button", { class: "btn small", type: "button", onclick: () => importText(pasteBox.value) }, "Split into questions")),
        statusEl),
      P.questions.length ? h("div", { class: "card" }, h("h2", {}, "2. Answers and topics"),
        isMcq() ? h("div", {}, h("label", {}, "Answer key (optional)", keyBox),
          h("button", { class: "btn small", type: "button", onclick: () => {
            const k = parseAnswerKey(keyBox.value); let n = 0;
            for (const q of P.questions) if (k[q.n] !== undefined && q.type === "mcq") { q.answer = k[q.n]; n++; }
            ctx.toast(n ? `Answers added to ${n} questions` : "Couldn't read that answer key", n ? "good" : "bad"); touch(); draw();
          } }, "Apply answer key")) : null,
        h("div", { class: "row" },
          ctx.api.tutorAvailable ? h("button", { class: "btn secondary", type: "button", onclick: (e) => tagTopics(e.target) }, "Link questions to topics (AI)") : null,
          h("span", { class: "muted small" }, `${P.questions.filter(q => q.topic).length} of ${P.questions.length} linked to topics · ${mcqs.length} multiple choice with answers`))) : null,
      h("div", {}, P.questions.map(qCard)),
      h("div", { class: "sticky-actions" },
        mcqs.length && ctx.showEditorWith ? h("button", { class: "btn ghost", type: "button", onclick: async () => {
          if (dirty && !confirm("Save this paper first? Click OK to continue without saving.")) return;
          const { toEditorItem } = await import("./cxc-quiz.js");
          const items = mcqs.map(q => { const it = toEditorItem({ text: q.text, options: q.options, answer: q.answer, why: q.explanation || "", wrongWhy: q.options.map(() => ""), profile: "KC", topicTitle: TOPIC_INDEX[q.topic]?.title || "" }, q.topic || "");
            it.q.source = `${paperTitle(P)} Q${q.n}`; if (q.imageId) it.q.imageId = q.imageId; return it; });
          window.onbeforeunload = null;
          ctx.showEditorWith({ items, title: `${P.title || paperTitle(P)} (practice)`, timeLimitMin: P.paper === "01" ? Math.round(items.length * 1.25) : null });
        } }, `Make a quiz/test from it (${mcqs.length})`) : null,
        h("button", { class: "btn ghost", type: "button", onclick: (e) => save(e.target, false) }, "Save as draft"),
        h("button", { class: "btn", type: "button", onclick: (e) => save(e.target, true) }, P.published ? "Save" : "Save & show to students")));
    drawStatus();
  }
  draw();
}
