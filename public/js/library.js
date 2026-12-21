// Ready-made library: lessons, explainer animations, quizzes, homework and exam-style tests for every subject.
// Teachers preview anything, then choose "Add to my space". Copies are drafts tagged with lib = { id, hash },
// so "Update subject" can find new and changed items. Anything marked "Keep as is" (lock: true) is never changed.
import { h } from "./sims-kit.js";
import { subjectOf, topicsFor, TOPIC_INDEX } from "./subjects.js";

const LOADERS = {
  biology: () => import("./lib-biology.js"), physics: () => import("./lib-physics.js"), agriculture: () => import("./lib-agriculture.js"),
  hsb: () => import("./lib-hsb.js"), "integrated-science": () => import("./lib-integrated.js"), "environmental-science": () => import("./lib-environmental.js"),
  mathematics: () => import("./lib-mathematics.js"), "english-a": () => import("./lib-english-a.js"), "information-technology": () => import("./lib-information-technology.js"),
  geography: () => import("./lib-geography.js"), "principles-of-business": () => import("./lib-principles-of-business.js"),
};
const KIND = { lesson: "Lesson", animation: "Explainer animation", quiz: "Topic quiz", homework: "Homework", test: "Test", exam: "Practice exam", sim: "Simulation" };
const hash = (o) => { const s = JSON.stringify(o); let a = 5381; for (let i = 0; i < s.length; i++) a = ((a << 5) + a + s.charCodeAt(i)) | 0; return (a >>> 0).toString(36); };
const shuffleOpts = (opts, ans) => { const idx = opts.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } return { options: idx.map(i => opts[i]), answer: idx.indexOf(ans) }; };

// ------------------------------------------------------------------ building items from the topic data
async function loadTopics(subject) {
  const topics = topicsFor(subject);
  if (subject === "chemistry") {
    const [{ BANK }, A, B, C] = await Promise.all([import("./bank.js"), import("./lessons-a.js"), import("./lessons-b.js"), import("./lessons-c.js")]);
    const lessons = [...A.LESSONS_A, ...B.LESSONS_B, ...C.LESSONS_C];
    return topics.map(t => {
      const l = lessons.find(x => x.id === t.id); const qs = BANK.filter(q => q.topic === t.id);
      return { t, chem: { lesson: l, qs }, s: l?.summary || l?.hook || "", q: qs.map(q => [q.text, q.options, q.answer, q.why || "", q.wrongWhy, q.tip]), hw: [] };
    });
  }
  const [mod, xa, xb] = await Promise.all([LOADERS[subject]?.(), import("./lib-extra-a.js"), import("./lib-extra-b.js")]); const data = mod?.default || {};
  const extra = { ...xa.default, ...xb.default };
  return topics.map(t => { const d = data[t.id] || { s: "", n: [], k: [], q: [], hw: [] }; return { t, ...d, q: [...(d.q || []), ...(extra[t.id] || [])] }; });
}

/** One topic's content: { t, s, n: [[heading, text]], k, tip, q, hw, chem? } (chemistry built from its lessons + bank). */
export async function topicData(subject, topicId) {
  const data = await loadTopics(subject); const d = data.find(x => x.t.id === topicId); if (!d) return null;
  if (d.chem?.lesson) { const l = d.chem.lesson; return { ...d, s: d.s || l.hook || "", n: (l.sections || []).map(x => [x.h, String(x.t || "").replace(/\*\*/g, "")]), k: (l.keyWords || l.terms || []).map(x => Array.isArray(x) ? x : [x, ""]), tip: (l.sections || []).map(x => x.tip).filter(Boolean)[0] || "" }; }
  return d;
}

function mcqItem(newId, [text, options, answer, why, wrongWhy, tip], topic) {
  const sh = shuffleOpts(options, answer);
  const wrong = wrongWhy ? (() => { const idx = options.map((_, i) => i); return sh.options.map(o => wrongWhy[options.indexOf(o)] || ""); })() : sh.options.map(() => "");
  return { q: { id: newId(), type: "mcq", text, options: sh.options, marks: 1, topic: topic.title, lesson: topic.id, profile: "KC" }, k: { answer: sh.answer, explanation: why || "", wrongWhy: wrong, tip: tip || "" } };
}
function hwItem(newId, [text, marks, scheme], topic) {
  return { q: { id: newId(), type: "short", text, marks, topic: topic.title, lesson: topic.id, long: true }, k: { answer: [], manual: true, explanation: "Mark scheme: " + scheme } };
}

async function explainerScript(d, subject) {
  const wb = await import("./whiteboard.js");
  if (d.chem?.lesson) { const s = wb.scriptFromLesson(d.chem.lesson); if (s) { s.subject = subject; return s; } }
  const scenes = [{ say: `Let's learn about ${d.t.title}. ${d.s || ""}`.trim(), draw: [{ t: "title", v: d.t.title }] }];
  for (const [hd, tx] of (d.n || []).slice(0, 6)) {
    const sents = tx.match(/[^.!?]+[.!?]+/g) || [tx];
    const icon = await wb.iconWordFor(hd); // only when the heading itself has a matching picture
    scenes.push({ say: sents.slice(0, 2).join(" ").trim(), draw: [{ t: "title", v: hd }, { t: "text", v: wb.keyPhrase(sents[0], 9) }, ...(sents[1] ? [{ t: "text", v: wb.keyPhrase(sents[1], 9) }] : []), ...(icon ? [{ t: "icon", v: icon }] : [])] });
  }
  if (d.tip) scenes.push({ say: `Exam tip: ${d.tip}`, draw: [{ t: "title", v: "Exam tip" }, { t: "text", v: wb.keyPhrase(d.tip, 10) }] });
  const s = wb.cleanScript({ title: d.t.title, scenes, subject }); wb.addDemos(s, d.t.title); return s;
}

/** All library items for one subject: [{ id, kind, topic, title, blurb, hash, make(ctx) → {lesson} | {assignment, key} }] */
export async function libraryItems(subject) {
  const data = await loadTopics(subject); const { simsForTopic } = await import("./sims.js");
  const items = [];
  for (const d of data) {
    const t = d.t, base = `${subject}:${t.id}`;
    const sims = simsForTopic(t.id).filter(x => x.subjects.includes(subject)).slice(0, 2);
    if (!d.chem && (d.n || []).length) items.push({ id: base + ":lesson", kind: "lesson", topic: t, title: t.title, blurb: d.s, hash: hash([d.s, d.n, d.k, d.tip, d.q, sims.map(x => x.id)]),
      async make(ctx) {
        const blocks = [{ type: "text", title: "In short", body: d.s }, ...d.n.map(([hd, tx]) => ({ type: "text", title: hd, body: tx }))];
        if (d.k?.length) blocks.push({ type: "text", title: "Key words", body: d.k.map(([w, m]) => `- **${w}**: ${m}`).join("\n") });
        if (d.tip) blocks.push({ type: "callout", kind: "tip", body: d.tip });
        blocks.push({ type: "whiteboard", script: await explainerScript(d, subject) });
        for (const sm of sims) blocks.push({ type: "sim", sim: sm.id });
        for (const q of d.q || []) { const sh = shuffleOpts(q[1], q[2]); blocks.push({ type: "question", q: q[0], options: sh.options, answer: sh.answer, why: q[3] || "" }); }
        return { lesson: { title: t.title, summary: d.s, topic: t.id, classIds: [], published: false, blocks } };
      } });
    if ((d.n || []).length || d.chem?.lesson) items.push({ id: base + ":animation", kind: "animation", topic: t, title: `Explainer: ${t.title}`, blurb: "A narrated whiteboard animation with the subject's animal host. Students can download it as a video.", hash: hash([d.n, d.tip, d.chem?.lesson?.sections?.length]),
      async make() { return { lesson: { title: `Explainer: ${t.title}`, summary: d.s || "", topic: t.id, classIds: [], published: false, blocks: [{ type: "whiteboard", script: await explainerScript(d, subject) }] } }; } });
    const qs = d.q || [];
    if (qs.length) items.push({ id: base + ":quiz", kind: "quiz", topic: t, title: `Quiz: ${t.title}`, blurb: `${Math.min(qs.length, 5)} CSEC-style multiple-choice questions with explanations.`, hash: hash(qs.slice(0, 5)),
      make(ctx) { const its = qs.slice(0, 5).map(q => mcqItem(ctx.newId, q, t)); return assignment(ctx, `Quiz: ${t.title}`, "homework", its, 0, subject); } });
    if (d.chem && qs.length > 5) items.push({ id: base + ":homework", kind: "homework", topic: t, title: `Homework: ${t.title}`, blurb: "Practice questions from the question bank, marked automatically.", hash: hash(qs.slice(5)),
      make(ctx) { const its = qs.slice(5, 10).concat(qs.slice(0, Math.max(0, 5 - qs.slice(5).length))).map(q => mcqItem(ctx.newId, q, t)); return assignment(ctx, `Homework: ${t.title}`, "homework", its, 0, subject); } });
    if ((d.hw || []).length) items.push({ id: base + ":homework", kind: "homework", topic: t, title: `Homework: ${t.title}`, blurb: `${d.hw.length} structured questions (${d.hw.reduce((a, x) => a + x[1], 0)} marks) with a mark scheme. You mark these.`, hash: hash(d.hw),
      make(ctx) { return assignment(ctx, `Homework: ${t.title}`, "homework", d.hw.map(x => hwItem(ctx.newId, x, t)), 0, subject); } });
  }
  // unit tests and practice exams
  const units = [...new Set(data.map(d => d.t.unit))];
  for (const u of units) {
    const ds = data.filter(d => d.t.unit === u && (d.q || []).length); if (!ds.length) continue;
    const pool = ds.flatMap(d => (d.q || []).slice(0, 4).map(q => [q, d.t]));
    items.push({ id: `${subject}:unit:${u}`, kind: "test", topic: null, title: `Unit test: ${u}`, blurb: `${pool.length} multiple-choice questions on ${ds.length} topics, timed (${Math.max(15, Math.round(pool.length * 1.25))} minutes).`, hash: hash(pool.map(p => p[0])),
      make(ctx) { return assignment(ctx, `Unit test: ${u}`, "test", pool.map(([q, t]) => mcqItem(ctx.newId, q, t)), Math.max(15, Math.round(pool.length * 1.25)), subject); } });
  }
  const all = data.flatMap(d => (d.q || []).map(q => [q, d.t]));
  if (all.length) {
    // Two Paper 1 practice sets with no shared questions: Set A takes every other question of each topic, Set B the rest.
    const spread = (pick) => { const per = data.map(d => (d.q || []).filter((_, i) => pick(i)).map(q => [q, d.t])); const out = []; for (let r = 0; out.length < 60 && per.some(l => l.length > r); r++) for (const l of per) if (l[r] && out.length < 60) out.push(l[r]); return out; };
    for (const [id, label, pick] of [["p1a", "A", (i) => i % 2 === 0], ["p1b", "B", (i) => i % 2 === 1]]) {
      const set = spread(pick); if (set.length < 10) continue;
      items.push({ id: `${subject}:exam:${id}`, kind: "exam", topic: null, title: `Practice Paper 1, Set ${label} (multiple choice)`, blurb: `${set.length} original CSEC-style questions across the whole syllabus. Paper 1 style, ${Math.round(set.length * 1.25)} minutes. Set A and Set B share no questions.`, hash: hash(set.map(p => p[0])),
        make(ctx) { return assignment(ctx, `Practice Paper 1, Set ${label}`, "test", set.map(([q, t]) => mcqItem(ctx.newId, q, t)), Math.round(set.length * 1.25), subject); } });
    }
    const st2 = data.filter(d => (d.hw || []).length);
    for (const [id, label, off] of [["p2a", "A", 0], ["p2b", "B", 1]]) {
      const chosen = st2.filter((_, i) => i % 2 === off).slice(0, 8).map(d => [d.hw.slice().sort((a, b) => b[1] - a[1])[off ? 1 : 0] || d.hw[0], d.t]);
      if (chosen.length < 3) continue;
      items.push({ id: `${subject}:exam:${id}`, kind: "exam", topic: null, title: `Practice Paper 2, Set ${label} (structured)`, blurb: `${chosen.length} structured questions (${chosen.reduce((a, c) => a + c[0][1], 0)} marks) with full mark schemes, from different topics. You mark these.`, hash: hash(chosen.map(c => c[0])),
        make(ctx) { return assignment(ctx, `Practice Paper 2, Set ${label}`, "test", chosen.map(([x, t]) => hwItem(ctx.newId, x, t)), 0, subject); } });
    }
  }
  return items;
}
function assignment(ctx, title, type, items, timeLimitMin, subject) {
  const a = { title, type, classIds: [], dueDate: "", questions: items.map(x => x.q), published: false, resultsReleased: false, totalMarks: items.reduce((s, x) => s + (Number(x.q.marks) || 1), 0), subject,
    settings: { timeLimitMin: timeLimitMin || 0, shuffleQuestions: type === "test", shuffleOptions: false, tutor: type !== "test", showAnswers: true } };
  const key = Object.fromEntries(items.map(x => [x.q.id, x.k]));
  return { assignment: a, key };
}

/** Questions that could replace `q` (same topic first): from the library/question bank and the teacher's past papers. Returns [{ q, k, from }]. */
export async function replacementsFor(subject, q, { newId, api } = {}) {
  const data = await loadTopics(subject); const topicId = q.lesson || "";
  const norm = (t) => String(t || "").trim().toLowerCase();
  const same = data.filter(d => d.t.id === topicId), rest = data.filter(d => d.t.id !== topicId);
  const out = [];
  for (const d of [...same, ...(same.length ? [] : rest)]) {
    if (q.type === "short" && (d.hw || []).length) for (const x of d.hw) out.push({ ...hwItem(newId, x, d.t), from: "Ready-made library" });
    else for (const x of d.q || []) out.push({ ...mcqItem(newId, x, d.t), from: subject === "chemistry" ? "Question bank" : "Ready-made library" });
  }
  if (api?.listPapers) try {
    const papers = await api.listPapers();
    for (const p of papers) for (const pq of p.questions || []) if (pq.type === "mcq" && Number.isInteger(pq.answer) && (!topicId || pq.topic === topicId))
      out.push({ q: { id: newId(), type: "mcq", text: pq.text, options: (pq.options || []).slice(), marks: 1, topic: TOPIC_INDEX[pq.topic]?.title || "", lesson: pq.topic || "", source: p.title || `${p.year} past paper`, ...(pq.imageId ? { imageId: pq.imageId } : {}) }, k: { answer: pq.answer, explanation: "" }, from: "Your past papers" });
  } catch (e) {}
  return out.filter(x => norm(x.q.text) !== norm(q.text) && (q.type !== "short" || x.q.type === "short") && (q.type === "short" || x.q.type === "mcq")).slice(0, 12);
}

// ------------------------------------------------------------------ copies already in the teacher's space
async function myCopies(api) {
  const [ls, as] = await Promise.all([api.listMyLessons().catch(() => []), api.listAssignments().catch(() => [])]);
  const map = {};
  for (const l of ls) if (l.lib?.id) map[l.lib.id] = { kind: "lesson", doc: l };
  for (const a of as) if (a.lib?.id) map[a.lib.id] = { kind: "assignment", doc: a };
  return map;
}
export function statusOf(item, copies) {
  const c = copies[item.id]; if (!c) return "new";
  if (c.doc.lib.hash === item.hash) return "added";
  return c.doc.lock ? "kept" : "update";
}
/** Adds (or, if allowed, updates) one item in the teacher's space. Locked copies are never changed. */
export async function addItem(item, ctx, copies) {
  const c = copies[item.id];
  if (c?.doc.lock) return "kept";
  const made = await item.make(ctx);
  if (made.lesson) {
    const l = { ...made.lesson, lib: { id: item.id, hash: item.hash }, lock: false };
    if (c?.kind === "lesson") { l.id = c.doc.id; l.classIds = c.doc.classIds || []; l.published = !!c.doc.published; }
    const id = await ctx.api.saveMyLesson(l); copies[item.id] = { kind: "lesson", doc: { ...l, id } };
  } else {
    const a = { ...made.assignment, lib: { id: item.id, hash: item.hash }, lock: false };
    if (c?.kind === "assignment") {
      if (c.doc.published) return "published"; // never change work students may already have done
      a.id = c.doc.id; a.classIds = c.doc.classIds || []; a.createdAt = c.doc.createdAt;
    }
    const id = await ctx.api.saveAssignment(a, made.key); copies[item.id] = { kind: "assignment", doc: { ...a, id } };
  }
  ctx.lessonsChanged?.();
  return c ? "updated" : "added";
}

// ------------------------------------------------------------------ previews
async function preview(item, ctx, stage) {
  stage.replaceChildren(h("p", { class: "muted" }, "Building the preview…"));
  stage.scrollIntoView({ behavior: "smooth", block: "start" });
  try {
    const made = await item.make(ctx);
    const head = h("div", { class: "lib-prev-head" }, h("span", { class: "chip" }, KIND[item.kind]), h("h2", {}, item.title));
    if (made.lesson) {
      const box = h("div"); stage.replaceChildren(head, box);
      const { renderCustomLesson } = await import("./custom-lessons.js");
      renderCustomLesson(box, { ...made.lesson, id: "preview" }, { ...ctx, openLesson: null, openList: () => stage.replaceChildren() }, item.topic?.title);
    } else {
      const a = made.assignment, key = made.key;
      stage.replaceChildren(head, h("p", { class: "muted" }, `${a.questions.length} questions · ${a.totalMarks} marks${a.settings.timeLimitMin ? ` · ${a.settings.timeLimitMin} minutes` : ""}. Answers are shown here for you; students see them only after you release results.`),
        h("ol", { class: "lib-qs" }, a.questions.map(q => { const k = key[q.id]; return h("li", {}, h("div", { class: "strong" }, q.text, q.marks > 1 ? ` [${q.marks}]` : ""),
          q.type === "mcq" ? h("ol", { class: "lib-opts", type: "A" }, q.options.map((o, i) => h("li", { class: i === k.answer ? "right" : "" }, o))) : null,
          k.explanation ? h("div", { class: "muted small" }, k.explanation) : null, q.topic ? h("div", { class: "muted small" }, "Topic: " + q.topic) : null); })));
    }
  } catch (e) { console.error(e); stage.replaceChildren(h("p", { class: "muted" }, "Sorry, that preview couldn't be built.")); }
}

// ------------------------------------------------------------------ the page
export async function render(root, ctx) {
  const subject = ctx.curSubject ? ctx.curSubject() : ctx.subject; const sj = subjectOf(subject);
  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Ready-made library"), h("p", { class: "muted" }, `${sj.name}: lessons, explainer animations, quizzes, homework and practice exams written for the CSEC syllabus. Preview anything first. Nothing reaches students until you add it to your space and publish it.`)), h("p", { class: "muted" }, "Loading the library…"));
  let items, copies;
  try { [items, copies] = await Promise.all([libraryItems(subject), myCopies(ctx.api)]); }
  catch (e) { console.error(e); root.append(h("p", {}, "The library couldn't load. Check your connection and try again.")); return; }
  const stage = h("div", { class: "card lib-stage" });
  const listBox = h("div");
  const counts = () => { const st = items.map(i => statusOf(i, copies)); return { n: st.filter(x => x === "new").length, u: st.filter(x => x === "update").length, k: st.filter(x => x === "kept").length, a: st.filter(x => x === "added").length }; };
  const summary = h("p", { class: "muted small" });
  const setSummary = () => { const c = counts(); summary.textContent = `${items.length} items · ${c.a} in your space · ${c.n} not added yet${c.u ? ` · ${c.u} with updates` : ""}${c.k ? ` · ${c.k} kept as is` : ""}`; };

  const chip = (st) => ({ new: null, added: h("span", { class: "chip green" }, "In your space"), update: h("span", { class: "chip blue" }, "Update available"), kept: h("span", { class: "chip grey" }, "Kept as is") })[st];
  const card = (it) => {
    const st = statusOf(it, copies);
    const btn = st === "new" ? h("button", { class: "btn small", onclick: () => doAdd([it], btn) }, "Add to my space")
      : st === "update" ? h("button", { class: "btn small secondary", onclick: () => doAdd([it], btn) }, "Update my copy") : null;
    return h("div", { class: "lib-card" }, h("div", { class: "lib-card-top" }, h("span", { class: "lib-kind" }, KIND[it.kind]), chip(st)), h("strong", {}, it.title), h("span", { class: "muted small" }, it.blurb || ""),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn small ghost", onclick: () => preview(it, featureCtx(), stage) }, "Preview"), btn));
  };
  const featureCtx = () => ({ ...ctx, subject });
  const doAdd = async (list, btn) => {
    if (btn) { btn.disabled = true; btn.textContent = "Adding…"; }
    let added = 0, updated = 0, kept = 0, pub = 0;
    for (const it of list) { try { const r = await addItem(it, featureCtx(), copies); if (r === "added") added++; else if (r === "updated") updated++; else if (r === "kept") kept++; else if (r === "published") pub++; } catch (e) { console.error(e); ctx.toast?.(`Couldn't add "${it.title}": ${e.message || e}`, "bad"); } }
    ctx.toast?.([added && `${added} added as drafts`, updated && `${updated} updated`, kept && `${kept} kept as is`, pub && `${pub} already published (not changed)`].filter(Boolean).join(", ") || "Nothing to do");
    draw();
  };

  // "Update subject": find everything new or changed, preview, then add the ones you tick.
  const updateBtn = h("button", { class: "btn", onclick: () => showUpdate() }, "Update subject");
  const showUpdate = () => {
    const todo = items.filter(i => ["new", "update"].includes(statusOf(i, copies)));
    const keptList = items.filter(i => statusOf(i, copies) === "kept");
    if (!todo.length) { stage.replaceChildren(h("h2", {}, "Everything is up to date"), h("p", { class: "muted" }, keptList.length ? `${keptList.length} of your items are marked "Keep as is", so they were left alone.` : "Your space has every item in the library.")); stage.scrollIntoView({ behavior: "smooth" }); return; }
    const checks = new Map();
    const rows = todo.map(it => { const cb = h("input", { type: "checkbox", checked: statusOf(it, copies) === "update" ? true : null }); checks.set(it, cb); return h("label", { class: "lib-check" }, cb, h("span", {}, h("strong", {}, it.title), " ", h("span", { class: "muted small" }, `${KIND[it.kind]}${statusOf(it, copies) === "update" ? " · update" : " · new"}`)), h("button", { class: "btn tiny ghost", type: "button", onclick: (e) => { e.preventDefault(); preview(it, featureCtx(), stage); } }, "Preview")); });
    const sel = (v) => checks.forEach(cb => (cb.checked = v));
    stage.replaceChildren(h("h2", {}, `What's new for ${sj.name}`), h("p", { class: "muted" }, `${todo.length} items are new or have updates. Tick the ones you want, then add them. They arrive as drafts for you to check and publish. Items marked "Keep as is" are never changed${keptList.length ? ` (${keptList.length} kept)` : ""}.`),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn small ghost", onclick: () => sel(true) }, "Tick all"), h("button", { class: "btn small ghost", onclick: () => sel(false) }, "Untick all")),
      h("div", { class: "lib-checks" }, rows),
      h("div", { class: "demo-buttons" }, h("button", { class: "btn", onclick: (e) => { const list = todo.filter(it => checks.get(it).checked); if (!list.length) return ctx.toast?.("Tick at least one item", "bad"); doAdd(list, e.target); } }, "Add the ticked items")));
    stage.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const filter = h("select", { "aria-label": "Show", onchange: () => draw() }, [["all", "Everything"], ["lesson", "Lessons"], ["animation", "Explainer animations"], ["quiz", "Quizzes"], ["homework", "Homework"], ["tests", "Tests and exams"], ["new", "Not added yet"]].map(([v, l]) => h("option", { value: v }, l)));
  const search = h("input", { type: "search", placeholder: "Search topics…", oninput: () => draw() });
  function draw() {
    setSummary(); const f = filter.value, q = search.value.trim().toLowerCase();
    const show = (it) => (f === "all" || (f === "tests" ? ["test", "exam"].includes(it.kind) : f === "new" ? statusOf(it, copies) === "new" : it.kind === f)) && (!q || (it.title + " " + (it.topic?.title || "")).toLowerCase().includes(q));
    const exams = items.filter(i => ["test", "exam"].includes(i.kind) && show(i));
    const byTopic = topicsFor(subject).map(t => [t, items.filter(i => i.topic?.id === t.id && show(i))]).filter(([, l]) => l.length);
    listBox.replaceChildren(
      exams.length ? h("section", { class: "card" }, h("h2", {}, "Tests and practice exams"), h("div", { class: "lib-grid" }, exams.map(card))) : null,
      ...byTopic.map(([t, l]) => h("section", { class: "card" }, h("h2", {}, `${t.n}. ${t.title}`), h("p", { class: "muted small" }, t.unit), h("div", { class: "lib-grid" }, l.map(card)))),
      !exams.length && !byTopic.length ? h("p", { class: "muted" }, "Nothing matches.") : null);
  }
  const pptBox = h("section", { class: "card" }, h("h2", {}, "Make a lesson from your PowerPoint"), h("p", { class: "muted" }, "Upload a .pptx file. The site reads every slide and builds a draft lesson with the slide text and pictures, plus a whiteboard animation. Old .ppt files: open in PowerPoint and Save As .pptx first."),
    h("button", { class: "btn secondary", onclick: async () => { const m = await import("./pptx-import.js"); m.render(stage, featureCtx()); stage.scrollIntoView({ behavior: "smooth", block: "start" }); } }, "Upload a PowerPoint"));
  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Ready-made library"), h("p", { class: "muted" }, `${sj.name}: lessons, explainer animations, quizzes, homework and practice exams written for the CSEC syllabus. Preview anything first. Nothing reaches students until you add it to your space and publish it.`)),
    h("div", { class: "card lib-bar" }, h("div", { class: "demo-buttons" }, updateBtn, filter, search), summary), stage, pptBox, listBox);
  stage.append(h("p", { class: "muted" }, "Press Preview on any item to see it here, or Update subject to see everything that's new."));
  draw();
}

/** Every multiple-choice question for a subject, tagged with its topic (used by the timed mock exam). */
export async function questionPool(subject) {
  const data = await loadTopics(subject);
  return data.flatMap(d => (d.q || []).filter(q => Array.isArray(q[1]) && q[1].length === 4 && q[2] >= 0 && q[2] < 4)
    .map(([text, options, answer, why]) => ({ topic: d.t.id, topicTitle: d.t.title, text, options, answer, why: why || "" })));
}
