// Attendance register: tick Present / Absent / Late / Excused for each class, one record per class per month,
// with a monthly summary to print or download.
import { h } from "./sims-kit.js";

export const MARKS = { P: ["Present", "green"], A: ["Absent", "red"], L: ["Late", "amber"], E: ["Excused", "blue"] };
const ymd = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const monthOf = (date) => date.slice(0, 7);
const monthName = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });

/** Totals for one student over some month records: {P, A, L, E, days, pct} (late counts as present). */
export function totalsFor(sid, records = []) {
  const t = { P: 0, A: 0, L: 0, E: 0 };
  for (const r of records) for (const day of Object.values(r?.days || {})) if (day[sid]) t[day[sid]]++;
  const days = t.P + t.A + t.L, pct = days ? Math.round(100 * (t.P + t.L) / days) : null;
  return { ...t, days, pct };
}

function printNodes(nodes) {
  const area = document.getElementById("print-area"); if (!area) return window.print();
  area.replaceChildren(...nodes); document.body.classList.add("printing");
  const done = () => { document.body.classList.remove("printing"); area.replaceChildren(); window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done); setTimeout(() => window.print(), 150);
}
function downloadCsv(rows, name) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const a = h("a", { href: URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })), download: name }); document.body.append(a); a.click(); setTimeout(() => a.remove(), 1000);
}

export async function render(root, ctx) {
  const { api } = ctx;
  root.replaceChildren(h("p", { class: "muted" }, "Loading…"));
  const classes = (await api.listClasses()).filter(c => !c.archived);
  if (!classes.length) { root.replaceChildren(h("h1", {}, "Attendance register"), h("p", { class: "empty" }, "Make a class first (Classes & students), then come back here.")); return; }
  let classId = ctx.classId && classes.some(c => c.id === ctx.classId) ? ctx.classId : classes[0].id, date = ymd();
  let students = [], record = null, dirty = false, saveTimer = null;

  const classSel = h("select", { "aria-label": "Class", onchange: async () => { clearTimeout(saveTimer); if (dirty) await saveNow(); classId = classSel.value; load(); } }, classes.map(c => h("option", { value: c.id, selected: c.id === classId }, c.name)));
  const dateIn = h("input", { type: "date", value: date, max: ymd(), "aria-label": "Date", onchange: async () => { if (!dateIn.value) return; const old = monthOf(date); if (monthOf(dateIn.value) !== old) { clearTimeout(saveTimer); if (dirty) await saveNow(); date = dateIn.value; load(); } else { date = dateIn.value; draw(); } } });
  const body = h("div"), summary = h("div"), status = h("span", { class: "muted small" });

  const load = async () => {
    body.replaceChildren(h("p", { class: "muted" }, "Loading…"));
    [students, record] = await Promise.all([api.listStudents(classId), api.getAttendance(classId, monthOf(date))]);
    students = students.filter(s => s.status !== "graduated");
    record = record || { days: {} }; record.days = record.days || {}; dirty = false; draw(); drawSummary();
  };
  const today = () => (record.days[date] = record.days[date] || {});
  const saveNow = async (btn) => {
    if (btn) btn.disabled = true;
    try { await api.saveAttendance(classId, monthOf(date), record.days); dirty = false; status.textContent = "Saved"; if (btn) ctx.toast("Attendance saved"); }
    catch (e) { ctx.toast(e.message || "Couldn't save. Check your internet and try again.", "bad"); }
    if (btn) btn.disabled = false; drawSummary();
  };
  // saves by itself a few seconds after the last tap
  const changed = () => { dirty = true; status.textContent = "Saving…"; draw(); clearTimeout(saveTimer); saveTimer = setTimeout(() => { if (dirty) saveNow(); }, 2500); };
  const draw = () => {
    const day = record.days[date] || {};
    const marked = students.filter(s => day[s.uid]).length;
    body.replaceChildren(
      students.length ? h("div", { class: "row-gap" },
        h("button", { class: "btn small secondary", onclick: () => { const d = today(); for (const s of students) if (!d[s.uid]) d[s.uid] = "P"; changed(); } }, "Mark everyone else present"),
        h("span", { class: "muted small" }, `${marked} of ${students.length} marked for ${new Date(date + "T12:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}`)) : h("p", { class: "empty" }, "No students in this class yet."),
      h("div", { class: "att-list" }, students.map(s => h("div", { class: "att-row" }, h("span", { class: "grow" }, h("strong", {}, s.name), h("span", { class: "muted small" }, ` #${s.studentNo || ""}`)),
        h("span", { class: "att-btns", role: "group", "aria-label": "Attendance for " + s.name }, Object.entries(MARKS).map(([k, [label, col]]) =>
          h("button", { class: "att-btn " + col + (day[s.uid] === k ? " on" : ""), "aria-pressed": day[s.uid] === k ? "true" : "false", title: label,
            onclick: () => { const d = today(); d[s.uid] = d[s.uid] === k ? undefined : k; if (!d[s.uid]) delete d[s.uid]; changed(); } }, k)))))),
      students.length ? h("div", { class: "row-gap" }, h("button", { class: "btn", onclick: (e) => saveNow(e.target) }, "Save register"), status) : "");
  };
  const drawSummary = () => {
    const m = monthOf(date), dates = Object.keys(record.days).filter(d => Object.keys(record.days[d]).length).sort();
    const rows = students.map(s => ({ s, t: totalsFor(s.uid, [record]) }));
    const table = h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Student", "Present", "Late", "Absent", "Excused", "Attendance"].map(x => h("th", {}, x)))),
      h("tbody", {}, rows.map(({ s, t }) => h("tr", {}, h("td", {}, s.name), h("td", {}, t.P), h("td", {}, t.L), h("td", {}, t.A), h("td", {}, t.E), h("td", {}, t.pct === null ? "—" : h("strong", { class: t.pct < 80 ? "error" : "" }, t.pct + "%"))))));
    const cname = classes.find(c => c.id === classId)?.name || "";
    summary.replaceChildren(h("h2", {}, `Summary: ${monthName(m)}`), h("p", { class: "muted small" }, `${dates.length} school day${dates.length === 1 ? "" : "s"} marked. Late counts as present. Below 80% is shown in red.`), table,
      h("div", { class: "row-gap" },
        h("button", { class: "btn small secondary", onclick: () => printNodes([h("div", { class: "qp" }, h("h1", {}, `Attendance: ${cname}`), h("p", {}, monthName(m)), table.cloneNode(true))]) }, "Print summary"),
        h("button", { class: "btn small secondary", onclick: () => downloadCsv([["Student", "Date", "Mark"], ...students.flatMap(s => dates.filter(d => record.days[d][s.uid]).map(d => [s.name, d, MARKS[record.days[d][s.uid]][0]]))], `attendance-${cname}-${m}.csv`.replace(/[^\w.-]+/g, "-")) }, "Download (CSV)")));
  };

  root.replaceChildren(h("div", { class: "page-head" }, h("h1", {}, "Attendance register"), h("p", { class: "muted" }, "Pick a class and a day, tap P (present), A (absent), L (late) or E (excused), then save.")),
    h("section", { class: "card" }, h("div", { class: "row-gap" }, h("label", {}, "Class ", classSel), h("label", {}, "Day ", dateIn)), body),
    h("section", { class: "card" }, summary));
  await load();
  window.onbeforeunload = () => (dirty ? "You have attendance that isn't saved." : undefined);
}
