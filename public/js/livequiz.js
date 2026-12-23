// Live class quiz (like Kahoot): the teacher shows questions on the projector; students answer on their phones.
// Uses real-time listeners, so each change costs about one database read per student (cheap).
// The answer key never leaves the teacher's screen until each question is revealed.
import { subjectOf, topicsFor } from "./subjects.js";

const L = "ABCD", COLORS = ["#c8423b", "#1d4ed8", "#d97706", "#2f7d32"];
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
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
let stopAll = [];
const cleanup = () => { stopAll.forEach(f => { try { f(); } catch (e) {} }); stopAll = []; };
/** Called when leaving the screen: stops listening for changes. */
export const stop = cleanup;

export async function render(root, ctx) {
  cleanup();
  if (ctx.user.role === "teacher") return pickQuiz(root, ctx);
  return joinScreen(root, ctx);
}

// ---------------- teacher
async function pickQuiz(root, ctx) {
  root.replaceChildren(h("p", { class: "muted" }, "Loading your quizzes…"));
  const list = (await ctx.api.listAssignments().catch(() => [])).filter(a => (a.questions || []).some(q => q.type === "mcq"));
  const topics = topicsFor(ctx.subject);
  const topicSel = h("select", {}, topics.map(t => h("option", { value: t.id }, `${t.n}. ${t.title}`)));
  const timeSel = h("select", {}, [10, 15, 20, 30, 45, 60].map(s => h("option", { value: s, selected: s === 20 }, `${s} seconds per question`)));
  const start = async (title, items) => {
    const qs = items.filter(x => x.q.type === "mcq" && Number.isInteger(Number(x.k.answer))).slice(0, 30);
    if (!qs.length) return ctx.toast?.("That quiz has no multiple-choice questions with answers", "bad");
    await host(root, ctx, title, qs, Number(timeSel.value));
  };
  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "Live class quiz"), h("p", { class: "muted" }, "Show the questions on the projector or TV. Students answer on their phones with the code shown. Fastest correct answers score most.")),
    h("div", { class: "card" }, h("label", {}, "Time to answer", timeSel)),
    h("section", { class: "card" }, h("h2", {}, "Use a Ready-made quiz"), h("div", { class: "row wrap" }, h("label", { class: "grow" }, "Topic", topicSel),
      h("button", { class: "btn", onclick: (e) => ctx.busy(e.target, async () => {
        const lib = await import("./library.js"); const items = await lib.libraryItems(ctx.subject);
        const t = topics.find(x => x.id === topicSel.value);
        const qz = items.find(i => i.topic?.id === topicSel.value && i.kind === "quiz"); if (!qz) return ctx.toast?.("No ready-made quiz for that topic yet", "bad");
        const made = await qz.make({ newId: ctx.newId }); await start(t.title, made.assignment.questions.map(q => ({ q, k: made.key[q.id] })));
      }) }, "Start this quiz"))),
    h("section", { class: "card" }, h("h2", {}, "Or use one of your quizzes"),
      list.length ? h("div", { class: "lib-grid" }, list.map(a => h("div", { class: "lib-card" }, h("strong", {}, a.title), h("span", { class: "muted small" }, `${a.questions.filter(q => q.type === "mcq").length} multiple-choice questions`),
        h("div", { class: "demo-buttons" }, h("button", { class: "btn small", onclick: (e) => ctx.busy(e.target, async () => { const k = await ctx.api.getKey(a.id); await start(a.title, a.questions.map(q => ({ q, k: k?.answers?.[q.id] || {} }))); }) }, "Start"))))) : h("p", { class: "muted" }, "Your quizzes with multiple-choice questions show up here.")));
}

async function host(root, ctx, title, items, secs) {
  const questions = items.map(x => ({ text: x.q.text, options: x.q.options.slice(0, 4) }));
  const key = items.map(x => Number(x.k.answer));
  const code = await ctx.api.createRoom({ title, questions, timeLimit: secs, subject: ctx.subject });
  let room = null, answers = [], scores = {}, timer = null, revealed = -1;
  const stage = h("div", { class: "live-stage" });
  const ended = async () => { clearInterval(timer); cleanup(); try { await ctx.api.deleteRoom(code); } catch (e) {} };
  stopAll.push(() => clearInterval(timer));
  root.replaceChildren(h("div", { class: "live-top" }, h("span", {}, "Join code ", h("strong", { class: "live-code" }, code)), h("span", { class: "muted small" }, "Students: open the site → Live quiz → type the code"),
    h("button", { class: "btn small ghost", onclick: async () => { if (confirm("End the quiz for everyone?")) { await ended(); pickQuiz(root, ctx); } } }, "End quiz")), stage);
  const players = () => { const m = {}; for (const a of answers) m[a.uid] = a.name; return m; };
  const board = () => Object.entries(scores).map(([uid, v]) => ({ uid, ...v })).sort((a, b) => b.score - a.score);
  let sig = "";
  const draw = () => {
    if (!room) return;
    const qi = room.qIndex, q = questions[qi];
    // Only rebuild the screen when something visible changed; otherwise just tick the timer and counts.
    const nAns = room.state === "lobby" ? Object.keys(players()).length : answers.filter(a => a.qIndex === qi).length;
    const now = `${room.state}|${qi}|${nAns}|${room.state === "reveal" ? JSON.stringify(room.board || []) : ""}`;
    if (now === sig && room.state === "question") { const t = stage.querySelector(".live-timer"); if (t) t.textContent = Math.max(0, Math.ceil(secs - (Date.now() - startedAt) / 1000)); return; }
    if (now === sig) return;
    sig = now;
    if (room.state === "lobby") {
      const names = Object.values(players());
      stage.replaceChildren(h("h1", { class: "live-title" }, title), h("p", { class: "live-big" }, `${names.length} student${names.length === 1 ? "" : "s"} joined`),
        h("div", { class: "live-names" }, names.map(n => h("span", { class: "chip" }, n))),
        h("button", { class: "btn big", onclick: () => go(0) }, names.length ? "Start the quiz" : "Start anyway"));
    } else if (room.state === "question") {
      const these = answers.filter(a => a.qIndex === qi), left = Math.max(0, Math.ceil(secs - (Date.now() - startedAt) / 1000));
      stage.replaceChildren(h("div", { class: "live-qhead" }, h("span", {}, `Question ${qi + 1} of ${questions.length}`), h("span", { class: "live-timer" }, left), h("span", {}, `${these.length} answered`)),
        h("h2", { class: "live-q" }, q.text), h("div", { class: "live-opts" }, q.options.map((o, j) => h("div", { class: "live-opt", style: `background:${COLORS[j]}` }, h("strong", {}, L[j]), " ", o))),
        h("button", { class: "btn", onclick: () => reveal() }, "Show the answer"));
    } else if (room.state === "reveal") {
      const these = answers.filter(a => a.qIndex === qi), counts = [0, 0, 0, 0]; these.forEach(a => { if (counts[a.choice] !== undefined) counts[a.choice]++; });
      const max = Math.max(1, ...counts);
      stage.replaceChildren(h("div", { class: "live-qhead" }, h("span", {}, `Question ${qi + 1} of ${questions.length}`), h("span", {}, `${these.length} answered`)),
        h("h2", { class: "live-q" }, q.text),
        h("div", { class: "live-opts" }, q.options.map((o, j) => h("div", { class: "live-opt" + (j === key[qi] ? " right" : " dim"), style: `background:${COLORS[j]}` }, h("strong", {}, L[j]), " ", o, h("span", { class: "live-count" }, counts[j]), h("span", { class: "live-bar", style: `width:${counts[j] / max * 100}%` })))),
        leaderboard(board().slice(0, 5)),
        h("button", { class: "btn big", onclick: () => (qi + 1 < questions.length ? go(qi + 1) : finish()) }, qi + 1 < questions.length ? "Next question" : "See the winners"));
    } else if (room.state === "end") {
      stage.replaceChildren(h("h1", { class: "live-title" }, "Well done, everyone!"), leaderboard(board().slice(0, 10), true),
        h("div", { class: "demo-buttons" }, h("button", { class: "btn", onclick: async () => { await ended(); pickQuiz(root, ctx); } }, "Close the quiz")));
    }
  };
  let startedAt = 0;
  const go = async (i) => { startedAt = Date.now(); await ctx.api.updateRoom(code, { state: "question", qIndex: i, reveal: null, qStartedAt: "now" }); clearInterval(timer); timer = setInterval(() => { draw(); if (Date.now() - startedAt > secs * 1000 + 500 && room?.state === "question") reveal(); }, 500); };
  const reveal = async () => {
    clearInterval(timer); const qi = room.qIndex; if (revealed === qi) return; revealed = qi;
    for (const a of answers.filter(x => x.qIndex === qi)) {
      const s = scores[a.uid] = scores[a.uid] || { name: a.name, score: 0, right: 0 };
      if (Number(a.choice) === key[qi]) { const t = Math.max(0, Math.min(1, ((ms(a.at) || Date.now()) - (ms(room.qStartedAt) || startedAt)) / (secs * 1000))); s.score += Math.round(1000 - 500 * t); s.right++; }
    }
    await ctx.api.updateRoom(code, { state: "reveal", reveal: { answer: key[qi] }, board: board().slice(0, 10).map(b => ({ name: b.name, score: b.score })) });
  };
  const finish = async () => { await ctx.api.updateRoom(code, { state: "end", board: board().slice(0, 10).map(b => ({ name: b.name, score: b.score })) }); };
  stopAll.push(ctx.api.watchRoom(code, (r) => { room = r; draw(); }));
  stopAll.push(ctx.api.watchAnswers(code, (list) => { answers = list.filter(a => !room?.session || a.session === room.session); if (room?.state !== "question") draw(); }));
}
function leaderboard(list, big) {
  return h("ol", { class: "live-board" + (big ? " big" : "") }, list.length ? list.map((b, i) => h("li", {}, h("span", { class: "live-rank" }, i + 1), h("span", { class: "grow" }, b.name || "Student"), h("strong", {}, b.score))) : h("li", { class: "muted" }, "No points yet"));
}

// ---------------- student
function joinScreen(root, ctx) {
  const codeIn = h("input", { type: "text", inputmode: "numeric", maxlength: 6, placeholder: "6-digit code", class: "live-code-in", autocomplete: "off" });
  const msg = h("p", { class: "error" });
  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Live quiz"), h("p", { class: "muted" }, "Type the code your teacher shows on the board.")),
    h("form", { class: "card live-join", onsubmit: (e) => { e.preventDefault(); const c = codeIn.value.replace(/\D/g, ""); if (c.length !== 6) { msg.textContent = "The code has 6 numbers."; return; } play(root, ctx, c); } }, h("img", { class: "doodle", src: "img/doodles/quiz.svg", alt: "", width: 128, height: 88 }), codeIn, h("button", { class: "btn big", type: "submit" }, "Join"), msg));
  codeIn.focus();
}
function play(root, ctx, code) {
  cleanup();
  const stage = h("div", { class: "live-stage live-phone" }, h("p", { class: "muted" }, "Joining…"));
  root.replaceChildren(h("div", { class: "live-top" }, h("span", {}, "Code ", h("strong", {}, code)), h("button", { class: "btn small ghost", onclick: () => { cleanup(); joinScreen(root, ctx); } }, "Leave")), stage);
  let joined = false, mine = {}, lastSig = "";
  stopAll.push(ctx.api.watchRoom(code, async (r) => {
    if (!r) { stage.replaceChildren(h("p", { class: "live-big" }, "This quiz has ended or the code is wrong."), h("button", { class: "btn", onclick: () => joinScreen(root, ctx) }, "Try another code")); return; }
    if (!joined) { joined = true; try { await ctx.api.sendLiveAnswer(code, -1, null, r.session || ""); } catch (e) {} }
    const qi = r.qIndex, q = r.questions?.[qi];
    const now = `${r.state}|${qi}|${mine[qi] ?? ""}|${JSON.stringify(r.board || [])}`; if (now === lastSig) return; lastSig = now;
    if (r.state === "lobby") stage.replaceChildren(h("p", { class: "live-big" }, "You're in!"), h("p", {}, `Waiting for your teacher to start “${r.title}”…`));
    else if (r.state === "question" && q) {
      if (mine[qi] !== undefined) { stage.replaceChildren(h("p", { class: "live-big" }, "Answer sent!"), h("p", { class: "muted" }, "Wait for the answer to be shown.")); return; }
      stage.replaceChildren(h("div", { class: "muted small" }, `Question ${qi + 1} of ${r.questions.length}`), h("h2", { class: "live-q small" }, q.text),
        h("div", { class: "live-opts phone" }, q.options.map((o, j) => h("button", { class: "live-opt", style: `background:${COLORS[j]}`, onclick: async () => { mine[qi] = j; stage.replaceChildren(h("p", { class: "live-big" }, "Answer sent!")); try { await ctx.api.sendLiveAnswer(code, qi, j, r.session || ""); } catch (e) { stage.replaceChildren(h("p", { class: "error" }, "Couldn't send. " + e.message)); } } }, h("strong", {}, L[j]), " ", o))));
    } else if (r.state === "reveal" && q) {
      const right = mine[qi] === r.reveal?.answer;
      stage.replaceChildren(h("p", { class: "live-big " + (right ? "good" : "bad") }, mine[qi] === undefined ? "Time's up!" : right ? "Correct!" : "Not this time"),
        h("p", {}, "The answer was ", h("strong", {}, `${L[r.reveal?.answer]}. ${q.options[r.reveal?.answer] ?? ""}`)), leaderboard((r.board || []).slice(0, 5)));
    } else if (r.state === "end") stage.replaceChildren(h("p", { class: "live-big" }, "Quiz finished!"), leaderboard(r.board || [], true));
  }, (e) => { stage.replaceChildren(h("p", { class: "error" }, "No live quiz with that code for your class."), h("button", { class: "btn", onclick: () => joinScreen(root, ctx) }, "Try again")); }));
}
