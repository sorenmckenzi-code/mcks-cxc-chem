// Marking rules shared by the teacher and student screens.
// Question:  { id, type: "mcq" | "numeric" | "short", text, options[], marks, topic, unit }
// Key entry: { answer, tolerancePct, explanation }
//   mcq     -> answer = index of the correct option
//   numeric -> answer = number, tolerancePct = allowed % difference (default 1)
//   short   -> answer = array of accepted words/phrases (any one match = full marks)

export const LETTERS = "ABCDEFGH";

function norm(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/[^a-z0-9.+\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseNumber(v) {
  if (v === null || v === undefined || v === "") return NaN;
  let s = String(v).trim().replace(/,/g, "").replace(/\s+/g, "");
  // allow 6.02x10^23, 6.02×10^23, 6.02e23
  s = s.replace(/[x×*]10\^?/i, "e");
  const m = s.match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i);
  return m ? parseFloat(m[0]) : NaN;
}

export function isAnswered(q, a) {
  if (a === undefined || a === null) return false;
  if (q.type === "mcq") return Number.isInteger(a);
  return String(a).trim() !== "";
}

/** Returns { marks, correct: true|false|null, needsReview } */
export function markQuestion(q, k, a) {
  const full = Number(q.marks) || 1;
  if (!k) return { marks: 0, correct: null, needsReview: true };
  if (!isAnswered(q, a)) return { marks: 0, correct: false, needsReview: false };

  if (q.type === "mcq") {
    const ok = Number(a) === Number(k.answer);
    return { marks: ok ? full : 0, correct: ok, needsReview: false };
  }
  if (q.type === "numeric") {
    const got = parseNumber(a), want = Number(k.answer);
    if (isNaN(got)) return { marks: 0, correct: false, needsReview: false };
    const tol = k.tolerancePct === undefined || k.tolerancePct === "" ? 1 : Number(k.tolerancePct);
    const allowed = Math.abs(want) * tol / 100 || 1e-9;
    const ok = Math.abs(got - want) <= allowed + 1e-12;
    return { marks: ok ? full : 0, correct: ok, needsReview: false };
  }
  // short answer
  const accepted = (Array.isArray(k.answer) ? k.answer : String(k.answer || "").split(","))
    .map(norm).filter(Boolean);
  const ans = norm(a);
  const ok = accepted.some(p => ans === p || (" " + ans + " ").includes(" " + p + " "));
  // A non-matching short answer may still be right in other words: teacher reviews it.
  return { marks: ok ? full : 0, correct: ok ? true : null, needsReview: !ok };
}

/** Marks a whole submission. Teacher overrides in sub.manualMarks win. */
export function markSubmission(assignment, key, sub) {
  const marks = {}, results = {};
  let score = 0, total = 0;
  const needsReview = [];
  for (const q of assignment.questions || []) {
    const full = Number(q.marks) || 1;
    total += full;
    const r = markQuestion(q, key?.answers?.[q.id], sub?.answers?.[q.id]);
    const override = sub?.manualMarks?.[q.id];
    if (override !== undefined && override !== null && override !== "") {
      r.marks = Math.max(0, Math.min(full, Number(override)));
      r.correct = r.marks === full ? true : r.marks === 0 ? false : null;
      r.needsReview = false;
      r.overridden = true;
    }
    if (r.needsReview) needsReview.push(q.id);
    marks[q.id] = r.marks;
    results[q.id] = r;
    score += r.marks;
  }
  return { marks, results, score, total, needsReview };
}

export function formatAnswer(q, a) {
  if (!isAnswered(q, a)) return "(no answer)";
  if (q.type === "mcq") {
    const i = Number(a);
    return `${LETTERS[i] || "?"}. ${q.options?.[i] ?? ""}`;
  }
  return String(a) + (q.type === "numeric" && q.unit ? " " + q.unit : "");
}

export function formatCorrect(q, k) {
  if (!k) return "";
  if (q.type === "mcq") return `${LETTERS[k.answer]}. ${q.options?.[k.answer] ?? ""}`;
  if (q.type === "numeric") return `${k.answer}${q.unit ? " " + q.unit : ""}`;
  const list = Array.isArray(k.answer) ? k.answer : String(k.answer || "").split(",");
  return list.map(s => s.trim()).filter(Boolean).join(" / ");
}

export function pct(score, total) {
  return total ? Math.round((score / total) * 100) : 0;
}

/** Fisher-Yates shuffle of a copy */
export function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
