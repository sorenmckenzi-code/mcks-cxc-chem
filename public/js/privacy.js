// Privacy notice, in plain language (Jamaica's Data Protection Act, 2020 asks for this kind of openness).
import { SITE } from "./config.js";
function h(tag, attrs = {}, ...kids) { const el = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v); else if (k === "class") el.className = v; else el.setAttribute(k, v); } for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c))); return el; }

const SECTIONS = [
  ["Who runs this site", [`${SITE.title} is a free learning website for CSEC classes. It is run by the teacher who set it up (the site owner). Each teacher who uses it is responsible for their own classes.`]],
  ["What we keep", [
    "Teachers: name, email address, the subjects they teach, and the work they create (classes, lessons, quizzes, tests, documents, past papers).",
    "Students: first and last name as typed by their teacher, class, a username and pass key made by the site (no email address is needed), and their answers, marks and progress.",
    "Revision plans, mock exam results and streaks from My progress, and attendance marks entered by the teacher.",
    "A small log of website errors (what went wrong and on which page, never student names), and a count of how much the database is used each day.",
  ]],
  ["Who can see it", [
    "A student sees only their own work, marks and the lessons and handouts their teacher shares.",
    "A teacher sees only their own classes and students. Other teachers cannot see them, even in the same subject.",
    "The site owner can open any teacher's space to help them or fix problems.",
    "If a teacher makes a parent page, anyone with that page's private link can see that one student's first name, last initial, marks, missing work, attendance and predicted grade, but nothing else. The teacher can switch a link off at any time.",
    "Lessons or quizzes a teacher chooses to share go to other approved teachers. Students, classes and marks are never shared.",
    "Nobody else. Information is never sold, and there are no advertisements or tracking cookies.",
  ]],
  ["Prof. Atom and the AI helper", [
    "When someone asks Prof. Atom a question, or uses the AI tools, the question text is sent to an AI service (Cloudflare Workers AI) to write the answer. Student names, marks and logins are never sent.",
    "The natural voice turns lesson text into speech the same way. Only the lesson text is sent.",
  ]],
  ["Where it is stored", [
    "Accounts and work are stored with Google Firebase. The website itself is served by GitHub Pages. Pictures and voice clips may also be kept on your own device so pages load faster, and unsaved work is kept on your device so it isn't lost.",
  ]],
  ["How long we keep it", [
    "Work stays until the teacher deletes it. When students graduate, their teacher can archive the class: graduated students can no longer sign in.",
  ]],
  ["Your choices", [
    "Students and parents can ask the teacher to correct a name, or to remove a student's account and work.",
    "Teachers can ask the site owner to remove their account and everything in it.",
    "Questions or concerns: speak to the teacher, who can pass them on to the site owner.",
  ]],
];

export function render(root, ctx = {}) {
  root.replaceChildren(
    ctx.back ? h("button", { class: "linkish", onclick: ctx.back }, "← Back") : null,
    h("div", { class: "page-head" }, h("h1", {}, "Privacy"), h("p", { class: "muted" }, "What this site keeps about teachers and students, who can see it, and what you can ask for. Plain language, no small print.")),
    ...SECTIONS.map(([t, ps]) => h("section", { class: "card" }, h("h2", {}, t), ps.length > 1 ? h("ul", {}, ps.map(p => h("li", {}, p))) : h("p", {}, ps[0]))),
    h("p", { class: "muted small" }, "Last updated: December 2026."));
}
