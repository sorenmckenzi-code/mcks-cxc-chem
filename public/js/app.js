import { SITE, firebaseConfig } from "./config.js";
import { markSubmission, markQuestion, formatAnswer, formatCorrect, pct, shuffled, isAnswered, LETTERS } from "./marking.js";
import { SAMPLE_QUIZ } from "./sample-quiz.js";
import { Avatar, localTutor } from "./avatar.js";
import * as motion from "./motion.js";
import { draftKeeper, readDraft, clearDraft } from "./autosave.js";
import { SUBJECTS, SUBJECT, subjectOf, subjectImage, topicsFor, TOPIC_INDEX } from "./subjects.js";
import { applySettings, openSettings } from "./settings.js";
applySettings();

let api;
const root = document.getElementById("app");
const printArea = document.getElementById("print-area");
let user = null;
let cleanup = null; // called when leaving a screen (removes test listeners, timers)

// ------------------------------------------------------------------ helpers
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else if (k === "checked") el.checked = !!v;
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const TYPE_LABEL = { classwork: "Classwork", homework: "Homework", test: "Test", paper: "Paper test" };
const fmtDate = (ms) => (ms ? new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
const fmtDateTime = (ms) => (ms ? new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");
const usernameOf = (code, no) => `${code}-${String(no).padStart(2, "0")}`;
const loginUrl = () => location.origin + location.pathname;
const newId = () => "q" + Math.random().toString(36).slice(2, 9);
// ---- subjects: a teacher can teach several; each class, lesson, paper and assignment belongs to one subject
const mySubjects = () => (user?.role === "teacher" ? (user.subjects?.length ? user.subjects : ["chemistry"]) : [user?.subject || "chemistry"]).filter(id => SUBJECT[id]);
function curSubject() {
  if (!user) return "chemistry";
  if (user.role !== "teacher") return SUBJECT[user.subject] ? user.subject : "chemistry";
  let s = null; try { s = localStorage.getItem("mcks-subject-" + user.uid); } catch (e) {}
  return mySubjects().includes(s) ? s : mySubjects()[0];
}
function setSubject(id) { try { localStorage.setItem("mcks-subject-" + user.uid, id); } catch (e) {} learnMod?.lessonsChanged(); showClasses(); }
const subj = () => subjectOf(curSubject());
// A small "make a class" box used wherever a teacher has no class yet
function quickClass(after, message) {
  const name = h("input", { type: "text", placeholder: `e.g. Grade 10 ${subj().name}` });
  const go = (btn) => busy(btn, async () => {
    if (!name.value.trim()) throw new Error("Type a class name first.");
    await api.createClass(name.value.trim());
    toast("Class created. Add your students on the Classes & students tab.", "good");
    await after();
  });
  name.addEventListener("keydown", (e) => { if (e.key === "Enter") go(e.target.nextSibling); });
  return h("div", { class: "card quick-class" }, h("p", {}, message),
    h("div", { class: "row" }, name, h("button", { class: "btn", type: "button", onclick: (e) => go(e.currentTarget) }, "Create class")));
}
// A picture attached to a question (e.g. a diagram cropped from a past paper)
function qImage(q) {
  if (!q.imageId) return null;
  const img = h("img", { class: "q-img", alt: "Diagram for this question" });
  api.getImage(q.imageId).then(u => { if (u) img.src = u; else img.remove(); }).catch(() => img.remove());
  return img;
}

function toast(msg, kind = "") {
  const t = h("div", { class: "toast " + kind }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add("show"), 10);
  setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 3200);
}
async function busy(btn, fn) {
  const old = btn?.textContent;
  if (btn) { btn.disabled = true; btn.textContent = "Please wait…"; }
  try { return await fn(); }
  catch (e) { console.error(e); toast(e.message || String(e), "bad"); }
  finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
}
function downloadCsv(name, rows) {
  const csv = rows.map(r => r.map(c => {
    const s = String(c ?? "");
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(",")).join("\n");
  const a = h("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: name });
  document.body.append(a); a.click(); a.remove();
}
function doPrint(nodes) {
  printArea.replaceChildren(...nodes);
  document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); printArea.replaceChildren(); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  setTimeout(() => window.print(), 100);
}
function leaveEvents(sub) {
  return (sub?.events || []).filter(e => e.type !== "start").length;
}

// ------------------------------------------------------------------ shell
function logoMark() {
  const span = h("span", { class: "logo", "aria-hidden": "true" });
  span.innerHTML = '<svg viewBox="0 0 40 40" width="34" height="34"><rect width="40" height="40" rx="8" fill="#14213d"/><path d="M20 8l10.4 6v12L20 32 9.6 26V14z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="20" r="4.2" fill="none" stroke="#f2b705" stroke-width="2"/></svg>';
  return span;
}
function shell(...content) {
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  window.onbeforeunload = null;
  const header = h("header", { class: "topbar" },
    h("div", { class: "brand" },
      logoMark(),
      h("div", {}, h("div", { class: "brand-title" }, SITE.title), h("div", { class: "brand-sub" }, SITE.school))),
    !user ? h("div", { class: "who" }, h("button", { class: "btn small ghost", onclick: () => openSettings({ toast }) }, "Settings"), h("button", { class: "btn small ghost", onclick: () => showHelp() }, "Help")) : null,
    user ? h("div", { class: "who" },
      user.role === "teacher" ? h("select", { class: "subject-switch", "aria-label": "Subject", onchange: (e) => {
        if (e.target.value === "+") return showProfile();
        setSubject(e.target.value);
      } }, mySubjects().map(id => h("option", { value: id, selected: id === curSubject() }, SUBJECT[id].name)), h("option", { value: "+" }, "+ Add / change subjects…"))
        : (user.role === "student" ? h("span", { class: "chip subj-chip", style: `background:${subj().color}` }, subj().name) : null),
      h("span", { class: "who-name" }, user.name + (user.role === "teacher" ? " · Teacher" : "")),
      h("button", { class: "btn small ghost", onclick: () => openSettings({ toast }) }, "Settings"),
      h("button", { class: "btn small ghost", onclick: () => showHelp() }, "Help"),
      h("button", { class: "btn small ghost", onclick: () => api.signOut() }, "Sign out")) : null);
  document.documentElement.style.setProperty("--subject", user ? subj().color : "#0d5c63");
  const banner = api.mode === "demo"
    ? h("div", { class: "demo-banner" },
        h("span", {}, "DEMO MODE — data is saved in this browser only. Follow README.md to go live."),
        h("button", { class: "btn tiny ghost", onclick: async () => { if (confirm("Reset all demo data?")) { await api.resetDemo(); toast("Demo data reset"); } } }, "Reset demo"))
    : null;
  const acting = user?.actingAs ? h("div", { class: "acting-banner" }, h("span", {}, "You're in ", h("strong", {}, user.name || "this teacher"), "'s space (owner view). Anything you change is saved to their space."),
    h("button", { class: "btn small", onclick: () => stopActing() }, "Back to my space")) : null;
  root.replaceChildren(banner || "", acting || "", header, h("main", { class: "container" }, ...content));
  motion.toTop();
}
// Flow desk photos shown as a calm band under the menu on the main browsing pages (hidden in low-data mode)
const DESK = { lessons: "lessons", lab: "lab", calendar: "calendar", progress: "progress", library: "library", tools: "tools", live: "live", games: "live" };
function deskBand(name) {
  return h("div", { class: "desk-band", "aria-hidden": "true" }, h("img", { src: `img/desk-${name}.jpg`, alt: "", width: 1124, height: 420, decoding: "async" }));
}
function tabs(active, art) {
  const nav = navFor(active);
  if (!art || !DESK[art]) return nav;
  const f = document.createDocumentFragment(); f.append(nav, deskBand(DESK[art])); return f;
}
function navFor(active) {
  const t = (id, label, go) => h("button", { class: "tab" + (active === id ? " active" : ""), onclick: go }, label);
  if (user?.role !== "teacher") return h("nav", { class: "tabs" },
    t("home", "My work", showStudentHome),
    t("progress", "My progress", () => showProgress()),
    t("lessons", "Lessons", () => showLessons()),
    t("teacher", "Ask " + SITE.tutorName, () => showTeacher()),
    t("tools", "Study tools", () => showTools()),
    t("calendar", "Calendar", () => showCalendar()),
    t("docs", "Handouts", () => showDocs()),
    t("games", "Games", () => showGames()),
    t("live", "Live quiz", () => showLive()),
    t("lab", "Virtual lab", () => showLab()));
  return h("nav", { class: "tabs" },
    t("classes", "Classes & students", showClasses),
    t("assignments", "Work & tests", showAssignments),
    t("gradebook", "Gradebook", () => showGradebook()),
    t("lessons", "Lessons", () => showLessons()),
    t("library", "Ready-made", () => showLibrary()),
    t("calendar", "Calendar", () => showCalendar()),
    t("docs", "Documents", () => showDocs()),
    t("papers", "Past papers", () => showPapers()),
    t("teacher", "Ask " + SITE.tutorName, () => showTeacher()),
    t("tools", "Teacher tools", () => showTools()),
    t("lab", "Virtual lab", () => showLab()),
    user.admin ? t("admin", "Admin", () => showAdmin()) : null);
}

// ------------------------------------------------------------------ lessons, virtual teacher, lab
const learnCtx = () => ({ api, user, toast, subject: curSubject(), openPapers: () => showPapers(), openTool: (t) => showTools(t), openLesson: (id, at) => showLesson(id, at), openList: () => showLessons(), openTeacher: (o) => showTeacher(o), openLab: (id) => showLab(id), openGames: (o) => showGames(o),
  openCustom: (id) => showCustom(id), editLesson: (id, topic) => showLessonEditor(id, topic), lessonsChanged: () => learnMod?.lessonsChanged() });
let learnMod = null;
async function learn(tab, art) {
  const box = h("div", {}, h("p", { class: "muted" }, "Loading…")); shell(tabs(tab, art), box);
  try { learnMod = learnMod || await import("./learn.js"); }
  catch (e) { box.replaceChildren(h("div", { class: "card" }, h("p", {}, "Couldn't load this page — check your internet connection."), h("button", { class: "btn", onclick: () => location.reload() }, "Try again"))); throw e; }
  box.replaceChildren(); return box;
}
async function showLessons() { const box = await learn("lessons", "lessons"); learnMod.renderLessonList(box, learnCtx()); }
async function showLesson(id, at) { const box = await learn("lessons"); learnMod.renderLesson(box, id, learnCtx()); if (at) setTimeout(() => document.getElementById(at)?.scrollIntoView(), 50); }
async function showTeacher(opts = {}) { const box = await learn("teacher"); learnMod.renderTeacher(box, learnCtx(), opts); }
async function showCustom(id) { const box = await learn("lessons"); await learnMod.renderCustom(box, id, learnCtx()); }
async function showLessonEditor(id, topic) { const box = await learn("lessons"); await learnMod.renderLessonEditor(box, id, { ...learnCtx(), presetTopic: topic || "" }); }
async function showLab(id) { const box = await learn("lab", id ? null : "lab"); cleanup = learnMod.renderLab(box, id, learnCtx()); }
// Each extra feature lives in its own file and is only downloaded when opened.
async function feature(tab, file, art) {
  shell(tabs(tab, art), h("p", { class: "muted" }, "Loading…"));
  try { const mod = await import(file); const box = h("div"); shell(tabs(tab, art), box); return { mod, box }; }
  catch (e) { console.error(e); shell(tabs(tab), h("div", { class: "card" }, h("p", {}, "Couldn't load this page. Check your internet connection."), h("button", { class: "btn", onclick: () => location.reload() }, "Try again"))); return {}; }
}
const featureCtx = () => ({ ...learnCtx(), toast, busy, curSubject, subj, newId, showEditorWith: (preset) => showEditor(null, preset), openPaper: (id) => showPapers(id), openTeacherSpace: (uid) => actAs(uid),
  openDocs: () => showDocs(), openDoc: (id) => showDocs({ docId: id }), openDocPlan: () => showDocs({ newPlan: true }),
  openLive: () => showLive(), openGames: (o) => showGames(o), openSba: () => showSba(), openLibrary: () => showLibrary(),
  openCalendar: () => showCalendar(), openAttendance: (cid) => showAttendance(cid), openParents: () => showParents(), openShared: () => showShared(), openBackup: () => showBackup() });
async function showPapers(id) { const { mod, box } = await feature("papers", "./papers.js"); if (mod) await mod.render(box, { ...featureCtx(), paperId: id }); }
async function actAs(uid) {
  try { user = await api.actAs(uid); } catch (e) { return toast(e.message, "bad"); }
  learnMod?.lessonsChanged(); toast(`Opened ${user.name}'s space`); showClasses();
}
function stopActing() { user = api.stopActing(); learnMod?.lessonsChanged(); showAdmin(); }
async function showDocs(extra = {}) { const { mod, box } = await feature("docs", "./docs.js"); if (mod) await mod.render(box, { ...featureCtx(), ...extra }); }
async function showSba() { const { mod, box } = await feature("tools", "./sba.js"); if (mod) await mod.render(box, featureCtx()); }
async function showGames(o = {}) { const { mod, box } = await feature(user?.role === "teacher" ? "tools" : "games", "./games.js", user?.role === "teacher" ? null : "games"); if (mod) { await mod.render(box, featureCtx(), o); cleanup = () => mod.stop?.(); } }
async function showLive() { const { mod, box } = await feature(user?.role === "teacher" ? "tools" : "live", "./livequiz.js", user?.role === "teacher" ? null : "live"); if (mod) { await mod.render(box, featureCtx()); cleanup = () => mod.stop?.(); } }
async function showCalendar() { const { mod, box } = await feature("calendar", "./calendar.js", "calendar"); if (mod) await mod.render(box, featureCtx()); }
async function showAttendance(classId) { const { mod, box } = await feature("tools", "./attendance.js"); if (mod) await mod.render(box, { ...featureCtx(), classId }); }
async function showParents() { const { mod, box } = await feature("tools", "./parents.js"); if (mod) await mod.render(box, featureCtx()); }
async function showShared() { const { mod, box } = await feature("library", "./shared.js"); if (mod) await mod.render(box, featureCtx()); }
async function showBackup() { const { mod, box } = await feature("tools", "./backup.js"); if (mod) await mod.render(box, featureCtx()); }
async function showProgress() { const { mod, box } = await feature("progress", "./progress.js", "progress"); if (mod) { await mod.render(box, featureCtx()); cleanup = () => mod.stop?.(); } }
async function showLibrary() { const { mod, box } = await feature("library", "./library.js", "library"); if (mod) await mod.render(box, featureCtx()); }
async function showTools(tool) { const { mod, box } = await feature("tools", "./tools.js", tool ? null : "tools"); if (mod) await mod.render(box, { ...featureCtx(), tool }); }
async function showHelp() {
  const mod = await import("./help.js");
  const box = h("div");
  shell(user ? tabs("") : "", box);
  mod.render(box, { user, back: user ? null : () => showLogin(), openPrivacy: () => showPrivacy() });
}
async function showPrivacy() { const mod = await import("./privacy.js"); const box = h("div"); shell(user ? tabs("") : "", box); mod.render(box, { back: () => (!user ? showLogin() : user.role === "teacher" ? showClasses() : showStudentHome()) }); }
async function showAdmin() { const { mod, box } = await feature("admin", "./admin.js"); if (mod) await mod.render(box, featureCtx()); }
function showProfile() {
  const chosen = new Set(mySubjects());
  const name = h("input", { type: "text", value: user.name });
  shell(tabs(""), h("div", { class: "page-head" }, h("h1", {}, "My subjects")),
    h("div", { class: "card" },
      h("label", {}, "Your name (students see this)", name),
      h("p", {}, "Which subjects do you teach? Each subject has its own classes, lessons, papers and work, and you switch between them at the top of the page."),
      h("div", { class: "subject-pick" }, SUBJECTS.map(sj => h("label", { class: "check" },
        h("input", { type: "checkbox", checked: chosen.has(sj.id), onchange: (e) => { e.target.checked ? chosen.add(sj.id) : chosen.delete(sj.id); } }), sj.name))),
      h("div", { class: "row" }, h("button", { class: "btn", onclick: (e) => busy(e.target, async () => {
        if (!chosen.size) throw new Error("Pick at least one subject.");
        const subjects = SUBJECTS.map(x => x.id).filter(x => chosen.has(x));
        await api.updateMyProfile({ subjects, name: name.value.trim() || user.name });
        user.subjects = subjects; user.name = name.value.trim() || user.name;
        toast("Saved", "good"); setSubject(curSubject());
      }) }, "Save"), h("button", { class: "btn ghost", onclick: showClasses }, "Cancel"))));
}

// ------------------------------------------------------------------ login
function showLogin() {
  const err = h("p", { class: "error" });
  const tEmail = h("input", { type: "email", placeholder: "Email", autocomplete: "username" });
  const tPw = h("input", { type: "password", placeholder: "Password", autocomplete: "current-password" });
  const tName = h("input", { type: "text", placeholder: "Your name (e.g. Ms. Brown)" });
  const picked = new Set();
  const subjBox = h("div", { class: "subject-pick" }, SUBJECTS.map(sj => h("label", { class: "check" },
    h("input", { type: "checkbox", onchange: (e) => { e.target.checked ? picked.add(sj.id) : picked.delete(sj.id); } }), sj.name)));
  const nameRow = h("div", { class: "hidden" }, h("label", {}, "Name", tName), h("div", { class: "field-label" }, "Subjects you teach"), subjBox,
    h("p", { class: "muted small" }, "New teacher accounts are checked and approved by the site owner before you can add classes. The site owner can also open your space to help you or fix things."));
  let signUp = false;
  const tBtn = h("button", { class: "btn", type: "submit" }, "Sign in");
  const toggle = h("button", { class: "linkish", type: "button", onclick: () => {
    signUp = !signUp; nameRow.classList.toggle("hidden", !signUp);
    tBtn.textContent = signUp ? "Create teacher account" : "Sign in";
    toggle.textContent = signUp ? "I already have an account" : "New teacher? Create an account";
  } }, "New teacher? Create an account");

  const sUser = h("input", { type: "text", placeholder: "e.g. K7Q2AB-03", autocomplete: "username", autocapitalize: "characters" });
  const sPin = h("input", { type: "password", inputmode: "numeric", placeholder: "6-digit pass key", autocomplete: "current-password" });
  const sBtn = h("button", { class: "btn", type: "submit" }, "Start learning");

  const gLogo = h("span", { class: "g-logo", "aria-hidden": "true" });
  gLogo.innerHTML = '<svg viewBox="0 0 48 48" width="18" height="18"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const gText = h("span", {}, "Continue with Google");
  const gBtn = h("button", { class: "btn google-btn", type: "button", onclick: () => {
    err.textContent = "";
    if (signUp && !picked.size) { err.textContent = "Tick at least one subject you teach, then press Continue with Google."; return; }
    gBtn.disabled = true; gText.textContent = "Opening Google…";
    api.teacherGoogle(SUBJECTS.map(x => x.id).filter(x => picked.has(x)))
      .catch(e => { console.error(e); toast(e.message || String(e), "bad"); })
      .finally(() => { gBtn.disabled = false; gText.textContent = "Continue with Google"; });
  } }, gLogo, gText);
  const teacherForm = h("form", { class: "card login-card", onsubmit: (e) => {
    e.preventDefault(); err.textContent = "";
    busy(tBtn, async () => {
      if (signUp) {
        if (!tName.value.trim()) throw new Error("Please enter your name.");
        if (!picked.size) throw new Error("Tick at least one subject you teach.");
        await api.teacherSignUp(tName.value, tEmail.value, tPw.value, SUBJECTS.map(x => x.id).filter(x => picked.has(x)));
      } else await api.teacherSignIn(tEmail.value, tPw.value);
    });
  } }, h("h2", {}, "Teacher sign in"),
    gBtn, h("div", { class: "or-line" }, h("span", {}, "or use your email")), nameRow,
    h("label", {}, "Email", tEmail), h("label", {}, "Password", tPw), tBtn, toggle,
    h("button", { class: "linkish small", type: "button", onclick: async (e) => {
      const em = tEmail.value.trim(); if (!em) { toast("Type your email first, then click Forgot password", "bad"); tEmail.focus(); return; }
      busy(e.target, async () => { await api.resetPassword(em); toast("If that email has a teacher account, a reset link is on its way. Check your inbox and spam folder.", "good"); });
    } }, "Forgot password?"));

  const studentForm = h("form", { class: "card login-card", onsubmit: (e) => {
    e.preventDefault();
    busy(sBtn, async () => {
      const u = sUser.value.trim().toUpperCase();
      const i = u.lastIndexOf("-");
      if (i < 1) throw new Error("Username looks like CLASSCODE-NUMBER, e.g. K7Q2AB-03");
      const no = parseInt(u.slice(i + 1), 10);
      if (!no) throw new Error("Username looks like CLASSCODE-NUMBER, e.g. K7Q2AB-03");
      await api.studentSignIn(u.slice(0, i), no, sPin.value);
    });
  } }, h("h2", {}, "Student sign in"),
    h("label", {}, "Username", sUser), h("label", {}, "Pass key", sPin), sBtn,
    h("p", { class: "muted small" }, "Your teacher gives you your username and pass key."));

  const demo = api.mode === "demo" ? h("div", { class: "card demo-card" },
    h("h3", {}, "Try it out"),
    h("p", { class: "muted" }, "Jump straight in with sample data. Student logins in the demo: DEMO10-01 / 111111, DEMO10-02 / 222222, DEMO10-03 / 333333."),
    h("div", { class: "row" },
      h("button", { class: "btn", onclick: () => api.demoLogin("teacher") }, "Enter as the teacher"),
      h("button", { class: "btn secondary", onclick: () => api.demoLogin("student") }, "Enter as a student"))) : null;

  const hero = h("section", { class: "hero" },
    h("div", { class: "hero-copy" },
      h("h1", { class: "hero-title" }, "Your CSEC classes, in one place."),
      h("p", { class: "hero-lead" }, `Lessons, homework, tests and past papers for twelve CSEC subjects: the sciences, Mathematics, English A, Information Technology, Geography and Principles of Business. If you get something wrong, ${SITE.tutorName} explains it again, as many times as you need.`)),
    h("div", { class: "hero-strip" }, SUBJECTS.map(sj => h("figure", { style: `--c:${sj.color}` },
      h("img", { src: subjectImage(sj.id), alt: "", loading: "eager", decoding: "async" }),
      h("figcaption", { title: sj.blurb }, sj.name)))));
  // what's inside: real screenshots of the site, so visitors (and Google) can see what it does
  const shot = (img, title, text) => h("figure", { class: "inside-item" },
    h("img", { src: `img/shots/${img}.jpg`, alt: `Screenshot: ${title}`, width: 900, height: 600, loading: "lazy", decoding: "async" }),
    h("figcaption", {}, h("h3", {}, title), h("p", {}, text)));
  const inside = h("section", { class: "inside", "aria-labelledby": "inside-h" },
    h("h2", { id: "inside-h" }, "What's inside"),
    h("div", { class: "inside-grid" },
      shot("lesson", "Lessons that talk you through it", "Every syllabus topic has notes, a short hand-drawn animation with a voice, questions and past-paper practice. Students go at their own pace."),
      shot("lab", "A virtual lab for every subject", "Over a hundred simulations: build atoms, titrate, balance a budget, read a map. Change something and see what happens."),
      shot("library", "Ready-made work for teachers", "Quizzes, homework with mark schemes, unit tests and practice papers. Add them to your space, edit them, and the site marks them.")));
  shell(hero, demo, h("div", { class: "grid2 login-grid" }, studentForm, teacherForm), err, inside,
    h("footer", { class: "site-foot" }, h("a", { class: "linkish small", href: "builder.html" }, "Make your own free site like this"), h("span", { class: "muted small" }, " · "), h("button", { class: "linkish small", onclick: () => showPrivacy() }, "Privacy"), h("span", { class: "muted small" }, " · "), h("button", { class: "linkish small", onclick: () => showHelp() }, "Help")));
  motion.heroReveal(hero);
}

// ================================================================== TEACHER
async function showClasses() {
  shell(tabs("classes"), h("p", { class: "muted" }, "Loading…"));
  const classes = await api.listClasses();
  const active = classes.filter(c => !c.archived), archived = classes.filter(c => c.archived);
  const name = h("input", { type: "text", placeholder: "e.g. Grade 10 Chemistry (10A)" });
  const addBtn = h("button", { class: "btn", type: "submit" }, "Create class");
  const card = (c) => h("button", { class: "class-card" + (c.archived ? " archived" : ""), onclick: () => showClass(c.id) },
    h("div", { class: "class-name" }, c.name),
    h("div", { class: "muted small" }, c.archived ? "Graduated / archived" : "Class code: " + c.code));
  shell(tabs("classes"),
    h("div", { class: "page-head" }, h("h1", {}, "Classes & students")),
    h("form", { class: "card inline-form", onsubmit: (e) => {
      e.preventDefault();
      if (!name.value.trim()) return;
      busy(addBtn, async () => { const c = await api.createClass(name.value.trim()); toast("Class created"); showClass(c.id); });
    } }, h("label", { class: "grow" }, "New class", name), addBtn),
    active.length ? h("div", { class: "class-grid" }, active.map(card)) : h("div", { class: "empty" }, h("p", {}, `No ${subj().name} classes yet. Type a name above and click Create class.`),
      h("button", { class: "btn small ghost", onclick: () => showHelp() }, "How to get started")),
    archived.length ? h("details", { class: "archived-list" }, h("summary", {}, `Graduated / archived classes (${archived.length})`),
      h("div", { class: "class-grid" }, archived.map(card))) : null,
    active.length ? noticesCard(active) : null);
}
// Class notices: short messages students see at the top of "My work".
function noticesCard(classes) {
  const box = h("div", {}, h("p", { class: "muted small" }, "Loading notices…"));
  const text = h("textarea", { rows: 2, maxlength: 600, placeholder: "e.g. Test on the mole concept this Friday. Bring a calculator." });
  const picks = classes.map(c => h("label", { class: "check" }, h("input", { type: "checkbox", "data-c": c.id }), c.name));
  const draw = async () => {
    const list = (await api.listNotices().catch(() => [])).filter(n => !n.subject || n.subject === curSubject()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    box.replaceChildren(...(list.length ? list.slice(0, 10).map(n => h("div", { class: "notice-row" }, h("div", { class: "grow" }, h("div", {}, n.text), h("div", { class: "muted small" }, `${n.createdAt ? fmtDate(n.createdAt) : ""} · ${(n.classIds || []).length ? n.classIds.map(id => classes.find(c => c.id === id)?.name || "a class").join(", ") : "all my classes"}`)),
      h("button", { class: "btn tiny ghost", onclick: async (e) => busy(e.target, async () => { await api.deleteNotice(n.id); draw(); }) }, "Remove"))) : [h("p", { class: "muted small" }, "No notices yet.")]));
  };
  const post = h("button", { class: "btn", onclick: (e) => { const t = text.value.trim(); if (!t) return toast("Type the notice first", "bad");
    const ids = picks.map(l => l.querySelector("input")).filter(i => i.checked).map(i => i.dataset.c);
    busy(e.target, async () => { await api.saveNotice({ text: t, classIds: ids, subject: curSubject() }); text.value = ""; toast("Notice posted"); draw(); }); } }, "Post notice");
  draw();
  return h("section", { class: "card" }, h("h2", {}, "Notices to students"), h("p", { class: "muted small" }, "Students see these at the top of My work. Leave every class unticked to send it to all your classes."),
    text, h("div", { class: "row wrap" }, picks, h("span", { class: "grow" }),
      h("button", { class: "btn secondary", title: "Send this notice to a WhatsApp chat or group", onclick: () => { const t = text.value.trim(); if (!t) return toast("Type the notice first", "bad"); import("./calendar.js").then(c => c.whatsapp(`${subj().name}: ${t}`)); } }, "Send on WhatsApp"), post), box);
}

async function showClass(classId) {
  shell(tabs("classes"), h("p", { class: "muted" }, "Loading…"));
  const classes = await api.listClasses();
  const cls = classes.find(c => c.id === classId);
  if (!cls) return showClasses();
  const students = await api.listStudents(classId);
  const active = students.filter(s => s.status !== "graduated");
  const grads = students.filter(s => s.status === "graduated");

  const names = h("textarea", { rows: 6, placeholder: "Type or paste student names — one per line\nAaliyah Brown\nJordan Campbell\n…" });
  const addBtn = h("button", { class: "btn", type: "submit" }, "Add students & make logins");

  const row = (s) => h("tr", { class: s.status === "graduated" ? "dim" : "" },
    h("td", {}, s.studentNo),
    h("td", {}, s.name),
    h("td", { class: "mono" }, usernameOf(cls.code, s.studentNo)),
    h("td", { class: "mono" }, s.pin),
    h("td", {}, s.status === "graduated" ? h("span", { class: "chip grey" }, "Graduated") : h("span", { class: "chip green" }, "Active")),
    h("td", { class: "actions" },
      h("button", { class: "btn tiny ghost", onclick: () => printSlips(cls, [s]) }, "Slip"),
      h("button", { class: "btn tiny ghost", onclick: async () => {
        const nn = prompt("Edit name", s.name);
        if (nn && nn.trim()) { await api.updateStudent(s.uid, { name: nn.trim() }); showClass(classId); }
      } }, "Rename"),
      s.status === "graduated"
        ? h("button", { class: "btn tiny ghost", onclick: async () => { await api.updateStudent(s.uid, { status: "active" }); showClass(classId); } }, "Re-activate")
        : h("button", { class: "btn tiny ghost", onclick: async () => {
            if (confirm(`Mark ${s.name} as graduated? They will no longer be able to sign in. Their grades stay until you delete them.`)) {
              await api.updateStudent(s.uid, { status: "graduated" }); showClass(classId);
            } } }, "Graduate"),
      h("button", { class: "btn tiny danger", onclick: async (e) => {
        if (confirm(`Permanently delete ${s.name} and ALL their work and scores? This cannot be undone.`))
          busy(e.target, async () => { await api.removeStudent(s.uid); toast("Student removed"); showClass(classId); });
      } }, "Delete")));

  shell(tabs("classes"),
    h("div", { class: "page-head" },
      h("div", {}, h("button", { class: "linkish", onclick: showClasses }, "← All classes"),
        h("h1", {}, cls.name),
        h("p", { class: "muted" }, "Class code ", h("strong", { class: "mono" }, cls.code), ` · ${active.length} active student${active.length === 1 ? "" : "s"}`)),
      h("div", { class: "row" },
        h("button", { class: "btn secondary", onclick: () => printSlips(cls, active), disabled: !active.length }, "Print login slips"),
        h("button", { class: "btn ghost", onclick: () => showGradebook(classId) }, "Gradebook"),
        h("button", { class: "btn ghost", onclick: () => showAttendance(classId) }, "Attendance"),
        h("button", { class: "btn ghost", onclick: async () => {
          const nn = prompt("Rename class", cls.name);
          if (nn && nn.trim()) { await api.updateClass(classId, { name: nn.trim() }); showClass(classId); }
        } }, "Rename"))),
    cls.archived ? null : h("form", { class: "card", onsubmit: (e) => {
      e.preventDefault();
      const list = names.value.split("\n").map(s => s.trim()).filter(Boolean);
      if (!list.length) return;
      busy(addBtn, async () => {
        const made = await api.addStudents(classId, list);
        toast(`${made.length} student login${made.length === 1 ? "" : "s"} created`, "good");
        await showClass(classId);
        if (confirm("Logins created. Print login slips for the new students now?")) printSlips(cls, made);
      });
    } }, h("h3", {}, "Add students"),
      h("p", { class: "muted small" }, "Each student automatically gets a username and a 6-digit pass key."),
      names, addBtn),
    students.length ? h("div", { class: "card" },
      h("table", { class: "table" },
        h("thead", {}, h("tr", {}, ["No.", "Name", "Username", "Pass key", "Status", ""].map(x => h("th", {}, x)))),
        h("tbody", {}, students.map(row)))) : h("p", { class: "empty" }, "No students yet."),
    h("div", { class: "card danger-zone" },
      h("h3", {}, "End of year: graduated students"),
      h("p", { class: "muted small" }, "Step 1 closes every student's login in this class and moves it to the archive. Step 2 downloads the grades, then permanently deletes the graduated students and their work."),
      h("div", { class: "row" },
        h("button", { class: "btn secondary", disabled: !active.length && cls.archived, onclick: async (e) => {
          if (!confirm(`Graduate the whole class "${cls.name}"? All ${active.length} students will no longer be able to sign in.`)) return;
          busy(e.target, async () => {
            for (const s of active) await api.updateStudent(s.uid, { status: "graduated" });
            await api.updateClass(classId, { archived: true });
            toast("Class graduated and archived", "good"); showClass(classId);
          });
        } }, "1. Graduate whole class"),
        h("button", { class: "btn danger", disabled: !grads.length, onclick: async (e) => {
          if (!confirm(`This downloads a grades file, then PERMANENTLY deletes ${grads.length} graduated student(s) and all their work. Continue?`)) return;
          busy(e.target, async () => {
            await exportGradebookCsv(classId, cls);
            for (const s of grads) await api.removeStudent(s.uid);
            toast("Graduated students deleted", "good"); showClass(classId);
          });
        } }, `2. Download grades & delete graduated (${grads.length})`),
        !students.length ? h("button", { class: "btn danger", onclick: async (e) => {
          if (confirm(`Delete the class "${cls.name}"? It has no students, so nothing else is lost.`)) busy(e.target, async () => { await api.deleteClass(classId); toast("Class deleted", "good"); showClasses(); });
        } }, "Delete this class") : null,
        cls.archived ? h("button", { class: "btn ghost", onclick: async () => { await api.updateClass(classId, { archived: false }); showClass(classId); } }, "Un-archive class") : null)));
}

function printSlips(cls, students) {
  const sheet = h("div", { class: "slips" }, students.map(s => h("div", { class: "slip" },
    h("div", { class: "slip-head" }, SITE.title),
    h("div", { class: "slip-name" }, s.name),
    h("div", { class: "muted small" }, cls.name),
    h("table", {}, h("tr", {}, h("td", {}, "Website"), h("td", { class: "mono" }, loginUrl())),
      h("tr", {}, h("td", {}, "Username"), h("td", { class: "mono big" }, usernameOf(cls.code, s.studentNo))),
      h("tr", {}, h("td", {}, "Pass key"), h("td", { class: "mono big" }, s.pin))),
    h("div", { class: "small muted" }, "Keep this private. Do not share your pass key."))));
  doPrint([sheet]);
}

// ------------------------------------------------------------------ assignments list
async function showAssignments() {
  shell(tabs("assignments"), h("p", { class: "muted" }, "Loading…"));
  const [list, classes] = await Promise.all([api.listAssignments(), api.listClasses()]);
  const cname = (id) => classes.find(c => c.id === id)?.name || "(deleted class)";
  const row = (a) => h("div", { class: "card assign-row" },
    h("div", { class: "grow" },
      h("div", { class: "assign-title" }, a.title,
        h("span", { class: "chip " + (a.type === "test" || a.type === "paper" ? "red" : "blue") }, TYPE_LABEL[a.type] || a.type),
        a.published ? h("span", { class: "chip green" }, "Published") : h("span", { class: "chip grey" }, "Draft"),
        a.type === "test" && a.published ? (a.resultsReleased ? h("span", { class: "chip green" }, "Results released") : h("span", { class: "chip amber" }, "Results hidden")) : null),
      h("div", { class: "muted small" },
        (a.classIds || []).map(cname).join(", "),
        a.type === "paper" ? ` · out of ${a.totalMarks}` : ` · ${(a.questions || []).length} questions`,
        a.dueDate ? " · due " + fmtDate(new Date(a.dueDate).getTime()) : "",
        a.settings?.timeLimitMin ? ` · ${a.settings.timeLimitMin} min` : "")),
    h("div", { class: "row" },
      h("button", { class: "btn small", onclick: () => showSubmissions(a.id) }, a.type === "paper" ? "Enter scores" : "Results"),
      h("button", { class: "btn small ghost", onclick: () => showEditor(a.id) }, "Edit"),
      h("button", { class: "btn small ghost", onclick: async () => { await api.updateAssignment(a.id, { published: !a.published }); showAssignments(); } }, a.published ? "Unpublish" : "Publish"),
      a.published && a.type !== "paper" ? h("button", { class: "btn small ghost", title: "Tell your class on WhatsApp", onclick: () => import("./calendar.js").then(c => c.whatsapp(`New ${(TYPE_LABEL[a.type] || "work").toLowerCase()} in ${subj().name}: ${a.title}${a.dueDate ? `, due ${fmtDate(new Date(a.dueDate).getTime())}` : ""}. Sign in here: ${c.siteLink()}`)) }, "WhatsApp") : null,
      a.type !== "paper" ? h("button", { class: "btn small ghost", title: "Share with other teachers of this subject", onclick: () => import("./shared.js").then(m => m.shareAssignment(a, { api, toast, subject: curSubject() })) }, "Share with teachers") : null,
      a.type === "test" ? h("button", { class: "btn small ghost", onclick: async () => {
        await api.updateAssignment(a.id, { resultsReleased: !a.resultsReleased });
        toast(a.resultsReleased ? "Results hidden from students" : "Students can now see their marked test");
        showAssignments();
      } }, a.resultsReleased ? "Hide results" : "Release results") : null,
      a.type !== "paper" ? h("button", { class: "btn small ghost", onclick: async () => { const [x, k] = await Promise.all([api.getAssignment(a.id), api.getKey(a.id)]); (await import("./preview.js")).previewAssignment(x, k?.answers || {}, { api }); } }, "Preview") : null,
      a.type !== "paper" ? h("button", { class: "btn small ghost", onclick: () => printAssignment(a.id) }, "Print / save") : null,
      h("button", { class: "btn small ghost", onclick: () => duplicate(a) }, "Copy"),
      h("button", { class: "btn small danger", onclick: async (e) => {
        if (confirm(`Delete "${a.title}" and every student's answers to it?`)) busy(e.target, async () => { if (editorKeeper?.aid === a.id) { editorKeeper.saved(); editorKeeper.stop(); } clearDraft(`asg:${user.uid}:${a.id}`); await api.deleteAssignment(a.id); showAssignments(); });
      } }, "Delete")));
  shell(tabs("assignments"),
    h("div", { class: "page-head" }, h("h1", {}, "Classwork, homework & tests"),
      h("button", { class: "btn", onclick: () => showEditor(null) }, "+ New")),
    !classes.length ? quickClass(() => showAssignments(), "Before students can see any work, make a class for them. You can still write work now and save it as a draft.") : null,
    list.length ? list.map(row) : h("p", { class: "empty" }, "Nothing set yet. Click “+ New” — you can load a ready-made CSEC quiz to start."));
}
async function duplicate(a) {
  const key = await api.getKey(a.id);
  const copy = { ...a, title: a.title + " (copy)", published: false, resultsReleased: false };
  delete copy.id; delete copy.createdAt;
  await api.saveAssignment(copy, key?.answers || {});
  toast("Copied as a draft"); showAssignments();
}

// ------------------------------------------------------------------ editor
let quizMod = null; // CXC quiz builder (loaded with the editor)
async function showEditor(aid, preset) {
  shell(tabs("assignments"), h("p", { class: "muted" }, "Loading…"));
  const classes = (await api.listClasses()).filter(c => !c.archived);
  let a, key;
  if (aid) {
    a = await api.getAssignment(aid);
    key = (await api.getKey(aid))?.answers || {};
  } else {
    a = { title: "", type: "homework", classIds: classes.length === 1 ? [classes[0].id] : [], dueDate: "", questions: [],
      published: false, resultsReleased: false, totalMarks: 50, subject: curSubject(),
      settings: { timeLimitMin: 0, shuffleQuestions: false, shuffleOptions: false, tutor: true, showAnswers: true } };
    key = {};
  }
  a.settings = { timeLimitMin: 0, shuffleQuestions: false, shuffleOptions: false, tutor: true, showAnswers: true, ...(a.settings || {}) };
  try { quizMod = quizMod || await import("./cxc-quiz.js"); } catch (e) { quizMod = null; }
  if (preset) { for (const { q, k } of preset.items || []) { a.questions.push(q); key[q.id] = k; } if (preset.title) a.title = preset.title; if (preset.timeLimitMin) a.settings.timeLimitMin = preset.timeLimitMin; }
  // Auto-save: a copy is kept on this device every few seconds; unpublished drafts also save online by themselves.
  editorKeeper?.stop();
  const orig = JSON.stringify({ a, key });
  editorBanner = h("div");
  editorKeeper = draftKeeper(`asg:${user.uid}:${a.id || "new"}`, () => ({ a, key }), {
    banner: editorBanner, status: editorStatus,
    isDifferent: (st) => JSON.stringify(st) !== orig,
    onRestore: (st) => { for (const k of Object.keys(a)) delete a[k]; Object.assign(a, st.a); for (const k of Object.keys(key)) delete key[k]; Object.assign(key, st.key); renderEditor(a, key, classes); },
    canCloudSave: () => !!a.id && !a.published && !!String(a.title || "").trim(),
    cloudSave: async () => { await api.saveAssignment(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(key))); },
    cloudText: "Draft saved automatically",
  });
  editorKeeper.aid = a.id;
  renderEditor(a, key, classes, true);
}
let editorKeeper = null, editorBanner = null;
const editorStatus = h("span", { class: "muted small autosave-status", "aria-live": "polite" });

function renderEditor(a, key, classes, first = false) {
  if (!first) editorKeeper?.changed();
  setTimeout(() => { const m = document.querySelector("main.container"); if (m && !m.dataset.asave) { m.dataset.asave = "1"; const on = () => editorKeeper?.changed(); m.addEventListener("input", on); m.addEventListener("change", on); } }, 0);
  const isTest = a.type === "test", isPaper = a.type === "paper";
  const setS = (k, v) => { a.settings[k] = v; };
  const qCard = (q, i) => {
    key[q.id] = key[q.id] || {};
    const k = key[q.id];
    const body = [];
    if (q.type === "mcq") {
      q.options = q.options && q.options.length ? q.options : ["", "", "", ""];
      body.push(h("div", { class: "options-edit" }, q.options.map((o, j) => h("div", { class: "opt-row" },
        h("label", { class: "radio", title: "Correct answer" },
          h("input", { type: "radio", name: "correct-" + q.id, checked: Number(k.answer) === j && k.answer !== undefined && k.answer !== "",
            onchange: () => { k.answer = j; } }), LETTERS[j]),
        h("input", { type: "text", value: o, placeholder: "Option " + LETTERS[j], oninput: (e) => { q.options[j] = e.target.value; } }),
        q.options.length > 2 ? h("button", { class: "btn tiny ghost", type: "button", onclick: () => {
          q.options.splice(j, 1); if (Array.isArray(k.wrongWhy)) k.wrongWhy.splice(j, 1);
          if (Number(k.answer) === j) k.answer = undefined; else if (Number(k.answer) > j) k.answer = Number(k.answer) - 1;
          renderEditor(a, key, classes);
        } }, "✕") : null)),
        q.options.length < 6 ? h("button", { class: "btn tiny ghost", type: "button", onclick: () => { q.options.push(""); renderEditor(a, key, classes); } }, "+ option") : null,
        h("p", { class: "muted small" }, "Tick the circle beside the correct answer.")));
      k.wrongWhy = Array.isArray(k.wrongWhy) ? k.wrongWhy : [];
      const filled = k.wrongWhy.some(Boolean) || k.tip;
      body.push(h("details", { class: "why-edit", open: filled ? true : null },
        h("summary", {}, "Why each wrong answer is wrong (for the after-quiz review)"),
        h("p", { class: "muted small" }, "Students who pick a wrong option see your note for that option, so they learn exactly what they mixed up. Leave blank and Prof. Atom will explain."),
        q.options.map((o, j) => Number(k.answer) === j ? null : h("label", {}, `Why ${LETTERS[j]} is wrong`,
          h("input", { type: "text", value: k.wrongWhy[j] || "", placeholder: o ? `e.g. “${o.slice(0, 40)}” is …` : "", oninput: (e) => { k.wrongWhy[j] = e.target.value; } }))),
        h("label", {}, "Memory tip (optional)", h("input", { type: "text", value: k.tip || "", placeholder: "e.g. OIL RIG — Oxidation Is Loss, Reduction Is Gain", oninput: (e) => { k.tip = e.target.value; } }))));
    } else if (q.type === "numeric") {
      body.push(h("div", { class: "row" },
        h("label", {}, "Correct answer", h("input", { type: "number", step: "any", value: k.answer ?? "", oninput: (e) => { k.answer = e.target.value === "" ? "" : Number(e.target.value); } })),
        h("label", {}, "Unit (optional)", h("input", { type: "text", value: q.unit || "", placeholder: "g, mol, dm³", oninput: (e) => { q.unit = e.target.value; } })),
        h("label", {}, "Allowed error %", h("input", { type: "number", min: 0, step: "any", value: k.tolerancePct ?? 1, oninput: (e) => { k.tolerancePct = Number(e.target.value); } }))));
    } else if (k.manual) {
      body.push(h("label", {}, "Mark scheme (you mark this question by hand; students see it after you release results)",
        h("textarea", { rows: 3, value: String(k.explanation || "").replace(/^Mark scheme: /, ""), oninput: (e) => { k.explanation = "Mark scheme: " + e.target.value; } })),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: true, onchange: (e) => { if (!e.target.checked) { k.manual = false; renderEditor(a, key, classes); } } }), "Marked by hand"));
    } else {
      body.push(h("label", {}, "Accepted answers (separate with commas — any one counts as correct)",
        h("input", { type: "text", value: Array.isArray(k.answer) ? k.answer.join(", ") : (k.answer || ""), placeholder: "ionic, electrovalent",
          oninput: (e) => { k.answer = e.target.value.split(",").map(s => s.trim()).filter(Boolean); } })),
        h("p", { class: "muted small" }, "Answers that don't match are flagged for you to check and mark by hand."));
    }
    return h("div", { class: "card q-edit" },
      h("div", { class: "q-edit-head" },
        h("strong", {}, "Question " + (i + 1)),
        h("select", { onchange: (e) => { q.type = e.target.value; key[q.id] = {}; renderEditor(a, key, classes); } },
          [["mcq", "Multiple choice"], ["numeric", "Calculation (number)"], ["short", "Short answer"]].map(([v, l]) => h("option", { value: v, selected: q.type === v }, l))),
        h("label", { class: "inline" }, "Marks", h("input", { type: "number", min: 1, class: "narrow", value: q.marks || 1, oninput: (e) => { q.marks = Number(e.target.value) || 1; } })),
        h("div", { class: "row tight" },
          h("button", { class: "btn tiny ghost", type: "button", disabled: i === 0, onclick: () => { [a.questions[i - 1], a.questions[i]] = [a.questions[i], a.questions[i - 1]]; renderEditor(a, key, classes); } }, "↑"),
          h("button", { class: "btn tiny ghost", type: "button", disabled: i === a.questions.length - 1, onclick: () => { [a.questions[i + 1], a.questions[i]] = [a.questions[i], a.questions[i + 1]]; renderEditor(a, key, classes); } }, "↓"),
          h("button", { class: "btn tiny ghost", type: "button", title: "Swap this question for a similar one", onclick: (e) => replaceQuestion(a, key, classes, i, e.target) }, "Replace"),
          h("button", { class: "btn tiny ghost", type: "button", onclick: () => { const nq = JSON.parse(JSON.stringify(q)); nq.id = newId(); a.questions.splice(i + 1, 0, nq); key[nq.id] = JSON.parse(JSON.stringify(key[q.id] || {})); renderEditor(a, key, classes); } }, "Duplicate"),
          h("button", { class: "btn tiny danger", type: "button", onclick: () => { if (confirm("Delete this question?")) { a.questions.splice(i, 1); delete key[q.id]; renderEditor(a, key, classes); } } }, "Delete"))),
      h("label", {}, "Question", h("textarea", { rows: 2, value: q.text || "", oninput: (e) => { q.text = e.target.value; } })),
      q.imageId ? h("div", { class: "row" }, qImage(q), h("button", { class: "btn tiny ghost", type: "button", onclick: () => { delete q.imageId; renderEditor(a, key, classes); } }, "Remove picture"))
        : h("label", { class: "btn tiny ghost file-btn" }, "+ Add a picture or diagram", h("input", { type: "file", accept: "image/*", class: "hidden", onchange: async (e) => {
            const f = e.target.files[0]; if (!f) return;
            try { toast("Adding the picture…"); q.imageId = await api.saveImage(await shrinkPicture(f)); renderEditor(a, key, classes); }
            catch (x) { toast("Couldn't add that picture: " + x.message, "bad"); } } })),
      q.source ? h("p", { class: "muted small" }, "From: " + q.source) : null,
      h("div", { class: "row wrap" },
        h("label", { class: "grow" }, "Topic (optional)", h("input", { type: "text", value: q.topic || "", placeholder: "e.g. Mole concept", oninput: (e) => { q.topic = e.target.value; } })),
        quizMod ? h("label", {}, "Lesson to revise", h("select", { onchange: (e) => { q.lesson = e.target.value; if (e.target.value && !q.topic) { q.topic = TOPIC_INDEX[e.target.value]?.title || ""; renderEditor(a, key, classes); } } },
          h("option", { value: "" }, "— none —"), topicsFor(curSubject()).map(t => h("option", { value: t.id, selected: q.lesson === t.id }, `${t.n}. ${t.title}`)))) : null,
        q.type === "mcq" && quizMod ? h("label", {}, "CSEC profile", h("select", { onchange: (e) => { q.profile = e.target.value; } },
          Object.entries(quizMod.PROFILE_LABEL).map(([v, l]) => h("option", { value: v, selected: (q.profile || "KC") === v }, l)))) : null),
      ...body,
      h("label", {}, q.type === "mcq" ? "Why the correct answer is right (shown to students afterwards)" : `Worked explanation (${SITE.tutorName} uses this when a student gets it wrong)`,
        h("textarea", { rows: 2, value: k.explanation || "", oninput: (e) => { k.explanation = e.target.value; } })));
  };
  const addQ = (type) => { a.questions.push({ id: newId(), type, text: "", marks: type === "numeric" ? 2 : 1, options: type === "mcq" ? ["", "", "", ""] : undefined }); renderEditor(a, key, classes); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 0); };

  const save = async (publish, btn) => {
    a.title = a.title.trim();
    if (publish && !isPaper) { // never publish a quiz with a broken answer key
      const { checkKey } = await import("./printables.js");
      const errs = checkKey(a, key).filter(p => p.level === "error");
      if (errs.length) return toast("Fix before publishing: " + errs.slice(0, 3).map(p => p.n ? `question ${p.n} ${p.msg}` : p.msg).join("; "), "bad");
    }
    if (!a.title) return toast("Give it a title", "bad");
    if (publish && !a.classIds.length) return toast(classes.length ? "Tick at least one class to publish to" : "Make a class first (box above), then publish", "bad");
    if (isPaper) { if (!(Number(a.totalMarks) > 0)) return toast("Enter the total marks", "bad"); a.questions = []; }
    else {
      if (publish && !a.questions.length) return toast("Add at least one question", "bad");
      for (const [i, q] of a.questions.entries()) {
        const k = key[q.id] || {};
        if (publish && !String(q.text || "").trim()) return toast(`Question ${i + 1} has no text`, "bad");
        if (publish && q.type === "mcq" && !(Number.isInteger(k.answer) && q.options[k.answer]?.trim())) return toast(`Question ${i + 1}: tick the correct option`, "bad");
        if (publish && q.type === "numeric" && (k.answer === undefined || k.answer === "" || isNaN(k.answer))) return toast(`Question ${i + 1}: enter the correct number`, "bad");
        if (publish && q.type === "short" && !k.manual && !(Array.isArray(k.answer) ? k.answer.length : String(k.answer || "").trim())) return toast(`Question ${i + 1}: enter at least one accepted answer`, "bad");
        if (q.type !== "mcq") { delete q.options; delete q.profile; if (key[q.id]) { delete key[q.id].wrongWhy; delete key[q.id].tip; } }
        else {
          q.options = (q.options || []).map(o => String(o || "").trim());
          if (key[q.id]?.wrongWhy) key[q.id].wrongWhy = q.options.map((_, j) => j === k.answer ? "" : String(key[q.id].wrongWhy[j] || "").trim());
        }
        if (!q.lesson) delete q.lesson;
        if (q.type !== "numeric") delete q.unit;
      }
    }
    if (isTest) a.settings.tutor = false;
    a.published = publish;
    const cleanKey = {};
    for (const q of a.questions) cleanKey[q.id] = JSON.parse(JSON.stringify(key[q.id] || {}));
    const toSave = JSON.parse(JSON.stringify(a));
    await busy(btn, async () => {
      const id = await api.saveAssignment(toSave, cleanKey);
      a.id = id; editorKeeper?.saved();
      toast(publish ? "Published — students can see it now" : "Saved as draft", "good");
      showAssignments();
    });
  };

  shell(tabs("assignments"),
    h("div", { class: "page-head" }, h("div", {}, h("button", { class: "linkish", onclick: showAssignments }, "← Back"),
      h("h1", {}, a.id ? "Edit" : "New classwork, homework or test")), editorStatus),
    editorBanner,
    h("div", { class: "card" },
      h("label", {}, "Title", h("input", { type: "text", value: a.title, placeholder: "e.g. Mole Concept Homework 3", oninput: (e) => { a.title = e.target.value; } })),
      h("div", { class: "row wrap" },
        h("label", {}, "Type", h("select", { onchange: (e) => {
          a.type = e.target.value;
          if (a.type === "test") Object.assign(a.settings, { tutor: false, shuffleQuestions: true, shuffleOptions: true, timeLimitMin: a.settings.timeLimitMin || 40 });
          else if (a.type !== "paper") a.settings.tutor = true;
          renderEditor(a, key, classes);
        } }, Object.entries(TYPE_LABEL).map(([v, l]) => h("option", { value: v, selected: a.type === v }, l)))),
        h("label", {}, "Due date (optional)", h("input", { type: "date", value: a.dueDate || "", oninput: (e) => { a.dueDate = e.target.value; } })),
        isPaper ? h("label", {}, "Total marks", h("input", { type: "number", min: 1, value: a.totalMarks || 50, oninput: (e) => { a.totalMarks = Number(e.target.value); } })) : null),
      h("fieldset", {}, h("legend", {}, "Classes"),
        classes.length ? classes.map(c => h("label", { class: "check" },
          h("input", { type: "checkbox", checked: a.classIds.includes(c.id), onchange: (e) => {
            a.classIds = e.target.checked ? [...new Set([...a.classIds, c.id])] : a.classIds.filter(x => x !== c.id);
          } }), c.name)) : quickClass(async () => { classes.splice(0, classes.length, ...(await api.listClasses()).filter(c => !c.archived)); a.classIds = classes.map(c => c.id); renderEditor(a, key, classes); }, "You don't have a class yet. Make one here and this work will go to it.")),
      isPaper ? h("p", { class: "muted small" }, "A paper test has no online questions — you type each student's score into the gradebook.") :
      h("fieldset", {}, h("legend", {}, isTest ? "Test settings (anti-cheating is always on for tests)" : "Settings"),
        h("label", { class: "inline" }, "Time limit (minutes, 0 = none)",
          h("input", { type: "number", min: 0, class: "narrow", value: a.settings.timeLimitMin || 0, oninput: (e) => setS("timeLimitMin", Number(e.target.value) || 0) })),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.settings.shuffleQuestions, onchange: (e) => setS("shuffleQuestions", e.target.checked) }), "Shuffle question order for each student"),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.settings.shuffleOptions, onchange: (e) => setS("shuffleOptions", e.target.checked) }), "Shuffle multiple-choice options"),
        isTest ? null : h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.settings.tutor, onchange: (e) => setS("tutor", e.target.checked) }), `${SITE.tutorName} can give hints while working`),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: a.settings.showAnswers, onchange: (e) => setS("showAnswers", e.target.checked) }),
          isTest ? "Show students the correct answers when I release results" : "Show correct answers and explanations straight after submitting"),
        h("label", { class: "check" }, h("input", { type: "checkbox", checked: !!a.lock, onchange: (e) => { a.lock = e.target.checked; } }),
          "Keep as is (do not update)", h("span", { class: "muted small" }, a.lib ? " — from the ready-made library; tick this to stop library updates changing it" : " — the Update subject button will never change this")),
        isTest ? h("ul", { class: "muted small" },
          h("li", {}, "Opens full-screen; leaving the screen, switching tabs or exiting full-screen is recorded and shown to you."),
          h("li", {}, "Copy, paste and right-click are blocked. One attempt only. Auto-submits when time runs out."),
          h("li", {}, "No tutor help during the test. Results stay hidden until you click “Release results”.")) : null)),
    isPaper ? null : h("div", {},
      h("div", { class: "page-head" }, h("h2", {}, `Questions (${a.questions.length}) · ${a.questions.reduce((s, q) => s + (Number(q.marks) || 1), 0)} marks`),
        h("div", { class: "row tight wrap" },
        quizMod ? h("button", { class: "btn small", type: "button", onclick: () => quizMod.openQuizBuilder({
          api, tutorAvailable: api.tutorAvailable, toast, subject: curSubject(), subjectName: subj().name,
          onAdd: (items, opts) => {
            for (const { q, k } of items) { a.questions.push(q); key[q.id] = k; }
            if (!a.title.trim() && opts.title) a.title = opts.title;
            if (opts.timeLimitMin) a.settings.timeLimitMin = opts.timeLimitMin;
            toast(`Added ${items.length} question${items.length === 1 ? "" : "s"}` + (opts.timeLimitMin ? ` · time limit set to ${opts.timeLimitMin} min` : ""), "good");
            renderEditor(a, key, classes);
          } }) }, "Build a CXC quiz") : null,
        h("button", { class: "btn small secondary", type: "button", onclick: () => {
          if (a.questions.length && !confirm("Add the sample CSEC questions to the end of this list?")) return;
          for (const q of SAMPLE_QUIZ.questions) {
            const id = newId();
            a.questions.push({ ...JSON.parse(JSON.stringify(q)), id });
            key[id] = JSON.parse(JSON.stringify(SAMPLE_QUIZ.answers[q.id]));
          }
          if (!a.title) a.title = SAMPLE_QUIZ.title;
          renderEditor(a, key, classes);
        } }, "Load sample CSEC questions"))),
      a.questions.map(qCard),
      h("div", { class: "card add-q" }, h("span", {}, "Add a question:"),
        h("button", { class: "btn small ghost", type: "button", onclick: () => addQ("mcq") }, "+ Multiple choice"),
        h("button", { class: "btn small ghost", type: "button", onclick: () => addQ("numeric") }, "+ Calculation"),
        h("button", { class: "btn small ghost", type: "button", onclick: () => addQ("short") }, "+ Short answer"))),
    h("div", { class: "sticky-actions" },
      !isPaper ? h("button", { class: "btn ghost", onclick: async () => { const m = await import("./preview.js"); m.previewAssignment(a, key, { api }); } }, "Preview as student") : null,
      !isPaper ? h("button", { class: "btn ghost", onclick: async () => { const m = await import("./printables.js"); m.openPrintDialog(a, key, { api, toast }); } }, "Print / save") : null,
      h("button", { class: "btn ghost", onclick: (e) => save(false, e.target) }, "Save as draft"),
      h("button", { class: "btn", onclick: (e) => save(true, e.target) }, a.published ? "Save & keep published" : "Publish to students")));
}

// ------------------------------------------------------------------ results / marking
async function loadMarked(aid) {
  const a = await api.getAssignment(aid);
  const [key, subs, classes] = await Promise.all([api.getKey(aid), api.listSubmissions(aid), api.listClasses()]);
  const students = [];
  for (const cid of a.classIds || []) {
    const cls = classes.find(c => c.id === cid);
    if (!cls) continue;
    for (const s of await api.listStudents(cid)) students.push({ ...s, className: cls.name, classCode: cls.code });
  }
  // Auto-mark anything new or changed
  for (const s of subs) {
    if (s.status !== "submitted" || s.manual) continue;
    const m = markSubmission(a, key, s);
    s._m = m;
    if (s.score !== m.score || s.total !== m.total || !s.markedAt) {
      const patch = { marks: m.marks, score: m.score, total: m.total, needsReview: m.needsReview, markedAt: Date.now() };
      Object.assign(s, patch);
      try { await api.updateSubmission(s.id, patch); } catch (e) { console.warn(e); }
    }
  }
  return { a, key, subs, students };
}

async function showSubmissions(aid) {
  api.forgetCache?.(); // marks change as students submit: always show the latest
  shell(tabs("assignments"), h("p", { class: "muted" }, "Loading and marking…"));
  const { a, key, subs, students } = await loadMarked(aid);
  const byUid = Object.fromEntries(subs.map(s => [s.uid, s]));
  const limit = a.settings?.timeLimitMin || 0;
  const prog = Object.fromEntries((a.type === "paper" || !api.listProgress ? [] : await api.listProgress(aid).catch(() => [])).map(p => [p.uid, p]));
  // "Mastered": of the questions a student got wrong, how many they then learned and passed a check question on
  const mastery = (sub) => {
    if (sub?.status !== "submitted") return "";
    const missed = a.questions.filter(q => (sub.marks?.[q.id] ?? 0) < (Number(q.marks) || 1)).map(q => q.id);
    if (!missed.length) return "—";
    const got = missed.filter(id => prog[sub.uid]?.mastered?.[id]).length;
    return h("span", { class: "chip " + (got === missed.length ? "green" : got ? "amber" : "grey"), title: "Questions the student got wrong, then learned and passed a check question on" }, `${got} / ${missed.length}`);
  };

  if (a.type === "paper") {
    const inputs = [];
    const rows = students.filter(s => s.status !== "graduated").map(s => {
      const sub = byUid[s.uid];
      const inp = h("input", { type: "number", min: 0, max: a.totalMarks, step: "any", class: "narrow", value: sub?.score ?? "" });
      inputs.push([s, inp, sub]);
      return h("tr", {}, h("td", {}, s.name), h("td", {}, s.className), h("td", {}, inp, ` / ${a.totalMarks}`),
        h("td", {}, sub ? pct(sub.score, a.totalMarks) + "%" : ""));
    });
    return shell(tabs("assignments"),
      h("div", { class: "page-head" }, h("div", {}, h("button", { class: "linkish", onclick: showAssignments }, "← Back"),
        h("h1", {}, a.title), h("p", { class: "muted" }, `Paper test · out of ${a.totalMarks}`))),
      h("div", { class: "card" }, h("table", { class: "table" },
        h("thead", {}, h("tr", {}, ["Student", "Class", "Score", "%"].map(x => h("th", {}, x)))), h("tbody", {}, rows)),
        h("button", { class: "btn", onclick: (e) => busy(e.target, async () => {
          let n = 0;
          for (const [s, inp, sub] of inputs) {
            if (inp.value === "") continue;
            if (sub && Number(sub.score) === Number(inp.value)) continue;
            await api.setManualScore(a, s, Number(inp.value)); n++;
          }
          toast(`${n} score${n === 1 ? "" : "s"} saved`, "good"); showSubmissions(aid);
        }) }, "Save scores")));
  }

  const rows = students.map(s => {
    const sub = byUid[s.uid];
    const taken = sub?.submittedAt && sub?.startedAt ? Math.round((sub.submittedAt - sub.startedAt) / 60000) : null;
    const over = limit && taken !== null && taken > limit + 1;
    const leaves = leaveEvents(sub);
    let status;
    if (!sub) status = h("span", { class: "chip grey" }, "Not started");
    else if (sub.status !== "submitted") status = h("span", { class: "chip amber" }, "In progress");
    else status = h("span", { class: "chip green" }, "Submitted");
    return h("tr", { class: s.status === "graduated" ? "dim" : "" },
      h("td", {}, s.name), h("td", { class: "small" }, s.className), h("td", {}, status),
      h("td", {}, sub?.status === "submitted" ? `${sub.score} / ${sub.total}` : ""),
      h("td", {}, sub?.status === "submitted" ? pct(sub.score, sub.total) + "%" : ""),
      h("td", { class: over ? "warn" : "" }, taken !== null ? `${taken} min${over ? " ⚠ over time" : ""}` : ""),
      h("td", { class: leaves ? "warn" : "" }, sub ? (leaves ? `⚠ ${leaves}` : "0") : ""),
      h("td", {}, sub?.needsReview?.length ? h("span", { class: "chip amber" }, `Check ${sub.needsReview.length}`) : ""),
      h("td", {}, mastery(sub)),
      h("td", { class: "actions" },
        sub?.status === "submitted" ? h("button", { class: "btn tiny", onclick: () => showReview(aid, sub.id) }, "View / mark") : null,
        sub?.status === "submitted" ? h("button", { class: "btn tiny ghost", onclick: () => doPrint([printSheet(a, key, sub, s)]) }, "Print") : null,
        sub ? h("button", { class: "btn tiny ghost", onclick: async () => {
          if (confirm(`Let ${s.name} start again? Their current answers will be deleted.`)) { await api.deleteSubmission(sub.id); showSubmissions(aid); }
        } }, "Allow retake") : null));
  });
  const done = subs.filter(s => s.status === "submitted");
  const avg = done.length ? Math.round(done.reduce((t, s) => t + pct(s.score, s.total), 0) / done.length) : 0;

  shell(tabs("assignments"),
    h("div", { class: "page-head" },
      h("div", {}, h("button", { class: "linkish", onclick: showAssignments }, "← Back"), h("h1", {}, a.title),
        h("p", { class: "muted" }, `${TYPE_LABEL[a.type]} · ${done.length} of ${students.length} submitted` + (done.length ? ` · class average ${avg}%` : ""))),
      h("div", { class: "row" },
        h("button", { class: "btn secondary", disabled: !done.length, onclick: () => {
          const st = Object.fromEntries(students.map(s => [s.uid, s]));
          doPrint(done.sort((x, y) => (x.name || "").localeCompare(y.name || "")).map(sub => printSheet(a, key, sub, st[sub.uid])));
        } }, "Print all marked tests"),
        h("button", { class: "btn ghost", onclick: () => {
          downloadCsv(`${a.title}.csv`, [["Student", "Class", "Status", "Score", "Out of", "%", "Minutes", "Times left screen"],
            ...students.map(s => { const sub = byUid[s.uid]; return [s.name, s.className, sub?.status || "not started", sub?.score ?? "", sub?.total ?? "", sub?.status === "submitted" ? pct(sub.score, sub.total) : "",
              sub?.submittedAt && sub?.startedAt ? Math.round((sub.submittedAt - sub.startedAt) / 60000) : "", leaveEvents(sub)]; })]);
        } }, "Download CSV"),
        h("button", { class: "btn ghost", onclick: async () => (await import("./reports.js")).questionAnalysis(a, key, subs) }, "Question analysis"),
        a.type === "test" ? h("button", { class: "btn ghost", onclick: async () => {
          await api.updateAssignment(aid, { resultsReleased: !a.resultsReleased }); toast(a.resultsReleased ? "Results hidden" : "Results released to students"); showSubmissions(aid);
        } }, a.resultsReleased ? "Hide results" : "Release results to students") : null)),
    a.type === "test" ? h("p", { class: "muted small" }, "“Left screen” counts how many times a student switched tabs, left full-screen or clicked away during the test. Open a student to see exact times.") : null,
    h("div", { class: "card scroll-x" }, h("table", { class: "table" },
      h("thead", {}, h("tr", {}, ["Student", "Class", "Status", "Score", "%", "Time", "Left screen", "Review", "Fixed mistakes", ""].map(x => h("th", {}, x)))),
      h("tbody", {}, rows))));
}

async function showReview(aid, sid) {
  shell(tabs("assignments"), h("p", { class: "muted" }, "Loading…"));
  const { a, key, subs, students } = await loadMarked(aid);
  const sub = subs.find(s => s.id === sid);
  const st = students.find(s => s.uid === sub.uid) || { name: sub.name };
  const m = markSubmission(a, key, sub);
  const overrides = { ...(sub.manualMarks || {}) };
  const qBlocks = a.questions.map((q, i) => {
    const r = m.results[q.id];
    const full = Number(q.marks) || 1;
    const inp = h("input", { type: "number", min: 0, max: full, step: "0.5", class: "narrow", value: r.marks,
      oninput: (e) => { overrides[q.id] = e.target.value === "" ? null : Number(e.target.value); } });
    return h("div", { class: "card review-q " + (r.correct === true ? "right" : r.correct === false ? "wrong" : "check") },
      h("div", { class: "review-head" }, h("strong", {}, `Q${i + 1}.`), " ", q.text, qImage(q)),
      h("div", {}, "Answer: ", h("strong", {}, formatAnswer(q, sub.answers?.[q.id]))),
      r.correct !== true ? h("div", { class: "muted" }, "Correct: ", formatCorrect(q, key?.answers?.[q.id])) : null,
      r.needsReview ? h("div", { class: "chip amber" }, "Didn't match an accepted answer — please check") : null,
      h("div", { class: "row" }, h("label", { class: "inline" }, "Marks", inp, ` / ${full}`), r.overridden ? h("span", { class: "muted small" }, "(marked by you)") : null));
  });
  const ev = (sub.events || []).filter(e => e.type !== "start");
  shell(tabs("assignments"),
    h("div", { class: "page-head" },
      h("div", {}, h("button", { class: "linkish", onclick: () => showSubmissions(aid) }, "← All results"),
        h("h1", {}, st.name), h("p", { class: "muted" }, `${a.title} · ${m.score} / ${m.total} (${pct(m.score, m.total)}%) · submitted ${fmtDateTime(sub.submittedAt)}`)),
      h("div", { class: "row" },
        h("button", { class: "btn secondary", onclick: () => doPrint([printSheet(a, key, sub, st)]) }, "Print"),
        h("button", { class: "btn", onclick: (e) => busy(e.target, async () => {
          const auto = markSubmission(a, key, { ...sub, manualMarks: {} });
          const mm = {};
          for (const [qid, v] of Object.entries(overrides)) if (v !== null && v !== undefined && v !== auto.results[qid]?.marks) mm[qid] = v;
          const nm = markSubmission(a, key, { ...sub, manualMarks: mm });
          await api.updateSubmission(sub.id, { manualMarks: mm, marks: nm.marks, score: nm.score, total: nm.total, needsReview: nm.needsReview, markedAt: Date.now() });
          toast("Marks saved", "good"); showReview(aid, sid);
        }) }, "Save marks"))),
    a.type === "test" ? h("div", { class: "card " + (ev.length ? "warn-card" : "") },
      h("strong", {}, ev.length ? `⚠ Left the test screen ${ev.length} time${ev.length === 1 ? "" : "s"}` : "✓ Stayed on the test screen the whole time"),
      ev.length ? h("ul", { class: "small" }, ev.slice(0, 50).map(e => h("li", {}, `${new Date(e.t).toLocaleTimeString()} — ${EVENT_LABEL[e.type] || e.type}`))) : null) : null,
    qBlocks);
}
const EVENT_LABEL = { left: "switched tab / left the page", blur: "clicked outside the test window", exitfs: "exited full-screen", paste: "tried to copy or paste", menu: "tried to right-click", start: "started" };

// Shrinks a photo so it loads fast on phones and fits the database (under ~700 KB).
async function shrinkPicture(file) {
  if (!/^image\//.test(file.type)) throw new Error("Please choose a picture (JPG or PNG).");
  const bmp = await createImageBitmap(file); let max = 1400, qual = 0.82, out = "";
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    out = c.toDataURL("image/jpeg", qual); if (out.length < 700000) return out; max *= 0.75; qual -= 0.08;
  }
  return out;
}
// "Replace": shows similar questions (same topic first) from the library, question bank and your past papers.
async function replaceQuestion(a, key, classes, i, btn) {
  const q = a.questions[i];
  btn.disabled = true; btn.textContent = "Finding…";
  let list = [];
  try { const lib = await import("./library.js"); list = await lib.replacementsFor(curSubject(), q, { newId, api }); } catch (e) { console.error(e); }
  btn.disabled = false; btn.textContent = "Replace";
  const back = h("div", { class: "modal-back", role: "dialog", "aria-modal": "true" }); const close = () => back.remove();
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  const use = (it) => { const marks = q.marks; delete key[q.id]; it.q.marks = q.type === "short" ? it.q.marks : marks || it.q.marks; a.questions[i] = it.q; key[it.q.id] = it.k; close(); renderEditor(a, key, classes); toast(`Question ${i + 1} replaced`); };
  back.append(h("div", { class: "modal" }, h("div", { class: "modal-head" }, h("h2", {}, `Replace question ${i + 1}`), h("button", { class: "btn tiny ghost", onclick: close }, "Close")),
    h("p", { class: "muted small" }, q.lesson ? `Similar questions on ${TOPIC_INDEX[q.lesson]?.title || "this topic"}.` : "Tip: choose a “Lesson to revise” for this question to see questions on the same topic first."),
    list.length ? h("div", { class: "replace-list" }, list.map(it => h("div", { class: "card replace-item" },
      h("div", { class: "strong" }, it.q.text), it.q.type === "mcq" ? h("ol", { type: "A", class: "lib-opts" }, it.q.options.map((o, j) => h("li", { class: j === it.k.answer ? "right" : "" }, o))) : h("div", { class: "muted small" }, it.k.explanation),
      h("div", { class: "row" }, h("span", { class: "muted small grow" }, it.from + (it.q.topic ? " · " + it.q.topic : "")), h("button", { class: "btn small", onclick: () => use(it) }, "Use this")))))
      : h("p", {}, "No similar questions found. You can type a new one, or use “Make a quiz from…” above to write some with Prof. Atom.")));
  document.body.append(back);
}
async function printAssignment(aid) {
  const [a, k] = await Promise.all([api.getAssignment(aid), api.getKey(aid)]);
  const m = await import("./printables.js"); m.openPrintDialog(a, k?.answers || {}, { api, toast });
}
function printSheet(a, key, sub, student) {
  const m = sub.manual ? null : markSubmission(a, key, sub);
  const score = sub.score ?? m?.score ?? 0, total = sub.total ?? m?.total ?? 0;
  const ev = leaveEvents(sub);
  return h("div", { class: "sheet" },
    h("div", { class: "sheet-head" },
      h("div", {}, h("div", { class: "sheet-school" }, SITE.title), h("div", { class: "sheet-title" }, a.title),
        h("div", {}, `Name: `, h("strong", {}, student?.name || sub.name || ""), student?.className ? `   Class: ${student.className}` : ""),
        h("div", { class: "small" }, `Submitted: ${fmtDateTime(sub.submittedAt)}`)),
      h("div", { class: "score-box" }, h("div", { class: "score-big" }, `${score}/${total}`), h("div", {}, pct(score, total) + "%"))),
    a.type === "test" ? h("div", { class: "small sheet-integrity" }, ev ? `Left the test screen ${ev} time(s).` : "Stayed on the test screen throughout.") : null,
    (a.questions || []).map((q, i) => {
      const r = m?.results?.[q.id] || { marks: 0 };
      const ans = sub.answers?.[q.id];
      const full = Number(q.marks) || 1;
      return h("div", { class: "sheet-q" },
        h("div", { class: "sheet-q-head" },
          h("span", {}, h("strong", {}, `${i + 1}. `), q.text),
          h("span", { class: "sheet-mark " + (r.marks === full ? "ok" : r.marks === 0 ? "no" : "part") }, (r.marks === full ? "✔ " : r.marks === 0 ? "✘ " : "◐ ") + `${r.marks}/${full}`)),
        q.type === "mcq"
          ? h("ol", { class: "sheet-opts", type: "A" }, q.options.map((o, j) => h("li", {
              class: (Number(ans) === j ? "picked " : "") + (Number(key?.answers?.[q.id]?.answer) === j ? "correct" : "") }, o,
              Number(ans) === j ? "  ← student's answer" : "")))
          : h("div", {}, "Answer: ", h("strong", {}, formatAnswer(q, ans))),
        r.marks < full ? h("div", { class: "sheet-correct" }, "Correct answer: ", formatCorrect(q, key?.answers?.[q.id])) : null);
    }),
    h("div", { class: "sheet-foot" }, h("span", {}, "Teacher's signature: ______________________"), h("span", {}, "Parent's signature: ______________________")));
}

// ------------------------------------------------------------------ gradebook
async function gradebookData(classId) {
  const [all, students, subs] = await Promise.all([api.listAssignments(), api.listStudents(classId), api.listSubmissionsForClass(classId)]);
  const assigns = all.filter(a => (a.classIds || []).includes(classId)).sort((x, y) => (x.createdAt || 0) - (y.createdAt || 0));
  const map = {};
  for (const s of subs) map[s.aid + "_" + s.uid] = s;
  return { assigns, students, map };
}
async function exportGradebookCsv(classId, cls) {
  const { assigns, students, map } = await gradebookData(classId);
  const rows = [["Student", "Username", ...assigns.map(a => `${a.title} (%)`), "Average %"]];
  for (const s of students) {
    const vals = assigns.map(a => { const x = map[a.id + "_" + s.uid]; return x?.status === "submitted" && x.total ? pct(x.score, x.total) : ""; });
    const nums = vals.filter(v => v !== "");
    rows.push([s.name, usernameOf(cls.code, s.studentNo), ...vals, nums.length ? Math.round(nums.reduce((t, v) => t + v, 0) / nums.length) : ""]);
  }
  downloadCsv(`${cls.name} gradebook.csv`, rows);
}
async function showGradebook(classId) {
  api.forgetCache?.(); // marks change as students submit: always show the latest
  shell(tabs("gradebook"), h("p", { class: "muted" }, "Loading…"));
  const classes = await api.listClasses();
  if (!classes.length) return shell(tabs("gradebook"), h("h1", {}, "Gradebook"), quickClass(() => showGradebook(), "The gradebook shows marks for a class. Make a class first."));
  classId = classId || classes.find(c => !c.archived)?.id || classes[0].id;
  const cls = classes.find(c => c.id === classId);
  const { assigns, students, map } = await gradebookData(classId);
  const sel = h("select", { onchange: (e) => showGradebook(e.target.value) },
    classes.map(c => h("option", { value: c.id, selected: c.id === classId }, c.name + (c.archived ? " (archived)" : ""))));
  const cellClass = (p) => (p >= 75 ? "g-hi" : p >= 50 ? "g-mid" : "g-lo");
  const body = students.map(s => {
    const nums = [];
    const cells = assigns.map(a => {
      const x = map[a.id + "_" + s.uid];
      if (!x) return h("td", { class: "muted center" }, "—");
      if (x.status !== "submitted") return h("td", { class: "muted center" }, "…");
      const p = x.total ? pct(x.score, x.total) : 0; nums.push(p);
      return h("td", { class: "center " + cellClass(p), title: `${x.score}/${x.total}` },
        h("button", { class: "cell-btn", onclick: () => a.type === "paper" ? showSubmissions(a.id) : showReview(a.id, x.id) }, p + "%"));
    });
    const avg = nums.length ? Math.round(nums.reduce((t, v) => t + v, 0) / nums.length) : null;
    return h("tr", { class: s.status === "graduated" ? "dim" : "" }, h("td", { class: "sticky-col" }, s.name), cells,
      h("td", { class: "center strong " + (avg !== null ? cellClass(avg) : "") }, avg !== null ? avg + "%" : "—"));
  });
  shell(tabs("gradebook"),
    h("div", { class: "page-head" }, h("h1", {}, "Gradebook"),
      h("div", { class: "row" }, sel, h("button", { class: "btn ghost", onclick: () => exportGradebookCsv(classId, cls) }, "Download CSV"),
        h("button", { class: "btn ghost", onclick: async () => (await import("./reports.js")).topicReport(api, { cls, assigns, students, map }) }, "Topic report"),
        h("button", { class: "btn ghost", onclick: async (e) => busy(e.target, async () => (await import("./reports.js")).parentReports(api, { cls, assigns, students: students.filter(s => s.status !== "graduated"), map })) }, "Parent reports"))),
    h("p", { class: "muted small" }, "Click a score to open and mark that student's work. “…” = started but not submitted, “—” = not started. For paper tests, click a paper test's title to type in scores."),
    students.length && assigns.length ? h("div", { class: "card scroll-x" }, h("table", { class: "table gradebook" },
      h("thead", {}, h("tr", {}, h("th", { class: "sticky-col" }, "Student"),
        assigns.map(a => h("th", {}, h("button", { class: "linkish", onclick: () => showSubmissions(a.id) }, a.title), h("div", { class: "muted small" }, TYPE_LABEL[a.type]))),
        h("th", {}, "Average"))),
      h("tbody", {}, body))) : h("p", { class: "empty" }, "Scores will appear here once you have students and assignments."));
}

// ================================================================== STUDENT
async function showStudentHome() {
  shell(tabs("home"), h("p", { class: "muted" }, "Loading…"));
  const list = await api.listAssignments();
  const subs = {};
  // One query for all of this student's work (instead of one read per assignment), plus class notices.
  const [mine, notices] = await Promise.all([api.listMySubmissions ? api.listMySubmissions().catch(() => null) : null, api.listNotices ? api.listNotices().catch(() => []) : []]);
  if (mine) for (const x of mine) subs[x.aid] = x;
  else await Promise.all(list.map(async a => { subs[a.id] = await api.getMySubmission(a.id); }));
  const recent = (notices || []).filter(n => !n.createdAt || Date.now() - n.createdAt < 30 * 86400000).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
  const item = (a) => {
    const s = subs[a.id];
    let status, action = "Start";
    if (a.type === "paper") { status = s ? h("span", { class: "chip green" }, `${s.score}/${s.total} · ${pct(s.score, s.total)}%`) : h("span", { class: "chip grey" }, "Paper test"); action = null; }
    else if (!s) status = h("span", { class: "chip grey" }, "Not started");
    else if (s.status !== "submitted") { status = h("span", { class: "chip amber" }, "In progress"); action = "Continue"; }
    else {
      action = "See results";
      status = a.type === "test" && !a.resultsReleased ? h("span", { class: "chip blue" }, "Submitted — waiting for results")
        : h("span", { class: "chip green" }, s.total ? `${s.score}/${s.total} · ${pct(s.score, s.total)}%` : "Submitted");
    }
    return h("div", { class: "card assign-row" },
      h("div", { class: "grow" },
        h("div", { class: "assign-title" }, a.title, h("span", { class: "chip " + (a.type === "test" || a.type === "paper" ? "red" : "blue") }, TYPE_LABEL[a.type])),
        h("div", { class: "muted small" }, a.type === "paper" ? "" : `${a.questions.length} questions`, a.dueDate ? " · due " + fmtDate(new Date(a.dueDate).getTime()) : "",
          a.settings?.timeLimitMin ? ` · ${a.settings.timeLimitMin} min time limit` : ""),
        status),
      action ? h("button", { class: "btn", onclick: () => (s?.status === "submitted" ? showResults(a.id) : showTake(a.id)) }, action) : null);
  };
  const todo = list.filter(a => a.type !== "paper" && subs[a.id]?.status !== "submitted");
  const done = list.filter(a => !todo.includes(a));
  shell(tabs("home"), h("section", { class: "hero small-hero" }, h("div", { class: "hero-avatar", id: "hero-avatar" }),
      h("div", {}, h("h1", {}, `Hi, ${user.name.split(" ")[0]}!`), h("p", { class: "lead" }, todo.length ? `You have ${todo.length} thing${todo.length === 1 ? "" : "s"} to do.` : "You're all caught up."))),
    h("div", { id: "home-strip" }),
    recent.length ? h("section", { class: "card notices" }, h("h2", {}, "Notices from your teacher"), recent.map(n => h("div", { class: "notice-row" }, h("div", {}, n.text), h("div", { class: "muted small" }, n.createdAt ? fmtDate(n.createdAt) : "")))) : null,
    h("h2", {}, "To do"), todo.length ? todo.map(item) : h("p", { class: "empty art-done" }, "Nothing to do right now. New work from your teacher will show here."),
    done.length ? [h("h2", {}, "Done"), done.map(item)] : null);
  // streak, exam countdown and the next dates (loaded after the page shows, so it stays fast)
  Promise.all([import("./progress.js"), import("./calendar.js"), api.getStudy ? api.getStudy().catch(() => null) : null, api.listEvents ? api.listEvents().catch(() => []) : []]).then(([P, C, study, events]) => {
    const strip = document.getElementById("home-strip"); if (!strip) return;
    const streak = P.streakOf(study?.days || []), exam = P.examDateOf(events, study, user.subject || "chemistry");
    const soon = C.allDates(events, list, { forStudent: true, subs }).filter(e => e.date >= P.ymd() && e.date <= P.addDays(P.ymd(), 7)).slice(0, 4);
    strip.replaceChildren(h("button", { class: "card home-strip", onclick: () => showProgress() },
        h("span", {}, h("strong", {}, streak ? `🔥 ${streak}-day streak` : "Start a streak today"), h("span", { class: "muted small" }, " · do some work every day")),
        exam ? h("span", {}, h("strong", {}, `${Math.max(0, P.daysBetween(P.ymd(), exam.date))} days`), h("span", { class: "muted small" }, " to CXC")) : h("span", { class: "muted small" }, "Set your exam date"),
        h("span", { class: "linkish" }, "My progress, revision plan and mock exams")),
      soon.length ? h("section", { class: "card" }, h("h2", {}, "Coming up this week"), soon.map(e => h("div", { class: "plan-row" }, h("span", { class: "chip " + (C.KINDS[e.kind]?.[1] || "grey") }, C.KINDS[e.kind]?.[0] || "Date"),
        h("strong", { class: "grow" }, e.title), h("span", { class: "muted small" }, new Date(e.date + "T12:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }))))) : "");
    C.checkReminders(api, user, list, subs);
  }).catch(() => {});
  const av = new Avatar(document.getElementById("hero-avatar"));
  av.say(todo.length ? "Pick something from your list and let's get started. Stuck? Open Lessons, or ask me anything in the Ask tab!" : "You're all caught up! Why not explore a lesson or try the Virtual lab?");
}

async function askTutor(av, payload) {
  av.thinking();
  let text;
  if (api.tutorAvailable) {
    try { text = await api.askTutor(payload); }
    catch (e) { text = localTutor(payload) + "\n(The AI tutor is busy right now, so this is your teacher's explanation.)"; }
  } else text = localTutor(payload);
  return text;
}
function tutorQuestion(q) {
  return { question: q.text, topic: q.topic || "", options: q.type === "mcq" ? q.options.map((o, i) => `${LETTERS[i]}. ${o}`) : undefined, unit: q.unit || "" };
}

async function showTake(aid) {
  shell(h("p", { class: "muted" }, "Loading…"));
  const a = await api.getAssignment(aid);
  if (!a) return showStudentHome();
  let sub = await api.getMySubmission(aid);
  if (sub?.status === "submitted") return showResults(aid);
  const isTest = a.type === "test";
  const limit = a.settings?.timeLimitMin || 0;

  if (!sub && (isTest || limit)) {
    const goBtn = h("button", { class: "btn big" }, isTest ? "Start test" : "Start");
    shell(h("button", { class: "linkish", onclick: showStudentHome }, "← Back"),
      h("div", { class: "card intro" }, h("h1", {}, a.title),
        h("p", {}, `${a.questions.length} questions · ${a.questions.reduce((t, q) => t + (Number(q.marks) || 1), 0)} marks` + (limit ? ` · ${limit} minutes` : "")),
        isTest ? h("div", { class: "rules" }, h("h3", {}, "Test rules"), h("ul", {},
          h("li", {}, "The test opens full-screen. Stay on this screen until you submit."),
          h("li", {}, "Switching tabs or apps, clicking away, or leaving full-screen is recorded and your teacher will see it."),
          h("li", {}, "Copy and paste are turned off. You get one attempt."),
          limit ? h("li", {}, `The timer starts when you click Start. Your answers are submitted automatically when time runs out.`) : null,
          h("li", {}, "Your answers save automatically as you go."))) :
          h("p", {}, `The timer starts when you click Start.`),
        goBtn));
    goBtn.addEventListener("click", () => busy(goBtn, async () => {
      if (isTest) { try { await document.documentElement.requestFullscreen?.(); } catch (e) {} }
      sub = await api.startSubmission(a, makeOrder(a));
      renderTake(a, sub);
    }));
    return;
  }
  if (!sub) sub = await api.startSubmission(a, makeOrder(a));
  renderTake(a, sub);
}
function makeOrder(a) {
  const ids = a.questions.map(q => q.id);
  const o = {};
  for (const q of a.questions) if (q.type === "mcq") o[q.id] = a.settings?.shuffleOptions ? shuffled(q.options.map((_, i) => i)) : q.options.map((_, i) => i);
  return { q: a.settings?.shuffleQuestions ? shuffled(ids) : ids, o };
}

function renderTake(a, sub) {
  const isTest = a.type === "test";
  const limit = a.settings?.timeLimitMin || 0;
  const answers = { ...(sub.answers || {}) };
  const events = [...(sub.events || [])];
  const qById = Object.fromEntries(a.questions.map(q => [q.id, q]));
  const order = (sub.order?.q || a.questions.map(q => q.id)).filter(id => qById[id]);
  for (const q of a.questions) if (!order.includes(q.id)) order.push(q.id);
  let submitted = false;
  const saveState = h("span", { class: "save-state muted small" }, "");
  let saveTimer = null, retryTimer = null;
  // Auto-save: every change is kept on this device straight away, then saved online. If the internet drops,
  // the device copy is kept and sent again as soon as the connection is back, so no answers are lost.
  const localKey = `ans:${user.uid}:${a.id}`;
  const local = readDraft(localKey);
  if (local?.state && typeof local.state === "object") { Object.assign(answers, local.state); }
  const saveNow = async () => {
    clearTimeout(retryTimer);
    if (submitted) return;
    try { await api.saveMyAnswers(a.id, answers, isTest ? events : null); clearDraft(localKey); saveState.textContent = "✓ Saved"; }
    catch (e) { saveState.textContent = "Saved on this device. Will save online when the internet is back."; retryTimer = setTimeout(saveNow, 20000); }
  };
  const saveSoon = () => {
    try { localStorage.setItem("mcks-draft:" + localKey, JSON.stringify({ t: Date.now(), state: answers })); } catch (e) {}
    saveState.textContent = "Saving…";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 1200);
  };
  const onOnline = () => { if (readDraft(localKey)) saveNow(); };
  window.addEventListener("online", onOnline);
  if (local?.state) setTimeout(saveSoon, 300);
  const progress = h("span", { class: "muted small" });
  const updateProgress = () => { progress.textContent = `${order.filter(id => isAnswered(qById[id], answers[id])).length} of ${order.length} answered`; };

  const avHolder = !isTest && a.settings?.tutor ? h("div", { class: "side-avatar" }) : null;
  let av = null;

  const qEl = (id, n) => {
    const q = qById[id];
    let input;
    if (q.type === "mcq") {
      const perm = sub.order?.o?.[id] || q.options.map((_, i) => i);
      input = h("div", { class: "options" }, perm.map((orig, pos) => h("label", { class: "option" },
        h("input", { type: "radio", name: "a-" + id, checked: answers[id] === orig,
          onchange: () => { answers[id] = orig; saveSoon(); updateProgress(); } }),
        h("span", { class: "opt-letter" }, LETTERS[pos]), h("span", {}, q.options[orig]))));
    } else if (q.type === "numeric") {
      input = h("div", { class: "row" }, h("input", { type: "text", inputmode: "decimal", class: "num-in", value: answers[id] ?? "", placeholder: "Your answer",
        oninput: (e) => { answers[id] = e.target.value; saveSoon(); updateProgress(); } }), q.unit ? h("span", {}, q.unit) : null);
    } else {
      input = h("textarea", { rows: q.long ? 6 : 2, value: answers[id] ?? "", placeholder: "Your answer",
        oninput: (e) => { answers[id] = e.target.value; saveSoon(); updateProgress(); } });
    }
    return h("div", { class: "card q" },
      h("div", { class: "q-head" }, h("span", { class: "q-num" }, n), h("div", { class: "q-text" }, q.text, qImage(q)), h("span", { class: "muted small nowrap" }, `${q.marks || 1} mark${(q.marks || 1) == 1 ? "" : "s"}`)),
      input,
      avHolder ? h("button", { class: "btn tiny ghost hint-btn", type: "button", onclick: async () => {
        av.say("…");
        const text = await askTutor(av, { mode: "hint", ...tutorQuestion(q), studentAnswer: isAnswered(q, answers[id]) ? formatAnswer(q, answers[id]) : "" });
        av.say(text);
        if (window.innerWidth < 900) avHolder.scrollIntoView({ behavior: "smooth", block: "start" });
      } }, `💡 Hint from ${SITE.tutorName}`) : null);
  };

  const timerEl = h("span", { class: "timer" });
  const submitBtn = h("button", { class: "btn big" }, isTest ? "Submit test" : "Submit");
  const doSubmit = async (auto = false) => {
    if (submitted) return;
    if (!auto) {
      const blank = order.filter(id => !isAnswered(qById[id], answers[id])).length;
      if (!confirm(blank ? `You have ${blank} unanswered question${blank === 1 ? "" : "s"}. Submit anyway?` : "Submit your answers? You can't change them after this.")) return;
    }
    submitted = true;
    clearTimeout(saveTimer);
    await busy(submitBtn, async () => {
      try { await api.submitMine(a.id, answers, isTest ? events : null); clearDraft(localKey); import("./progress.js").then(p => p.markActive(api, user)); }
      catch (e) { submitted = false; try { localStorage.setItem("mcks-draft:" + localKey, JSON.stringify({ t: Date.now(), state: answers })); } catch (x) {} throw new Error("Couldn't submit: check your internet and press Submit again. Your answers are kept on this device."); }
      if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) {} }
      toast(auto ? "Time's up — your answers were submitted" : "Submitted!", "good");
      showResults(a.id);
    });
  };
  submitBtn.addEventListener("click", () => doSubmit(false));

  // Anti-cheating for tests
  const overlay = h("div", { class: "overlay hidden" }, h("div", { class: "overlay-box" },
    h("h2", {}, "⚠ You left the test"), h("p", {}, "This has been recorded and your teacher will see it. Go back to the test now."),
    h("button", { class: "btn big", onclick: async () => {
      overlay.classList.add("hidden");
      try { await document.documentElement.requestFullscreen?.(); } catch (e) {}
    } }, "Return to the test")));
  let lastEvent = 0;
  const logEvent = (type) => {
    if (submitted) return;
    const now = Date.now();
    if (now - lastEvent < 1500 && type !== "paste" && type !== "menu") return; // one action = one record
    lastEvent = now;
    events.push({ type, t: now });
    saveSoon();
    if (type !== "paste" && type !== "menu") overlay.classList.remove("hidden");
    else toast("Copy, paste and right-click are turned off during tests", "bad");
  };
  const handlers = isTest ? {
    visibilitychange: () => { if (document.hidden) logEvent("left"); },
    blur: () => logEvent("blur"),
    fullscreenchange: () => { if (!document.fullscreenElement) logEvent("exitfs"); },
    copy: (e) => { e.preventDefault(); logEvent("paste"); },
    cut: (e) => { e.preventDefault(); logEvent("paste"); },
    paste: (e) => { e.preventDefault(); logEvent("paste"); },
    contextmenu: (e) => { e.preventDefault(); logEvent("menu"); },
  } : {};
  const targets = { blur: window, visibilitychange: document, fullscreenchange: document, copy: document, cut: document, paste: document, contextmenu: document };

  shell(
    h("div", { class: "take-bar" }, h("div", {}, h("strong", {}, a.title), " ", progress, " ", saveState),
      h("div", { class: "row" }, limit ? timerEl : null, isTest ? null : h("button", { class: "btn small ghost", onclick: async () => {
        clearTimeout(saveTimer); await api.saveMyAnswers(a.id, answers, null).catch(() => {}); showStudentHome();
      } }, "Save & exit"))),
    h("div", { class: avHolder ? "take-layout" : "" },
      h("div", { class: "take-main" + (isTest ? " no-select" : "") }, order.map((id, i) => qEl(id, i + 1)), h("div", { class: "center" }, submitBtn)),
      avHolder),
    overlay);
  if (avHolder) {
    av = new Avatar(avHolder);
    av.say(`Take your time. Click 💡 Hint on any question and I'll give you a nudge — without giving away the answer!`);
  }
  updateProgress();

  for (const [ev, fn] of Object.entries(handlers)) targets[ev].addEventListener(ev, fn);
  let tick = null;
  if (limit && sub.startedAt) {
    const deadline = sub.startedAt + limit * 60000;
    const upd = () => {
      const left = Math.max(0, deadline - Date.now());
      const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
      timerEl.textContent = `⏱ ${m}:${String(s).padStart(2, "0")}`;
      timerEl.classList.toggle("low", left < 120000);
      if (left <= 0) { clearInterval(tick); doSubmit(true); }
    };
    upd(); tick = setInterval(upd, 1000);
  }
  const beforeUnload = (e) => { if (!submitted) { e.preventDefault(); e.returnValue = ""; } };
  window.addEventListener("beforeunload", beforeUnload);
  cleanup = () => {
    for (const [ev, fn] of Object.entries(handlers)) targets[ev].removeEventListener(ev, fn);
    clearInterval(tick);
    window.removeEventListener("beforeunload", beforeUnload);
    clearTimeout(saveTimer); clearTimeout(retryTimer); window.removeEventListener("online", onOnline);
    if (!submitted && readDraft(localKey)) saveNow(); // leaving with unsent answers: send them now
  };
}

async function showResults(aid) {
  api.forgetCache?.(); // marks change as students submit: always show the latest
  shell(h("p", { class: "muted" }, "Loading…"));
  const a = await api.getAssignment(aid);
  const sub = await api.getMySubmission(aid);
  if (!sub || sub.status !== "submitted") return showTake(aid);
  const key = await api.getKey(aid);
  const back = h("button", { class: "linkish", onclick: showStudentHome }, "← My work");

  if (!key) {
    const released = a.type !== "test" || a.resultsReleased;
    shell(back, h("section", { class: "hero small-hero" }, h("div", { class: "hero-avatar", id: "hero-avatar" }),
      h("div", {}, h("h1", {}, a.title), h("p", { class: "lead" }, "✓ Submitted " + fmtDateTime(sub.submittedAt)),
        released && sub.total ? h("p", { class: "score-line" }, `Score: ${sub.score} / ${sub.total} (${pct(sub.score, sub.total)}%)`) : null)));
    new Avatar(document.getElementById("hero-avatar")).say(released
      ? "Your work has been handed in. Your teacher hasn't switched on answer explanations for this one."
      : "Well done for finishing! Your teacher will release the results soon — check back later.");
    return;
  }
  const m = markSubmission(a, key, sub);
  const score = sub.score ?? m.score, total = sub.total ?? m.total;
  const tutorOn = a.type === "test" ? true : a.settings?.tutor !== false;
  const avHolder = h("div", { class: "side-avatar" });
  let av;
  let history = [], current = null;
  // "Teach until I understand" review for every question the student missed
  let rv = null;
  try {
    rv = await (await import("./review.js")).setupReview({ a, sub: { ...sub, marks: sub.marks || m.marks }, key, api, toast, tutorName: SITE.tutorName,
      aiOn: tutorOn && api.tutorAvailable, askAI: (payload) => api.askTutor(payload), openLesson: (id) => showLesson(id) });
  } catch (e) { console.warn("review", e); }

  const card = (q, i) => {
    const r = m.results[q.id];
    const k = key.answers?.[q.id];
    const full = Number(q.marks) || 1;
    const marks = sub.marks?.[q.id] ?? r.marks;
    const state = marks === full ? "right" : marks === 0 ? (r.needsReview && !sub.markedAt ? "check" : "wrong") : "check";
    const pending = state === "check" && r.needsReview && !sub.markedAt;
    const el = h("div", { class: "card review-q " + state },
      h("div", { class: "review-head" }, h("span", { class: "q-num" }, i + 1), h("span", { class: "grow" }, q.text, qImage(q), q.source ? h("div", { class: "muted small" }, q.source) : null),
        h("span", { class: "mark-badge " + state }, (state === "right" ? "✔ " : state === "wrong" ? "✘ " : "? ") + `${marks}/${full}`)),
      h("div", {}, "Your answer: ", h("strong", {}, formatAnswer(q, sub.answers?.[q.id]))),
      state !== "right" ? h("div", {}, "Correct answer: ", h("strong", {}, formatCorrect(q, k))) : null,
      state === "check" && r.needsReview ? h("div", { class: "muted small" }, "Your teacher will check this answer.") : null,
      k?.explanation && state !== "right" && !(rv && !pending) ? h("details", {}, h("summary", {}, "Show worked answer"), h("p", {}, k.explanation)) : null,
      state !== "right" && tutorOn ? h("button", { class: "btn small secondary", onclick: async () => {
        current = { ...tutorQuestion(q), studentAnswer: formatAnswer(q, sub.answers?.[q.id]), correctAnswer: formatCorrect(q, k), explanation: k?.explanation || "" };
        history = [];
        if (window.innerWidth < 900) avHolder.scrollIntoView({ behavior: "smooth", block: "start" });
        const text = await askTutor(av, { mode: "explain", ...current });
        history.push({ role: "tutor", text });
        av.say(text, { allowFollowUp: true });
      } }, rv && !pending ? `Ask ${SITE.tutorName} your own question about it` : `Ask ${SITE.tutorName} why`) : null);
    if (rv && state !== "right" && !pending) el.insertBefore(rv.panel(q, el), el.lastChild?.tagName === "BUTTON" ? el.lastChild : null);
    return el;
  };
  const wrong = a.questions.filter(q => (sub.marks?.[q.id] ?? m.results[q.id].marks) < (Number(q.marks) || 1)).length;
  shell(back,
    h("div", { class: "page-head" }, h("div", {}, h("h1", {}, a.title),
      h("p", { class: "score-line" }, `${score} / ${total} · ${pct(score, total)}%`),
      !sub.markedAt && m.needsReview.length ? h("p", { class: "muted small" }, "Some short answers will be checked by your teacher, so your score may go up.") : null)),
    h("div", { class: "take-layout" }, h("div", { class: "take-main" }, rv?.header, a.questions.map(card)), avHolder));
  av = new Avatar(avHolder);
  av.onAsk = async (msg) => {
    if (!current) { av.say("Click “Ask why” on one of your questions first, then ask me anything about it."); return; }
    history.push({ role: "student", text: msg });
    const text = await askTutor(av, { mode: "followup", ...current, history: history.slice(-8), message: msg });
    history.push({ role: "tutor", text });
    av.say(text, { allowFollowUp: true });
  };
  av.say(wrong === 0 ? "Perfect score! Brilliant work." : (rv?.missed ? `You got ${a.questions.length - wrong} of ${a.questions.length} fully right. Let's fix the rest together: work through each red question — read why, then show me you understand with a check question.` : `You got ${a.questions.length - wrong} of ${a.questions.length} fully right. Click “Ask ${SITE.tutorName} why” on any question you missed and I'll explain it step by step.`));
}

// ------------------------------------------------------------------ start
async function start() {
  document.title = SITE.title;
  try {
    api = firebaseConfig ? (await import("./backend-firebase.js")).api : (await import("./backend-demo.js")).api;
  } catch (e) {
    root.replaceChildren(h("div", { class: "container" }, h("div", { class: "card" }, h("h2", {}, "Couldn't connect"),
      h("p", {}, "Check your internet connection, then reload the page. If this keeps happening, check the settings in js/config.js."),
      h("pre", { class: "small" }, String(e.message || e)))));
    return;
  }
  // Everything a teacher sees is for the subject chosen at the top of the page.
  const forSubject = (x) => (x.subject || "chemistry") === curSubject();
  const raw = { listClasses: api.listClasses, createClass: api.createClass, listAssignments: api.listAssignments, listMyLessons: api.listMyLessons,
    saveMyLesson: api.saveMyLesson, listPapers: api.listPapers, savePaper: api.savePaper, askTutor: api.askTutor, listDocs: api.listDocs, saveDoc: api.saveDoc };
  api.listAllClasses = raw.listClasses; api.listAssignmentsAll = raw.listAssignments; api.listMyLessonsAll = raw.listMyLessons; api.listPapersAll = raw.listPapers; api.listDocsAll = raw.listDocs;
  api.listClasses = async () => (await raw.listClasses()).filter(forSubject);
  api.createClass = (name) => raw.createClass(name, curSubject());
  api.listAssignments = async () => { const l = await raw.listAssignments(); return user?.role === "teacher" ? l.filter(forSubject) : l; };
  api.listMyLessons = async () => (await raw.listMyLessons()).filter(forSubject);
  api.saveMyLesson = (l) => raw.saveMyLesson({ subject: curSubject(), ...l });
  api.listPapers = async () => (await raw.listPapers()).filter(forSubject);
  api.savePaper = (p) => raw.savePaper({ subject: curSubject(), ...p });
  api.askTutor = (p) => raw.askTutor({ subject: subj().name, ...p });
  api.listDocs = async () => { const l = await raw.listDocs(); return user?.role === "teacher" ? l.filter(forSubject) : l; };
  api.saveDoc = (d) => raw.saveDoc({ subject: curSubject(), ...d });
  // Error log (the owner sees these on the Admin page) — at most 5 per visit
  let errCount = 0;
  const report = (msg, stack) => { if (errCount++ < 5 && api.logError && !/ResizeObserver|Script error/.test(msg)) api.logError({ msg, stack, page: (document.querySelector(".tab.active")?.textContent || "login") }); };
  window.addEventListener("error", (e) => report(e.message, e.error?.stack));
  window.addEventListener("unhandledrejection", (e) => report(String(e.reason?.message || e.reason), e.reason?.stack));

  (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => motion.start());
  // Escape closes the top pop-up window (print, preview, reports, settings…)
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const m = [...document.querySelectorAll(".modal-back")].pop(); if (m) { e.preventDefault(); m.remove(); } });
  // A parent's private page: read-only, no sign-in
  const parentCode = new URLSearchParams(location.search).get("parent");
  if (parentCode) { import("./parents.js").then(m => m.renderParent(root, api, parentCode)).catch(() => { root.textContent = "Couldn't load this page. Check your internet connection."; }); return; }
  api.onAuth(async (u) => {
    user = u;
    learnMod?.lessonsChanged(); // never show one person's lesson list to the next person on this device
    if (u) setTimeout(() => { import("./learn.js").then(m => { learnMod = learnMod || m; }).catch(() => {}); }, 1500);
    try {
      if (!u) return showLogin();
      if (u.role === "teacher") { if (!u.admin && api.claimAdmin) api.claimAdmin().then(ok => { if (ok) { user.admin = true; } }); return showClasses(); }
      if (u.role === "pending" || u.role === "rejected") return shell(h("div", { class: "card intro" },
        h("h1", {}, u.role === "pending" ? "Waiting for approval" : "Account not approved"),
        h("p", {}, u.role === "pending" ? `Thanks, ${u.name}! Your teacher account has been sent to the site owner. Once it's approved you can create your own classes for ${(u.subjects || []).map(x => SUBJECT[x]?.name).filter(Boolean).join(", ") || "your subjects"}. Check back later.` : "The site owner did not approve this teacher account. Contact them if you think this is a mistake."),
        h("div", { class: "row" }, h("button", { class: "btn", onclick: () => location.reload() }, "Check again"), h("button", { class: "btn ghost", onclick: () => api.signOut() }, "Sign out"))));
      if (u.role === "student") {
        if (u.status === "graduated") { await api.signOut(); toast("This account has been closed.", "bad"); return; }
        return showStudentHome();
      }
      shell(h("div", { class: "card" }, h("h2", {}, "Account not found"),
        h("p", {}, "This login is no longer active. Ask your teacher for help."),
        h("button", { class: "btn", onclick: () => api.signOut() }, "Sign out")));
    } catch (e) { console.error(e); toast(e.message || String(e), "bad"); }
  });
}
start();
