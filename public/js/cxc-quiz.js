// CXC quiz builder for teachers: build a CSEC Paper 01-style quiz from the question bank,
// or have the AI write new questions on any topic for the teacher to review.
import { BANK, pickQuestions, shuffleOptions } from "./bank.js";
import { SUBJECT, topicsFor, TOPIC_INDEX } from "./subjects.js";

export const TOPICS = SUBJECT.chemistry.topics;
export const TOPIC_TITLE = Object.fromEntries(Object.values(TOPIC_INDEX).map(t => [t.id, t.title]));
const UNIT_LABEL = { "Principles": "Section A · Principles of Chemistry", "Organic": "Section B · Organic Chemistry", "Inorganic": "Section B · Inorganic Chemistry", "Everyday chemistry": "Section C · Chemistry in Everyday Life" };
export const PROFILE_LABEL = { KC: "Knowledge & comprehension", UK: "Use of knowledge" };
export const MIN_PER_ITEM = 1.25; // CSEC Paper 01: 60 items in 1 h 15 min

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
const newId = () => "q" + Math.random().toString(36).slice(2, 9);

/** A bank item (or AI item) → { q, k } ready for the assignment editor. */
export function toEditorItem(item, topicId) {
  const it = shuffleOptions({ ...item, wrongWhy: item.wrongWhy || item.options.map(() => "") }); // mix up which letter is correct
  const q = { id: newId(), type: "mcq", text: it.text, options: it.options.slice(), marks: 1,
    topic: TOPIC_TITLE[topicId || it.topic] || it.topicTitle || "", lesson: topicId || it.topic || "", profile: it.profile || "KC" };
  if (it.id && /^C\d\d-\d+$/.test(it.id)) q.bankId = it.id;
  const k = { answer: it.answer, explanation: it.why || "", wrongWhy: (it.wrongWhy || []).map(x => x || ""), tip: it.tip || "" };
  return { q, k };
}

/** Pulls a JSON array of questions out of an AI reply and keeps only well-formed ones. */
export function parseAiQuestions(text) {
  let s = String(text || "").replace(/```(json)?/gi, "");
  const a = s.indexOf("["), b = s.lastIndexOf("]");
  let arr;
  try { arr = JSON.parse(a >= 0 && b > a ? s.slice(a, b + 1) : s); } catch (e) {
    const o1 = s.indexOf("{"), o2 = s.lastIndexOf("}");
    try { arr = [JSON.parse(s.slice(o1, o2 + 1))]; } catch (e2) { return []; }
  }
  if (!Array.isArray(arr)) arr = [arr];
  return arr.map(x => {
    const options = Array.isArray(x?.options) ? x.options.map(o => String(o).replace(/^[A-D][.)]\s*/, "").trim()).slice(0, 6) : [];
    const answer = Number(x?.answer);
    if (!x?.q || options.length < 2 || !Number.isInteger(answer) || answer < 0 || answer >= options.length || options.some(o => !o)) return null;
    // drop answers where the AI was clearly unsure or correcting itself
    if (/\b(wait|let me|let's (re|change|try|use|stick)|re-?calculate|no, )/i.test(String(x.why || "")) || String(x.why || "").length > 600) return null;
    const wrong = Array.isArray(x.wrong) ? x.wrong : [];
    return { text: String(x.q).trim(), options, answer, why: String(x.why || "").trim(), tip: String(x.tip || "").trim(),
      wrongWhy: options.map((_, i) => i === answer ? null : String(wrong[i] || "").trim()), profile: x.profile === "UK" ? "UK" : "KC" };
  }).filter(Boolean);
}

/**
 * Opens the builder in an overlay.
 * ctx: { api, tutorAvailable, onAdd(items: {q,k}[], opts: {title, timeLimitMin}), toast(msg, kind) }
 */
export function openQuizBuilder(ctx) {
  const chosen = new Set();
  const subject = ctx.subject || "chemistry", subjTopics = topicsFor(subject);
  const hasBank = subject === "chemistry";
  let count = 20, timing = true, tab = hasBank ? "bank" : "papers";
  let ai = { topic: subjTopics[0]?.id || "other", custom: "", count: 5, notes: "", items: [], busy: false };
  let papers = null, paperPick = new Set(), paperTopics = new Set();
  const loadPapers = () => { papers = []; ctx.api.listPapers().then(l => { papers = l; draw(); }).catch(() => { papers = []; draw(); }); };
  const overlay = h("div", { class: "overlay cxcq-overlay", onclick: (e) => { if (e.target === overlay) close(); } });
  const box = h("div", { class: "cxcq", role: "dialog", "aria-label": "Build a CXC quiz" });
  overlay.append(box);
  const close = () => { overlay.remove(); document.removeEventListener("keydown", esc); };
  const esc = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc);
  document.body.append(overlay);

  const available = () => BANK.filter(q => chosen.has(q.topic)).length;

  const bankTab = () => {
    const byUnit = {};
    TOPICS.forEach(t => (byUnit[t.unit] ||= []).push(t));
    const avail = available();
    const n = Math.min(count, avail);
    return h("div", {},
      h("p", { class: "muted small" }, "Original questions in the style of CSEC Paper 01: four options, one correct answer, about 5 knowledge & comprehension questions to every 1 use-of-knowledge question. Every question comes with why each option is right or wrong, so students get a full explanation afterwards."),
      Object.entries(byUnit).map(([unit, list]) => {
        const allOn = list.every(t => chosen.has(t.id));
        return h("fieldset", { class: "cxcq-unit" },
          h("legend", {}, UNIT_LABEL[unit], " ",
            h("button", { class: "linkish small", type: "button", onclick: () => { list.forEach(t => allOn ? chosen.delete(t.id) : chosen.add(t.id)); draw(); } }, allOn ? "clear" : "select all")),
          h("div", { class: "cxcq-topics" }, list.map(t => h("label", { class: "check" },
            h("input", { type: "checkbox", checked: chosen.has(t.id), onchange: (e) => { e.target.checked ? chosen.add(t.id) : chosen.delete(t.id); draw(); } }),
            `${t.id.slice(1)}. ${t.title}`))));
      }),
      h("div", { class: "row wrap cxcq-opts" },
        h("label", { class: "inline" }, "Number of questions ",
          h("select", { onchange: (e) => { count = Number(e.target.value); draw(); } },
            [10, 20, 30, 60].map(v => h("option", { value: v, selected: v === count }, v === 60 ? "60 (full Paper 01)" : String(v))))),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: timing, onchange: (e) => { timing = e.target.checked; draw(); } }),
          `Set the CXC time limit (${Math.round(n * MIN_PER_ITEM) || 0} min)`)),
      chosen.size && avail < count ? h("p", { class: "muted small" }, `Only ${avail} questions are in the bank for these topics, so the quiz will have ${avail}. Pick more topics or add AI questions for more.`) : null,
      h("div", { class: "row end" },
        h("button", { class: "btn ghost", type: "button", onclick: close }, "Cancel"),
        h("button", { class: "btn", type: "button", disabled: !chosen.size, onclick: () => {
          const picked = pickQuestions([...chosen], count);
          const items = picked.map(q => toEditorItem(q, q.topic));
          const names = [...chosen].map(id => TOPIC_TITLE[id]);
          ctx.onAdd(items, { title: names.length === 1 ? `CXC Quiz: ${names[0]}` : names.length <= 3 ? `CXC Quiz: ${names.join(", ")}` : `CXC Paper 01 Practice (${items.length} questions)`,
            timeLimitMin: timing ? Math.round(items.length * MIN_PER_ITEM) : null });
          close();
        } }, chosen.size ? `Add ${n} questions` : "Pick at least one topic")));
  };

  const aiTab = () => {
    if (!ctx.tutorAvailable) return h("p", { class: "muted" }, "The AI helper isn't connected on this copy of the site (demo mode). Use the question bank instead.");
    const topicName = ai.topic === "other" ? ai.custom : TOPIC_TITLE[ai.topic];
    return h("div", {},
      h("p", { class: "muted small" }, "Prof. Atom writes brand-new CSEC-style multiple-choice questions. The free AI does make chemistry mistakes, so check every question and its answer before adding (untick any that are wrong) — you can also edit them afterwards in the normal editor. Uses the free daily AI allowance."),
      h("div", { class: "row wrap" },
        h("label", {}, "Topic", h("select", { onchange: (e) => { ai.topic = e.target.value; draw(); } },
          subjTopics.map(t => h("option", { value: t.id, selected: ai.topic === t.id }, `${t.n}. ${t.title}`)),
          h("option", { value: "other", selected: ai.topic === "other" }, "Something else…"))),
        ai.topic === "other" ? h("label", {}, "Type the topic", h("input", { type: "text", value: ai.custom, placeholder: "e.g. Hard water and soapless detergents", oninput: (e) => { ai.custom = e.target.value; } })) : null,
        h("label", {}, "How many", h("select", { onchange: (e) => { ai.count = Number(e.target.value); } }, [3, 5, 10].map(v => h("option", { value: v, selected: v === ai.count }, String(v)))))),
      h("label", {}, "Anything to focus on? (optional)", h("textarea", { rows: 2, value: ai.notes, placeholder: "e.g. include two mole calculations; focus on the tests for gases", oninput: (e) => { ai.notes = e.target.value; } })),
      h("div", { class: "row end" },
        h("button", { class: "btn secondary", type: "button", disabled: ai.busy, onclick: async () => {
          if (!topicName?.trim()) return ctx.toast("Type a topic first", "bad");
          ai.busy = true; draw();
          try {
            const text = await ctx.api.askTutor({ mode: "genquiz", subject: ctx.subjectName || "Chemistry", topic: topicName, count: ai.count, notes: ai.notes });
            const got = parseAiQuestions(text);
            if (!got.length) ctx.toast("Prof. Atom's answer didn't come out right. Try again.", "bad");
            ai.items = ai.items.concat(got.map(x => ({ ...x, keep: true })));
          } catch (e) { ctx.toast(e.message || "The AI is busy. Try again in a minute.", "bad"); }
          ai.busy = false; draw();
        } }, ai.busy ? "Writing questions…" : ai.items.length ? "Write more" : "Write questions")),
      ai.items.length ? h("div", { class: "cxcq-preview" },
        ai.items.map((it, i) => h("div", { class: "card cxcq-item" + (it.keep ? "" : " off") },
          h("label", { class: "check" }, h("input", { type: "checkbox", checked: it.keep, onchange: (e) => { it.keep = e.target.checked; draw(); } }), h("strong", {}, `${i + 1}. ${it.text}`)),
          h("ol", { type: "A" }, it.options.map((o, j) => h("li", { class: j === it.answer ? "right" : "" }, o, j === it.answer ? " ✓" : ""))),
          it.why ? h("p", { class: "muted small" }, it.why) : null)),
        h("div", { class: "row end" },
          h("button", { class: "btn ghost", type: "button", onclick: close }, "Cancel"),
          h("button", { class: "btn", type: "button", disabled: !ai.items.some(x => x.keep), onclick: () => {
            const keep = ai.items.filter(x => x.keep);
            const tId = ai.topic === "other" ? "" : ai.topic;
            ctx.onAdd(keep.map(x => toEditorItem({ ...x, topicTitle: topicName }, tId)), { title: `Quiz: ${topicName}`, timeLimitMin: null });
            close();
          } }, `Add ${ai.items.filter(x => x.keep).length} questions`))) : null);
  };

  const papersTab = () => {
    if (papers === null) { loadPapers(); return h("p", { class: "muted" }, "Loading your past papers…"); }
    const mcqs = papers.flatMap(p => (p.questions || []).filter(q => q.type === "mcq" && Number.isInteger(q.answer) && q.options?.length >= 2).map(q => ({ ...q, paper: p })));
    if (!mcqs.length) return h("div", {}, h("p", {}, "No multiple-choice questions with answers in your past papers yet."),
      h("p", { class: "muted small" }, "Add a past paper on the Past papers tab (you can upload the PDF), type in the answer key, then come back here."));
    const topicsHere = [...new Set(mcqs.map(q => q.topic).filter(Boolean))];
    const matches = mcqs.filter(q => (!paperPick.size || paperPick.has(q.paper.id)) && (!paperTopics.size || paperTopics.has(q.topic)));
    return h("div", {},
      h("p", { class: "muted small" }, "Use real questions from the past papers you've added. Pick papers, topics, or both."),
      h("fieldset", {}, h("legend", {}, "Papers"), h("div", { class: "cxcq-topics" }, papers.map(p => h("label", { class: "check" },
        h("input", { type: "checkbox", checked: paperPick.has(p.id), onchange: (e) => { e.target.checked ? paperPick.add(p.id) : paperPick.delete(p.id); draw(); } }), p.title || `${p.year} ${p.session} Paper ${p.paper}`)))),
      topicsHere.length ? h("fieldset", {}, h("legend", {}, "Topics"), h("div", { class: "cxcq-topics" }, topicsHere.map(t => h("label", { class: "check" },
        h("input", { type: "checkbox", checked: paperTopics.has(t), onchange: (e) => { e.target.checked ? paperTopics.add(t) : paperTopics.delete(t); draw(); } }), TOPIC_TITLE[t] || t)))) : null,
      h("div", { class: "row end" },
        h("button", { class: "btn ghost", type: "button", onclick: close }, "Cancel"),
        h("button", { class: "btn", type: "button", disabled: !matches.length, onclick: () => {
          const items = matches.map(q => toEditorItem({ text: q.text, options: q.options, answer: q.answer, why: q.explanation || "", wrongWhy: q.options.map(() => ""), profile: "KC",
            topicTitle: TOPIC_TITLE[q.topic] || "" }, q.topic || "")).map((it, i) => { it.q.source = `CXC ${matches[i].paper.year || ""} ${matches[i].paper.session || ""} P${matches[i].paper.paper || ""} Q${matches[i].n || ""}`.replace(/\s+/g, " ").trim(); if (matches[i].imageId) it.q.imageId = matches[i].imageId; return it; });
          ctx.onAdd(items, { title: "Past paper practice", timeLimitMin: timing ? Math.round(items.length * MIN_PER_ITEM) : null });
          close();
        } }, `Add ${matches.length} question${matches.length === 1 ? "" : "s"}`)));
  };

  function draw() {
    box.replaceChildren(
      h("div", { class: "cxcq-head" }, h("h2", {}, "Build a CXC quiz"), h("button", { class: "btn tiny ghost", type: "button", "aria-label": "Close", onclick: close }, "✕")),
      h("div", { class: "cxcq-tabs" },
        hasBank ? h("button", { type: "button", class: tab === "bank" ? "on" : "", onclick: () => { tab = "bank"; draw(); } }, `Question bank (${BANK.length})`) : null,
        h("button", { type: "button", class: tab === "papers" ? "on" : "", onclick: () => { tab = "papers"; draw(); } }, "From past papers"),
        h("button", { type: "button", class: tab === "ai" ? "on" : "", onclick: () => { tab = "ai"; draw(); } }, "Write new with AI")),
      tab === "bank" ? bankTab() : tab === "papers" ? papersTab() : aiTab());
  }
  draw();
}
