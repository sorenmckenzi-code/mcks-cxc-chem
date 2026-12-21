import { draftKeeper } from "./autosave.js";
// Teacher-made lessons: the student view and the teacher's lesson builder.
// A lesson = { id, title, summary, topic ("" or C01..C29), classIds [] (empty = every class), published, blocks [] }
// Block types: text {title, body} · image {imageId, caption} · video {url, caption} · link {url, label}
//              callout {kind: like|ex|tip, body} · question {q, options[], answer, why}

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "value") el.value = v; else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
function rich(text) {
  const frag = document.createDocumentFragment();
  for (const raw of String(text || "").split("\n")) {
    const line = raw.trim(); if (!line) continue;
    const bullet = /^([-•*]|\d+[.)])\s+/.test(line);
    const p = h(bullet ? "div" : "p", { class: bullet ? "rich-li" : "" });
    line.replace(/^[-•*]\s+/, "• ").split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) p.append(h("strong", {}, part.slice(2, -2))); else if (part) p.append(document.createTextNode(part.replace(/\*\*/g, "")));
    });
    frag.append(p);
  }
  return frag;
}
const safeUrl = (u) => { try { const x = new URL(String(u).trim()); return ["https:", "http:"].includes(x.protocol) ? x.href : ""; } catch (e) { return ""; } };

/** Turn a pasted link into something we can play inside the page. */
export function videoEmbed(url) {
  const u = safeUrl(url); if (!u) return null;
  const x = new URL(u);
  let m;
  if (/(^|\.)youtube\.com$/.test(x.hostname)) {
    const id = x.searchParams.get("v") || ((m = x.pathname.match(/\/(?:shorts|embed|live)\/([\w-]{6,})/)) && m[1]);
    if (id) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
  }
  if (x.hostname === "youtu.be") { const id = x.pathname.slice(1).split("/")[0]; if (id) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` }; }
  if (x.hostname === "drive.google.com") {
    const id = ((m = x.pathname.match(/\/file\/d\/([\w-]+)/)) && m[1]) || x.searchParams.get("id");
    if (id) return { kind: "iframe", src: `https://drive.google.com/file/d/${id}/preview` };
  }
  if (/(^|\.)vimeo\.com$/.test(x.hostname) && (m = x.pathname.match(/\/(\d+)/))) return { kind: "iframe", src: `https://player.vimeo.com/video/${m[1]}` };
  if (/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(x.pathname)) return { kind: "video", src: u };
  return { kind: "link", src: u };
}
function videoEl(url) {
  const e = videoEmbed(url);
  if (!e) return h("p", { class: "muted small" }, "(This video link isn't valid.)");
  if (e.kind === "iframe") return h("div", { class: "video-frame" }, h("iframe", { src: e.src, allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen", allowfullscreen: true, loading: "lazy", referrerpolicy: "strict-origin-when-cross-origin", title: "Lesson video" }));
  if (e.kind === "video") return h("video", { src: e.src, controls: true, preload: "metadata", playsinline: true, class: "video-file" });
  return h("a", { class: "btn secondary", href: e.src, target: "_blank", rel: "noopener" }, "Open the video ↗");
}
function imageEl(api, id, caption) {
  const img = h("img", { alt: caption || "Lesson picture", class: "lesson-img", loading: "lazy" });
  api.getImage(id).then(src => { if (src && src.startsWith("data:image/")) img.src = src; else img.replaceWith(h("p", { class: "muted small" }, "(Picture missing.)")); }).catch(() => img.replaceWith(h("p", { class: "muted small" }, "(Couldn't load the picture.)")));
  return h("figure", { class: "dia" }, img, caption ? h("figcaption", {}, caption) : null);
}
const CALLOUT = { like: ["like", "Think of it like this"], ex: ["ex", "Worked example"], tip: ["tip", "Remember"] };

let viewSubject = "chemistry";
let simStops = [];
/** Stop any running simulations from the last lesson shown. */
export function stopLessonSims() { simStops.forEach(f => { try { f(); } catch (e) {} }); simStops = []; }
function blockView(b, api, qState) {
  switch (b.type) {
    case "text": return h("section", { class: "card lesson-sec" }, b.title ? h("h2", {}, b.title) : null, h("div", { class: "rich" }, rich(b.body)));
    case "image": return b.imageId ? h("div", { class: "custom-block" }, imageEl(api, b.imageId, b.caption)) : null;
    case "video": return b.url ? h("div", { class: "custom-block" }, videoEl(b.url), b.caption ? h("div", { class: "muted small" }, b.caption) : null) : null;
    case "link": { const u = safeUrl(b.url); return u ? h("div", { class: "custom-block" }, h("a", { class: "btn secondary", href: u, target: "_blank", rel: "noopener" }, (b.label || "Open link") + " ↗")) : null; }
    case "callout": { const [cls, title] = CALLOUT[b.kind] || CALLOUT.tip; return h("div", { class: "callout " + cls }, h("div", { class: "callout-title" }, title), rich(b.body)); }
    case "whiteboard": {
      if (!b.script?.scenes?.length) return null;
      const box = h("div", { class: "custom-block" }, h("p", { class: "muted small" }, "Loading whiteboard…"));
      import("./whiteboard.js").then(m => m.createPlayer(box, b.script, { api, subject: b.script.subject || viewSubject })).catch(() => box.replaceChildren(h("p", { class: "muted small" }, "(Couldn't load the whiteboard.)")));
      return box;
    }
    case "sim": {
      if (!b.sim) return null;
      const box = h("div", { class: "card demo-stage custom-block" }, h("p", { class: "muted small" }, "Loading simulation…"));
      import("./sims.js").then(m => { simStops.push(m.renderSim(box, b.sim, { subject: viewSubject })); }).catch(() => box.replaceChildren(h("p", { class: "muted small" }, "(Couldn't load the simulation.)")));
      return box;
    }
    case "question": {
      const fb = h("div", { class: "quiz-fb" }); qState.total++;
      const opts = (b.options || []).filter(o => o.trim()).map((o, oi) => h("button", { class: "quiz-opt", onclick: () => {
        opts.forEach((x, i) => { x.disabled = true; if (i === +b.answer) x.classList.add("right"); if (i === oi && oi !== +b.answer) x.classList.add("wrong"); });
        fb.replaceChildren(h("strong", {}, oi === +b.answer ? "Correct! " : "Not quite. "), b.why || "");
      } }, h("span", { class: "opt-letter" }, "ABCDEF"[oi]), o));
      return h("div", { class: "card quiz-q" }, h("div", { class: "strong" }, b.q), h("div", { class: "quiz-opts" }, opts), fb);
    }
  }
  return null;
}

/** Student / teacher view of one teacher-made lesson. */
export function renderCustomLesson(root, l, ctx, topicTitle) {
  stopLessonSims(); viewSubject = l.subject || ctx.subject || "chemistry";
  const qState = { total: 0 }, isPreview = l.id === "preview";
  root.append(h("div", { class: "lesson-page" + (isPreview ? " lesson-preview" : "") },
    isPreview ? null : h("button", { class: "linkish", onclick: () => (l.topic && ctx.openLesson ? ctx.openLesson(l.topic) : ctx.openList()) }, l.topic ? `← Back to ${topicTitle || "the topic"}` : "← All lessons"),
    h("div", { class: "lesson-hero" }, h("div", { class: "eyebrow" }, "From your teacher" + (topicTitle ? ` · ${topicTitle}` : "")), h("h1", {}, l.title || "Untitled lesson"),
      l.summary ? h("p", { class: "lead" }, l.summary) : null,
      ctx.user?.role === "teacher" && !isPreview ? h("div", { class: "demo-buttons" }, h("span", { class: "chip " + (l.published ? "green" : "amber") }, l.published ? "Published" : "Draft — students can't see this"),
        h("button", { class: "btn small", onclick: () => ctx.editLesson(l.id) }, "Edit this lesson")) : null),
    (l.blocks || []).map(b => blockView(b, ctx.api, qState)),
    isPreview ? null : h("div", { class: "card" }, h("p", { class: "muted" }, "Questions about this lesson?"), h("button", { class: "btn", onclick: () => ctx.openTeacher({ question: `Help me understand the lesson "${l.title}".`, custom: l.id }) }, "Ask Prof. Atom"))));
}

/** Plain text of a lesson, used to help Prof. Atom answer questions about it. */
export function lessonText(l) {
  return [l.title, l.summary, ...(l.blocks || []).map(b => [b.title, b.body, b.caption, b.label, b.q, ...(b.options || []), b.why, ...(b.script?.scenes || []).map(s => s.say)].filter(Boolean).join(" "))].filter(Boolean).join("\n");
}

// ------------------------------------------------------------------ the teacher's lesson builder
async function shrinkImage(file) {
  if (!/^image\//.test(file.type)) throw new Error("Please choose a picture file (JPG or PNG).");
  const bmp = await createImageBitmap(file);
  let max = 1400, q = 0.82, out = "";
  for (let tries = 0; tries < 6; tries++) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    out = c.toDataURL("image/jpeg", q);
    if (out.length < 900000) return out;
    max *= 0.8; q -= 0.08;
  }
  throw new Error("That picture is too big even after shrinking. Try a smaller one.");
}

const cleanLesson = (L) => ({ ...L, title: String(L.title || "").trim(), blocks: L.blocks.filter(b => !(b.type === "text" && !b.title && !b.body) && !(b.type === "video" && !b.url) && !(b.type === "link" && !b.url) && !(b.type === "image" && !b.imageId) && !(b.type === "question" && !b.q) && !(b.type === "whiteboard" && !b.script?.scenes?.length) && !(b.type === "sim" && !b.sim)) });
let lessonKeeper = null;
export function renderEditor(root, lesson, ctx, { topics, classes }) {
  const L = lesson ? JSON.parse(JSON.stringify(lesson)) : { title: "", summary: "", topic: ctx.presetTopic || "", classIds: [], published: false, blocks: [{ type: "text", title: "", body: "" }] };
  L.blocks = L.blocks || [];
  const removedImages = [];
  let dirty = false; const touch = () => { dirty = true; status.textContent = "Unsaved changes"; keeper.changed(); };
  const status = h("span", { class: "muted small" }, lesson ? "Saved" : "New lesson — not saved yet");
  // Auto-save: a copy is kept on this device every few seconds; unpublished drafts also save online by themselves.
  const draftBanner = h("div");
  lessonKeeper?.stop();
  const keeper = lessonKeeper = draftKeeper(`lesson:${ctx.user?.uid || "me"}:${L.id || "new"}`, () => L, {
    banner: draftBanner, status,
    isDifferent: (st) => JSON.stringify(st) !== JSON.stringify(L),
    onRestore: (st) => { keeper.stop(); root.replaceChildren(); renderEditor(root, st, ctx, { topics, classes }); },
    canCloudSave: () => !!L.id && !L.published && !!String(L.title || "").trim(),
    cloudSave: async () => { await ctx.api.saveMyLesson(cleanLesson(L)); dirty = false; },
    cloudText: "Draft saved automatically",
  });
  const err = h("div", { class: "error" });
  const blocksBox = h("div", { class: "block-list" });

  const field = (label, input, hint) => h("label", { class: "field" }, h("span", { class: "field-label" }, label), input, hint ? h("span", { class: "muted small" }, hint) : null);
  const inp = (obj, key, attrs = {}) => { const el = h(attrs.multiline ? "textarea" : "input", { ...attrs, multiline: null, value: obj[key] ?? "" }); el.addEventListener("input", () => { obj[key] = el.value; touch(); if (attrs.onchange2) attrs.onchange2(); }); return el; };

  const title = inp(L, "title", { type: "text", placeholder: "e.g. Titration practical — step by step", maxlength: 120 });
  const summary = inp(L, "summary", { type: "text", placeholder: "One line telling students what this lesson is about (optional)", maxlength: 200 });
  const topicSel = h("select", { onchange: (e) => { L.topic = e.target.value; touch(); } }, h("option", { value: "" }, "— Its own lesson (shows under \"From your teacher\") —"), topics.map(t => h("option", { value: t.id, selected: t.id === L.topic }, `Extra for topic ${t.n}: ${t.title}`)));
  const classBox = h("div", { class: "class-picks" },
    h("label", { class: "check" }, h("input", { type: "checkbox", checked: !L.classIds.length, onchange: (e) => { if (e.target.checked) { L.classIds = []; classBox.querySelectorAll("input[data-c]").forEach(c => (c.checked = false)); } touch(); } }), "All my classes"),
    classes.map(c => h("label", { class: "check" }, h("input", { type: "checkbox", "data-c": c.id, checked: L.classIds.includes(c.id), onchange: (e) => {
      L.classIds = L.classIds.filter(x => x !== c.id); if (e.target.checked) L.classIds.push(c.id);
      classBox.querySelector("input:not([data-c])").checked = !L.classIds.length; touch(); } }), c.name)));
  let lockTouched = false; const origContent = JSON.stringify([L.title, L.summary, L.blocks]);
  const lockIn = h("input", { type: "checkbox", checked: !!L.lock, onchange: (e) => { L.lock = e.target.checked; lockTouched = true; touch(); } });
  const lockBox = h("label", { class: "check" }, lockIn, "Keep as is (do not update)", h("span", { class: "muted small" }, L.lib ? " — from the ready-made library; tick this so library updates never change it" : " — the Update subject button will never change this lesson"));
  const pub = h("input", { type: "checkbox", checked: L.published, onchange: (e) => { L.published = e.target.checked; touch(); } });

  const move = (i, d) => { const j = i + d; if (j < 0 || j >= L.blocks.length) return; [L.blocks[i], L.blocks[j]] = [L.blocks[j], L.blocks[i]]; touch(); drawBlocks(); };
  const remove = (i) => { if (!confirm("Remove this part of the lesson?")) return; const [b] = L.blocks.splice(i, 1); if (b.type === "image" && b.imageId) removedImages.push(b.imageId); touch(); drawBlocks(); };
  const NAMES = { text: "Text", image: "Picture", video: "Video", link: "Link / file", callout: "Highlight box", question: "Quiz question", whiteboard: "Whiteboard animation", sim: "Simulation" };

  function blockEditor(b, i) {
    const tools = h("div", { class: "block-tools" }, h("strong", {}, `${i + 1}. ${NAMES[b.type]}`),
      h("span", { class: "grow" }),
      h("button", { class: "btn tiny ghost", type: "button", title: "Move up", onclick: () => move(i, -1), disabled: i === 0 }, "↑"),
      h("button", { class: "btn tiny ghost", type: "button", title: "Move down", onclick: () => move(i, 1), disabled: i === L.blocks.length - 1 }, "↓"),
      h("button", { class: "btn tiny danger", type: "button", onclick: () => remove(i) }, "Remove"));
    let body;
    if (b.type === "text") body = h("div", {}, field("Heading (optional)", inp(b, "title", { type: "text", maxlength: 120 })),
      field("Text", inp(b, "body", { multiline: true, rows: 6 }), "Tip: **two stars** make words bold. Start a line with - for a bullet point."));
    if (b.type === "callout") body = h("div", {}, field("Kind", (() => { const s = h("select", { onchange: (e) => { b.kind = e.target.value; touch(); } }, Object.entries(CALLOUT).map(([k, [, t]]) => h("option", { value: k, selected: (b.kind || "tip") === k }, t))); return s; })()),
      field("Text", inp(b, "body", { multiline: true, rows: 4 })));
    if (b.type === "link") body = h("div", {}, field("Button text", inp(b, "label", { type: "text", placeholder: "e.g. Worksheet (PDF)", maxlength: 80 })),
      field("Link", inp(b, "url", { type: "url", placeholder: "https://…" }), "Google Drive / Docs / Slides links work — set sharing to \"Anyone with the link\"."));
    if (b.type === "video") {
      const prev = h("div", { class: "video-preview" });
      const showPrev = () => prev.replaceChildren(b.url ? videoEl(b.url) : h("p", { class: "muted small" }, "Paste a link to see a preview."));
      body = h("div", {}, field("Video link", inp(b, "url", { type: "url", placeholder: "YouTube or Google Drive link", onchange2: () => { clearTimeout(showPrev.t); showPrev.t = setTimeout(showPrev, 600); } }),
        "Upload your video to YouTube (choose \"Unlisted\") or Google Drive (Share → \"Anyone with the link\"), then paste the link here."),
        field("Caption (optional)", inp(b, "caption", { type: "text", maxlength: 160 })), prev);
      showPrev();
    }
    if (b.type === "image") {
      const pic = h("div", { class: "img-slot" });
      const showPic = () => { pic.replaceChildren(b.imageId ? imageEl(ctx.api, b.imageId, "") : h("p", { class: "muted small" }, "No picture yet.")); };
      const file = h("input", { type: "file", accept: "image/*", onchange: async (e) => {
        const f = e.target.files[0]; if (!f) return; err.textContent = ""; pic.replaceChildren(h("p", { class: "muted small" }, "Uploading…"));
        try { const data = await shrinkImage(f); const id = await ctx.api.saveImage(data); if (b.imageId) removedImages.push(b.imageId); b.imageId = id; touch(); }
        catch (x) { err.textContent = x.message; }
        showPic(); } });
      body = h("div", {}, pic, field("Choose a picture", file, "Photos of the board, diagrams, worksheets… Big photos are shrunk automatically."), field("Caption (optional)", inp(b, "caption", { type: "text", maxlength: 160 })));
      showPic();
    }
    if (b.type === "whiteboard") {
      const ta = h("textarea", { rows: 10 });
      const prev = h("div");
      import("./whiteboard.js").then(m => {
        ta.value = b.script ? m.scriptToText(b.script) : "# Title of the animation\n\nFirst thing Prof. Atom says.\nWords to write on the board\n- a bullet point\n= H₂ + O₂ → H₂O\n@ leaf";
        if (!b.script) b.script = m.parseTextScript(ta.value);
        ta.addEventListener("input", () => { const sc = m.parseTextScript(ta.value); if (sc) { b.script = sc; touch(); } });
        const show = () => m.createPlayer(prev, b.script, { api: ctx.api, subject: L.subject || ctx.subject });
        prev.replaceChildren(h("button", { class: "btn small secondary", type: "button", onclick: show }, "Preview"));
      });
      body = h("div", {}, field("Script", ta, "One scene per paragraph. First line = what is said. Lines below are written on the board: start with - for a bullet, = for an equation, @ for a picture (e.g. @ heart). Or make one with AI in Teacher tools → Whiteboard animator."), prev);
    }
    if (b.type === "sim") {
      const sel = h("select", { onchange: (e) => { b.sim = e.target.value; touch(); } }, h("option", { value: "" }, "Loading…"));
      import("./sims.js").then(m => {
        const subj = L.subject || ctx.subject || "chemistry";
        const all = Object.entries(m.SIMS), mine = all.filter(([, x]) => x.subjects.includes(subj)), rest = all.filter(([, x]) => !x.subjects.includes(subj));
        sel.replaceChildren(h("option", { value: "" }, "Choose a simulation…"), h("optgroup", { label: "For this subject" }, mine.map(([id, x]) => h("option", { value: id, selected: b.sim === id }, x.title))), h("optgroup", { label: "Other subjects" }, rest.map(([id, x]) => h("option", { value: id, selected: b.sim === id }, x.title))));
      });
      body = h("div", {}, field("Simulation", sel, "Students can change the settings and see what happens. Each simulation explains the science it uses."));
    }
    if (b.type === "question") {
      b.options = b.options && b.options.length ? b.options : ["", "", "", ""]; b.answer = b.answer ?? 0;
      body = h("div", {}, field("Question", inp(b, "q", { type: "text", maxlength: 300 })),
        h("div", { class: "field-label" }, "Answers — tick the correct one"),
        b.options.map((o, oi) => h("div", { class: "opt-edit" }, h("input", { type: "radio", name: "ans" + i + "_" + Math.random().toString(36).slice(2, 6), checked: +b.answer === oi, onchange: () => { b.answer = oi; touch(); } }),
          (() => { const x = h("input", { type: "text", value: o, placeholder: `Option ${"ABCD"[oi]}`, maxlength: 200 }); x.addEventListener("input", () => { b.options[oi] = x.value; touch(); }); return x; })())),
        field("Explanation shown after answering (optional)", inp(b, "why", { type: "text", maxlength: 300 })));
    }
    return h("div", { class: "card block-edit" }, tools, body);
  }
  function drawBlocks() { blocksBox.replaceChildren(...L.blocks.map(blockEditor)); }
  const add = (type) => { const b = { type }; if (type === "callout") b.kind = "tip"; L.blocks.push(b); touch(); drawBlocks(); blocksBox.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "center" }); };

  const save = async (andView) => {
    err.textContent = "";
    if (!L.title.trim()) { err.textContent = "Give the lesson a title first."; title.focus(); return; }
    // A library lesson you have edited is kept as is automatically, so library updates never overwrite your changes.
    if (L.lib && !lockTouched && !L.lock && JSON.stringify([L.title, L.summary, L.blocks]) !== origContent) { L.lock = true; lockIn.checked = true; }
    const clean = cleanLesson(L);
    if (JSON.stringify(clean).length > 900000) { err.textContent = "This lesson is too long to save in one piece. Split it into two lessons."; return; }
    status.textContent = "Saving…";
    try {
      L.id = await ctx.api.saveMyLesson(clean);
      for (const id of removedImages.splice(0)) ctx.api.deleteImage(id).catch(() => {});
      dirty = false; keeper.saved(); status.textContent = "Saved ✓";
      ctx.lessonsChanged();
      if (andView) ctx.openCustom(L.id);
    } catch (x) { status.textContent = ""; err.textContent = "Couldn't save: " + x.message; }
  };
  const del = async () => {
    if (!L.id) { ctx.openList(); return; }
    if (!confirm("Delete this lesson for good? Students will no longer see it.")) return;
    keeper.saved(); keeper.stop();
    try { await ctx.api.deleteMyLesson(L.id); ctx.lessonsChanged(); ctx.openList(); } catch (x) { err.textContent = x.message; }
  };
  window.onbeforeunload = () => (dirty ? "You have unsaved changes." : undefined);

  root.append(h("div", { class: "editor" },
    h("button", { class: "linkish", onclick: () => { if (!dirty || confirm("Leave without saving?")) { window.onbeforeunload = null; ctx.openList(); } } }, "← All lessons"),
    draftBanner,
    h("div", { class: "page-head" }, h("h1", {}, lesson ? "Edit lesson" : "New lesson"), h("p", { class: "muted" }, "Build your lesson from parts: text, pictures, videos, links and quiz questions. Students see it in their Lessons tab once you publish it.")),
    h("div", { class: "card" }, field("Lesson title", title), field("Short description", summary), field("Where should it appear?", topicSel), h("div", { class: "field" }, h("span", { class: "field-label" }, "Which classes can see it?"), classBox),
      h("label", { class: "check big-check" }, pub, h("span", {}, h("strong", {}, "Published"), " — tick this when it's ready for students. Untick to hide it again.")), lockBox),
    blocksBox,
    h("div", { class: "card add-bar" }, h("span", { class: "strong" }, "Add:"), Object.entries(NAMES).map(([t, n]) => h("button", { class: "btn small secondary", type: "button", onclick: () => add(t) }, "+ " + n))),
    h("div", { class: "editor-actions" }, h("button", { class: "btn", onclick: () => save(false) }, "Save"), h("button", { class: "btn secondary", onclick: () => save(true) }, "Save & preview"),
      h("button", { class: "btn ghost", title: "Give other teachers of this subject a copy", onclick: () => { if (!L.id || dirty) return ctx.toast ? ctx.toast("Save the lesson first, then share it.", "bad") : alert("Save the lesson first, then share it."); import("./shared.js").then(m => m.shareLesson(L, { api: ctx.api, toast: ctx.toast || ((t) => alert(t)), subject: ctx.subject })); } }, "Share with teachers"), status,
      h("span", { class: "grow" }), h("button", { class: "btn danger", onclick: del }, lesson ? "Delete lesson" : "Discard")),
    err));
  drawBlocks();
}
