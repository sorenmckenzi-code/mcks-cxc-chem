// Learning games. A student picks a topic (or types any concept), then goes through three steps:
// 1. Learn it: the topic's notes and key words explain the idea first.
// 2. Watch how to play: the game plays itself with captions (a robot player), like a short video.
// 3. Ready: the game starts and the student plays. Results come back here with the explanations for anything missed.
// The games themselves are made with the game-studio kit (public/games/*.html, built from games/ in that studio).
// Topic games read a "pack" (questions with explanations and key words) that this page puts on window.__mcksGamePack.
import { h } from "./sims-kit.js";
import { subjectOf, topicsFor, TOPIC_INDEX } from "./subjects.js";

// Games that work for any topic, fed by the topic's pack
const ANY = [
  { id: "gate-glider", title: "Gate Glider", line: "Catch sparks, then fly through the gate with the right answer. Wrong answers are explained.", needs: p => p.items.length >= 2, cover: "games/covers/gate-glider.jpg" },
  { id: "pair-lab", title: "Pair Lab", line: "Match each key word to what it means. Every match explains itself.", needs: p => pairCount(p) >= 3, cover: "games/covers/pair-lab.jpg" },
];
// Games built around one idea, where the science is what you do (facts checked in the game studio)
const SPECIAL = [
  { id: "light-work", title: "Light Work", line: "Turn mirrors and glass so a beam of light wakes every lamp. 24 puzzles built on the real laws of reflection and refraction.", topics: ["PHY09", "PHY10"], cover: "games/covers/light-work.jpg", drive: true },
];
const pairCount = (p) => Math.max(p.terms.length, p.items.filter(it => it.q.length <= 90 && (it.o[it.a] || "").length <= 60).length);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
let session = null; // { poll, onMsg, restore }
const VER = (() => { try { return new URL(import.meta.url).search; } catch (e) { return ""; } })(); // the site version, so phones get new game files
export function stop() {
  if (!session) return;
  clearInterval(session.poll); if (session.onMsg) removeEventListener("message", session.onMsg);
  // close the demo first: a game saves as its page closes, and the robot's progress must not stay behind
  document.querySelectorAll("iframe.game-frame.demo").forEach(f => f.remove());
  session.restore?.(); session = null;
}

// ------------------------------------------------------------------ packs
async function topicPack(subject, topicId) {
  const L = await import("./library.js");
  const d = await L.topicData(subject, topicId); if (!d) return null;
  const items = (d.q || []).map(([q, o, a, why]) => ({ q: String(q || ""), o: (o || []).map(String), a: Number(a), why: String(why || "") }))
    .filter(x => x.q && x.o.length >= 2 && x.o.length <= 4 && Number.isInteger(x.a) && x.a >= 0 && x.a < x.o.length);
  const keyWords = (d.k || []).filter(t => t?.[0] && t?.[1]).map(([w, m]) => [String(w), String(m)]);
  let terms = (d.k || []).filter(t => t?.[0] && t?.[1]).map(([w, m]) => [String(w), String(m).replace(/\.$/, "")]);
  // few key words (most chemistry lessons): pair each note heading with its first sentence instead
  if (terms.length < 4) {
    const fromNotes = (d.n || []).map(([hd, tx]) => { const first = (String(tx).match(/^[^.!?]+[.!?]/) || [String(tx)])[0].trim().replace(/[.!?]$/, "");
      return [String(hd).trim(), first.length > 150 ? first.slice(0, first.lastIndexOf(" ", 147)) + "…" : first]; }).filter(([hd, m]) => hd && hd.length <= 42 && m.length >= 20);
    if (fromNotes.length >= 3) terms = [...terms, ...fromNotes.filter(t => !terms.some(x => x[0] === t[0]))];
  }
  return { id: `${subject}-${topicId}`, title: d.t.title, subject: subjectOf(subject).name, topicId, items, terms,
    learn: { summary: d.s || "", notes: (d.n || []).slice(0, 8), tip: d.tip || "", words: keyWords } };
}
async function aiPack(ctx, concept, subjectName) {
  const [{ parseAiQuestions }] = await Promise.all([import("./cxc-quiz.js")]);
  const ask = (o) => ctx.api.askTutor(o);
  const json = (t) => { const s = String(t || "").replace(/```(json)?/gi, ""); const a = s.indexOf("["), b = s.lastIndexOf("]"); try { return JSON.parse(a >= 0 ? s.slice(a, b + 1) : s); } catch (e) { return []; } };
  const [qText, cards, expl] = await Promise.all([
    ask({ mode: "genquiz", subject: subjectName, topic: concept, count: 8, notes: "Each question needs a short, clear explanation of why the answer is right." }),
    ask({ mode: "flashcards", topic: `${concept} (CSEC ${subjectName})`, count: 8 }).catch(() => "[]"),
    ask({ mode: "teach", style: "simple", question: `Explain "${concept}" (CSEC ${subjectName}) simply, in about 150 words, with one everyday example.`, context: "", tools: "", history: [] }).catch(() => ""),
  ]);
  const items = parseAiQuestions(qText).filter(x => x.options.length <= 4).map(x => ({ q: x.text, o: x.options, a: x.answer, why: x.why }));
  const c = json(cards); const terms = (Array.isArray(c) ? c : c.cards || []).map(x => [String(x.front || "").slice(0, 40), String(x.back || "").slice(0, 140)]).filter(t => t[0] && t[1] && t[0].split(" ").length <= 5);
  if (items.length < 2 && terms.length < 3) throw new Error("The AI's answer didn't come out right. Try again, or pick a topic from the list.");
  const text = String(expl || "").replace(/\[\[[^\]]+\]\]/g, "").trim();
  return { id: "ai-" + slug(concept), title: concept.slice(0, 60), subject: subjectName, items, terms, ai: true,
    learn: { summary: "", notes: text ? text.split(/\n{2,}/).slice(0, 5).map((t, i) => [i ? "" : concept, t.replace(/\*\*/g, "")]) : [], tip: "" } };
}

// ------------------------------------------------------------------ page
export async function render(root, ctx, opts = {}) {
  stop();
  const subject = ctx.subject || ctx.user?.subject || "chemistry", sj = subjectOf(subject), topics = topicsFor(subject);
  const hash = (() => { try { return localStorage.getItem("mcks-games-topic:" + subject); } catch (e) { return null; } })();
  let topicId = opts.topic && topics.some(t => t.id === opts.topic) ? opts.topic : (hash && topics.some(t => t.id === hash) ? hash : topics[0]?.id);
  const list = h("div", { class: "game-grid" });
  const sel = h("select", { "aria-label": "Topic", onchange: (e) => { topicId = e.target.value; try { localStorage.setItem("mcks-games-topic:" + subject, topicId); } catch (x) {} showList(); } });
  let unit = null, group = null;
  for (const t of topics) { if (t.unit !== unit) { unit = t.unit; group = h("optgroup", { label: unit || sj.name }); sel.append(group); } group.append(h("option", { value: t.id, selected: t.id === topicId }, t.title)); }
  const conceptIn = h("input", { type: "text", placeholder: "e.g. Photosynthesis, Simple interest, The water cycle", maxlength: 80 });
  const aiBox = ctx.api.tutorAvailable ? h("form", { class: "game-ai", onsubmit: (e) => { e.preventDefault(); const v = conceptIn.value.trim(); if (!v) { ctx.toast("Type a concept first", "bad"); conceptIn.focus(); return; }
      ctx.busy(e.submitter || e.target.querySelector("button"), async () => { const p = await aiPack(ctx, v, sj.name); showGames(p); }); } },
    h("label", {}, "Or type any concept", conceptIn), h("button", { class: "btn secondary", type: "submit" }, "Make games for it")) : null;

  async function showList() {
    stop();
    list.replaceChildren(h("p", { class: "muted" }, "Getting the games ready…"));
    const p = await topicPack(subject, topicId).catch(() => null);
    if (!p) { list.replaceChildren(h("p", { class: "empty" }, "This topic has no game material yet. Try another topic, or type a concept.")); return; }
    showGames(p, true);
  }
  function showGames(p, inList) {
    const special = SPECIAL.filter(g => p.topicId && g.topics.includes(p.topicId));
    const ok = [...special, ...ANY.filter(g => g.needs(p))];
    const cards = ok.map(g => h("article", { class: "game-card" },
      h("button", { class: "game-cover", type: "button", "aria-label": "Play " + g.title, onclick: () => open(g, p) }, h("img", { src: g.cover, alt: "", width: 640, height: 360, loading: "lazy" })),
      h("div", { class: "game-info" }, h("h3", {}, g.title), h("p", {}, g.line),
        h("button", { class: "btn", type: "button", onclick: () => open(g, p) }, "Learn it, then play"))));
    const body = [h("h2", { class: "game-topic" }, p.title, p.ai ? h("span", { class: "chip grey" }, "Made by AI: check it") : ""), ...(cards.length ? cards : [h("p", { class: "empty" }, "This topic needs more questions before a game can use it.")])];
    if (inList) list.replaceChildren(...body);
    else { root.replaceChildren(head(), h("div", { class: "game-grid" }, ...body)); }
  }
  function head() {
    return h("div", {},
      h("div", { class: "page-head" }, h("div", {}, h("h1", {}, "Learning games"),
        h("p", { class: "lead" }, "Pick a topic. Each game explains the idea first, shows you how to play, then you play."))),
      h("section", { class: "card game-pick" }, h("label", {}, `${sj.name} topic`, sel), aiBox || ""));
  }

  // ---------------- one game: learn it → watch how to play → ready → play
  function open(g, p) {
    stop();
    window.__mcksGamePack = p; try { sessionStorage.setItem("mcks-game-pack", JSON.stringify(p)); } catch (e) {}
    const steps = ["Learn it", "Watch how to play", "Play"];
    const bar = h("ol", { class: "game-steps" });
    const stage = h("div", { class: "game-stage" });
    const setStep = (i) => { if (i) setTimeout(() => bar.scrollIntoView?.({ block: "start", behavior: "smooth" }), 50); bar.replaceChildren(...steps.map((s, j) => h("li", { class: j === i ? "on" : j < i ? "done" : "" }, h("b", {}, String(j + 1)), s))); };
    root.replaceChildren(
      h("div", { class: "page-head" }, h("div", {}, h("button", { class: "linkish", type: "button", onclick: () => { stop(); root.replaceChildren(head(), list); showList(); } }, "← All games"),
        h("h1", {}, g.title), h("p", { class: "muted" }, p.title))),
      bar, stage);
    const learn = () => {
      setStep(0); stop();
      const L = p.learn || {};
      stage.replaceChildren(h("section", { class: "card game-learn" },
        h("h2", {}, "First, the idea"),
        L.summary ? h("p", { class: "lead" }, L.summary) : null,
        (L.notes || []).map(([hd, tx]) => h("div", { class: "game-note" }, hd ? h("h3", {}, hd) : null, h("p", {}, tx))),
        (L.words || p.terms).length ? h("div", { class: "game-note" }, h("h3", {}, "Key words"), h("dl", { class: "game-terms" }, (L.words || p.terms).slice(0, 10).map(([w, m]) => [h("dt", {}, w), h("dd", {}, m)]))) : null,
        L.tip ? h("p", { class: "game-tip" }, h("strong", {}, "Exam tip: "), L.tip) : null,
        !(L.notes || []).length && !L.summary ? h("p", { class: "muted" }, "Every question in the game comes with its explanation, so you learn as you play.") : null,
        p.ai ? h("p", { class: "muted small" }, "This explanation and the questions were written by AI. Check anything that looks wrong with your teacher.") : null,
        h("div", { class: "row" },
          h("button", { class: "btn big", type: "button", onclick: watch }, "Show me how to play"),
          p.topicId && ctx.openLesson ? h("button", { class: "btn secondary", type: "button", onclick: () => { stop(); ctx.openLesson(p.topicId); } }, "Open the full lesson") : null)));
      window.scrollTo?.(0, 0);
    };
    const frame = (mode) => h("iframe", { class: "game-frame" + (mode === "demo" ? " demo" : ""), title: g.title + (mode === "demo" ? " (how to play, the computer is playing)" : ""), src: `games/${g.id}.html${VER}#${mode}`, allow: "fullscreen; autoplay", allowfullscreen: true });
    const watch = () => {
      setStep(1); stop();
      const backup = g.drive ? keepSaves(g.id) : null; // a robot playing must not change the player's own stars
      session = { restore: backup };
      const f = frame("demo"), howList = h("ol", { class: "game-how" }, h("li", {}, "Loading…"));
      f.addEventListener("load", () => {
        const w = f.contentWindow;
        waitFor(() => w.game, 8000).then((gm) => {
          if (!gm) return;
          howList.replaceChildren(...(gm.cfg.how || []).map(t => { const li = h("li"); li.innerHTML = t; return li; }));
          if (g.drive) { w.kitSkip = 1; w.kitNoAsk = 1; gm.K.start(0); gm.K.speed = .7; gm.robot = { s: .85, seed: 4 };
            const loop = setInterval(() => { if (!f.isConnected) return clearInterval(loop); if (gm.mode === "end" || gm.mode === "menu") { gm.K.start(0); gm.robot = { s: .85, seed: 4 }; } }, 2500); }
        });
      });
      const ready = h("button", { class: "btn big game-ready", type: "button", onclick: () => play() }, "Ready");
      stage.replaceChildren(h("div", { class: "game-watch" },
        h("div", { class: "game-video" }, h("span", { class: "game-demo-tag" }, "How to play: the computer is playing"), f),
        h("aside", { class: "card" }, h("h2", {}, "How to play"), howList,
          h("p", { class: "muted small" }, "Watch as long as you like. Press Ready when you're set."),
          ready, h("button", { class: "btn ghost small", type: "button", onclick: () => { f.src = f.src; } }, "Watch again"),
          h("button", { class: "linkish small", type: "button", onclick: learn }, "Back to the idea"))));
      setTimeout(() => ready.focus({ preventScroll: true }), 300);
    };
    const play = () => {
      setStep(2); stop();
      const f = frame("play"), result = h("div", { class: "game-result" });
      let ended = false, details = null;
      const finish = () => {
        if (ended) return; ended = true;
        if (ctx.user?.role === "student") import("./progress.js").then(P => P.markActive(ctx.api, ctx.user)).catch(() => {});
        const d = details || {}, missed = (d.missed || []).filter(m => m && m.q);
        result.replaceChildren(h("section", { class: "card" },
          h("h2", {}, d.game === "pair-lab" ? `All pairs matched, ${d.mistakes || 0} wrong ${d.mistakes === 1 ? "try" : "tries"}` : d.total ? `You got ${d.right} of ${d.total}` : "Round finished"),
          missed.length ? [h("p", {}, "Look at these again:"), h("ul", { class: "game-missed" }, missed.map(m => h("li", {}, h("strong", {}, m.q), h("div", {}, "Answer: ", h("b", {}, m.answer)), m.why ? h("div", { class: "muted" }, m.why) : null)))]
            : h("p", {}, d.total ? "Nothing to go over. Try the next round, or another game." : "Play another round, or try another game."),
          h("div", { class: "row" },
            h("button", { class: "btn", type: "button", onclick: () => { ended = false; details = null; result.replaceChildren(); try { f.contentWindow.game?.K.menu(); } catch (e) {} } }, "Play more"),
            h("button", { class: "btn secondary", type: "button", onclick: learn }, "Read the idea again"),
            h("button", { class: "btn ghost", type: "button", onclick: () => { stop(); root.replaceChildren(head(), list); showList(); } }, "Other games"))));
        result.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      };
      const onMsg = (e) => {
        if (e.origin !== location.origin || e.data?.type !== "mcks-game" || e.source !== f.contentWindow) return;
        if (e.data.event === "end") { details = e.data; ended = false; finish(); }
        if (e.data.event === "started") { ended = false; result.replaceChildren(); }
      };
      addEventListener("message", onMsg);
      // games that don't send messages (Light Work): watch for their end screen
      const poll = setInterval(() => { try { const gm = f.contentWindow?.game; if (!gm) return; if (gm.mode === "end") { if (!ended && !details) finish(); } else if (gm.mode === "play" && ended && !details) { ended = false; result.replaceChildren(); } } catch (e) {} }, 700);
      session = { poll, onMsg };
      f.addEventListener("load", () => {
        if (!g.drive) return; const w = f.contentWindow;
        waitFor(() => w.game, 8000).then(gm => { if (!gm) return; w.kitSkip = 1; if (gm.spot) gm.K.carry(); else gm.K.act("go"); });
      });
      stage.replaceChildren(h("div", { class: "game-play" }, f,
        h("div", { class: "row game-tools" },
          h("button", { class: "btn secondary small", type: "button", onclick: () => (f.requestFullscreen?.() || f.webkitRequestFullscreen?.())?.catch?.(() => {}) }, "Full screen"),
          h("button", { class: "btn ghost small", type: "button", onclick: watch }, "How to play"),
          h("button", { class: "btn ghost small", type: "button", onclick: learn }, "The idea"))), result);
      setTimeout(() => f.focus(), 400);
    };
    learn();
  }

  root.replaceChildren(head(), list);
  if (opts.pack) { showGames(opts.pack); return; }
  await showList();
}

function waitFor(fn, ms) {
  return new Promise(res => { const t0 = Date.now(); const tick = () => { let v; try { v = fn(); } catch (e) {} if (v) return res(v); if (Date.now() - t0 > ms) return res(null); setTimeout(tick, 120); }; tick(); });
}
// Copies a kit game's saves, and returns a function that puts them back (used around the robot demo)
function keepSaves(slug) {
  const pre = "gs-" + slug + "-", copy = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) copy[k] = localStorage.getItem(k); } } catch (e) { return null; }
  return () => { try { const now = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) now.push(k); } now.forEach(k => localStorage.removeItem(k)); for (const [k, v] of Object.entries(copy)) localStorage.setItem(k, v); } catch (e) {} };
}
