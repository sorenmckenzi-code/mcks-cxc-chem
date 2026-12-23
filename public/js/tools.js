// Teacher tools / Study tools: whiteboard animator, PowerPoint maker, flashcards, research and a picture maker.
// Everything runs in the browser with free services (Wikipedia, Wikimedia Commons, Openverse, OpenAlex, Iconify)
// plus Prof. Atom's free daily AI allowance.
import { subjectOf, topicsFor } from "./subjects.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else if (k === "value") el.value = v; else if (k === "checked") el.checked = !!v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
function json(text) {
  const s = String(text || "").replace(/```(json)?/gi, "");
  const a = Math.min(...["[", "{"].map(c => s.indexOf(c)).filter(i => i >= 0));
  const b = Math.max(s.lastIndexOf("]"), s.lastIndexOf("}"));
  if (!isFinite(a) || b <= a) throw new Error("The AI's answer didn't come out right. Try again.");
  return JSON.parse(s.slice(a, b + 1));
}
const topicPicker = (ctx, onPick, value = "") => {
  const sel = h("select", { onchange: (e) => onPick(e.target.value) }, h("option", { value: "" }, "— or pick a syllabus topic —"),
    topicsFor(ctx.subject).map(t => h("option", { value: t.title, selected: value === t.title }, `${t.n}. ${t.title}`)));
  return sel;
};

const TOOLS = [
  { id: "whiteboard", name: "Whiteboard animator", who: "all", blurb: "Type any topic from any subject and get a hand-drawn animation with a voice. Free, with no limit." },
  { id: "slides", name: "PowerPoint maker", who: "teacher", blurb: "Turn a topic into a slide deck with free, credited pictures, then download it as a PowerPoint file." },
  { id: "flashcards", name: "Flashcards", who: "all", blurb: "Quick revision cards for any topic. Flip, then mark “Got it” or “Again”." },
  { id: "research", name: "Research", who: "all", blurb: "Look things up on Wikipedia, find free pictures and, for teachers, free research articles." },
  { id: "pictures", name: "Picture maker", who: "teacher", blurb: "Describe a picture and the AI draws it for worksheets, slides and lessons. Up to 8 a day." },
];

export async function render(root, ctx) {
  const teacher = ctx.user.role === "teacher";
  const tool = typeof ctx.tool === "string" ? { name: ctx.tool } : (ctx.tool || null);
  const list = TOOLS.filter(t => t.who === "all" || teacher);
  if (tool?.name && list.some(t => t.id === tool.name)) return open(tool.name, tool);
  root.append(h("div", { class: "page-head" }, h("h1", {}, teacher ? "Teacher tools" : "Study tools"),
    h("p", { class: "muted" }, `${subjectOf(ctx.subject).name} · free tools that work for any topic`)),
    h("div", { class: "tool-grid" }, list.map(t => h("button", { class: "tool-card", onclick: () => open(t.id) },
      h("div", { class: "tool-name" }, t.name), h("div", { class: "muted small" }, t.blurb))),
      ctx.openGames ? h("button", { class: "tool-card", onclick: () => ctx.openGames() }, h("div", { class: "tool-name" }, "Learning games"), h("div", { class: "muted small" }, teacher ? "Games for any topic: the idea first, a how-to-play film, then play. Try them before your students do." : "Learn a topic by playing: the idea first, then a how-to-play film, then you play.")) : null,
      teacher && ctx.openLive ? h("button", { class: "tool-card", onclick: () => ctx.openLive() }, h("div", { class: "tool-name" }, "Live class quiz"), h("div", { class: "muted small" }, "Like Kahoot: questions on the projector, students answer on their phones, with a leaderboard.")) : null,
      teacher && ctx.openSba ? h("button", { class: "tool-card", onclick: () => ctx.openSba() }, h("div", { class: "tool-name" }, "SBA helper"), h("div", { class: "muted small" }, "Practicals, skills and marks for each class; totals, scaling, a printable summary and CSV.")) : null,
      teacher && ctx.openDocPlan ? h("button", { class: "tool-card", onclick: () => ctx.openDocPlan() }, h("div", { class: "tool-name" }, "Lesson plan generator"), h("div", { class: "muted small" }, "A full, editable lesson plan for any syllabus topic, in a minute.")) : null,
      teacher && ctx.openAttendance ? h("button", { class: "tool-card", onclick: () => ctx.openAttendance() }, h("div", { class: "tool-name" }, "Attendance register"), h("div", { class: "muted small" }, "Tick present, absent, late or excused for each class, with a monthly summary to print.")) : null,
      teacher && ctx.openCalendar ? h("button", { class: "tool-card", onclick: () => ctx.openCalendar() }, h("div", { class: "tool-name" }, "Calendar and reminders"), h("div", { class: "muted small" }, "Tests, homework, SBA deadlines and the CXC exam date. Students see it and can add reminders to their phones.")) : null,
      teacher && ctx.openParents ? h("button", { class: "tool-card", onclick: () => ctx.openParents() }, h("div", { class: "tool-name" }, "Parent pages"), h("div", { class: "muted small" }, "A private read-only link for each student's parent: marks, missing work, attendance and predicted grade.")) : null,
      teacher && ctx.openShared ? h("button", { class: "tool-card", onclick: () => ctx.openShared() }, h("div", { class: "tool-name" }, "Shared by teachers"), h("div", { class: "muted small" }, "Lessons and quizzes other teachers of this subject have shared. Share your own too.")) : null,
      teacher && ctx.openBackup ? h("button", { class: "tool-card", onclick: () => ctx.openBackup() }, h("div", { class: "tool-name" }, "Back up my work"), h("div", { class: "muted small" }, "Download all your classes, students, work, marks, lessons and documents in one file.")) : null));

  function open(id, opts = {}) {
    root.replaceChildren(h("button", { class: "linkish", onclick: () => { root.replaceChildren(); render(root, { ...ctx, tool: null }); } }, "← All tools"));
    const box = h("div"); root.append(box);
    ({ whiteboard, slides, flashcards, research, pictures })[id](box, ctx, opts);
  }
}

// ------------------------------------------------------------------ whiteboard animator
async function whiteboard(box, ctx, opts) {
  const wb = await import("./whiteboard.js");
  const sj = subjectOf(ctx.subject), teacher = ctx.user.role === "teacher";
  const topic = h("input", { type: "text", value: opts.topic || "", placeholder: "Any topic, e.g. How vaccines work, Ohm's law, Photosynthesis, Hurricanes" });
  const len = h("select", {}, [[4, "Short (4 scenes)"], [6, "Medium (6 scenes)"], [8, "Long (8 scenes)"]].map(([v, l]) => h("option", { value: v, selected: v === 6 ? true : null }, l)));
  const ai = ctx.api.tutorAvailable;
  const src = h("select", {}, [
    ai ? ["best", "Best available: Prof. Atom, or Wikipedia if the AI is busy"] : null,
    ["wiki", "Wikipedia (free, no daily limit)"],
    ai ? ["ai", "Prof. Atom (AI)"] : null,
    sj.id === "chemistry" ? ["lesson", "Our chemistry lesson notes"] : null,
  ].filter(Boolean).map(([v, l]) => h("option", { value: v }, l)));
  const scriptBox = h("textarea", { rows: 12, placeholder: "# My animation\n\nWhat Prof. Atom says in scene 1.\nWords written on the board\n- a bullet point\n= 2H₂ + O₂ → 2H₂O\n@ heart        (a drawn icon)\n% volcano      (a real photo)\n\nThe next paragraph is scene 2…" });
  const stage = h("div", { class: "wb-stage" });
  const note = h("p", { class: "muted small" });
  let player = null, script = null;
  // Auto-save: the script you are writing (or the last animation made) is kept on this device.
  const wbBanner = h("div");
  const { draftKeeper } = await import("./autosave.js");
  const keeper = draftKeeper(`wbscript:${ctx.user?.uid || "me"}`, () => scriptBox.value, { banner: wbBanner, localText: "",
    isDifferent: (st) => !!String(st || "").trim() && st !== scriptBox.value,
    onRestore: (st) => { scriptBox.value = st; const d = scriptBox.closest("details"); if (d) d.open = true; } });
  scriptBox.addEventListener("input", () => keeper.changed());
  const show = (s, how) => { script = s; player?.stop(); player = wb.createPlayer(stage, s, { api: ctx.api, subject: ctx.subject }); scriptBox.value = wb.scriptToText(s); keeper.changed(); actions.hidden = false; note.textContent = how || ""; stage.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const actions = h("div", { class: "row", hidden: true },
    teacher ? h("button", { class: "btn secondary", type: "button", onclick: (e) => ctx.busy(e.target, async () => {
      const id = await ctx.api.saveMyLesson({ title: script.title, summary: "Whiteboard animation", topic: "", classIds: [], published: false, blocks: [{ type: "whiteboard", script }] });
      ctx.lessonsChanged?.(); ctx.toast("Saved as a draft lesson. Pick its topic and publish it from the lesson editor.", "good"); ctx.editLesson(id);
    }) }, "Save as a lesson") : null,
    h("button", { class: "btn ghost", type: "button", onclick: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([wb.scriptToText(script)], { type: "text/plain" })); a.download = (script.title || "script").replace(/[^\w\- ]+/g, "") + ".txt"; a.click(); } }, "Download the script"));
  const findLesson = async (t) => {
    const [A, B, C] = await Promise.all([import("./lessons-a.js"), import("./lessons-b.js"), import("./lessons-c.js")]);
    const all = [...A.LESSONS_A, ...B.LESSONS_B, ...C.LESSONS_C], q = t.toLowerCase();
    return all.find(l => l.title.toLowerCase() === q) || all.find(l => q.includes(l.title.toLowerCase()) || l.title.toLowerCase().includes(q)) || all.find(l => (l.words || "").split(" ").some(w => w.length > 3 && q.includes(w)));
  };
  const make = async () => {
    const t = topic.value.trim(); if (!t) throw new Error("Type a topic first.");
    const n = Number(len.value), mode = src.value;
    if (mode === "lesson") { const l = await findLesson(t); if (!l) throw new Error("No chemistry lesson matches that. Try Wikipedia instead."); return show(wb.scriptFromLesson(l), `Made from our lesson “${l.title}”.`); }
    if (mode === "ai" || mode === "best") {
      try {
        const [dm, dg] = await Promise.all([import("./wb-demos.js"), import("./diagrams.js")]);
        const tools = `AVAILABLE DEMOS: ${dm.DEMO_HELP}\nAVAILABLE DIAGRAMS: ${sj.id === "chemistry" || /chem|atom|bond|acid|salt|metal|electroly/i.test(t) ? dg.DIAGRAM_HELP : "(none for this subject)"}`;
        const text = await ctx.api.askTutor({ mode: "whiteboard", topic: t, seconds: n * 13, tools });
        const s = wb.cleanScript(json(text));
        if (s) return show(wb.addDemos(s, t), "Written by Prof. Atom (AI). Check the facts before showing it to a class.");
        throw new Error("bad");
      } catch (e) { if (mode === "ai") throw new Error("Prof. Atom is busy or the answer came out wrong. Choose Wikipedia, which has no limit."); }
    }
    const s = await wb.scriptFromWikipedia(t, { scenes: n });
    show(s, mode === "best" ? "Prof. Atom was busy, so this was made from Wikipedia (free, no limit)." : "Made from Wikipedia (free, no limit). Edit the script below to change any words.");
  };
  box.append(wbBanner, h("div", { class: "page-head" }, h("h1", {}, "Whiteboard animator")),
    h("p", { class: "muted" }, `Type any topic from any subject. The site writes the scenes, draws them by hand with icons, photos and diagrams, and reads them aloud. It's free to make and play as many as you like.`),
    h("div", { class: "card" },
      h("label", {}, "What should it teach?", topic), topicPicker(ctx, v => { topic.value = v; }),
      h("div", { class: "row wrap" }, h("label", {}, "Length", len), h("label", { class: "grow" }, "Write it using", src)),
      h("button", { class: "btn", type: "button", onclick: (e) => ctx.busy(e.target, make) }, "Make the animation"),
      h("details", {}, h("summary", {}, "Write or edit the script yourself"), scriptBox,
        h("p", { class: "muted small" }, "One scene per paragraph. The first line is spoken. Lines under it are written on the board: - bullet, = equation, @ icon (e.g. @ magnet), % real photo (e.g. % mangrove), ! chemistry diagram (e.g. ! atom:11), & demonstration (see the list below), ## heading."),
        demoList(),
        h("button", { class: "btn small", type: "button", onclick: () => { const s = wb.parseTextScript(scriptBox.value); if (s) show(s, "Your own script."); else ctx.toast("Write at least one scene", "bad"); } }, "Play my script"))),
    stage, note, actions,
    h("p", { class: "muted small" }, "Icons: Tabler Icons. Handwriting: Patrick Hand. Photos: Wikimedia Commons (credited under the board). Natural voices are made by the site's AI helper; device voices are built into your phone or computer. To share a video, use Download video (voice and captions)."));
}

function demoList() {
  const box = h("details", { class: "demo-list" }, h("summary", {}, "Built-in demonstrations you can use (accurate, many of them move)"));
  import("./wb-demos.js").then(dm => box.append(h("ul", {}, Object.entries(dm.DEMO_LIST).map(([k, v]) => h("li", {}, h("code", {}, "& " + k), " " + v)))));
  return box;
}

// ------------------------------------------------------------------ free pictures
async function commonsSearch(q, n = 6) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=${n}&gsrsearch=${encodeURIComponent("filetype:bitmap " + q)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800`;
  const d = await fetch(url).then(r => r.json());
  return Object.values(d.query?.pages || {}).map(p => {
    const ii = p.imageinfo?.[0] || {}, m = ii.extmetadata || {};
    const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").trim();
    return { thumb: ii.thumburl, page: ii.descriptionurl, title: p.title.replace(/^File:/, ""), credit: `${strip(m.Artist?.value).slice(0, 60) || "Unknown"} · ${strip(m.LicenseShortName?.value) || "see source"} · Wikimedia Commons` };
  }).filter(x => x.thumb);
}
async function openverseSearch(q, n = 6) {
  const d = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=${n}&license_type=all`).then(r => r.json());
  return (d.results || []).map(r => ({ thumb: r.thumbnail || r.url, page: r.foreign_landing_url, title: r.title, credit: `${(r.creator || "Unknown").slice(0, 60)} · ${String(r.license || "").toUpperCase()} ${r.license_version || ""} · Openverse` }));
}
async function toDataUrl(url) {
  const blob = await fetch(url).then(r => { if (!r.ok) throw new Error("image"); return r.blob(); });
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
}

// ------------------------------------------------------------------ PowerPoint maker
async function slides(box, ctx) {
  const sj = subjectOf(ctx.subject);
  const topic = h("input", { type: "text", placeholder: "e.g. The nitrogen cycle" });
  const count = h("select", {}, [6, 8, 10, 12].map(v => h("option", { value: v, selected: v === 8 }, `${v} slides`)));
  const notes = h("textarea", { rows: 2, placeholder: "Optional: anything to include (e.g. use Jamaican examples, include a past-paper style question)" });
  const out = h("div");
  let deck = null;
  const draw = () => {
    if (!deck) return out.replaceChildren();
    out.replaceChildren(h("div", { class: "card" },
      h("label", {}, "Title", h("input", { type: "text", value: deck.title, oninput: (e) => { deck.title = e.target.value; } })),
      h("label", {}, "Subtitle", h("input", { type: "text", value: deck.subtitle || "", oninput: (e) => { deck.subtitle = e.target.value; } }))),
      h("div", {}, deck.slides.map((s, i) => {
        const pics = h("div", { class: "pic-row" });
        const pickPic = async (q) => {
          pics.replaceChildren(h("span", { class: "muted small" }, "Finding pictures…"));
          let found = [];
          try { found = await commonsSearch(q); } catch (e) {}
          if (found.length < 3) try { found = found.concat(await openverseSearch(q)); } catch (e) {}
          pics.replaceChildren(...(found.length ? found.slice(0, 8).map(f => h("button", { class: "pic" + (s.pic?.thumb === f.thumb ? " on" : ""), type: "button", title: f.credit, onclick: () => { s.pic = s.pic?.thumb === f.thumb ? null : f; pickPic(q); } }, h("img", { src: f.thumb, alt: f.title, loading: "lazy" }))) : [h("span", { class: "muted small" }, "No pictures found — try other words.")]));
        };
        const q = h("input", { type: "text", value: s.image || s.title, class: "grow" });
        return h("div", { class: "card slide-edit" },
          h("div", { class: "row" }, h("strong", {}, `Slide ${i + 2}`), h("span", { class: "grow" }),
            h("button", { class: "btn tiny danger", type: "button", onclick: () => { deck.slides.splice(i, 1); draw(); } }, "Remove")),
          h("label", {}, "Heading", h("input", { type: "text", value: s.title, oninput: (e) => { s.title = e.target.value; } })),
          h("label", {}, "Points (one per line)", h("textarea", { rows: 4, value: (s.bullets || []).join("\n"), oninput: (e) => { s.bullets = e.target.value.split("\n").filter(x => x.trim()); } })),
          h("label", {}, "Teacher's notes", h("textarea", { rows: 2, value: s.notes || "", oninput: (e) => { s.notes = e.target.value; } })),
          h("div", { class: "row" }, h("span", { class: "muted small" }, "Picture:"), q, h("button", { class: "btn tiny secondary", type: "button", onclick: () => pickPic(q.value) }, "Find pictures")),
          pics, s.pic ? h("div", { class: "muted small" }, "Chosen: " + s.pic.credit) : null);
      })),
      h("div", { class: "sticky-actions" }, h("button", { class: "btn", type: "button", onclick: (e) => ctx.busy(e.target, () => download(deck, sj)) }, "Download PowerPoint (.pptx)")));
  };
  box.append(h("div", { class: "page-head" }, h("h1", {}, "PowerPoint maker")),
    h("div", { class: "card" }, h("label", {}, "Topic", topic), topicPicker(ctx, v => { topic.value = v; }),
      h("div", { class: "row" }, h("label", {}, "Length", count)), h("label", {}, "Notes", notes),
      ctx.api.tutorAvailable ? h("button", { class: "btn", type: "button", onclick: (e) => ctx.busy(e.target, async () => {
        if (!topic.value.trim()) throw new Error("Type a topic first.");
        const d = json(await ctx.api.askTutor({ mode: "slides", topic: topic.value.trim(), count: Number(count.value), notes: notes.value }));
        if (!Array.isArray(d.slides) || !d.slides.length) throw new Error("The AI's answer didn't come out right. Try again.");
        deck = { title: String(d.title || topic.value), subtitle: String(d.subtitle || `CSEC ${sj.name}`), slides: d.slides.slice(0, 15).map(s => ({ title: String(s.title || ""), bullets: (s.bullets || []).map(String).slice(0, 6), image: String(s.image || ""), notes: String(s.notes || "") })) };
        draw(); ctx.toast("Draft ready — check it, pick pictures, then download", "good");
      }) }, "Write the slides") : h("p", { class: "muted" }, "AI isn't connected here.")),
    out);
}
async function download(deck, sj) {
  if (!window.PptxGenJS) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = new URL("../vendor/pptxgen.bundle.js", import.meta.url).href; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the PowerPoint maker.")); document.head.append(s); });
  const pptx = new window.PptxGenJS(); pptx.layout = "LAYOUT_WIDE";
  const color = sj.color.replace("#", "");
  const t = pptx.addSlide(); t.background = { color };
  t.addText(deck.title, { x: 0.6, y: 2.2, w: 12, h: 1.4, fontSize: 40, bold: true, color: "FFFFFF", fontFace: "Calibri" });
  t.addText(deck.subtitle || "", { x: 0.6, y: 3.6, w: 12, h: 0.8, fontSize: 22, color: "E6F0F0", fontFace: "Calibri" });
  for (const s of deck.slides) {
    const sl = pptx.addSlide();
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.18, fill: { color } });
    sl.addText(s.title, { x: 0.5, y: 0.35, w: 12.3, h: 0.9, fontSize: 30, bold: true, color: "1F2A44", fontFace: "Calibri" });
    const hasPic = !!s.pic;
    sl.addText((s.bullets || []).map(b => ({ text: b, options: { bullet: true, breakLine: true } })), { x: 0.6, y: 1.4, w: hasPic ? 6.6 : 12, h: 5.2, fontSize: 22, color: "333333", valign: "top", fontFace: "Calibri", paraSpaceAfter: 10 });
    if (hasPic) {
      try { const data = await toDataUrl(s.pic.thumb); sl.addImage({ data, x: 7.5, y: 1.4, w: 5.3, h: 4.4, sizing: { type: "contain", w: 5.3, h: 4.4 } }); sl.addText(s.pic.credit, { x: 7.5, y: 5.9, w: 5.3, h: 0.5, fontSize: 9, color: "777777", italic: true }); }
      catch (e) { /* picture couldn't be fetched; slide still works */ }
    }
    if (s.notes) sl.addNotes(s.notes);
  }
  await pptx.writeFile({ fileName: (deck.title || "slides").replace(/[^\w\- ]+/g, "").slice(0, 60) + ".pptx" });
}

// ------------------------------------------------------------------ flashcards
async function flashcards(box, ctx) {
  const sj = subjectOf(ctx.subject);
  const topic = h("input", { type: "text", placeholder: "e.g. Respiration" });
  const area = h("div");
  const KEY = "mcks-cards-" + (ctx.user?.uid || "x");
  const loadSaved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const saveDeck = (name, cards) => { const all = loadSaved(); all[name] = cards; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} };
  const play = (name, cards) => {
    let queue = cards.map((c, i) => i), i = 0, flipped = false, known = 0;
    const card = h("button", { class: "flashcard", type: "button", onclick: () => { flipped = !flipped; drawCard(); } });
    const info = h("p", { class: "muted small" });
    const drawCard = () => {
      if (!queue.length) { card.replaceChildren(h("div", { class: "fc-side" }, h("strong", {}, "All done!"), h("p", {}, `You knew ${known} of ${cards.length} first time.`))); info.textContent = ""; btns.hidden = true; return; }
      const c = cards[queue[0]];
      card.classList.toggle("back", flipped);
      card.replaceChildren(h("div", { class: "fc-side" }, h("div", { class: "muted small" }, flipped ? "Answer" : "Tap to flip"), h("div", { class: "fc-text" }, flipped ? c.back : c.front)));
      info.textContent = `${queue.length} card${queue.length === 1 ? "" : "s"} left`;
    };
    const btns = h("div", { class: "row" },
      h("button", { class: "btn good", type: "button", onclick: () => { if (!flipped) { flipped = true; return drawCard(); } if (!cards[queue[0]]._again) known++; queue.shift(); flipped = false; drawCard(); } }, "Got it"),
      h("button", { class: "btn secondary", type: "button", onclick: () => { const x = queue.shift(); cards[x]._again = true; queue.push(x); flipped = false; drawCard(); } }, "Again"));
    area.replaceChildren(h("h2", {}, name), card, info, btns);
    drawCard();
  };
  const savedList = () => {
    const all = loadSaved(); const names = Object.keys(all);
    return names.length ? h("div", { class: "card" }, h("h3", {}, "My saved decks (on this device)"), h("div", { class: "row wrap" }, names.map(n => h("button", { class: "btn small ghost", type: "button", onclick: () => play(n, all[n].map(c => ({ ...c }))) }, n)))) : null;
  };
  box.append(h("div", { class: "page-head" }, h("h1", {}, "Flashcards")),
    h("div", { class: "card" }, h("label", {}, "Topic", topic), topicPicker(ctx, v => { topic.value = v; }),
      ctx.api.tutorAvailable ? h("button", { class: "btn", type: "button", onclick: (e) => ctx.busy(e.target, async () => {
        if (!topic.value.trim()) throw new Error("Type a topic first.");
        const d = json(await ctx.api.askTutor({ mode: "flashcards", topic: topic.value.trim(), count: 12 }));
        const cards = (Array.isArray(d) ? d : d.cards || []).map(c => ({ front: String(c.front || "").slice(0, 200), back: String(c.back || "").slice(0, 400) })).filter(c => c.front && c.back);
        if (!cards.length) throw new Error("The AI's answer didn't come out right. Try again.");
        const name = `${sj.name}: ${topic.value.trim()}`.slice(0, 60); saveDeck(name, cards); play(name, cards);
      }) }, "Make flashcards") : h("p", { class: "muted" }, "AI isn't connected here.")),
    savedList() || "", area);
}

// ------------------------------------------------------------------ research
async function research(box, ctx) {
  const teacher = ctx.user.role === "teacher", sj = subjectOf(ctx.subject);
  const q = h("input", { type: "search", placeholder: "Search… e.g. Hurricane formation, Haber process, Malaria" });
  const out = h("div");
  const go = async () => {
    const term = q.value.trim(); if (!term) return;
    out.replaceChildren(h("p", { class: "muted" }, "Searching…"));
    const parts = [];
    try {
      const os = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=4&format=json&origin=*`).then(r => r.json());
      const hits = os.query?.search || [];
      const sums = await Promise.all(hits.slice(0, 3).map(hh => fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hh.title.replace(/ /g, "_"))}`).then(r => r.json()).catch(() => null)));
      parts.push(h("h2", {}, "Wikipedia"), ...sums.filter(Boolean).map(s => h("div", { class: "card wiki" },
        s.thumbnail ? h("img", { src: s.thumbnail.source, alt: "", class: "wiki-img" }) : null,
        h("div", {}, h("h3", {}, s.title), h("p", {}, s.extract || ""),
          h("div", { class: "row" }, h("a", { href: s.content_urls?.desktop?.page, target: "_blank", rel: "noopener" }, "Read on Wikipedia ↗"),
            h("button", { class: "btn tiny secondary", type: "button", onclick: () => ctx.openTeacher({ question: `Explain "${s.title}" for a CSEC ${sj.name} student, and say how it links to the syllabus.`, style: "simple" }) }, "Explain it for CSEC (Prof. Atom)"))))));
    } catch (e) { parts.push(h("p", { class: "muted" }, "Couldn't reach Wikipedia right now.")); }
    try {
      const pics = await commonsSearch(term, 8);
      if (pics.length) parts.push(h("h2", {}, "Free pictures"), h("div", { class: "pic-row" }, pics.map(p => h("a", { class: "pic", href: p.page, target: "_blank", rel: "noopener", title: p.credit }, h("img", { src: p.thumb, alt: p.title, loading: "lazy" })))),
        h("p", { class: "muted small" }, "From Wikimedia Commons — click a picture to see who made it and how you may use it."));
    } catch (e) {}
    if (teacher) try {
      const d = await fetch(`https://api.openalex.org/works?search=${encodeURIComponent(term)}&per-page=5&filter=is_oa:true`).then(r => r.json());
      if (d.results?.length) parts.push(h("h2", {}, "Free research articles"), h("div", { class: "card" }, h("ul", {}, d.results.map(w => h("li", {},
        h("a", { href: w.open_access?.oa_url || w.doi || w.id, target: "_blank", rel: "noopener" }, w.display_name), h("span", { class: "muted small" }, ` · ${w.publication_year || ""}`))))),
        h("p", { class: "muted small" }, "Open-access articles from OpenAlex."));
    } catch (e) {}
    out.replaceChildren(...parts);
  };
  q.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  box.append(h("div", { class: "page-head" }, h("h1", {}, "Research")),
    h("div", { class: "card row" }, q, h("button", { class: "btn", type: "button", onclick: go }, "Search")), out);
}

// ------------------------------------------------------------------ picture maker (AI)
async function pictures(box, ctx) {
  const prompt = h("textarea", { rows: 2, placeholder: "e.g. A simple labelled diagram of a plant cell, clean white background" });
  const out = h("div", { class: "pic-out" });
  box.append(h("div", { class: "page-head" }, h("h1", {}, "Picture maker")),
    h("div", { class: "card" }, h("label", {}, "Describe the picture", prompt),
      h("p", { class: "muted small" }, "AI pictures can get labels and small details wrong — check before using them in a test. A few pictures per day are free."),
      ctx.api.tutorAvailable ? h("button", { class: "btn", type: "button", onclick: (e) => ctx.busy(e.target, async () => {
        if (!prompt.value.trim()) throw new Error("Describe the picture first.");
        const url = await ctx.api.askTutor({ mode: "image", prompt: prompt.value.trim() });
        if (!/^data:image\//.test(url)) throw new Error("No picture came back. Try again.");
        out.prepend(h("figure", { class: "dia" }, h("img", { src: url, alt: prompt.value, class: "lesson-img" }),
          h("figcaption", {}, h("a", { href: url, download: "picture.jpg" }, "Download"), " · AI-generated")));
      }) }, "Make the picture") : h("p", { class: "muted" }, "AI isn't connected here.")),
    out);
}
