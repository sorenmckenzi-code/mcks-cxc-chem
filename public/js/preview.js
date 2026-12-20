// "Preview as student": try any quiz, homework or test exactly as a student sees it. Nothing is saved.
import { markQuestion, isAnswered } from "./marking.js";

const L = "ABCDEFGH";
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

export function previewAssignment(a, key, { api } = {}) {
  const answers = {}; let checked = false;
  const back = h("div", { class: "modal-back", role: "dialog", "aria-modal": "true", "aria-label": "Student preview" });
  const close = () => back.remove();
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  const list = h("div");
  const score = h("div", { class: "preview-score", "aria-live": "polite" });
  const draw = () => {
    list.replaceChildren(...(a.questions || []).map((q, i) => {
      const k = key[q.id] || {}; let input;
      if (q.type === "mcq") input = h("div", { class: "quiz-opts" }, (q.options || []).map((o, j) => {
        const cls = checked ? (j === Number(k.answer) ? " right" : answers[q.id] === j ? " wrong" : "") : (answers[q.id] === j ? " chosen" : "");
        return h("button", { class: "quiz-opt" + cls, type: "button", disabled: checked, onclick: () => { answers[q.id] = j; draw(); } }, h("span", { class: "opt-letter" }, L[j]), o);
      }));
      else input = h(q.long ? "textarea" : "input", { type: "text", rows: q.long ? 4 : null, value: answers[q.id] ?? "", disabled: checked, placeholder: "Your answer", oninput: (e) => { answers[q.id] = e.target.value; } });
      let fb = null;
      if (checked) {
        const r = markQuestion(q, k, answers[q.id]);
        const right = q.type === "mcq" ? `${L[k.answer]}. ${q.options?.[k.answer] ?? ""}` : q.type === "numeric" ? `${k.answer}${q.unit ? " " + q.unit : ""}` : k.manual ? "Marked by the teacher" : (Array.isArray(k.answer) ? k.answer.join(" / ") : k.answer || "");
        fb = h("div", { class: "quiz-fb " + (r.correct ? "good" : r.needsReview ? "" : "bad") },
          r.correct ? "✓ Correct" : r.needsReview ? "The teacher marks this one." : `✗ Correct answer: ${right}`,
          k.explanation ? h("div", { class: "small muted" }, k.explanation) : null);
      }
      const img = q.imageId && api ? h("img", { class: "q-img", alt: "" }) : null;
      if (img) api.getImage(q.imageId).then(u => { if (u) img.src = u; }).catch(() => {});
      return h("div", { class: "card q" }, h("div", { class: "q-head" }, h("span", { class: "q-num" }, i + 1), h("div", { class: "q-text" }, q.text, img), h("span", { class: "muted small nowrap" }, `${q.marks || 1} mark${(q.marks || 1) == 1 ? "" : "s"}`)), input, fb);
    }));
  };
  const check = () => {
    checked = true; let got = 0, tot = 0, review = 0;
    for (const q of a.questions || []) { const r = markQuestion(q, key[q.id] || {}, answers[q.id]); got += r.marks; tot += Number(q.marks) || 1; if (r.needsReview && isAnswered(q, answers[q.id])) review++; }
    score.textContent = `Score: ${got} / ${tot}${review ? ` (+ ${review} for the teacher to mark)` : ""}`;
    draw(); checkBtn.hidden = true; againBtn.hidden = false;
  };
  const checkBtn = h("button", { class: "btn", onclick: check }, a.type === "test" ? "Submit (preview)" : "Check my answers");
  const againBtn = h("button", { class: "btn secondary", hidden: true, onclick: () => { checked = false; for (const k in answers) delete answers[k]; score.textContent = ""; checkBtn.hidden = false; againBtn.hidden = true; draw(); } }, "Try again");
  back.append(h("div", { class: "modal modal-wide" },
    h("div", { class: "modal-head" }, h("h2", {}, a.title || "Untitled"), h("button", { class: "btn tiny ghost", onclick: close }, "Close preview")),
    h("div", { class: "preview-banner" }, "Student preview: this is what students see. Nothing you do here is saved."),
    a.type === "test" ? h("p", { class: "muted small" }, `In a real test: full screen, ${a.settings?.timeLimitMin ? a.settings.timeLimitMin + " minute time limit, " : ""}one attempt, and results stay hidden until you release them.`) : null,
    list, h("div", { class: "sticky-actions" }, score, checkBtn, againBtn)));
  draw(); document.body.append(back);
}
