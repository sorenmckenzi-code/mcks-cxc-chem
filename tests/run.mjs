// Automatic checks run by GitHub on every push (see .github/workflows/tests.yml).
import { cpSync, mkdtempSync, writeFileSync, readdirSync } from "fs";
import { execFileSync } from "child_process";
import { tmpdir } from "os";
import { join } from "path";
const dir = mkdtempSync(join(tmpdir(), "mcks-"));
cpSync("public/js", dir, { recursive: true });
writeFileSync(join(dir, "package.json"), '{"type":"module"}');
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.error("FAIL:", msg); } else console.log("ok  ", msg); };
for (const f of readdirSync(dir).filter(f => f.endsWith(".js"))) {
  try { execFileSync(process.execPath, ["--check", join(dir, f)]); ok(true, "syntax " + f); } catch (e) { ok(false, "syntax " + f + "\n" + e.stderr); }
}
for (const f of ["worker/tutor-worker.js", "public/sw.js"]) {
  const tmp = join(dir, f.replace(/\W/g, "_") + ".mjs"); cpSync(f, tmp);
  try { execFileSync(process.execPath, ["--check", tmp]); ok(true, "syntax " + f); } catch (e) { ok(false, "syntax " + f); }
}
const imp = (f) => import(join(dir, f));
const { BANK, pickQuestions, shuffleOptions } = await imp("bank.js");
ok(BANK.length >= 140, `question bank has ${BANK.length} questions`);
ok(new Set(BANK.map(q => q.id)).size === BANK.length, "bank ids are unique");
ok(BANK.every(q => q.options.length === 4 && q.wrongWhy[q.answer] === null && q.wrongWhy.filter(x => x === null).length === 1 && q.why && q.tip), "every bank question is complete");
ok(pickQuestions(["C01", "C02"], 8).length === 8, "quiz picker gives the asked number");
const s = shuffleOptions(BANK[0]); ok(s.options[s.answer] === BANK[0].options[BANK[0].answer], "shuffling keeps the right answer");
const { SUBJECTS, TOPIC_INDEX } = await imp("subjects.js");
ok(SUBJECTS.length === 12 && SUBJECTS.every(x => x.topics?.length >= 10) && new Set(SUBJECTS.flatMap(x => x.topics.map(t => t.id))).size === SUBJECTS.reduce((n, x) => n + x.topics.length, 0), "12 subjects, each with topics, all topic ids unique");
ok(Object.keys(TOPIC_INDEX).length === SUBJECTS.reduce((t, x) => t + x.topics.length, 0), "topic ids are unique across subjects");
const { parsePaperText, parseAnswerKey } = await imp("papers.js");
const qs = parsePaperText("1. Which is a compound?\n(A) Oxygen (B) Brass\n(C) Salt (D) Air\n2. Mass of 2 mol CO2 is\nA. 44 g\nB. 88 g\nC. 22 g\nD. 12 g", "mcq");
ok(qs.length === 2 && qs[0].options[2] === "Salt" && qs[1].options[1] === "88 g", "past paper text splits into questions and options");
ok(parseAnswerKey("1 C 2. B")[1] === 2 && parseAnswerKey("CB")[2] === 1, "answer keys are read");
const { markQuestion } = await imp("marking.js");
ok(markQuestion({ type: "numeric", marks: 2 }, { answer: 0.5, tolerancePct: 1 }, "0.50").marks === 2, "numeric marking");
ok(markQuestion({ type: "mcq", marks: 1 }, { answer: 2 }, 1).marks === 0, "mcq marking");
const wb = await imp("whiteboard.js");
const sc = wb.parseTextScript("# Test\n\nHello class.\nWords\n- a\n- b\n= 2H2 + O2 → 2H2O\n@ leaf\n% mangrove\n! atom:11");
ok(sc && sc.scenes[0].draw.length === 6 && sc.scenes[0].draw[4].t === "photo" && sc.scenes[0].draw[5].t === "diagram", "whiteboard script parser");
ok(wb.parseTextScript(wb.scriptToText(sc)).scenes[0].draw.length === 6, "whiteboard script round-trips");
const { LESSONS_A } = await imp("lessons-a.js");
const ls = wb.scriptFromLesson(LESSONS_A[4]); ok(ls && ls.scenes.length >= 3, "whiteboard script from a lesson");
const icons = JSON.parse((await import("fs")).readFileSync("public/vendor/icons-tabler.json", "utf8"));
ok(Object.keys(icons.icons).length > 4000 && icons.icons.heart && icons.icons.microscope, "built-in icon set");
const dm = await imp("wb-demos.js");
ok(Object.keys(dm.DEMO_LIST).length >= 20 && dm.DEMO_HELP.includes("lens:convex"), "whiteboard demonstrations listed");
ok(wb.demosFor("the water cycle")[0].startsWith("cycle:") && wb.demosFor("Ohm's law and circuits").length > 0, "topics get matching demonstrations");
// ready-made library: every topic has complete, well-formed content
const subjMod = await imp("subjects.js");
for (const [sid, file] of [["biology", "lib-biology.js"], ["physics", "lib-physics.js"], ["agriculture", "lib-agriculture.js"], ["hsb", "lib-hsb.js"], ["integrated-science", "lib-integrated.js"], ["environmental-science", "lib-environmental.js"],
  ["mathematics", "lib-mathematics.js"], ["english-a", "lib-english-a.js"], ["information-technology", "lib-information-technology.js"], ["geography", "lib-geography.js"], ["principles-of-business", "lib-principles-of-business.js"]]) {
  const data = (await imp(file)).default, topics = subjMod.topicsFor(sid);
  const bad = [];
  for (const t of topics) {
    const d = data[t.id]; if (!d) { bad.push(t.id + " missing"); continue; }
    if (!d.s || !(d.n?.length >= 3) || !(d.k?.length >= 2) || !d.tip) bad.push(t.id + " notes");
    for (const [q, o, a, why] of d.q || []) if (!q || !Array.isArray(o) || o.length !== 4 || !(a >= 0 && a < 4) || !why || new Set(o).size !== 4) bad.push(t.id + " mcq: " + String(q).slice(0, 40));
    if (!(d.q?.length >= 4)) bad.push(t.id + " needs 4 MCQs");
    for (const [q, m, sch] of d.hw || []) if (!q || !(m > 0) || !sch) bad.push(t.id + " homework");
  }
  for (const k of Object.keys(data)) if (!topics.some(t => t.id === k)) bad.push(k + " is not a topic");
  ok(!bad.length, `library content complete: ${sid}${bad.length ? " → " + bad.slice(0, 5).join("; ") : ""}`);
}
// extra practice questions: every key is a real topic, every question well-formed
{
  const all = { ...(await imp("lib-extra-a.js")).default, ...(await imp("lib-extra-b.js")).default };
  const ids = new Set(subjMod.SUBJECTS.flatMap(x => x.topics.map(t => t.id))); const bad = [];
  for (const [k, list] of Object.entries(all)) { if (!ids.has(k)) bad.push(k + " not a topic"); for (const [q, o, a, why] of list) if (!q || o.length !== 4 || new Set(o).size !== 4 || !(a >= 0 && a < 4) || !why) bad.push(k + ": " + String(q).slice(0, 30)); }
  // every non-chemistry topic needs at least 6 multiple-choice questions in all (its own plus the extra files)
  const libFile = { biology: "lib-biology.js", physics: "lib-physics.js", agriculture: "lib-agriculture.js", hsb: "lib-hsb.js", "integrated-science": "lib-integrated.js", "environmental-science": "lib-environmental.js",
    mathematics: "lib-mathematics.js", "english-a": "lib-english-a.js", "information-technology": "lib-information-technology.js", geography: "lib-geography.js", "principles-of-business": "lib-principles-of-business.js" };
  for (const sj of subjMod.SUBJECTS.filter(x => x.id !== "chemistry")) {
    const own = (await imp(libFile[sj.id])).default;
    for (const t of sj.topics) if (((own[t.id]?.q || []).length + (all[t.id] || []).length) < 6) bad.push(t.id + " has fewer than 6 questions");
  }
  ok(!bad.length, `extra practice questions complete (${Object.values(all).flat().length})${bad.length ? " → " + bad.slice(0, 5).join("; ") : ""}`);
}
// learning games: every topic has enough for both any-topic games, and the game files are in place
{
  const { existsSync } = await import("node:fs");
  globalThis.localStorage ??= { getItem() { return null; }, setItem() {} };
  const L = await imp("library.js"); const bad = [];
  for (const f of ["gate-glider", "pair-lab", "light-work"]) if (!existsSync(new URL(`../public/games/${f}.html`, import.meta.url)) || !existsSync(new URL(`../public/games/covers/${f}.jpg`, import.meta.url))) bad.push(f + " file or cover missing");
  for (const sj of subjMod.SUBJECTS) for (const t of sj.topics) {
    const d = await L.topicData(sj.id, t.id);
    const items = (d?.q || []).filter(([q, o, a]) => q && o && o.length >= 2 && o.length <= 4 && Number.isInteger(+a));
    let terms = (d?.k || []).filter(x => x?.[0] && x?.[1]).length; const notes = (d?.n || []).filter(([hd, tx]) => hd && hd.length <= 42 && String(tx).length > 20).length;
    if (terms < 4 && notes >= 3) terms += notes;
    if (items.length < 2) bad.push(t.id + " not enough questions for Gate Glider"); if (terms < 3) bad.push(t.id + " not enough pairs for Pair Lab");
  }
  ok(!bad.length, `learning games ready for every topic${bad.length ? " → " + bad.slice(0, 5).join("; ") : ""}`);
}
console.log(fails ? `\n${fails} check(s) failed` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
