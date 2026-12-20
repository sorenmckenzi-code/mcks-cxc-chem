// Printing and saving for any quiz, homework or test:
//  • Question paper (student copy, with name/class lines and answer spaces)
//  • Answer sheet (teacher copy: every correct answer, explanation and mark scheme, plus a quick marking grid)
//  • An answer-key check that lists anything missing or doubtful before you print or publish
// Save as Word (.doc that Word, Google Docs and LibreOffice open) or as PDF (through the print window).
import { SITE } from "./config.js";

const L = "ABCDEFGH";
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const keyOf = (key, q) => (key && (key.answers ? key.answers[q.id] : key[q.id])) || {};
const marksOf = (q) => Number(q.marks) || 1;

/** Problems in a quiz's questions or answer key. Each: { n (question number or 0), msg, level: "error" | "warn" } */
export function checkKey(a, key) {
  const out = [], qs = a.questions || [];
  if (a.type !== "paper" && !qs.length) out.push({ n: 0, msg: "There are no questions yet.", level: "error" });
  qs.forEach((q, i) => {
    const n = i + 1, k = keyOf(key, q), text = String(q.text || "").trim();
    if (!text) out.push({ n, msg: "has no question text.", level: "error" });
    if (q.type === "mcq") {
      const opts = (q.options || []).map(o => String(o || "").trim());
      if (opts.length < 2) out.push({ n, msg: "needs at least two options.", level: "error" });
      opts.forEach((o, j) => { if (!o) out.push({ n, msg: `option ${L[j]} is blank.`, level: "error" }); });
      const seen = new Set(); opts.forEach((o, j) => { const t = o.toLowerCase(); if (t && seen.has(t)) out.push({ n, msg: `option ${L[j]} repeats another option.`, level: "error" }); seen.add(t); });
      if (!Number.isInteger(Number(k.answer)) || k.answer === "" || k.answer === undefined || Number(k.answer) < 0 || Number(k.answer) >= opts.length) out.push({ n, msg: "has no correct answer ticked.", level: "error" });
      if (/\b(all|none) of the above\b/i.test(opts.join(" ")) && a.settings?.shuffleOptions) out.push({ n, msg: "uses “all/none of the above” but options are shuffled; the position will change.", level: "warn" });
    } else if (q.type === "numeric") {
      if (k.answer === undefined || k.answer === "" || isNaN(Number(k.answer))) out.push({ n, msg: "has no correct number.", level: "error" });
    } else {
      const acc = Array.isArray(k.answer) ? k.answer.filter(Boolean) : String(k.answer || "").split(",").map(x => x.trim()).filter(Boolean);
      if (!acc.length && !k.manual) out.push({ n, msg: "has no accepted answers (or tick “Marked by hand” and add a mark scheme).", level: "error" });
      if (k.manual && !String(k.explanation || "").replace(/^Mark scheme:\s*/, "").trim()) out.push({ n, msg: "is marked by hand but has no mark scheme.", level: "warn" });
    }
    if (!(marksOf(q) > 0)) out.push({ n, msg: "has no marks.", level: "warn" });
  });
  const total = qs.reduce((s, q) => s + marksOf(q), 0);
  if (a.type !== "paper" && qs.length && Number(a.totalMarks) && Number(a.totalMarks) !== total) out.push({ n: 0, msg: `Total marks say ${a.totalMarks} but the questions add up to ${total}.`, level: "warn" });
  return out;
}

async function imagesFor(a, api) {
  const map = {};
  await Promise.all((a.questions || []).filter(q => q.imageId).map(async q => { try { map[q.id] = await api.getImage(q.imageId); } catch (e) {} }));
  return map;
}
const header = (a, teacher) => h("div", { class: "qp-head" },
  h("div", { class: "qp-site" }, SITE.title),
  h("div", { class: "qp-title" }, a.title || "Untitled", teacher ? " — Answer sheet" : ""),
  h("div", { class: "qp-meta" }, [a.questions?.length ? `${a.questions.length} questions` : null, `${(a.questions || []).reduce((s, q) => s + marksOf(q), 0) || a.totalMarks || 0} marks`, a.settings?.timeLimitMin ? `Time: ${a.settings.timeLimitMin} minutes` : null].filter(Boolean).join(" · ")),
  teacher ? h("div", { class: "qp-teacher" }, "TEACHER COPY — do not give to students")
    : h("div", { class: "qp-lines" }, h("span", {}, "Name: ________________________________"), h("span", {}, "Class: ____________"), h("span", {}, "Date: ____________")));

/** Student question paper. */
export async function questionPaper(a, { api } = {}) {
  const imgs = api ? await imagesFor(a, api) : {};
  const mcqOnly = (a.questions || []).every(q => q.type === "mcq");
  return h("div", { class: "sheet qp" }, header(a, false),
    h("p", { class: "qp-instr" }, mcqOnly ? "Answer ALL questions. For each question, circle the letter of the best answer." : "Answer ALL questions. Write your answers in the spaces provided. Show your working for calculations."),
    (a.questions || []).map((q, i) => h("div", { class: "qp-q" },
      h("div", { class: "qp-q-head" }, h("span", {}, h("strong", {}, `${i + 1}. `), q.text), h("span", { class: "qp-marks" }, `[${marksOf(q)}]`)),
      imgs[q.id] ? h("img", { class: "qp-img", src: imgs[q.id], alt: "" }) : null,
      q.type === "mcq" ? h("div", { class: "qp-opts" }, (q.options || []).map((o, j) => h("div", {}, h("strong", {}, `(${L[j]}) `), o)))
        : h("div", { class: "qp-lines-box" }, Array.from({ length: Math.min(14, q.type === "numeric" ? 3 : 2 + marksOf(q) * 2) }, () => h("div", { class: "qp-line" }))))),
    h("div", { class: "qp-end" }, "END OF PAPER"));
}

/** Teacher answer sheet: quick grid + full answers, explanations and mark schemes. */
export async function answerSheet(a, key, { api } = {}) {
  const imgs = api ? await imagesFor(a, api) : {};
  const qs = a.questions || [];
  const mcq = qs.map((q, i) => [i, q]).filter(([, q]) => q.type === "mcq");
  const problems = checkKey(a, key);
  return h("div", { class: "sheet qp" }, header(a, true),
    problems.length ? h("div", { class: "qp-problems" }, h("strong", {}, "Check these before using the paper:"), h("ul", {}, problems.map(p => h("li", {}, p.n ? `Question ${p.n} ${p.msg}` : p.msg)))) : h("div", { class: "qp-ok" }, "✓ Answer key checked: every question has a correct answer."),
    mcq.length ? h("div", { class: "qp-grid-wrap" }, h("div", { class: "qp-sub" }, "Quick marking grid"), h("div", { class: "qp-grid" }, mcq.map(([i, q]) => { const k = keyOf(key, q); return h("div", {}, h("span", {}, `${i + 1}`), h("strong", {}, Number.isInteger(Number(k.answer)) && k.answer !== "" ? L[Number(k.answer)] : "?")); }))) : null,
    h("div", { class: "qp-sub" }, "Answers and mark scheme"),
    qs.map((q, i) => { const k = keyOf(key, q);
      let ans;
      if (q.type === "mcq") ans = Number.isInteger(Number(k.answer)) && q.options?.[k.answer] !== undefined ? `${L[k.answer]}. ${q.options[k.answer]}` : "— not set —";
      else if (q.type === "numeric") ans = `${k.answer ?? "— not set —"}${q.unit ? " " + q.unit : ""}${k.tolerancePct ? ` (accept ±${k.tolerancePct}%)` : ""}`;
      else ans = k.manual ? "Marked by hand (see mark scheme)" : (Array.isArray(k.answer) ? k.answer.join(" / ") : String(k.answer || "— not set —"));
      const scheme = String(k.explanation || "").trim();
      return h("div", { class: "qp-q" },
        h("div", { class: "qp-q-head" }, h("span", {}, h("strong", {}, `${i + 1}. `), q.text), h("span", { class: "qp-marks" }, `[${marksOf(q)}]`)),
        imgs[q.id] ? h("img", { class: "qp-img small", src: imgs[q.id], alt: "" }) : null,
        h("div", { class: "qp-ans" }, h("strong", {}, "Answer: "), ans),
        scheme ? h("div", { class: "qp-why" }, scheme.startsWith("Mark scheme") ? scheme : "Why: " + scheme) : null,
        q.topic ? h("div", { class: "qp-topic" }, "Topic: " + q.topic) : null);
    }));
}

// ---------- output
function printNodes(nodes) {
  const area = document.getElementById("print-area");
  area.replaceChildren(...nodes);
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); area.replaceChildren(); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(() => window.print(), 150);
}
const WORD_CSS = `body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000}.qp-site{font-size:9pt;text-transform:uppercase;letter-spacing:1px}.qp-title{font-size:16pt;font-weight:bold;margin:4pt 0}.qp-meta,.qp-topic{font-size:9pt;color:#444}.qp-teacher{color:#b91c1c;font-weight:bold}.qp-lines span{margin-right:18pt}.qp-instr{font-style:italic}.qp-q{margin:8pt 0;padding-bottom:6pt;border-bottom:1px solid #ccc}.qp-marks{float:right;font-weight:bold}.qp-opts div{margin-left:18pt}.qp-line{border-bottom:1px solid #999;height:18pt}.qp-ans{color:#14532d}.qp-why{font-size:10pt}.qp-grid div{display:inline-block;width:52pt;border:1px solid #999;margin:2pt;padding:2pt;text-align:center}.qp-grid span{color:#666;margin-right:4pt}.qp-end{text-align:center;font-weight:bold;margin-top:14pt}.qp-problems{border:1px solid #b91c1c;padding:6pt;color:#7f1d1d}.qp-ok{color:#14532d}img{max-width:420px}.sheet{page-break-after:always}`;
/** Downloads the nodes as a Word document (.doc in HTML form, opened by Word, Google Docs and LibreOffice). */
export function downloadWord(title, nodes) {
  const body = nodes.map(n => n.outerHTML).join('<br clear="all" style="page-break-before:always">');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${title.replace(/</g, "")}</title><style>${WORD_CSS}</style></head><body>${body}</body></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", html], { type: "application/msword" }));
  a.download = (title || "document").replace(/[^\w\- ]+/g, "").trim().slice(0, 60) + ".doc";
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** The Print / save window for one quiz, homework or test. */
export async function openPrintDialog(a, key, ctx) {
  const problems = checkKey(a, key);
  const which = { paper: true, answers: true };
  const box = h("div", { class: "modal-back", role: "dialog", "aria-modal": "true", "aria-label": "Print or save" });
  const close = () => box.remove();
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", esc); } });
  const build = async () => { const out = []; if (which.paper) out.push(await questionPaper(a, ctx)); if (which.answers) out.push(await answerSheet(a, key, ctx)); return out; };
  const go = async (how, btn) => {
    if (!which.paper && !which.answers) return ctx.toast?.("Tick what you want first", "bad");
    btn.disabled = true; const old = btn.textContent; btn.textContent = "Preparing…";
    try { const nodes = await build(); if (how === "word") downloadWord(a.title + (which.answers && !which.paper ? " answer sheet" : ""), nodes); else printNodes(nodes); }
    finally { btn.disabled = false; btn.textContent = old; }
  };
  const tick = (k, label, help) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: which[k], onchange: (e) => { which[k] = e.target.checked; } }), h("span", {}, h("strong", {}, label), h("span", { class: "muted small" }, " — " + help)));
  const prevBox = h("div", { class: "print-preview" });
  box.append(h("div", { class: "modal" },
    h("div", { class: "modal-head" }, h("h2", {}, "Print or save"), h("button", { class: "btn tiny ghost", onclick: close, "aria-label": "Close" }, "Close")),
    h("p", { class: "muted" }, a.title),
    problems.length ? h("div", { class: "callout warn" }, h("div", { class: "callout-title" }, `Answer key check: ${problems.length} thing${problems.length === 1 ? "" : "s"} to fix`), h("ul", {}, problems.slice(0, 12).map(p => h("li", {}, p.n ? `Question ${p.n} ${p.msg}` : p.msg))))
      : h("div", { class: "callout tip" }, h("div", { class: "callout-title" }, "Answer key checked"), "Every question has a correct answer."),
    tick("paper", "Question paper", "student copy with name and class lines"), tick("answers", "Answer sheet", "teacher copy with every correct answer and mark scheme"),
    h("div", { class: "demo-buttons" },
      h("button", { class: "btn", onclick: (e) => go("print", e.target) }, "Print"),
      h("button", { class: "btn secondary", onclick: (e) => go("word", e.target) }, "Save as Word"),
      h("button", { class: "btn secondary", onclick: (e) => go("print", e.target) }, "Save as PDF"),
      h("button", { class: "btn ghost", onclick: async (e) => { e.target.disabled = true; prevBox.replaceChildren(...(await build())); e.target.disabled = false; prevBox.scrollIntoView({ behavior: "smooth" }); } }, "Preview here")),
    h("p", { class: "muted small" }, "Save as PDF: in the print window, choose “Save as PDF” (or “Microsoft Print to PDF”) as the printer."),
    prevBox));
  document.body.append(box);
}
