// Parent pages: a private, read-only link for each student's parent or guardian (no sign-in).
// The teacher presses "Make / update" and the site saves a snapshot (marks, missing work, attendance,
// predicted grade) under an unguessable code. Removing the link switches the page off at once.
import { h } from "./sims-kit.js";
import { subjectOf } from "./subjects.js";
import { predict, gradeFor } from "./progress.js";
import { totalsFor } from "./attendance.js";
import { whatsapp } from "./calendar.js";

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return [...b].map(x => ALPHA[x % ALPHA.length]).join(""); };
export const parentLink = (code) => `${location.origin}${location.pathname}?parent=${code}`;
const shortName = (n) => { const p = String(n || "").trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || "Student"; };
const ymd = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const monthsBack = (n) => { const out = [], d = new Date(); d.setDate(1); for (let i = 0; i < n; i++) { out.push(ymd(d).slice(0, 7)); d.setMonth(d.getMonth() - 1); } return out; };

/** Builds the snapshot a parent sees for one student. */
function snapshot({ s, cls, assigns, subsByStudent, study, attendance, teacherName }) {
  const subs = subsByStudent[s.uid] || {}, today = ymd();
  const work = assigns.map(a => {
    const x = subs[a.id], due = a.dueDate ? String(a.dueDate).slice(0, 10) : "";
    let status = "to do";
    if (a.type === "paper") status = x && x.total ? "done" : "not marked yet";
    else if (x?.status === "submitted") status = due && x.submittedAt && ymd(x.submittedAt) > due ? "late" : "done";
    else if (due && due < today) status = "missing";
    else if (x) status = "in progress";
    const shown = x && x.total > 0 && (x.status === "submitted" || a.type === "paper") && !(a.type === "test" && !a.resultsReleased) && !x.needsReview;
    return { title: a.title, type: a.type, due, status, score: shown ? x.score : null, total: shown ? x.total : null };
  }).sort((a, b) => (b.due || "").localeCompare(a.due || "")).slice(0, 40);
  const pred = predict({ assignments: assigns, subs, study });
  const att = totalsFor(s.uid, attendance);
  return { first: shortName(s.name), className: cls.name || "", subject: cls.subject || "chemistry", teacherName: teacherName || "",
    predicted: pred ? { grade: pred.grade, pct: pred.pct } : null, attendance: att.days ? { pct: att.pct, P: att.P, A: att.A, L: att.L, E: att.E } : null,
    missing: work.filter(w => w.status === "missing").length, work,
    mocks: (study?.mocks || []).slice(-3).map(m => ({ at: m.at, pct: m.pct, grade: m.grade, n: m.n })), sid: s.uid, classId: cls.id };
}

// ------------------------------------------------------------------ teacher page
export async function render(root, ctx) {
  const { api, user } = ctx;
  root.replaceChildren(h("p", { class: "muted" }, "Loading…"));
  const classes = (await api.listClasses()).filter(c => !c.archived);
  if (!classes.length) { root.replaceChildren(h("h1", {}, "Parent pages"), h("p", { class: "empty" }, "Make a class first, then come back here.")); return; }
  let classId = classes[0].id;
  const body = h("div");
  const sel = h("select", { "aria-label": "Class", onchange: () => { classId = sel.value; draw(); } }, classes.map(c => h("option", { value: c.id }, c.name)));

  const draw = async () => {
    body.replaceChildren(h("p", { class: "muted" }, "Loading…"));
    const cls = classes.find(c => c.id === classId);
    const [students0, views] = await Promise.all([api.listStudents(classId), api.listParentViews()]);
    const students = students0.filter(s => s.status !== "graduated");
    const codeOf = Object.fromEntries(views.filter(v => v.classId === classId).map(v => [v.sid, v]));
    const build = async (only) => {
      const [assignsAll, subsList, studyList, ...att] = await Promise.all([api.listAssignments(), api.listSubmissionsForClass(classId), api.listStudy ? api.listStudy().catch(() => []) : [],
        ...monthsBack(3).map(m => api.getAttendance(classId, m).catch(() => null))]);
      const assigns = assignsAll.filter(a => a.published !== false && (a.classIds || []).includes(classId));
      const subsByStudent = {}; for (const x of subsList) (subsByStudent[x.uid] = subsByStudent[x.uid] || {})[x.aid] = x;
      const studyBy = Object.fromEntries(studyList.map(x => [x.uid, x]));
      for (const s of only) {
        const code = codeOf[s.uid]?.id || newCode();
        await api.saveParentView(code, snapshot({ s, cls, assigns, subsByStudent, study: studyBy[s.uid], attendance: att.filter(Boolean), teacherName: user.name }));
      }
    };
    const copy = async (code) => { try { await navigator.clipboard.writeText(parentLink(code)); ctx.toast("Link copied"); } catch (e) { prompt("Copy this link:", parentLink(code)); } };
    body.replaceChildren(
      h("div", { class: "row-gap" }, h("button", { class: "btn", onclick: (e) => ctx.busy(e.target, async () => { await build(students); ctx.toast("Parent pages updated"); draw(); }) }, "Make or update all parent pages"),
        h("span", { class: "muted small" }, "Pages show what's true when you press this. Press it again after marking to bring them up to date.")),
      students.length ? h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Student", "Parent page", ""].map(x => h("th", {}, x)))),
        h("tbody", {}, students.map(s => { const v = codeOf[s.uid];
          return h("tr", {}, h("td", {}, s.name), h("td", { class: "small" }, v ? `Updated ${new Date(v.updatedAt || Date.now()).toLocaleDateString()}` : h("span", { class: "muted" }, "No link yet")),
            h("td", { class: "row-gap" },
              h("button", { class: "btn small secondary", onclick: (e) => ctx.busy(e.target, async () => { await build([s]); ctx.toast("Updated"); draw(); }) }, v ? "Update" : "Make link"),
              v ? h("button", { class: "btn small ghost", onclick: () => copy(v.id) }, "Copy link") : null,
              v ? h("button", { class: "btn small ghost", onclick: () => whatsapp(`Here is ${shortName(s.name)}'s private ${subjectOf(cls.subject).name} progress page. Please keep it to yourself: ${parentLink(v.id)}`) }, "WhatsApp") : null,
              v ? h("a", { class: "btn small ghost", href: parentLink(v.id), target: "_blank", rel: "noopener" }, "Open") : null,
              v ? h("button", { class: "btn small ghost", onclick: async () => { if (!confirm(`Switch off the parent page for ${s.name}? The old link will stop working.`)) return; await api.deleteParentView(v.id); ctx.toast("Link switched off"); draw(); } }, "Switch off") : null)); })))
        : h("p", { class: "empty" }, "No students in this class yet."));
  };
  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Parent pages"),
      h("p", { class: "muted" }, "Each student gets a private link for their parent or guardian. The page shows marks, missing work, attendance and a predicted grade. It is read-only and needs no password, so give each link only to that family.")),
    h("section", { class: "card" }, h("label", {}, "Class ", sel), body));
  draw();
}

// ------------------------------------------------------------------ the page a parent sees (no sign-in)
const STATUS = { done: ["Handed in", "green"], late: ["Handed in late", "amber"], missing: ["Missing", "red"], "in progress": ["Started", "amber"], "to do": ["Not due yet", "grey"], "not marked yet": ["Not marked yet", "grey"] };
export async function renderParent(root, api, code) {
  root.replaceChildren(h("main", { class: "container" }, h("p", { class: "muted" }, "Loading…")));
  let v = null; try { v = await api.getParentView(code); } catch (e) {}
  const box = h("main", { class: "container parent-page" });
  root.replaceChildren(h("header", { class: "topbar" }, h("div", { class: "brand" }, h("div", {}, h("div", { class: "brand-title" }, "MCK Schools Hub"), h("div", { class: "brand-sub" }, "Parent page")))), box);
  if (!v) { box.append(h("section", { class: "card" }, h("h1", {}, "This page isn't available"), h("p", {}, "The link may have been typed wrongly, or the teacher has switched it off. Please ask the teacher for a new link."))); return; }
  const sj = subjectOf(v.subject);
  box.append(...[
    h("div", { class: "page-head" }, h("h1", {}, `${v.first}: ${sj.name}`), h("p", { class: "muted" }, `${v.className}${v.teacherName ? " · Teacher: " + v.teacherName : ""} · Updated ${new Date(v.updatedAt || Date.now()).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}`)),
    h("div", { class: "prog-grid" },
      h("section", { class: "card prog-card" }, h("h2", {}, "Predicted grade"), v.predicted ? [h("div", { class: "prog-big grade-" + v.predicted.grade }, "Grade " + v.predicted.grade), h("div", { class: "muted small" }, `${v.predicted.pct}% average. An estimate only: CXC sets its own grade boundaries.`)] : h("p", { class: "muted" }, "Not enough marked work yet.")),
      h("section", { class: "card prog-card" }, h("h2", {}, "Missing work"), h("div", { class: "prog-big" + (v.missing ? " error" : "") }, String(v.missing)), h("div", { class: "muted small" }, v.missing ? "past the due date and not handed in" : "Nothing missing. Well done!")),
      h("section", { class: "card prog-card" }, h("h2", {}, "Attendance"), v.attendance ? [h("div", { class: "prog-big" }, v.attendance.pct + "%"), h("div", { class: "muted small" }, `Last 3 months: ${v.attendance.P} present, ${v.attendance.L} late, ${v.attendance.A} absent, ${v.attendance.E} excused`)] : h("p", { class: "muted" }, "Not recorded yet."))),
    (v.mocks || []).length ? h("section", { class: "card" }, h("h2", {}, "Mock exams"), h("table", { class: "table" }, h("tbody", {}, v.mocks.map(m => h("tr", {}, h("td", {}, new Date(m.at).toLocaleDateString()), h("td", {}, `${m.pct}% (${m.n} questions)`), h("td", {}, h("strong", {}, "Grade " + (m.grade || gradeFor(m.pct))))))))) : null,
    h("section", { class: "card" }, h("h2", {}, "Work and marks"), (v.work || []).length ? h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Work", "Due", "Status", "Mark"].map(x => h("th", {}, x)))),
      h("tbody", {}, v.work.map(w => h("tr", {}, h("td", {}, w.title), h("td", { class: "small nowrap" }, w.due ? new Date(w.due + "T12:00").toLocaleDateString() : "—"),
        h("td", {}, h("span", { class: "chip " + (STATUS[w.status]?.[1] || "grey") }, STATUS[w.status]?.[0] || w.status)),
        h("td", {}, w.total ? `${w.score}/${w.total} (${Math.round(100 * w.score / w.total)}%)` : "—"))))) : h("p", { class: "empty" }, "No work set yet.")),
    h("p", { class: "muted small" }, "This page is private to your family. Please don't share the link. Questions? Contact the teacher.")].filter(Boolean));
}
