// PowerPoint (.pptx) → draft lesson. Reads slides in the browser (self-hosted JSZip): titles, bullet text,
// one picture per slide and speaker notes. Builds a lesson with a whiteboard animation, and (optionally) an AI quiz.
// The source slides are remembered on the lesson (lib.id = "pptx:<file>:<size>"), so uploading a changed version
// can update the lesson, unless it is marked "Keep as is".
import { h } from "./sims-kit.js";
import { topicsFor, subjectOf } from "./subjects.js";

let zipLib = null;
async function JSZipLoad() {
  if (zipLib) return zipLib;
  await new Promise((res, rej) => { const s = document.createElement("script"); s.src = new URL("../vendor/jszip.min.js", import.meta.url).href; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the PowerPoint reader. Check your connection.")); document.head.append(s); });
  zipLib = window.JSZip; return zipLib;
}
const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
function paragraphs(xml) {
  return [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(m => [...m[1].matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(t => decode(t[1])).join("").trim()).filter(Boolean);
}
/** Returns [{ title, lines[], notes, image: Blob|null }] */
export async function readPptx(file) {
  const JSZip = await JSZipLoad();
  const zip = await JSZip.loadAsync(file);
  const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
  if (!names.length) throw new Error("No slides found. Is this a .pptx file?");
  const slides = [];
  for (const n of names.slice(0, 80)) {
    const xml = await zip.file(n).async("string");
    // the title is the text inside the shape with a title placeholder
    let title = "";
    for (const sp of xml.split("<p:sp>").slice(1)) if (/<p:ph[^>]*type="(title|ctrTitle)"/.test(sp)) { title = paragraphs(sp).join(" "); break; }
    let lines = paragraphs(xml); if (!title) title = lines.shift() || ""; else lines = lines.filter(l => l !== title);
    const num = n.match(/slide(\d+)/)[1];
    let notes = "";
    const nf = zip.file(`ppt/notesSlides/notesSlide${num}.xml`); if (nf) notes = paragraphs(await nf.async("string")).filter(l => !/^\d+$/.test(l)).join(" ");
    let image = null;
    const rf = zip.file(`ppt/slides/_rels/slide${num}.xml.rels`);
    if (rf) { const rels = await rf.async("string"); const m = [...rels.matchAll(/Target="\.\.\/media\/([^"]+\.(png|jpe?g|gif))"/gi)][0];
      if (m) { const f = zip.file("ppt/media/" + m[1]); if (f) { const b = await f.async("blob"); if (b.size > 1500) image = b; } } }
    slides.push({ title: title.slice(0, 120), lines: lines.slice(0, 12).map(l => l.slice(0, 300)), notes: notes.slice(0, 1200), image });
  }
  return slides;
}
async function shrink(blob) {
  const bmp = await createImageBitmap(blob); let max = 1200, q = 0.8, out = "";
  for (let i = 0; i < 6; i++) { const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); out = c.toDataURL("image/jpeg", q); if (out.length < 700000) return out; max *= 0.75; q -= 0.08; }
  return out;
}
export async function slidesToScript(slides, title, subject) {
  const wb = await import("./whiteboard.js");
  const scenes = [{ say: `Let's look at ${title}.`, draw: [{ t: "title", v: title }] }];
  for (const s of slides.filter(x => x.lines.length || x.notes).slice(0, 12)) {
    const say = (s.notes || s.lines.slice(0, 3).join(". ")).replace(/\s+/g, " ").slice(0, 420);
    scenes.push({ say, draw: [{ t: "title", v: s.title || title }, ...(s.lines.length > 2 ? [{ t: "list", v: s.lines.slice(0, 4).map(l => wb.keyPhrase(l, 8)) }] : s.lines.slice(0, 2).map(l => ({ t: "text", v: wb.keyPhrase(l, 9) })))] });
  }
  const sc = wb.cleanScript({ title, scenes, subject }); if (sc) wb.addDemos(sc, title); return sc;
}

export function render(stage, ctx) {
  const subject = ctx.subject, topics = topicsFor(subject);
  const file = h("input", { type: "file", accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  const topicSel = h("select", {}, h("option", { value: "" }, "Choose the topic…"), topics.map(t => h("option", { value: t.id }, `${t.n}. ${t.title}`)));
  const withPics = h("input", { type: "checkbox", checked: true }), withQuiz = h("input", { type: "checkbox", checked: true });
  const out = h("div"), status = h("p", { class: "muted small", "aria-live": "polite" });
  const go = h("button", { class: "btn", onclick: async () => {
    const f = file.files[0]; if (!f) return ctx.toast?.("Choose a .pptx file first", "bad");
    if (/\.ppt$/i.test(f.name)) return ctx.toast?.("That's an old .ppt file. Open it in PowerPoint and choose Save As → .pptx, then upload that.", "bad");
    go.disabled = true; out.replaceChildren();
    try {
      status.textContent = "Reading the slides…";
      const slides = await readPptx(f);
      const title = (slides.find(s => s.title)?.title || f.name.replace(/\.pptx$/i, "")).slice(0, 100);
      const topic = topicSel.value; const tt = topics.find(t => t.id === topic);
      const libId = `pptx:${f.name}`.slice(0, 140), srcHash = String(f.size) + ":" + f.lastModified;
      // find an earlier lesson made from the same file
      const mine = await ctx.api.listMyLessons().catch(() => []); const prev = mine.find(l => l.lib?.id === libId);
      if (prev?.lock) { status.textContent = ""; out.replaceChildren(h("p", {}, `You already made "${prev.title}" from this file and marked it "Keep as is", so it was not changed.`)); go.disabled = false; return; }
      const blocks = [];
      let pics = 0;
      for (const [i, s] of slides.entries()) {
        status.textContent = `Building the lesson: slide ${i + 1} of ${slides.length}…`;
        if (s.title || s.lines.length) blocks.push({ type: "text", title: s.title, body: s.lines.map(l => (s.lines.length > 1 ? "- " : "") + l).join("\n") + (s.notes ? `\n\n${s.notes}` : "") });
        if (withPics.checked && s.image && pics < 12) { try { const id = await ctx.api.saveImage(await shrink(s.image)); blocks.push({ type: "image", imageId: id, caption: s.title || "" }); pics++; } catch (e) { console.warn("picture skipped", e); } }
      }
      status.textContent = "Making the whiteboard animation…";
      const script = await slidesToScript(slides, title, subject); if (script) blocks.push({ type: "whiteboard", script });
      const lesson = { title, summary: `Made from the PowerPoint "${f.name}".`, topic, classIds: prev?.classIds || [], published: !!prev?.published, blocks, lib: { id: libId, hash: srcHash, from: "pptx" }, lock: false };
      if (prev) lesson.id = prev.id;
      const id = await ctx.api.saveMyLesson(lesson); ctx.lessonsChanged?.();
      let quizMsg = "";
      if (withQuiz.checked) {
        status.textContent = "Asking Prof. Atom to write quiz questions from your slides…";
        try {
          const notes = slides.map(s => [s.title, ...s.lines, s.notes].join(". ")).join("\n").slice(0, 6000);
          const [{ parseAiQuestions, toEditorItem }] = await Promise.all([import("./cxc-quiz.js")]);
          const text = await ctx.api.askTutor({ mode: "genquiz", subject: subjectOf(subject).name, topic: tt?.title || title, count: 8, notes });
          const got = parseAiQuestions(text);
          if (got.length) {
            const items = got.map(x => toEditorItem(x, topic));
            const a = { title: `Quiz: ${title}`, type: "homework", classIds: [], dueDate: "", questions: items.map(x => x.q), published: false, resultsReleased: false, totalMarks: items.length, subject,
              settings: { timeLimitMin: 0, shuffleQuestions: false, shuffleOptions: false, tutor: true, showAnswers: true }, lib: { id: libId + ":quiz", hash: srcHash, from: "pptx" }, lock: false };
            await ctx.api.saveAssignment(a, Object.fromEntries(items.map(x => [x.q.id, x.k])));
            quizMsg = ` and a ${items.length}-question quiz (draft, in Work & tests — check the answers before publishing)`;
          } else quizMsg = ". The AI quiz didn't come out right this time; you can make one in Work & tests";
        } catch (e) { quizMsg = `. The AI quiz couldn't be made right now (${e.message || "busy"}); try again later`; }
      }
      status.textContent = "";
      out.replaceChildren(h("div", { class: "callout tip" }, h("div", { class: "callout-title" }, prev ? "Lesson updated" : "Lesson made"),
        h("p", {}, `"${title}": ${slides.length} slides, ${pics} pictures, a whiteboard animation${quizMsg}. It's saved as a draft in your Lessons${tt ? ` under ${tt.title}` : ""}.`),
        h("div", { class: "demo-buttons" }, ctx.openCustom ? h("button", { class: "btn small", onclick: () => ctx.openCustom(id) }, "Open the lesson") : null, ctx.editLesson ? h("button", { class: "btn small secondary", onclick: () => ctx.editLesson(id) }, "Edit it") : null)));
    } catch (e) { console.error(e); status.textContent = ""; out.replaceChildren(h("p", { class: "bad" }, e.message || "Sorry, that file couldn't be read.")); }
    go.disabled = false;
  } }, "Make the lesson");
  stage.replaceChildren(h("h2", {}, "Make a lesson from your PowerPoint"),
    h("p", { class: "muted" }, "Your slides stay private: the lesson is a draft only you can see until you publish it. Pictures are shrunk to save space (up to 12). If you upload a newer version of the same file, the lesson is updated, unless you marked it \"Keep as is\"."),
    h("label", { class: "field" }, h("span", { class: "field-label" }, "PowerPoint file (.pptx)"), file),
    h("label", { class: "field" }, h("span", { class: "field-label" }, "Topic"), topicSel),
    h("label", { class: "check" }, withPics, "Include the slide pictures"), h("label", { class: "check" }, withQuiz, "Also write a quiz from the slides with Prof. Atom (AI). Students' names are never sent."),
    h("div", { class: "demo-buttons" }, go), status, out);
}
