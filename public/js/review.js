// "Teach until I understand": after a quiz or test, each question a student got wrong becomes a small lesson.
// The student sees why the right answer is right and why their choice was wrong, then either says
// "I understand" (and answers a check question) or "Not yet" (and gets taught another way, again and again).
import { LETTERS, formatAnswer, formatCorrect } from "./marking.js";
import { BANK, shuffleOptions } from "./bank.js";
import { parseAiQuestions, TOPIC_TITLE } from "./cxc-quiz.js";
import { diagram, DIAGRAM_HELP } from "./diagrams.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
/** Safe mini-markdown (**bold**, lines, bullets) plus [[diagram:..]] / [[lesson:..]] tags. Never trusts HTML. */
function rich(text, openLesson) {
  const box = h("div", { class: "rich" });
  const tags = [];
  const body = String(text || "").replace(/\[\[(diagram|lesson):([^\]]+)\]\]/g, (_, kind, arg) => { tags.push([kind, arg.trim()]); return ""; });
  for (const raw of body.split("\n")) {
    const line = raw.trim(); if (!line) continue;
    const bullet = /^([-•*]|\d+[.)])\s+/.test(line);
    const p = h(bullet ? "div" : "p", { class: bullet ? "rich-li" : "" });
    line.replace(/^[-•*]\s+/, "• ").split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) p.append(h("strong", {}, part.slice(2, -2))); else if (part) p.append(document.createTextNode(part.replace(/\*\*/g, "")));
    });
    box.append(p);
  }
  for (const [kind, arg] of tags.slice(0, 2)) {
    if (kind === "diagram") { const f = figure(arg); if (f) box.append(f); }
    else if (/^C\d\d$/.test(arg) && openLesson) box.append(h("button", { class: "btn tiny ghost", type: "button", onclick: () => openLesson(arg) }, `Open lesson: ${TOPIC_TITLE[arg] || arg}`));
  }
  return box;
}
function figure(id) {
  const d = diagram(id); if (!d) return null;
  return h("figure", { class: "dia" }, h("div", { html: d.svg }), d.caption ? h("figcaption", {}, d.caption) : null);
}

// ---- lesson notes, used to teach when the AI is off or busy
let lessonsP = null;
function lessons() {
  lessonsP ||= Promise.all([import("./lessons-a.js"), import("./lessons-b.js"), import("./lessons-c.js")])
    .then(([a, b, c]) => Object.fromEntries([...a.LESSONS_A, ...b.LESSONS_B, ...c.LESSONS_C].map(l => [l.id, l])))
    .catch(() => ({}));
  return lessonsP;
}
const words = (s) => String(s || "").toLowerCase().match(/[a-z]{4,}/g) || [];
function bestSection(lesson, text) {
  if (!lesson) return null;
  const want = new Set(words(text));
  let best = null, top = -1;
  for (const s of lesson.sections || []) {
    const score = words(`${s.h} ${s.h} ${s.t} ${s.ex || ""}`).filter(w => want.has(w)).length;
    if (score > top) { top = score; best = s; }
  }
  return best;
}
const firstSentences = (t, n = 3) => (String(t || "").match(/[^.!?]+[.!?]+/g) || [String(t || "")]).slice(0, n).join(" ").trim();

const LEVEL_NAME = ["", "Simpler", "Everyday example", "Step by step", "Memory trick"];

/**
 * ctx: { a, sub, key, api, aiOn, askAI(payload) -> Promise<text>, openLesson(id), toast(msg, kind) }
 * Returns { header: Node, panel(q, cardEl): Node, missed: number }
 */
export async function setupReview(ctx) {
  const { a, sub, key, api } = ctx;
  const saved = (await api.getMyProgress?.(a.id).catch(() => null)) || {};
  const state = { mastered: { ...(saved.mastered || {}) }, attempts: { ...(saved.attempts || {}) } };
  const usedBank = new Set(a.questions.map(q => q.bankId).filter(Boolean));
  const missedQs = a.questions.filter(q => (sub.marks?.[q.id] ?? 0) < (Number(q.marks) || 1) && !(sub.needsReview || []).includes(q.id));
  const cards = new Map();

  const save = async () => { try { await api.saveMyProgress?.(a, state); } catch (e) { console.warn("progress", e); } };

  // progress bar
  const bar = h("div", { class: "fix-bar-fill" });
  const label = h("span", {});
  const nextBtn = h("button", { class: "btn small", type: "button", onclick: () => {
    const q = missedQs.find(q => !state.mastered[q.id]);
    cards.get(q?.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  } }, "Next one to fix ↓");
  const header = missedQs.length ? h("div", { class: "card fix-head" },
    h("div", { class: "row wrap" }, h("div", { class: "grow" }, h("strong", {}, "Fix my mistakes"), h("br"), label), nextBtn),
    h("div", { class: "fix-bar" }, bar),
    h("p", { class: "muted small" }, "For each question you missed: read why, then click “I understand” and answer a check question. If it still doesn't make sense, click “Not yet” and you'll be taught another way — as many times as you need.")) : null;
  const refresh = () => {
    const done = missedQs.filter(q => state.mastered[q.id]).length;
    if (!header) return;
    bar.style.width = `${Math.round(done / missedQs.length * 100)}%`;
    label.textContent = done === missedQs.length ? `All ${done} fixed — brilliant work! You really understand these now.` : `${done} of ${missedQs.length} mistakes fixed`;
    nextBtn.hidden = done === missedQs.length;
  };
  refresh();

  function panel(q, cardEl) {
    const k = key.answers?.[q.id] || {};
    const yourRaw = sub.answers?.[q.id];
    const yourIdx = q.type === "mcq" && Number.isInteger(yourRaw) ? yourRaw : null;
    const box = h("div", { class: "fix" });
    const history = []; // {role, text}
    let level = 0, checkQ = null, checkTried = new Set(), mode = state.mastered[q.id] ? "mastered" : "learn";
    let busy = false, busyWhat = "", feedback = null;
    if (q.id) cards.set(q.id, cardEl);
    let notesP = lessons().then(all => { const L = all[q.lesson]; return { lesson: L, sec: bestSection(L, `${q.text} ${(q.options || []).join(" ")} ${k.explanation || ""}`) }; });

    const optionsLettered = () => (q.options || []).map((o, i) => `${LETTERS[i]}. ${o}`);
    const why = () => [k.explanation, yourIdx !== null && k.wrongWhy?.[yourIdx] ? `Why ${LETTERS[yourIdx]} is wrong: ${k.wrongWhy[yourIdx]}` : ""].filter(Boolean).join("\n");

    async function localTeach(lvl) {
      const { lesson, sec } = await notesP;
      const s = sec || {};
      const pick = {
        1: s.t ? firstSentences(s.t, 3) : k.explanation,
        2: s.like || (lesson?.hook ? `Think about this: ${lesson.hook}\n${firstSentences(s.t, 2)}` : ""),
        3: s.ex || k.explanation,
        4: [s.tip || k.tip, yourIdx !== null && k.wrongWhy?.[yourIdx] ? `**Don't** fall for ${LETTERS[yourIdx]}: ${k.wrongWhy[yourIdx]}` : ""].filter(Boolean).join("\n"),
      }[lvl];
      const text = pick || k.explanation || `The correct answer is ${formatCorrect(q, k)}. Open the lesson notes and read the section on this, then try again.`;
      const dia = lvl >= 3 && s.dia?.[0] ? `\n[[diagram:${s.dia[0]}]]` : "";
      return text + dia;
    }

    async function teachAgain() {
      if (busy) return;
      level = level % 4 + 1;
      state.attempts[q.id] = (state.attempts[q.id] || 0) + 1; save();
      busy = true; busyWhat = "teach"; mode = "learn"; feedback = null; draw();
      let text = null;
      if (ctx.aiOn) {
        try {
          text = await ctx.askAI({ mode: "reteach", level, question: q.text, options: q.type === "mcq" ? optionsLettered() : undefined,
            studentAnswer: formatAnswer(q, yourRaw), correctAnswer: formatCorrect(q, k), explanation: why(), tools: DIAGRAM_HELP, history: history.slice(-4) });
        } catch (e) { text = null; }
      }
      if (!text) text = await localTeach(level);
      history.push({ role: "student", text: "I still don't understand." }, { role: "tutor", text, level });
      busy = false; draw();
      box.lastElementChild?.previousElementSibling?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }

    async function makeCheck() {
      // 1) another checked bank question on the same topic, 2) a fresh AI question on the same idea,
      // 3) the same question with the options mixed up
      const same = BANK.filter(b => b.topic === q.lesson && b.id !== q.bankId && !checkTried.has(b.id));
      const fresh = same.filter(b => !usedBank.has(b.id));
      const pool = fresh.length ? fresh : same; // prefer questions that weren't in this quiz
      if (pool.length) { const b = pool[Math.floor(Math.random() * pool.length)]; checkTried.add(b.id); return shuffleOptions(b); }
      if (ctx.aiOn) {
        try {
          const got = parseAiQuestions(await ctx.askAI({ mode: "checkq", question: `${q.text}${q.options ? "\n" + optionsLettered().join("\n") : ""}`, correctAnswer: formatCorrect(q, k), explanation: why() }));
          if (got[0]) return got[0];
        } catch (e) { /* fall through */ }
      }
      if (q.type === "mcq" && q.options?.length && Number.isInteger(k.answer)) {
        return shuffleOptions({ text: q.text, options: q.options, answer: k.answer, why: k.explanation || "", wrongWhy: q.options.map((_, i) => k.wrongWhy?.[i] || null) });
      }
      return null;
    }

    async function startCheck() {
      if (busy) return;
      busy = true; busyWhat = "check"; mode = "learn"; feedback = null; draw();
      checkQ = await makeCheck();
      busy = false;
      if (!checkQ) { await master(); return; }
      mode = "check"; draw();
    }

    async function master() {
      state.mastered[q.id] = Date.now();
      mode = "mastered"; draw(); refresh(); await save();
    }

    function answerCheck(i) {
      if (i === checkQ.answer) { feedback = { ok: true, text: checkQ.why || "That's right!" }; master(); return; }
      state.attempts[q.id] = (state.attempts[q.id] || 0) + 1; save();
      feedback = { ok: false, chose: i, text: [checkQ.wrongWhy?.[i] ? `${LETTERS[i]} is not right: ${checkQ.wrongWhy[i]}` : `Not quite — the answer is ${LETTERS[checkQ.answer]}. ${checkQ.options[checkQ.answer]}.`, checkQ.why].filter(Boolean).join("\n") };
      draw();
    }

    function learnBlock() {
      const yourWhy = yourIdx !== null ? k.wrongWhy?.[yourIdx] : "";
      const lessonBtn = q.lesson && ctx.openLesson ? h("button", { class: "btn tiny ghost", type: "button", onclick: () => ctx.openLesson(q.lesson) }, `Revise the lesson: ${TOPIC_TITLE[q.lesson] || q.lesson}`) : null;
      const pic = h("div", {});
      notesP.then(({ sec }) => { const f = sec?.dia?.[0] && figure(sec.dia[0]); if (f) pic.append(h("details", { class: "fix-pic" }, h("summary", {}, "Show me a diagram"), f)); });
      return h("div", { class: "fix-learn" },
        k.explanation ? h("div", { class: "fix-box good" }, h("strong", {}, "Why the correct answer is right"), rich(k.explanation, ctx.openLesson)) : null,
        yourWhy ? h("div", { class: "fix-box bad" }, h("strong", {}, `Why ${LETTERS[yourIdx]} is wrong`), rich(yourWhy)) : null,
        k.tip ? h("div", { class: "fix-box tip" }, h("strong", {}, "Remember"), rich(k.tip)) : null,
        pic, lessonBtn);
    }

    function draw() {
      cardEl?.classList.toggle("mastered", mode === "mastered");
      const kids = [];
      if (mode === "mastered") {
        kids.push(h("div", { class: "fix-done" }, h("strong", {}, "Mastered ✓"), feedback?.ok ? " You got the check question right — you fixed this one." : " You fixed this one."));
        kids.push(h("details", {}, h("summary", {}, "Look at the explanation again"), learnBlock()));
        box.replaceChildren(...kids); return;
      }
      kids.push(learnBlock());
      for (const m of history) if (m.role === "tutor") kids.push(h("div", { class: "fix-box teach" }, h("strong", {}, `${ctx.tutorName || "Prof. Atom"} · ${LEVEL_NAME[m.level] || "Another way"}`), rich(m.text, ctx.openLesson)));
      if (mode === "check" && checkQ) {
        kids.push(h("div", { class: "fix-box fixcheck" },
          h("strong", {}, "Check question"), h("p", {}, checkQ.text),
          h("div", { class: "fix-opts" }, checkQ.options.map((o, i) => h("button", { type: "button",
            class: "fix-opt" + (feedback && !feedback.ok && feedback.chose === i ? " no" : ""), disabled: !!feedback || null,
            onclick: () => answerCheck(i) }, h("b", {}, LETTERS[i]), " ", o))),
          feedback && !feedback.ok ? h("div", { class: "fix-box bad" }, rich(feedback.text)) : null));
        if (feedback && !feedback.ok) kids.push(h("div", { class: "fix-actions" },
          h("button", { class: "btn small", type: "button", onclick: teachAgain }, "Explain it another way"),
          h("button", { class: "btn small ghost", type: "button", onclick: startCheck }, "Try another check question")));
      } else {
        kids.push(h("div", { class: "fix-actions" },
          h("button", { class: "btn small good", type: "button", disabled: busy || null, onclick: startCheck }, busy && busyWhat === "check" ? "Getting a question…" : "I understand — test me"),
          h("button", { class: "btn small secondary", type: "button", disabled: busy || null, onclick: teachAgain }, busy && busyWhat === "teach" ? "Thinking…" : history.length ? "Still not sure — another way" : "Not yet — explain another way")));
      }
      box.replaceChildren(...kids);
    }
    draw();
    return box;
  }

  return { header, panel, missed: missedQs.length, isMastered: (id) => !!state.mastered[id] };
}
