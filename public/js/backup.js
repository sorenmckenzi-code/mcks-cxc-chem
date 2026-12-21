// Back up my work: everything in a teacher's space in one file (JSON), plus all marks as a spreadsheet (CSV).
import { h } from "./sims-kit.js";

const ymd = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const months = (n) => { const out = [], d = new Date(); d.setDate(1); for (let i = 0; i < n; i++) { out.push(ymd(d).slice(0, 7)); d.setMonth(d.getMonth() - 1); } return out; };
function download(text, name, type) {
  const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
}
const safe = async (p, fallback) => { try { return await p; } catch (e) { return fallback; } };

export async function render(root, ctx) {
  const { api, user } = ctx;
  const log = h("div", { class: "muted small", "aria-live": "polite" });
  const run = async (btn) => {
    btn.disabled = true; const say = (t) => { log.textContent = t; };
    try {
      say("Reading your classes and students…");
      const classes = await (api.listAllClasses || api.listClasses)();
      const students = {}, submissions = {}, sba = {}, attendance = {};
      for (const c of classes) {
        students[c.id] = await safe(api.listStudents(c.id), []);
        submissions[c.id] = await safe(api.listSubmissionsForClass(c.id), []);
        sba[c.id] = await safe(api.getSba ? api.getSba(c.id) : null, null);
        attendance[c.id] = (await Promise.all(months(12).map(m => safe(api.getAttendance(c.id, m), null)))).filter(Boolean);
      }
      say("Reading your work, tests and answer keys…");
      // the backup covers every subject, so read without the subject filter when the app provides it
      const assignments = await (api.listAssignmentsAll || api.listAssignments)();
      const keys = {}; for (const a of assignments) { const k = await safe(api.getKey(a.id), null); if (k) keys[a.id] = k.answers || k; }
      say("Reading your lessons, documents, papers and calendar…");
      const [lessons, docs, papers, notices, events] = await Promise.all([safe((api.listMyLessonsAll || api.listMyLessons)(), []), safe((api.listDocsAll || api.listDocs)(), []),
        safe((api.listPapersAll || api.listPapers)(), []), safe(api.listNotices(), []), safe(api.listEvents(), [])]);
      const backup = { app: "MCK Schools Hub", version: 1, made: new Date().toISOString(), teacher: { name: user.name, email: user.email || "" },
        classes, students, assignments, answerKeys: keys, submissions, lessons, documents: docs, papers, notices, events, sba, attendance };
      download(JSON.stringify(backup, null, 1), `mck-schools-backup-${ymd()}.json`, "application/json");

      // every mark, one row per student per piece of work
      const byId = Object.fromEntries(assignments.map(a => [a.id, a])), rows = [["Class", "Student", "Work", "Type", "Score", "Out of", "Percent", "Handed in"]];
      for (const c of classes) for (const s of submissions[c.id]) { const a = byId[s.aid]; if (!a) continue;
        rows.push([c.name, s.name || (students[c.id].find(x => x.uid === s.uid)?.name) || "", a.title, a.type, s.score ?? "", s.total ?? "", s.total ? Math.round(100 * s.score / s.total) : "", s.submittedAt ? ymd(s.submittedAt) : ""]); }
      download("\ufeff" + rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n"), `mck-schools-marks-${ymd()}.csv`, "text/csv");
      say(`Done: ${classes.length} classes, ${Object.values(students).flat().length} students, ${assignments.length} pieces of work, ${lessons.length} lessons and ${docs.length} documents. Two files were downloaded.`);
    } catch (e) { say(""); ctx.toast(e.message || "The backup couldn't be made. Check your internet and try again.", "bad"); }
    btn.disabled = false;
  };
  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Back up my work"),
      h("p", { class: "muted" }, "Download everything in your space: classes, students and their pass keys, work and tests with answer keys, marks, lessons, documents, past papers, calendar, attendance and SBA marks.")),
    h("section", { class: "card" },
      h("p", {}, "You get two files: a complete backup (.json) and all your marks as a spreadsheet (.csv) that opens in Excel or Google Sheets."),
      h("p", { class: "muted small" }, "The backup holds your students' pass keys, so keep it somewhere private, such as your own Google Drive. Back up at the end of each term."),
      h("button", { class: "btn", onclick: (e) => run(e.target) }, "Download my backup"), log));
}
