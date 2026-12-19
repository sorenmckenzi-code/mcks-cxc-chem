// CSEC Chemistry question bank (Paper 01 style). Loads the three topic files and turns rows into objects.
import { BANK_A } from "./bank-a.js";
import { BANK_B } from "./bank-b.js";
import { BANK_C } from "./bank-c.js";

export const BANK = [...BANK_A, ...BANK_B, ...BANK_C].map(([id, profile, text, options, answer, why, wrongWhy, tip]) => ({
  id, topic: id.split("-")[0], profile, text, options, answer, why, wrongWhy, tip,
}));

export const byTopic = (topic) => BANK.filter((q) => q.topic === topic);

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Pick `count` items from the chosen topics, aiming for the CSEC 5:1 knowledge : use-of-knowledge mix,
// spreading the picks across topics as evenly as possible.
export function pickQuestions(topics, count) {
  const pool = shuffle(BANK.filter((q) => topics.includes(q.topic)));
  const wantUK = Math.round(count / 6);
  const uk = pool.filter((q) => q.profile === "UK"), kc = pool.filter((q) => q.profile === "KC");
  const spread = (list, n) => {
    const groups = {}; list.forEach((q) => (groups[q.topic] ||= []).push(q));
    const out = []; const keys = shuffle(Object.keys(groups));
    while (out.length < n && keys.some((k) => groups[k].length)) for (const k of keys) { if (out.length < n && groups[k].length) out.push(groups[k].shift()); }
    return out;
  };
  let chosen = spread(uk, Math.min(wantUK, uk.length));
  chosen = chosen.concat(spread(kc, count - chosen.length));
  if (chosen.length < count) chosen = chosen.concat(spread(uk.filter((q) => !chosen.includes(q)), count - chosen.length));
  return shuffle(chosen);
}

// Shuffle a question's options, keeping the answer and the per-option explanations matched up.
export function shuffleOptions(q) {
  const order = shuffle(q.options.map((_, i) => i));
  return { ...q, options: order.map((i) => q.options[i]), wrongWhy: order.map((i) => q.wrongWhy[i]), answer: order.indexOf(q.answer) };
}
