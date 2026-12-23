// My progress (students): CXC countdown, predicted grade, a spaced-repetition revision planner,
// a timed Paper 1 mock exam, streaks and badges. Everything is kept in one record per student (study/{uid}).
import { h } from "./sims-kit.js";
import { subjectOf, topicsFor } from "./subjects.js";

// ------------------------------------------------------------------ dates
const DAY = 86400000;
export const ymd = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const parse = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
const nice = (s) => parse(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const longDate = (s) => parse(s).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

// ------------------------------------------------------------------ grades (a rough guide; CXC sets its own boundaries)
export const GRADES = [[75, "I"], [60, "II"], [50, "III"], [40, "IV"], [30, "V"], [0, "VI"]];
export const gradeFor = (pct) => (GRADES.find(([m]) => pct >= m) || GRADES[5])[1];

// ------------------------------------------------------------------ streaks
export function streakOf(days = []) {
  const set = new Set(days); let d = ymd(); if (!set.has(d)) d = addDays(d, -1);
  let n = 0; while (set.has(d)) { n++; d = addDays(d, -1); } return n;
}
export function bestStreak(days = []) {
  const list = [...new Set(days)].sort(); let best = 0, run = 0, prev = null;
  for (const d of list) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
/** Records that the student did some work today (one save per day at most). */
export async function markActive(api, user) {
  try {
    const key = "mcks-active:" + (user?.uid || ""), today = ymd();
    if (localStorage.getItem(key) === today) return;
    const st = (await api.getStudy()) || {};
    if (!(st.days || []).includes(today)) { st.days = [...(st.days || []), today].slice(-400); await api.saveStudy(st); }
    localStorage.setItem(key, today);
  } catch (e) { /* never block the student's work */ }
}

// ------------------------------------------------------------------ mastery and predicted grade
const counted = (a, s) => s && (s.status === "submitted" || a.type === "paper") && s.total > 0 && !(a.type === "test" && !a.resultsReleased) && !s.needsReview;
export function masteryFrom({ assignments = [], subs = {}, study, subject }) {
  const ids = new Set(topicsFor(subject).map(t => t.id)), m = {};
  const add = (id, r, t) => { if (!ids.has(id)) return; m[id] = m[id] || [0, 0]; m[id][0] += r; m[id][1] += t; };
  for (const a of assignments) {
    const s = subs[a.id]; if (!counted(a, s) || !s.marks) continue;
    for (const q of a.questions || []) if (q.lesson && q.id in s.marks) add(q.lesson, (s.marks[q.id] || 0) >= (q.marks || 1) ? 1 : 0, 1);
  }
  for (const mk of study?.mocks || []) for (const [id, [r, t]] of Object.entries(mk.topics || {})) add(id, r, t);
  return m;
}
export function predict({ assignments = [], subs = {}, study }) {
  const parts = [];
  for (const a of assignments) { const s = subs[a.id]; if (counted(a, s)) parts.push({ pct: 100 * s.score / s.total, w: a.type === "test" || a.type === "paper" ? 2 : 1 }); }
  const mocks = (study?.mocks || []).slice(-3);
  for (const mk of mocks) parts.push({ pct: mk.pct, w: mk.n >= 50 ? 3 : 2 });
  if (!parts.length) return null;
  const W = parts.reduce((x, p) => x + p.w, 0), pct = parts.reduce((x, p) => x + p.pct * p.w, 0) / W;
  return { pct: Math.round(pct), grade: gradeFor(pct), work: parts.length - mocks.length, mocks: mocks.length };
}
export function examDateOf(events = [], study, subject) {
  const ev = events.filter(e => e.kind === "cxc" && (!e.subject || e.subject === subject) && e.date >= ymd()).sort((a, b) => a.date.localeCompare(b.date))[0];
  return ev ? { date: ev.date, byTeacher: true } : study?.examDate ? { date: study.examDate, byTeacher: false } : null;
}

// ------------------------------------------------------------------ revision planner (spaced repetition)
// Each topic sits in a "box". Every time it is revised it moves up a box and comes back later: 1, 2, 4, 8, 16, 32 days.
const BOX = [1, 2, 4, 8, 16, 32];
export function rate(state = {}, topicId, how) {
  const s = state[topicId] || { box: -1, n: 0 };
  const box = how === "hard" ? 0 : how === "easy" ? Math.min(5, s.box + 2) : Math.min(5, Math.max(0, s.box + 1));
  return { ...state, [topicId]: { box, due: addDays(ymd(), BOX[box]), last: ymd(), n: (s.n || 0) + 1 } };
}
export function planDays(topics, state = {}, mastery = {}, examDate, n = 14) {
  const today = ymd(), daysLeft = examDate ? Math.max(1, daysBetween(today, examDate)) : 180;
  const score = (t) => { const m = mastery[t.id]; return m && m[1] ? m[0] / m[1] : 0.6; };
  const queue = topics.filter(t => !state[t.id]).sort((a, b) => score(a) - score(b) || a.n - b.n);
  const newPerDay = Math.min(3, Math.max(1, Math.ceil(queue.length / Math.max(1, Math.floor(daysLeft * 0.6)))));
  const sim = Object.fromEntries(Object.entries(state).map(([k, v]) => [k, { ...v }]));
  const days = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(today, i); if (examDate && d > examDate) break;
    const review = topics.filter(t => sim[t.id] && sim[t.id].due <= d).sort((a, b) => sim[a.id].due.localeCompare(sim[b.id].due)).slice(0, 4);
    // today, count the new topics already started so finishing one doesn't bring in another and another
    const startedToday = i === 0 ? Object.values(state).filter(x => x.last === today && x.n === 1).length : 0;
    const fresh = queue.splice(0, Math.max(0, Math.min(newPerDay - startedToday, 4 - review.length)));
    for (const t of review) { const s = sim[t.id]; s.box = Math.min(5, s.box + 1); s.due = addDays(d, BOX[s.box]); }
    for (const t of fresh) sim[t.id] = { box: 0, due: addDays(d, 1) };
    days.push({ date: d, review, fresh });
  }
  return days;
}

// ------------------------------------------------------------------ badges
export function badgesOf({ study, subs = {}, topics = [] }) {
  const done = Object.values(subs).filter(s => s.status === "submitted");
  const best = bestStreak(study?.days || []), revised = Object.values(study?.topics || {}).filter(x => x.n > 0).length, mocks = study?.mocks || [];
  return [
    ["🌱", "First steps", "Hand in your first piece of work", done.length >= 1],
    ["💪", "Hard worker", "Hand in 10 pieces of work", done.length >= 10],
    ["⭐", "Perfect score", "Get full marks on a quiz or test", done.some(s => s.total > 0 && s.score === s.total)],
    ["🔥", "On a roll", "Work 3 days in a row", best >= 3],
    ["🏅", "Week warrior", "Work 7 days in a row", best >= 7],
    ["🏆", "Unstoppable", "Work 30 days in a row", best >= 30],
    ["📚", "Reviser", "Revise 5 topics", revised >= 5],
    ["🗺️", "Syllabus explorer", "Revise every topic at least once", topics.length > 0 && revised >= topics.length],
    ["📝", "Mock taker", "Finish a mock exam", mocks.length >= 1],
    ["🎯", "Exam ready", "Score 60% or more in a full mock", mocks.some(m => m.n >= 50 && m.pct >= 60)],
    ["👑", "Top marks", "Score 75% or more in a full mock", mocks.some(m => m.n >= 50 && m.pct >= 75)],
  ].map(([icon, name, how, got]) => ({ icon, name, how, got }));
}

// ------------------------------------------------------------------ the page
let timer = null;
export function stop() { if (timer) { clearInterval(timer); timer = null; } }

export async function render(root, ctx) {
  stop();
  const { api, user } = ctx, subject = ctx.subject || user.subject || "chemistry", sj = subjectOf(subject), topics = topicsFor(subject);
  root.replaceChildren(h("p", { class: "muted" }, "Loading your progress…"));
  const [assignments, mine, events, study0] = await Promise.all([
    api.listAssignments().catch(() => []), api.listMySubmissions ? api.listMySubmissions().catch(() => []) : [],
    api.listEvents ? api.listEvents().catch(() => []) : [], api.getStudy().catch(() => null)]);
  let study = study0 || {};
  const subs = Object.fromEntries((mine || []).map(s => [s.aid, s]));
  const saveStudy = async (patch) => { study = { ...study, ...patch, days: [...new Set([...(study.days || []), ymd()])].slice(-400) }; await api.saveStudy(study); localStorage.setItem("mcks-active:" + user.uid, ymd()); };

  // resume an unfinished mock exam after a refresh
  const saved = readMock(user, subject);
  if (saved) return mockScreen(root, ctx, saved, { study: () => study, saveStudy, back: () => render(root, ctx) });

  const mastery = masteryFrom({ assignments, subs, study, subject });
  const pred = predict({ assignments, subs, study });
  const exam = examDateOf(events, study, subject);
  const streak = streakOf(study.days || []), best = bestStreak(study.days || []);
  const pctOf = (id) => { const m = mastery[id]; return m && m[1] ? Math.round(100 * m[0] / m[1]) : null; };
  const weak = topics.filter(t => pctOf(t.id) !== null).sort((a, b) => pctOf(a.id) - pctOf(b.id)).slice(0, 3);
  const untried = topics.filter(t => pctOf(t.id) === null);
  const plan = planDays(topics, study.topics || {}, mastery, exam?.date, 14);
  const today = plan[0] || { review: [], fresh: [] };
  const todayItems = [...today.review.map(t => ({ t, kind: "Review" })), ...today.fresh.map(t => ({ t, kind: "New" }))];
  const doneToday = topics.filter(t => study.topics?.[t.id]?.last === ymd());

  // --- countdown
  const dateInput = h("input", { type: "date", value: exam?.date || "", min: ymd(), "aria-label": "Exam date" });
  const countdown = h("section", { class: "card prog-card" }, h("h2", {}, "Countdown to CXC"),
    exam ? [h("div", { class: "prog-big" }, String(Math.max(0, daysBetween(ymd(), exam.date)))), h("div", { class: "muted" }, `days until your ${sj.name} exam`), h("div", { class: "small" }, longDate(exam.date) + (exam.byTeacher ? " · set by your teacher" : ""))]
      : h("p", { class: "muted" }, "Your teacher hasn't added the exam date yet. Add it yourself to plan your revision."),
    exam?.byTeacher ? null : h("div", { class: "row-gap" }, dateInput, h("button", { class: "btn small secondary", onclick: async (e) => {
      if (!dateInput.value) return ctx.toast("Pick the date of your exam first", "bad");
      e.target.disabled = true; await saveStudy({ examDate: dateInput.value }); ctx.toast("Exam date saved"); render(root, ctx);
    } }, exam ? "Change date" : "Save date")));

  // --- predicted grade
  const goTopic = (t) => h("button", { class: "linkish", onclick: () => ctx.openLesson(t.id) }, t.title);
  const prediction = h("section", { class: "card prog-card" }, h("h2", {}, "Predicted grade"),
    pred ? [h("div", { class: "prog-big grade-" + pred.grade }, "Grade " + pred.grade), h("div", { class: "muted" }, `${pred.pct}% average from ${pred.work} piece${pred.work === 1 ? "" : "s"} of work${pred.mocks ? ` and ${pred.mocks} mock exam${pred.mocks === 1 ? "" : "s"}` : ""}`),
      (weak.length ? h("div", { class: "small" }, "To raise it, work on: ", weak.map((t, i) => [i ? ", " : "", goTopic(t)])) : null),
      h("p", { class: "muted small" }, "This is an estimate. CXC sets its own grade boundaries each year.")]
      : h("p", { class: "muted" }, "Hand in some work or do a mock exam to get your first estimate."));

  // --- streak
  const streakCard = h("section", { class: "card prog-card" }, h("h2", {}, "Your streak"),
    h("div", { class: "prog-big" }, (streak ? "🔥 " : "") + streak), h("div", { class: "muted" }, `day${streak === 1 ? "" : "s"} in a row`),
    h("div", { class: "small" }, `Best: ${best} day${best === 1 ? "" : "s"}. Do any work or revision each day to keep it going.`));

  // --- today's revision
  const rateBtns = (t) => h("span", { class: "rate-btns" }, h("span", { class: "muted small" }, "How did it go?"),
    [["hard", "Hard"], ["ok", "OK"], ["easy", "Easy"]].map(([k, label]) => h("button", { class: "btn small " + (k === "hard" ? "secondary" : k === "easy" ? "" : "ghost"), onclick: async (e) => {
      e.target.disabled = true; await saveStudy({ topics: rate(study.topics, t.id, k) });
      ctx.toast(k === "hard" ? "OK. It will come back tomorrow." : `Nice. It comes back in ${BOX[study.topics[t.id].box]} day${BOX[study.topics[t.id].box] === 1 ? "" : "s"}.`); render(root, ctx);
    } }, label)));
  const todayCard = h("section", { class: "card" }, h("h2", {}, "Today's revision"),
    h("p", { class: "muted small" }, "Open each topic, read the notes and try the questions. Then say how it went. Topics you find hard come back sooner."),
    todayItems.length ? todayItems.map(({ t, kind }) => h("div", { class: "plan-row" },
      h("span", { class: "chip " + (kind === "New" ? "blue" : "amber") }, kind), h("strong", { class: "grow" }, t.title),
      h("button", { class: "btn small secondary", onclick: () => ctx.openLesson(t.id) }, "Study it"), rateBtns(t)))
      : h("p", { class: "empty" + (doneToday.length ? " art-done" : "") }, doneToday.length ? "All done for today. Well done!" : "Nothing due today. Try a mock exam or pick any topic from the list below."));

  const weekCard = h("section", { class: "card" }, h("h2", {}, "Your next two weeks"),
    plan.slice(1).filter(d => d.review.length || d.fresh.length).length
      ? h("div", { class: "plan-days" }, plan.slice(1).filter(d => d.review.length || d.fresh.length).map(d => h("div", { class: "plan-day" }, h("strong", {}, nice(d.date)),
        h("div", { class: "small" }, [...d.review.map(t => "↻ " + t.title), ...d.fresh.map(t => "＋ " + t.title)].join(" · ")))))
      : h("p", { class: "muted" }, "Your plan fills in as you revise."),
    h("p", { class: "muted small" }, "↻ review a topic you've done   ＋ start a new topic. Weakest topics come first."));

  // --- mock exam
  const mocks = (study.mocks || []).slice().reverse();
  const mockCard = h("section", { class: "card" }, h("h2", {}, "Mock exam (Paper 1)"),
    h("p", { class: "muted small" }, "Multiple-choice questions from the whole syllabus, timed like the real paper. It's marked as soon as you finish, and you see why each answer is right."),
    h("div", { class: "demo-buttons" },
      h("button", { class: "btn", onclick: () => startMock(root, ctx, { n: 60, minutes: 75 }, { study: () => study, saveStudy, back: () => render(root, ctx) }) }, "Full paper: 60 questions, 1 h 15 min"),
      h("button", { class: "btn secondary", onclick: () => startMock(root, ctx, { n: 30, minutes: 40 }, { study: () => study, saveStudy, back: () => render(root, ctx) }) }, "Half paper: 30 questions, 40 min")),
    mocks.length ? h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Date", "Questions", "Score", "Grade"].map(x => h("th", {}, x)))),
      h("tbody", {}, mocks.slice(0, 8).map(m => h("tr", {}, h("td", {}, new Date(m.at).toLocaleDateString()), h("td", {}, m.n), h("td", {}, `${m.right}/${m.n} (${m.pct}%)`), h("td", {}, h("strong", {}, m.grade)))))) : null);

  // --- badges
  const badges = badgesOf({ study, subs, topics });
  const badgeCard = h("section", { class: "card" }, h("h2", {}, `Badges (${badges.filter(b => b.got).length} of ${badges.length})`),
    h("div", { class: "badge-grid" }, badges.map(b => h("div", { class: "badge" + (b.got ? " got" : ""), title: b.how }, h("span", { class: "badge-icon", "aria-hidden": "true" }, b.icon), h("strong", {}, b.name), h("span", { class: "muted small" }, b.got ? "Earned" : b.how)))));

  // --- topics
  const topicCard = h("section", { class: "card" }, h("h2", {}, "Topics"),
    untried.length === topics.length ? h("p", { class: "muted small" }, "Scores appear here once you've done quizzes, tests or a mock exam.") : null,
    h("table", { class: "table topic-table" }, h("thead", {}, h("tr", {}, ["Topic", "Score", "Revised", "Next review"].map(x => h("th", {}, x)))),
      h("tbody", {}, topics.map(t => { const p = pctOf(t.id), st = study.topics?.[t.id];
        return h("tr", {}, h("td", {}, goTopic(t)),
          h("td", {}, p === null ? h("span", { class: "muted small" }, "not tried") : h("span", { class: "meter" }, h("span", { class: "meter-fill " + (p >= 60 ? "good" : p >= 40 ? "mid" : "low"), style: `width:${p}%` }), h("span", { class: "meter-label" }, p + "%"))),
          h("td", {}, st?.n ? `${st.n}×` : "—"), h("td", { class: "small" }, st?.due ? (st.due <= ymd() ? "today" : nice(st.due)) : "—")); }))));

  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "My progress"), h("p", { class: "muted" }, `${sj.name}: your plan to be ready for CXC.`)),
    h("div", { class: "prog-grid" }, countdown, prediction, streakCard), todayCard, weekCard, mockCard, badgeCard, topicCard);
}

// ------------------------------------------------------------------ timed mock exam
const mockKey = (user, subject) => `mcks-mock:${user.uid}:${subject}`;
function readMock(user, subject) { try { return JSON.parse(localStorage.getItem(mockKey(user, subject)) || "null"); } catch (e) { return null; } }
function writeMock(user, subject, m) { try { if (m) localStorage.setItem(mockKey(user, subject), JSON.stringify(m)); else localStorage.removeItem(mockKey(user, subject)); } catch (e) {} }
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

async function startMock(root, ctx, { n, minutes }, helpers) {
  const subject = ctx.subject || ctx.user.subject || "chemistry";
  root.replaceChildren(h("p", { class: "muted" }, "Getting your paper ready…"));
  const pool = await (await import("./library.js")).questionPool(subject);
  if (pool.length < 10) { ctx.toast("There aren't enough questions for this subject yet.", "bad"); return helpers.back(); }
  // spread the questions across the syllabus: take one from each topic in turn
  const byTopic = {}; for (const q of shuffle(pool)) (byTopic[q.topic] = byTopic[q.topic] || []).push(q);
  const lists = shuffle(Object.values(byTopic)), picked = [];
  while (picked.length < Math.min(n, pool.length)) for (const l of lists) { if (l.length && picked.length < n) picked.push(l.shift()); }
  const qs = shuffle(picked).map(q => { const order = shuffle([0, 1, 2, 3]); return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) }; });
  const m = { subject, n: qs.length, minutes, qs, answers: {}, startedAt: Date.now(), at: 0 };
  writeMock(ctx.user, subject, m);
  mockScreen(root, ctx, m, helpers);
}

function mockScreen(root, ctx, m, helpers) {
  stop();
  const end = m.startedAt + m.minutes * 60000;
  const clock = h("strong", { class: "mock-clock" });
  const body = h("div"), grid = h("div", { class: "mock-grid" });
  const save = () => writeMock(ctx.user, m.subject, m);
  const answered = () => Object.keys(m.answers).length;
  const tick = () => {
    const left = Math.max(0, end - Date.now()), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
    clock.textContent = `${mm}:${String(ss).padStart(2, "0")} left`;
    clock.classList.toggle("low", left < 5 * 60000);
    if (left <= 0) { stop(); finish(true); }
  };
  const show = () => {
    const i = m.at, q = m.qs[i];
    body.replaceChildren(h("div", { class: "card mock-q" },
      h("div", { class: "muted small" }, `Question ${i + 1} of ${m.n}`),
      h("p", { class: "q-text" }, q.text),
      h("div", { class: "options" }, q.options.map((o, k) => h("label", { class: "option" },
        h("input", { type: "radio", name: "mq", checked: m.answers[i] === k, onchange: () => { m.answers[i] = k; save(); show(); } }), h("span", { class: "opt-letter" }, "ABCD"[k]), h("span", {}, o)))),
      h("div", { class: "row-gap" },
        h("button", { class: "btn secondary", disabled: i === 0, onclick: () => { m.at = i - 1; save(); show(); } }, "Previous"),
        i < m.n - 1 ? h("button", { class: "btn", onclick: () => { m.at = i + 1; save(); show(); } }, "Next") : h("button", { class: "btn", onclick: () => confirmFinish() }, "Finish and mark"))));
    grid.replaceChildren(...m.qs.map((_, k) => h("button", { class: "mock-num" + (k in m.answers ? " done" : "") + (k === i ? " now" : ""), "aria-label": `Question ${k + 1}`, onclick: () => { m.at = k; save(); show(); } }, String(k + 1))));
  };
  const confirmFinish = () => {
    const left = m.n - answered();
    if (left && !confirm(`You haven't answered ${left} question${left === 1 ? "" : "s"}. Finish anyway?`)) return;
    finish(false);
  };
  let finished = false;
  const finish = async (timeUp) => {
    if (finished) return; finished = true; stop();
    const topics = {}; let right = 0;
    m.qs.forEach((q, i) => { const ok = m.answers[i] === q.answer; if (ok) right++; topics[q.topic] = topics[q.topic] || [0, 0]; topics[q.topic][0] += ok ? 1 : 0; topics[q.topic][1]++; });
    const pct = Math.round(100 * right / m.n), grade = gradeFor(pct);
    const rec = { at: Date.now(), n: m.n, right, pct, grade, minutes: Math.round((Math.min(Date.now(), end) - m.startedAt) / 60000), topics };
    writeMock(ctx.user, m.subject, null);
    try { await helpers.saveStudy({ mocks: [...(helpers.study().mocks || []), rec].slice(-20) }); } catch (e) { ctx.toast("Your result couldn't be saved online, but here it is.", "bad"); }
    results(root, ctx, m, rec, timeUp, helpers);
  };
  root.replaceChildren(
    h("div", { class: "mock-bar" }, h("strong", {}, `Mock exam · ${subjectOf(m.subject).name} Paper 1`), clock,
      h("button", { class: "btn small secondary", onclick: () => confirmFinish() }, "Finish")),
    h("p", { class: "muted small" }, "Your answers are kept on this device as you go, so a refresh won't lose them. The clock keeps running."),
    grid, body);
  tick(); timer = setInterval(tick, 1000); show();
}

function results(root, ctx, m, rec, timeUp, helpers) {
  const names = Object.fromEntries(topicsFor(m.subject).map(t => [t.id, t.title]));
  const rows = Object.entries(rec.topics).map(([id, [r, t]]) => ({ id, r, t, p: Math.round(100 * r / t) })).sort((a, b) => a.p - b.p);
  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "Mock exam result"), h("button", { class: "btn secondary", onclick: () => helpers.back() }, "Back to My progress")),
    h("section", { class: "card prog-card" }, timeUp ? h("p", { class: "chip amber" }, "Time ran out, so your paper was handed in.") : null,
      h("div", { class: "prog-big grade-" + rec.grade }, "Grade " + rec.grade), h("div", {}, `${rec.right} out of ${rec.n} correct (${rec.pct}%) in ${rec.minutes} minute${rec.minutes === 1 ? "" : "s"}.`),
      h("p", { class: "muted small" }, "A rough guide only: CXC sets its own grade boundaries each year.")),
    h("section", { class: "card" }, h("h2", {}, "By topic"), h("p", { class: "muted small" }, "Weakest first. Tap a topic to study it."),
      h("table", { class: "table" }, h("tbody", {}, rows.map(x => h("tr", {}, h("td", {}, h("button", { class: "linkish", onclick: () => ctx.openLesson(x.id) }, names[x.id] || x.id)), h("td", {}, `${x.r}/${x.t}`),
        h("td", {}, h("span", { class: "meter" }, h("span", { class: "meter-fill " + (x.p >= 60 ? "good" : x.p >= 40 ? "mid" : "low"), style: `width:${x.p}%` }), h("span", { class: "meter-label" }, x.p + "%")))))))),
    h("section", { class: "card" }, h("h2", {}, "Check your answers"),
      m.qs.map((q, i) => { const mine = m.answers[i], ok = mine === q.answer;
        return h("div", { class: "review-q " + (ok ? "ok" : "bad") }, h("div", {}, h("strong", {}, `${i + 1}. `), q.text),
          h("div", { class: "small" }, ok ? "✓ " : "✗ ", mine === undefined ? "Not answered. " : `Your answer: ${"ABCD"[mine]}. ${q.options[mine]}. `, ok ? "" : `Correct: ${"ABCD"[q.answer]}. ${q.options[q.answer]}.`),
          q.why ? h("div", { class: "muted small" }, q.why) : null); })));
  window.scrollTo(0, 0);
}
