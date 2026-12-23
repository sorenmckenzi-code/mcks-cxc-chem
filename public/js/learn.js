// Lessons, the virtual teacher (Prof. Atom) and the virtual lab.
import { LESSONS_A } from "./lessons-a.js";
import { LESSONS_B } from "./lessons-b.js";
import { LESSONS_C } from "./lessons-c.js";
import { diagram, DIAGRAM_HELP, NAMES, ELEMENTS } from "./diagrams.js";
import { DEMOS, DEMO_HELP, formulaMass, parseFormula } from "./demos.js";
import { AVATAR_SVG } from "./avatar.js";
import { SITE } from "./config.js";
import { VIDEOS } from "./videos.js";
import { renderCustomLesson, renderEditor, lessonText } from "./custom-lessons.js";
import { subjectOf, topicsFor, TOPIC_INDEX, subjectImage } from "./subjects.js";

export const LESSONS = [...LESSONS_A, ...LESSONS_B, ...LESSONS_C];
const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
const UNITS = ["Principles", "Organic", "Inorganic", "Everyday chemistry"];
const UNIT_LABEL = { "Principles": "A · Principles of Chemistry", "Organic": "B · Organic Chemistry", "Inorganic": "B · Inorganic Chemistry", "Everyday chemistry": "C · Chemistry in Everyday Life" };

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
/** Safe mini-markdown: **bold**, line breaks, numbered/bulleted lines. Never trusts HTML. */
export function rich(text) {
  const frag = document.createDocumentFragment();
  for (const raw of String(text).split("\n")) {
    const line = raw.trim(); if (!line) continue;
    const bullet = /^([-•*]|\d+[.)])\s+/.test(line);
    const p = h(bullet ? "div" : "p", { class: bullet ? "rich-li" : "" });
    line.replace(/^[-•*]\s+/, "• ").split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) p.append(h("strong", {}, part.slice(2, -2))); else if (part) p.append(document.createTextNode(part.replace(/\*\*/g, "")));
    });
    frag.append(p);
  }
  return frag;
}
function figure(id) { const d = diagram(id); if (!d) return null; return h("figure", { class: "dia" }, h("div", { html: d.svg }), d.caption ? h("figcaption", {}, d.caption) : null); }

// ------------------------------------------------------------------ teacher-made lessons
let customCache = null;
let papersCache = null;
export function lessonsChanged() { customCache = null; papersCache = null; }
const topicTitle = (id) => byId[id]?.title || TOPIC_INDEX[id]?.title || "";
async function paperQuestions(ctx, topicId) {
  if (!papersCache) papersCache = ctx.api.listPapers ? ctx.api.listPapers().catch(() => []) : Promise.resolve([]);
  const papers = await papersCache;
  return papers.flatMap(p => (p.questions || []).filter(q => !topicId || q.topic === topicId).map(q => ({ ...q, paper: p })));
}
const paperLabel = (p) => p.title || `CXC ${p.year || ""} ${p.session || ""} Paper ${p.paper || ""}`.replace(/\s+/g, " ");
const LET = "ABCDEFGH";
/** "Past CXC questions on this topic": real questions the teacher added, to practise right inside the lesson. */
function pastPaperBlock(topicId, ctx, title) {
  const box = h("div");
  paperQuestions(ctx, topicId).then(qs => {
    const teacherView = ctx.user?.role === "teacher";
    if (!qs.length && !teacherView) return;
    const years = [...new Set(qs.map(q => q.paper.year).filter(Boolean))].sort();
    const item = (q) => {
      const fb = h("div", { class: "pp-fb" });
      const imgBox = h("div");
      if (q.imageId) ctx.api.getImage(q.imageId).then(u => { if (u) imgBox.append(h("img", { class: "q-img", src: u, alt: "Diagram for this question" })); }).catch(() => {});
      const askWhy = (extra) => ctx.openTeacher({ question: `This is a CXC past-paper question (${paperLabel(q.paper)}, question ${q.n || ""}): "${q.text}"${q.options?.length ? " Options: " + q.options.map((o, i) => `${LET[i]}. ${o}`).join("; ") : ""}. ${extra}`, style: "normal", lesson: topicId });
      return h("div", { class: "pp-q" },
        h("div", { class: "muted small" }, `${paperLabel(q.paper)} · Q${q.n || "?"}${q.marks ? ` · ${q.marks} mark${q.marks == 1 ? "" : "s"}` : ""}`),
        h("div", { class: "rich" }, rich(q.text)), imgBox,
        q.type === "mcq" && q.options?.length ? h("div", { class: "quiz-opts" }, q.options.map((o, i) => h("button", { class: "quiz-opt", onclick: (e) => {
          if (!Number.isInteger(q.answer)) { fb.replaceChildren(h("span", { class: "muted" }, "Your teacher hasn't added the answer to this one yet."), h("button", { class: "btn tiny ghost", onclick: () => askWhy("Help me work out the answer step by step.") }, `Work it out with ${SITE.tutorName}`)); return; }
          e.currentTarget.parentNode.querySelectorAll(".quiz-opt").forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add("right"); });
          if (i !== q.answer) e.currentTarget.classList.add("wrong");
          fb.replaceChildren(h("strong", {}, i === q.answer ? "Correct! " : `Not quite — the answer is ${LET[q.answer]}. `), q.explanation ? rich(q.explanation) : "",
            h("button", { class: "btn tiny ghost", onclick: () => askWhy(i === q.answer ? "Explain why this answer is right." : `I chose ${LET[i]} but the answer is ${LET[q.answer]}. Why?`) }, `Ask ${SITE.tutorName} why`));
        } }, h("b", {}, LET[i] + " "), o))) :
        h("details", {}, h("summary", {}, "Show the answer / mark scheme"), q.answerText ? rich(q.answerText) : h("p", { class: "muted small" }, "No mark scheme added yet."),
          h("button", { class: "btn tiny ghost", onclick: () => askWhy("Show me how to answer this to get full marks, step by step.") }, `How do I answer this? (${SITE.tutorName})`)),
        fb);
    };
    const shown = qs.slice(0, 5);
    const rest = h("div");
    box.append(h("section", { class: "card pp-card", id: "past-papers" },
      h("h2", {}, "Past CXC questions on this topic"),
      qs.length ? h("p", { class: "muted small" }, `${qs.length} question${qs.length === 1 ? "" : "s"} from your teacher's past papers` + (years.length ? ` · came up in ${years.join(", ")}` : "") + ".")
        : h("p", { class: "muted small" }, "No past-paper questions are linked to this topic yet. Add a past paper on the Past papers tab and its questions will appear on the right topics automatically."),
      shown.map(item), rest,
      qs.length > 5 ? h("button", { class: "btn small ghost", onclick: (e) => { rest.append(...qs.slice(5).map(item)); e.currentTarget.remove(); } }, `Show all ${qs.length}`) : null,
      teacherView && ctx.openPapers ? h("button", { class: "btn small ghost", onclick: () => ctx.openPapers() }, "Manage past papers") : null));
  });
  return box;
}
async function customLessons(ctx) {
  if (!customCache) customCache = ctx.api.listMyLessons ? ctx.api.listMyLessons().catch(() => []) : Promise.resolve([]);
  const list = await customCache;
  return [...list].sort((a, b) => (a.title || "").localeCompare(b.title || ""));
}
function customCard(c, ctx) {
  const topic = c.topic && byId[c.topic];
  return h("button", { class: "lesson-card custom", onclick: () => ctx.openCustom(c.id) },
    h("div", { class: "lesson-num custom-num" }, "★"),
    h("div", { class: "grow" }, h("div", { class: "lesson-title" }, c.title || "Untitled"), c.summary ? h("div", { class: "muted small" }, c.summary) : null,
      h("div", { class: "lesson-meta" }, topic ? h("span", { class: "chip grey" }, `extra for: ${topic.title}`) : null,
        ctx.user?.role === "teacher" ? h("span", { class: "chip " + (c.published ? "green" : "amber") }, c.published ? "published" : "draft") : null)));
}
export async function renderCustom(root, id, ctx) {
  const list = await customLessons(ctx); let l = list.find(x => x.id === id);
  if (!l) l = await ctx.api.getMyLesson(id).catch(() => null);
  if (!l) { root.append(h("p", { class: "empty" }, "This lesson isn't available.")); return; }
  renderCustomLesson(root, l, ctx, topicTitle(l.topic));
}
export async function renderLessonEditor(root, id, ctx) {
  const [list, classes] = await Promise.all([customLessons(ctx), ctx.api.listClasses().catch(() => [])]);
  const l = id ? (list.find(x => x.id === id) || await ctx.api.getMyLesson(id)) : null;
  renderEditor(root, l, { ...ctx, lessonsChanged }, { topics: topicsFor(ctx.subject), classes: classes.filter(c => !c.archived) });
}

// ------------------------------------------------------------------ progress (per device)
const progKey = (u) => "mcks-progress-" + (u?.uid || "guest");
function getProg(u) { try { return JSON.parse(localStorage.getItem(progKey(u))) || {}; } catch (e) { return {}; } }
function setProg(u, p) { try { localStorage.setItem(progKey(u), JSON.stringify(p)); } catch (e) {} }

// ------------------------------------------------------------------ lessons library
export function renderLessonList(root, ctx) {
  if (ctx.subject && ctx.subject !== "chemistry") return renderSubjectList(root, ctx);
  const prog = getProg(ctx.user);
  const q = h("input", { type: "search", placeholder: "Search topics… e.g. mole, titration, rusting", class: "lesson-search" });
  const list = h("div");
  const draw = () => {
    const term = q.value.trim().toLowerCase();
    list.replaceChildren(...UNITS.map(u => {
      const items = LESSONS.filter(l => l.unit === u && (!term || (l.title + " " + l.words + " " + l.hook).toLowerCase().includes(term)));
      if (!items.length) return null;
      return h("section", {}, h("h2", { class: "unit-title" }, UNIT_LABEL[u]),
        h("div", { class: "lesson-grid" }, items.map(l => h("button", { class: "lesson-card" + (prog[l.id]?.done ? " done" : ""), onclick: () => ctx.openLesson(l.id) },
          h("div", { class: "lesson-num" }, String(l.n).padStart(2, "0")),
          h("div", { class: "grow" }, h("div", { class: "lesson-title" }, l.title), h("div", { class: "muted small" }, l.hook),
            h("div", { class: "lesson-meta" }, VIDEOS.has(l.id) ? h("span", { class: "chip blue" }, "▶ video") : null, l.demos.length ? h("span", { class: "chip grey" }, "lab") : null,
              prog[l.id]?.best !== undefined ? h("span", { class: "chip " + (prog[l.id].best >= 75 ? "green" : "amber") }, `quiz ${prog[l.id].best}%`) : null))))));
    }).filter(Boolean));
    if (!list.children.length) list.append(h("p", { class: "empty no-art" }, "No topic matches that. Try asking Prof. Atom instead!"));
  };
  q.addEventListener("input", draw);
  const mine = h("div");
  customLessons(ctx).then(cl => {
    const teacherView = ctx.user?.role === "teacher";
    if (!cl.length && !teacherView) return;
    mine.append(h("section", {}, h("h2", { class: "unit-title" }, teacherView ? "My lessons" : "From your teacher"),
      teacherView ? h("p", { class: "muted small" }, "Lessons you make appear here. Students only see the ones you publish.") : null,
      h("div", { class: "lesson-grid" }, cl.map(c => customCard(c, ctx)),
        teacherView ? h("button", { class: "lesson-card new-card", onclick: () => ctx.editLesson(null) }, h("div", { class: "lesson-num custom-num" }, "+"), h("div", { class: "grow" }, h("div", { class: "lesson-title" }, "New lesson"), h("div", { class: "muted small" }, "Add your own notes, pictures, videos and questions"))) : null)));
  });
  const done = LESSONS.filter(l => prog[l.id]?.done).length;
  root.append(h("div", { class: "page-head" }, h("h1", {}, "Lessons"), h("p", { class: "muted" }, `${LESSONS.length} CSEC topics · you've finished ${done}.`)),
    h("div", { class: "learn-actions" }, q, h("button", { class: "btn", onclick: () => ctx.openTeacher() }, `Ask ${SITE.tutorName}`), h("button", { class: "btn secondary", onclick: () => ctx.openLab() }, "Virtual lab"),
      ctx.user?.role === "teacher" ? h("button", { class: "btn ghost", onclick: () => ctx.editLesson(null) }, "+ New lesson") : null), mine, list);
  draw();
}

// ------------------------------------------------------------------ one lesson
// ---- subjects without built-in notes: a topic list that fills up with the teacher's lessons, past papers and Prof. Atom
function renderSubjectList(root, ctx) {
  const sj = subjectOf(ctx.subject), topics = topicsFor(ctx.subject), teacherView = ctx.user?.role === "teacher";
  const q = h("input", { type: "search", placeholder: `Search ${sj.name} topics…`, class: "lesson-search" });
  const list = h("div");
  let cl = [], pq = [];
  const draw = () => {
    const term = q.value.trim().toLowerCase();
    const units = [...new Set(topics.map(t => t.unit))];
    list.replaceChildren(...units.map(u => {
      const items = topics.filter(t => t.unit === u && (!term || t.title.toLowerCase().includes(term) || cl.some(c => c.topic === t.id && (c.title || "").toLowerCase().includes(term))));
      if (!items.length) return null;
      return h("section", {}, h("h2", { class: "unit-title" }, u),
        h("div", { class: "lesson-grid" }, items.map(t => {
          const nl = cl.filter(c => c.topic === t.id).length, np = pq.filter(x => x.topic === t.id).length;
          return h("button", { class: "lesson-card", onclick: () => ctx.openLesson(t.id) },
            h("div", { class: "lesson-num", style: `background:${sj.color}` }, String(t.n).padStart(2, "0")),
            h("div", { class: "grow" }, h("div", { class: "lesson-title" }, t.title),
              h("div", { class: "lesson-meta" }, nl ? h("span", { class: "chip blue" }, `${nl} lesson${nl === 1 ? "" : "s"}`) : null,
                np ? h("span", { class: "chip amber" }, `${np} past-paper Q${np === 1 ? "" : "s"}`) : null,
                !nl && !np ? h("span", { class: "muted small" }, `Learn it with ${SITE.tutorName}`) : null)));
        })));
    }).filter(Boolean));
    if (!list.children.length) list.append(h("p", { class: "empty" }, `No topic matches that. Try asking ${SITE.tutorName} instead!`));
  };
  q.addEventListener("input", draw);
  const mine = h("div");
  Promise.all([customLessons(ctx), paperQuestions(ctx)]).then(([c, p]) => {
    cl = c; pq = p; draw();
    const loose = cl.filter(x => !x.topic || !TOPIC_INDEX[x.topic]);
    if (loose.length || teacherView) mine.replaceChildren(h("section", {}, h("h2", { class: "unit-title" }, teacherView ? "My lessons" : "From your teacher"),
      teacherView ? h("p", { class: "muted small" }, "Lessons you attach to a topic show on that topic's page. Students only see what you publish.") : null,
      h("div", { class: "lesson-grid" }, loose.map(x => customCard(x, ctx)),
        teacherView ? h("button", { class: "lesson-card new-card", onclick: () => ctx.editLesson(null) }, h("div", { class: "lesson-num custom-num" }, "+"), h("div", { class: "grow" }, h("div", { class: "lesson-title" }, "New lesson"), h("div", { class: "muted small" }, "Notes, pictures, videos and questions"))) : null)));
  });
  root.append(h("div", { class: "subject-banner", style: `background-image:linear-gradient(90deg, rgba(15,36,64,.88), rgba(15,36,64,.35)), url(${subjectImage(sj.id)})` },
      h("h1", {}, `${sj.name} lessons`), h("p", {}, `${topics.length} ${sj.tag} topics · ${sj.blurb}`)),
    h("div", { class: "learn-actions" }, q, h("button", { class: "btn", onclick: () => ctx.openTeacher() }, `Ask ${SITE.tutorName}`),
      teacherView ? h("button", { class: "btn ghost", onclick: () => ctx.editLesson(null) }, "+ New lesson") : null), mine, list);
  draw();
}
function renderTopicPage(root, t, ctx) {
  const sj = subjectOf(t.subject), topics = topicsFor(t.subject), teacherView = ctx.user?.role === "teacher";
  const idx = topics.findIndex(x => x.id === t.id), prev = topics[idx - 1], next = topics[idx + 1];
  const ask = (question, style) => ctx.openTeacher({ question, style, lesson: t.id });
  const extras = h("div");
  customLessons(ctx).then(cl => {
    const mine = cl.filter(c => c.topic === t.id);
    extras.append(h("section", { class: "card extras-card" }, h("h2", {}, "Lessons from your teacher"),
      mine.length ? h("div", { class: "lesson-grid" }, mine.map(c => customCard(c, ctx))) : h("p", { class: "muted small" }, teacherView ? "No lessons on this topic yet. Add notes, pictures, videos, a whiteboard animation or questions." : `Your teacher hasn't added notes here yet — ${SITE.tutorName} can teach you this topic below.`),
      teacherView ? h("div", { class: "row" }, h("button", { class: "btn small", onclick: () => ctx.editLesson(null, t.id) }, "+ Add a lesson to this topic"),
        ctx.openTool ? h("button", { class: "btn small ghost", onclick: () => ctx.openTool({ name: "whiteboard", topic: `${t.title} (${sj.tag})` }) }, "Make a whiteboard animation") : null) : null));
  });
  root.append(h("div", { class: "lesson-page" },
    h("button", { class: "linkish", onclick: () => ctx.openList() }, "← All topics"),
    h("div", { class: "lesson-hero", style: `--subject:${sj.color}` }, h("div", { class: "eyebrow" }, `${sj.tag} · Topic ${t.n} · ${t.unit}`), h("h1", {}, t.title)),
    h("section", { class: "card" }, h("h2", {}, `Learn it with ${SITE.tutorName}`),
      h("p", { class: "muted small" }, "Pick how you'd like it explained. You can ask follow-up questions after."),
      h("div", { class: "demo-buttons" },
        h("button", { class: "btn", onclick: () => ask(`Teach me the CSEC ${sj.name} topic "${t.title}" from the beginning, step by step.`, "normal") }, "Teach me this topic"),
        h("button", { class: "btn secondary", onclick: () => ask(`Explain "${t.title}" (CSEC ${sj.name}) as simply as possible.`, "simple") }, "Explain it simply"),
        h("button", { class: "btn secondary", onclick: () => ask(`List the key words and definitions I must know for "${t.title}" in CSEC ${sj.name}.`, "normal") }, "Key words & definitions"),
        h("button", { class: "btn secondary", onclick: () => ask(`Give me a worked example or exam-style question on "${t.title}" (CSEC ${sj.name}).`, "example") }, "Worked example"),
        h("button", { class: "btn secondary", onclick: () => ask(`Make "${t.title}" (CSEC ${sj.name}) fun and easy to remember.`, "fun") }, "Make it fun"),
        h("button", { class: "btn secondary", onclick: () => ask(`Quiz me on "${t.title}" (CSEC ${sj.name}).`, "quiz") }, "Quiz me"))),
    topicNotes(t.subject, t.id),
    extras,
    simButtons(t.id, ctx),
    gameButtons(t.id, ctx),
    examPractice(t.subject, t.id),
    pastPaperBlock(t.id, ctx),
    h("div", { class: "lesson-nav" }, prev ? h("button", { class: "btn ghost", onclick: () => ctx.openLesson(prev.id) }, `← ${prev.title}`) : h("span"),
      next ? h("button", { class: "btn ghost", onclick: () => ctx.openLesson(next.id) }, `${next.title} →`) : h("span"))));
}
export function renderLesson(root, id, ctx) {
  if (!byId[id] && TOPIC_INDEX[id]) return renderTopicPage(root, TOPIC_INDEX[id], ctx);
  const l = byId[id]; if (!l) { root.append(h("p", { class: "empty" }, "Lesson not found.")); return; }
  const prog = getProg(ctx.user);
  const ask = (q, style) => ctx.openTeacher({ question: q, style, lesson: l.id });
  const idx = LESSONS.indexOf(l), prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  const extras = h("div");
  customLessons(ctx).then(cl => {
    const mine = cl.filter(c => c.topic === l.id), teacherView = ctx.user?.role === "teacher";
    if (!mine.length && !teacherView) return;
    extras.append(h("section", { class: "card extras-card" }, h("h2", {}, "From your teacher"),
      mine.length ? h("div", { class: "lesson-grid" }, mine.map(c => customCard(c, ctx))) : h("p", { class: "muted small" }, "Add your own notes, videos or worksheets to this topic. Students will see them here."),
      teacherView ? h("button", { class: "btn small", onclick: () => ctx.editLesson(null, l.id) }, "+ Add material to this topic") : null));
  });
  root.append(h("div", { class: "lesson-page" },
    h("button", { class: "linkish", onclick: () => ctx.openList() }, "← All lessons"),
    h("div", { class: "lesson-hero" }, h("div", { class: "eyebrow" }, `Topic ${l.n} · ${UNIT_LABEL[l.unit]}`), h("h1", {}, l.title), h("p", { class: "lead" }, l.hook)),
    VIDEOS.has(l.id) ? h("div", { class: "lesson-video" }, h("video", { src: `videos/${l.id}.mp4`, controls: true, preload: "metadata", playsinline: true, poster: `videos/${l.id}.jpg` }),
      h("div", { class: "muted small" }, "Whiteboard video · narration is an AI voice")) : null,
    h("nav", { class: "lesson-toc" }, l.sections.map((s, i) => h("a", { href: "#", onclick: (e) => { e.preventDefault(); document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: "smooth" }); } }, `${i + 1}. ${s.h}`)), h("a", { href: "#", onclick: (e) => { e.preventDefault(); document.getElementById("quiz")?.scrollIntoView({ behavior: "smooth" }); } }, "Quick quiz")),
    l.sections.map((s, i) => h("section", { class: "card lesson-sec", id: `sec-${i}` },
      h("h2", {}, h("span", { class: "sec-num" }, i + 1), s.h),
      h("div", { class: "rich" }, rich(s.t)),
      (s.dia || []).length ? h("div", { class: "dia-row" }, s.dia.map(figure)) : null,
      s.like ? h("div", { class: "callout like" }, h("div", { class: "callout-title" }, "Think of it like this"), rich(s.like)) : null,
      s.ex ? h("div", { class: "callout ex" }, h("div", { class: "callout-title" }, "Worked example"), rich(s.ex)) : null,
      s.tip ? h("div", { class: "callout tip" }, h("div", { class: "callout-title" }, "Remember"), rich(s.tip)) : null,
      h("div", { class: "sec-ask" }, h("span", { class: "muted small" }, `Still confused? ${SITE.tutorName} can:`),
        h("button", { class: "btn tiny ghost", onclick: () => ask(`Explain "${s.h}" from the lesson "${l.title}" more simply.`, "simple") }, "Explain it simpler"),
        h("button", { class: "btn tiny ghost", onclick: () => ask(`Give me another worked example about "${s.h}" (${l.title}).`, "example") }, "Another example"),
        h("button", { class: "btn tiny ghost", onclick: () => ask(`Make "${s.h}" (${l.title}) fun and easy to remember.`, "fun") }, "Make it fun"),
        h("button", { class: "btn tiny ghost", onclick: () => ask(`Quiz me on "${s.h}" (${l.title}).`, "quiz") }, "Quiz me")))),
    extras,
    simButtons(l.id, ctx),
    gameButtons(l.id, ctx),
    examPractice("chemistry", l.id),
    pastPaperBlock(l.id, ctx),
    l.demos.length ? h("section", { class: "card" }, h("h2", {}, "Try it in the virtual lab"), h("div", { class: "demo-buttons" }, l.demos.map(d => DEMOS[d] ? h("button", { class: "btn secondary", onclick: () => ctx.openLab(d) }, DEMOS[d].title) : null))) : null,
    quizBlock(l, ctx, prog),
    h("div", { class: "lesson-nav" }, prev ? h("button", { class: "btn ghost", onclick: () => ctx.openLesson(prev.id) }, `← ${prev.title}`) : h("span"),
      next ? h("button", { class: "btn ghost", onclick: () => ctx.openLesson(next.id) }, `${next.title} →`) : h("span"))));
}

function quizBlock(l, ctx, prog) {
  const answers = {}; const box = h("section", { class: "card", id: "quiz" }, h("h2", {}, "Quick quiz"), h("p", { class: "muted small" }, "Tap an answer. You'll see straight away if it's right."));
  const score = h("div", { class: "score-line hidden" });
  l.quiz.forEach((q, qi) => {
    const fb = h("div", { class: "quiz-fb" });
    const opts = q.o.map((o, oi) => h("button", { class: "quiz-opt", onclick: () => {
      if (answers[qi] !== undefined) return; answers[qi] = oi;
      opts.forEach((b, bi) => { b.disabled = true; if (bi === q.a) b.classList.add("right"); if (bi === oi && oi !== q.a) b.classList.add("wrong"); });
      fb.replaceChildren(h("strong", {}, oi === q.a ? "Correct! " : "Not quite. "), q.why, oi !== q.a ? h("button", { class: "btn tiny ghost", onclick: () => ctx.openTeacher({ question: `I chose "${q.o[oi]}" for the question "${q.q}" but the answer is "${q.o[q.a]}". Why?`, style: "normal", lesson: l.id }) }, `Ask ${SITE.tutorName} why`) : null);
      if (Object.keys(answers).length === l.quiz.length) {
        const right = l.quiz.filter((qq, i) => answers[i] === qq.a).length, pc = Math.round(right / l.quiz.length * 100);
        score.textContent = `You scored ${right}/${l.quiz.length} (${pc}%) ${pc === 100 ? "— perfect!" : pc >= 75 ? "— well done!" : "— read the sections again and try once more."}`; score.classList.remove("hidden");
        const p = getProg(ctx.user); p[l.id] = { done: true, best: Math.max(pc, p[l.id]?.best ?? 0) }; setProg(ctx.user, p);
      }
    } }, h("span", { class: "opt-letter" }, "ABCD"[oi]), o));
    box.append(h("div", { class: "quiz-q" }, h("div", { class: "strong" }, `${qi + 1}. ${q.q}`), h("div", { class: "quiz-opts" }, opts), fb));
  });
  box.append(score, h("button", { class: "btn small ghost", onclick: () => ctx.openLesson(l.id, "quiz") }, "Try the quiz again"));
  return box;
}

// ------------------------------------------------------------------ virtual lab
let labCleanup = null;
export function renderLab(root, demoId, ctx = {}) {
  if (labCleanup) { try { labCleanup(); } catch (e) {} labCleanup = null; }
  const subject = ctx.subject || "chemistry";
  const stage = h("div", { class: "card demo-stage" });
  const menu = h("div", { class: "lab-menu" }, h("p", { class: "muted small" }, "Loading simulations…"));
  root.append(h("div", { class: "page-head" }, h("h1", {}, "Virtual lab"), h("p", { class: "muted" }, "Hands-on simulations. Change things and see what happens. Nothing can break!")), menu, stage);
  let alive = true;
  import("./sims.js").then(({ SIMS, simsFor, renderSim }) => {
    if (!alive) return;
    const items = [...(subject === "chemistry" ? Object.entries(DEMOS).map(([id, d]) => ({ id, title: d.title, blurb: d.blurb, kind: "demo" })) : []), ...simsFor(subject).map(x => ({ id: x.id, title: x.title, blurb: x.blurb, kind: "sim" }))];
    const open = (id, scroll = true) => {
      if (labCleanup) { try { labCleanup(); } catch (e) {} labCleanup = null; }
      const it = items.find(x => x.id === id) || items[0]; if (!it) return;
      if (it.kind === "demo") {
        const d = DEMOS[it.id];
        const startDemo = () => {
          if (labCleanup) { try { labCleanup(); } catch (e) {} labCleanup = null; }
          const body = h("div");
          stage.replaceChildren(h("div", { class: "sim-head" }, h("h2", {}, d.title), h("button", { class: "btn tiny ghost sim-restart", type: "button", title: "Reset this simulation", onclick: startDemo }, "↺ Start again")), h("p", { class: "muted" }, d.blurb), body);
          try { labCleanup = d.render(body) || null; }
          catch (e) { console.error(e); body.replaceChildren(h("p", { class: "muted" }, "Sorry, this simulation hit a problem. Press “Start again”, or try another one.")); }
        };
        startDemo();
      }
      else labCleanup = renderSim(stage, it.id, { subject });
      menu.querySelectorAll("button").forEach(b => b.classList.toggle("active", b.dataset.id === it.id));
      if (scroll) stage.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    menu.replaceChildren(...items.map(it => h("button", { class: "lab-item", "data-id": it.id, onclick: () => open(it.id) }, h("strong", {}, it.title), h("span", { class: "muted small" }, it.blurb))));
    const wanted = items.some(x => x.id === demoId);
    if (items.length) open(wanted ? demoId : items[0].id, wanted);
    else menu.replaceChildren(h("p", { class: "empty" }, "No simulations for this subject yet."));
  }).catch(() => { menu.replaceChildren(h("p", { class: "muted" }, "The simulations couldn't load. Check your connection and try again.")); });
  return () => { alive = false; if (labCleanup) { try { labCleanup(); } catch (e) {} labCleanup = null; } };
}

/** Built-in notes for a topic from the ready-made library (non-chemistry subjects). */
function topicNotes(subject, topicId) {
  const box = h("div");
  import("./library.js").then(async lib => {
    const d = await lib.topicData(subject, topicId); if (!d || !(d.n || []).length) return;
    box.append(h("section", { class: "card lesson-sec" }, h("h2", {}, "In short"), h("p", { class: "lead" }, d.s)),
      ...d.n.map(([hd, tx]) => h("section", { class: "card lesson-sec" }, h("h2", {}, hd), h("p", {}, tx))),
      d.k?.length ? h("section", { class: "card lesson-sec" }, h("h2", {}, "Key words"), h("dl", { class: "keywords" }, d.k.map(([w, m]) => [h("dt", {}, w), h("dd", {}, m)]))) : null,
      d.tip ? h("div", { class: "callout tip" }, h("div", { class: "callout-title" }, "Exam tip"), d.tip) : null);
  }).catch(() => {});
  return box;
}
/** Exam-style practice: CSEC-style questions on this topic with instant feedback. */
function examPractice(subject, topicId) {
  const box = h("section", { class: "card exam-practice", hidden: true });
  import("./library.js").then(async lib => {
    const d = await lib.topicData(subject, topicId); const qs = (d?.q || []).slice(0, 8); if (!qs.length) return;
    let right = 0, done = 0; const score = h("p", { class: "strong", "aria-live": "polite" });
    box.append(h("h2", {}, "Exam-style practice"), h("p", { class: "muted small" }, "Questions like the ones CSEC asks on this topic. Pick an answer to see if you're right and why."),
      ...qs.map(([q, opts, ans, why], qi) => {
        const order = opts.map((_, i) => i).sort(() => Math.random() - 0.5);
        const fb = h("div", { class: "quiz-fb" });
        const btns = order.map((oi, pos) => h("button", { class: "quiz-opt", onclick: () => {
          btns.forEach((b, j) => { b.disabled = true; if (order[j] === ans) b.classList.add("right"); });
          if (oi !== ans) btns[pos].classList.add("wrong"); else right++;
          done++; fb.className = "quiz-fb " + (oi === ans ? "good" : "bad"); fb.replaceChildren(oi === ans ? "✓ Correct. " : `✗ The answer is ${"ABCD"[order.indexOf(ans)]}. `, why || "");
          if (done === qs.length) score.textContent = `You got ${right} out of ${qs.length}.`;
        } }, h("span", { class: "opt-letter" }, "ABCD"[pos]), opts[oi]));
        return h("div", { class: "quiz-q" }, h("div", { class: "strong" }, `${qi + 1}. ${q}`), h("div", { class: "quiz-opts" }, btns), fb);
      }), score);
    box.hidden = false;
  }).catch(() => {});
  return box;
}

/** Buttons that open the simulations for one topic (used on lesson and topic pages). */
export function gameButtons(topicId, ctx) {
  if (!ctx.openGames) return "";
  return h("section", { class: "card sim-links" }, h("h2", {}, "Play a game on this topic"),
    h("p", { class: "muted small" }, "The game explains the idea first, shows you how to play, then you play."),
    h("div", { class: "demo-buttons" }, h("button", { class: "btn secondary", onclick: () => ctx.openGames({ topic: topicId }) }, "Learning games")));
}
export function simButtons(topicId, ctx) {
  const box = h("section", { class: "card sim-links", hidden: true });
  import("./sims.js").then(({ simsForTopic }) => {
    const list = simsForTopic(topicId); if (!list.length) return;
    box.append(h("h2", {}, list.length > 1 ? "Try the simulations" : "Try the simulation"), h("div", { class: "demo-buttons" }, list.map(x => h("button", { class: "btn secondary", onclick: () => ctx.openLab(x.id) }, x.title))));
    box.hidden = false;
  }).catch(() => {});
  return box;
}

// ------------------------------------------------------------------ the virtual teacher
const STOP = new Set("the a an of to in is are and or what why how does do i me my you it its for on with be can explain about give make this that from as at by which who when where was were will would should could please tell more simply simpler".split(" "));
const words = (s) => String(s).toLowerCase().replace(/[^a-z0-9₀-₉+\- ]/g, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
const INDEX = LESSONS.flatMap(l => l.sections.map((s, i) => ({ l, s, i, bag: words([l.title, l.title, l.words, s.h, s.h, s.t, s.like, s.ex, s.tip].join(" ")) })));
let CUSTOM_INDEX = [];
function search(q, prefer, chem = true) {
  const qs = words(q); if (!qs.length) return [];
  return [...(chem ? INDEX : []), ...CUSTOM_INDEX].map(it => {
    let sc = 0; for (const w of qs) { const n = it.bag.filter(b => b === w || (w.length > 4 && b.startsWith(w.slice(0, -1)))).length; if (n) sc += 1 + Math.min(3, n) * 0.4; }
    if (prefer && it.l.id === prefer) sc += 1.5; return { ...it, sc };
  }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 3);
}
function smartTools(q) {
  const tags = []; const low = q.toLowerCase();
  for (let z = 1; z <= 20; z++) if (new RegExp(`\\b${NAMES[z].toLowerCase()}\\b`).test(low) && /atom|electron|shell|arrangement|configuration|structure|proton|neutron/.test(low)) { tags.push(`diagram:atom:${z}`); break; }
  const fm = q.match(/\b(?:mr|molar mass|relative (?:formula|molecular) mass|mass) of\s+([A-Z][A-Za-z0-9()₀-₉.]*)/i);
  if (fm) { try { const M = formulaMass(fm[1]); const counts = parseFormula(fm[1]); tags.push({ text: `**Mr of ${fm[1]}** = ${Object.entries(counts).map(([e, c]) => `${c} × ${e}`).join(" + ")} = **${M}**` }); } catch (e) {} }
  return tags;
}
export function renderTeacher(root, ctx, start = {}) {
  const sj = subjectOf(ctx.subject), chem = sj.id === "chemistry";
  const ready = customLessons(ctx).then(cl => {
    CUSTOM_INDEX = cl.map(c => { const text = lessonText(c); const fake = { id: c.id, title: c.title, quiz: [{ q: "", o: [""], a: 0, why: "" }], demos: [], custom: true };
      return { l: fake, s: { h: c.title, t: text.slice(0, 1500) }, i: 0, bag: words(text + " " + c.title + " " + c.title) }; });
  });
  const history = []; let speaking = false; let voiceOn = false;
  const thread = h("div", { class: "chat-thread", "aria-live": "polite" });
  const input = h("textarea", { rows: 2, maxlength: 600, placeholder: chem ? "Ask anything about chemistry… e.g. “What is a mole?” or “Why does salt melt so high?”" : `Ask anything about ${sj.name}…` });
  let style = start.style || "normal";
  const styles = [["normal", "Step by step"], ["simple", "Simpler"], ["example", "Worked example"], ["fun", "Make it fun"], ["quiz", "Quiz me"]];
  const styleRow = h("div", { class: "style-row" }, h("span", { class: "muted small" }, "Answer style:"), styles.map(([k, lab]) => h("button", { class: "chip-btn" + (k === style ? " on" : ""), type: "button", onclick: (e) => { style = k; styleRow.querySelectorAll(".chip-btn").forEach(b => b.classList.remove("on")); e.currentTarget.classList.add("on"); } }, lab)));
  let voiceMod = null;
  const voiceBtn = h("button", { class: "btn tiny ghost", type: "button", onclick: async () => {
    voiceOn = !voiceOn; voiceBtn.textContent = voiceOn ? "Voice: on" : "Voice: off";
    if (voiceOn && !voiceMod) { try { const m = await import("./voice.js"); voiceMod = m.createVoice(ctx.api); } catch (e) {} }
    if (!voiceOn) voiceMod?.stop();
  } }, "Voice: off");
  const fig = h("div", { class: "teacher-fig", html: AVATAR_SVG });
  const say = (text) => {
    fig.classList.add("talking"); clearTimeout(say.t);
    if (voiceOn && voiceMod) { voiceMod.stop(); voiceMod.speak(text).finally(() => fig.classList.remove("talking")); return; }
    say.t = setTimeout(() => fig.classList.remove("talking"), Math.min(6000, 800 + text.length * 20));
  };
  const bubble = (role, content) => { const b = h("div", { class: "msg " + role }, content); thread.append(b); b.scrollIntoView({ behavior: "smooth", block: "end" }); return b; };
  const attachments = (tags) => h("div", { class: "msg-extras" }, tags.map(t => {
    if (typeof t === "object") return h("div", { class: "callout ex" }, rich(t.text));
    const [kind, ...rest] = t.split(":"); const arg = rest.join(":");
    if (kind === "diagram") return figure(arg);
    if (kind === "demo" && DEMOS[arg]) return h("button", { class: "btn small secondary", onclick: () => ctx.openLab(arg) }, `Open the ${DEMOS[arg].title}`);
    if (kind === "lesson" && (byId[arg] || TOPIC_INDEX[arg])) return h("button", { class: "btn small ghost", onclick: () => ctx.openLesson(arg) }, `${byId[arg] ? "Read lesson" : "Open topic"}: ${topicTitle(arg)}`);
    if (kind === "custom") return h("button", { class: "btn small ghost", onclick: () => ctx.openCustom(arg) }, "Read your teacher's lesson");
    return null;
  }));
  const localAnswer = (q, hits) => {
    if (!hits.length && !chem) return { text: `My AI brain is busy right now and your teacher hasn't added notes that match this yet. Try again in a minute, or open the **Lessons** tab and pick the topic.`, tags: [] };
    if (!hits.length) return { text: `Hmm, I couldn't find that in our lessons. Try asking with key words, like **"what is an isotope"** or **"how does a catalyst work"**. You can also open the Lessons page and search.`, tags: [] };
    const top = hits[0], s = top.s;
    const parts = [`Here's how our lesson **${top.l.title}** explains **${s.h}**:`, s.t];
    if (style === "simple" && s.like) parts.push("**Think of it like this:** " + s.like);
    else if (style === "example" && s.ex) parts.push("**Worked example:** " + s.ex);
    else if (style === "fun" && (s.like || s.tip)) parts.push("**Easy way to remember:** " + (s.tip || s.like));
    else if (style === "quiz" && !top.l.custom) { const qq = top.l.quiz[0]; parts.push(`**Quick question:** ${qq.q}\n${qq.o.map((o, i) => `${"ABCD"[i]}) ${o}`).join("\n")}\n(Answer: ${"ABCD"[qq.a]} — ${qq.why})`); }
    else if (s.like) parts.push("**Think of it like this:** " + s.like);
    const tags = top.l.custom ? [`custom:${top.l.id}`] : [...(s.dia || []).slice(0, 1).map(d => "diagram:" + d), `lesson:${top.l.id}`, ...(top.l.demos[0] ? [`demo:${top.l.demos[0]}`] : [])];
    return { text: parts.join("\n"), tags };
  };
  const ask = async (q) => {
    q = q.trim(); if (!q) return; input.value = "";
    bubble("me", h("p", {}, q)); history.push({ role: "student", text: q });
    const think = bubble("tutor thinking", h("p", {}, `${SITE.tutorName} is thinking…`));
    await ready.catch(() => {});
    const hits = search(q, start.lesson || start.custom, chem); const extra = chem ? smartTools(q) : [];
    let text, tags = [];
    if (ctx.api.tutorAvailable) {
      const context = hits.map(x => `[${x.l.custom ? "Teacher's own lesson" : x.l.id} ${x.l.title} — ${x.s.h}] ${x.s.t} ${x.s.ex ? "Example: " + x.s.ex : ""}`).join("\n\n");
      const tools = chem ? `${DIAGRAM_HELP}, ${DEMO_HELP}, lesson:C01..C29 (${LESSONS.map(l => l.id + " " + l.title).join("; ")})`
        : `lesson:${topicsFor(sj.id).map(t => t.id + " " + t.title).join("; lesson:")}`;
      try {
        text = await ctx.api.askTutor({ mode: "teach", style, question: q, context, tools, history: history.slice(-7, -1) });
        tags = [...text.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1].trim()).filter(t => (chem ? /^(diagram|demo|lesson):/ : /^lesson:/).test(t) && (t.startsWith("diagram:") ? diagram(t.slice(8)) : true)).slice(0, 3);
        text = text.replace(/\[\[[^\]]+\]\]/g, "").trim();
        if (!tags.some(t => t.startsWith("lesson:")) && hits[0]) tags.push(hits[0].l.custom ? `custom:${hits[0].l.id}` : `lesson:${hits[0].l.id}`);
      } catch (e) {
        const la = localAnswer(q, hits); text = la.text + `\n(My AI brain is busy right now, so this is from our lesson notes.)`; tags = la.tags;
      }
    } else if (chem && extra.some(t => typeof t === "object")) { text = "To find Mr, add up the relative atomic masses (Ar) of **every** atom in the formula. Here it is worked out:"; tags = ["lesson:C03", "demo:mole"]; }
    else { const la = localAnswer(q, hits); text = la.text; tags = la.tags; }
    tags = [...extra, ...tags.filter(t => !extra.includes(t))];
    think.remove();
    bubble("tutor", h("div", {}, rich(text), tags.length ? attachments(tags) : null));
    history.push({ role: "tutor", text }); say(text);
  };
  const form = h("form", { class: "chat-form", onsubmit: (e) => { e.preventDefault(); ask(input.value); } }, input, h("button", { class: "btn", type: "submit" }, "Ask"));
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
  const tp = topicsFor(sj.id);
  const starters = !chem ? [0, 3, 6, 9, 12].map(i => tp[i]).filter(Boolean).map(t => `Explain ${t.title.toLowerCase()} simply`) : ["What is a mole, in simple words?", "Show me the electron arrangement of chlorine", "Why does graphite conduct electricity?", "How do I balance Mg + O2 → MgO?", "What's the difference between strong and weak acids?", "How does soap remove grease?"];
  root.append(
    h("div", { class: "teacher-head" }, fig, h("div", { class: "grow" }, h("h1", {}, `Ask ${SITE.tutorName}`),
      h("p", { class: "muted" }, chem ? "Your virtual chemistry teacher. Ask any question — I'll break it down, draw diagrams, and point you to the right lesson or lab." : `Your virtual ${sj.name} teacher. Ask any question — I'll break it down step by step and point you to the right topic.`), voiceBtn)),
    h("div", { class: "card chat-card" }, thread, styleRow, form,
      h("div", { class: "starters" }, h("span", { class: "muted small" }, "Try:"), starters.map(s => h("button", { class: "chip-btn", type: "button", onclick: () => ask(s) }, s)))),
    h("p", { class: "muted small" }, ctx.api.tutorAvailable ? `${SITE.tutorName} uses AI and can make mistakes — check with your lessons and your teacher. Don't type personal information.` : "AI is not connected here, so answers come from the lesson notes."));
  bubble("tutor", h("div", {}, rich(`Hi! I'm **${SITE.tutorName}**. Ask me anything from the ${chem ? "CSEC Chemistry syllabus — atoms, moles, acids, organic, anything" : sj.tag + " syllabus"}. Pick an answer style below if you want it simpler, with an example, or as a fun memory trick.`)));
  if (start.question) ask(start.question);
}
