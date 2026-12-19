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
ok(SUBJECTS.length === 7 && SUBJECTS.every(x => x.topics?.length >= 10), "7 subjects, each with topics");
ok(Object.keys(TOPIC_INDEX).length === SUBJECTS.reduce((t, x) => t + x.topics.length, 0), "topic ids are unique across subjects");
const { parsePaperText, parseAnswerKey } = await imp("papers.js");
const qs = parsePaperText("1. Which is a compound?\n(A) Oxygen (B) Brass\n(C) Salt (D) Air\n2. Mass of 2 mol CO2 is\nA. 44 g\nB. 88 g\nC. 22 g\nD. 12 g", "mcq");
ok(qs.length === 2 && qs[0].options[2] === "Salt" && qs[1].options[1] === "88 g", "past paper text splits into questions and options");
ok(parseAnswerKey("1 C 2. B")[1] === 2 && parseAnswerKey("CB")[2] === 1, "answer keys are read");
const { markQuestion } = await imp("marking.js");
ok(markQuestion({ type: "numeric", marks: 2 }, { answer: 0.5, tolerancePct: 1 }, "0.50").marks === 2, "numeric marking");
ok(markQuestion({ type: "mcq", marks: 1 }, { answer: 2 }, 1).marks === 0, "mcq marking");
const wb = await imp("whiteboard.js");
const sc = wb.parseTextScript("# Test\n\nHello class.\nWords\n- a\n- b\n= 2H2 + O2 → 2H2O\n@ leaf");
ok(sc && sc.scenes[0].draw.length === 4, "whiteboard script parser");
console.log(fails ? `\n${fails} check(s) failed` : "\nAll checks passed");
process.exit(fails ? 1 : 0);
