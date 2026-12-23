// Calendar: tests, homework, SBA deadlines, holidays and the CXC exam date. Teachers add dates; their students
// see them (with work due dates) and can put reminders on their phones (.ics file with alarms) or on this device.
import { h } from "./sims-kit.js";
import { subjectOf } from "./subjects.js";

export const KINDS = { test: ["Test", "red"], homework: ["Homework", "blue"], sba: ["SBA deadline", "amber"], cxc: ["CXC exam", "purple"], holiday: ["No school", "grey"], other: ["Other", "green"] };
const ymd = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const parse = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const nice = (s) => parse(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const siteLink = () => location.origin + location.pathname;

/** Opens WhatsApp with a ready-made message (the person picks the chat or group). */
export function whatsapp(text) { window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener"); }

/** Events plus work due dates, as one sorted list of {date, title, kind, notes, aid?}. */
export function allDates(events = [], assignments = [], { forStudent = false, subs = {} } = {}) {
  const work = assignments.filter(a => a.dueDate && a.published !== false && (!forStudent || subs[a.id]?.status !== "submitted"))
    .map(a => ({ id: "a:" + a.id, aid: a.id, date: String(a.dueDate).slice(0, 10), title: `${a.title} (due)`, kind: a.type === "test" || a.type === "paper" ? "test" : "homework", notes: "", classIds: a.classIds || [], fromWork: true }));
  return [...events, ...work].filter(e => e.date).sort((a, b) => a.date.localeCompare(b.date));
}

// ------------------------------------------------------------------ phone calendar file (.ics) with alarms the evening before
const icsText = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
export function downloadIcs(items, name = "class-calendar") {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MCK Schools Hub//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of items) {
    const d = e.date.replace(/-/g, ""), next = ymd(parse(e.date).getTime() + 36 * 3600000).replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${String(e.id || e.title).replace(/[^\w-]/g, "")}-${d}@mckschools`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${icsText(e.title)}`, `DESCRIPTION:${icsText((e.notes ? e.notes + "\n" : "") + siteLink())}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText("Tomorrow: " + e.title)}`, "TRIGGER:-PT6H", "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const a = h("a", { href: URL.createObjectURL(blob), download: name + ".ics" }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

// ------------------------------------------------------------------ reminders on this device (shown when the site is opened)
export async function checkReminders(api, user, assignments = [], subs = {}) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted" || localStorage.getItem("mcks-remind") !== "on") return;
    const events = api.listEvents ? await api.listEvents().catch(() => []) : [];
    const today = ymd(), tomorrow = ymd(Date.now() + 86400000);
    const seenKey = "mcks-reminded:" + user.uid; let seen = {}; try { seen = JSON.parse(localStorage.getItem(seenKey) || "{}"); } catch (e) {}
    const due = allDates(events, assignments, { forStudent: user.role === "student", subs }).filter(e => (e.date === today || e.date === tomorrow) && !seen[e.id + e.date]);
    const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration().catch(() => null) : null;
    for (const e of due.slice(0, 4)) {
      const body = `${e.date === today ? "Today" : "Tomorrow"}: ${e.title}`;
      if (reg?.showNotification) await reg.showNotification("MCK Schools Hub", { body, icon: "img/icon-192.png", tag: e.id });
      else new Notification("MCK Schools Hub", { body, icon: "img/icon-192.png" });
      seen[e.id + e.date] = 1;
    }
    for (const k of Object.keys(seen)) if (k.slice(-10) < today) delete seen[k];
    localStorage.setItem(seenKey, JSON.stringify(seen));
  } catch (e) { /* reminders are a bonus; never block the page */ }
}
async function turnOnReminders(ctx) {
  if (!("Notification" in window)) return ctx.toast("This browser can't show reminders. Use “Add to my phone calendar” instead.", "bad");
  const p = await Notification.requestPermission();
  if (p !== "granted") return ctx.toast("Reminders are blocked. You can allow notifications for this site in your browser settings.", "bad");
  localStorage.setItem("mcks-remind", "on"); ctx.toast("Reminders are on for this device. You'll see them when you open the site the day before.");
}

// ------------------------------------------------------------------ the page
export async function render(root, ctx) {
  const { api, user } = ctx, teacher = user.role === "teacher", subject = ctx.subject || user.subject || "chemistry";
  root.replaceChildren(h("p", { class: "muted" }, "Loading the calendar…"));
  const [events, assignments, classes, mine] = await Promise.all([api.listEvents().catch(() => []), api.listAssignments().catch(() => []),
    teacher ? api.listClasses().catch(() => []) : [], !teacher && api.listMySubmissions ? api.listMySubmissions().catch(() => []) : []]);
  const subs = Object.fromEntries((mine || []).map(s => [s.aid, s]));
  const mineEvents = events.filter(e => !e.subject || e.subject === subject);
  const items = allDates(mineEvents, assignments, { forStudent: !teacher, subs });
  const cls = Object.fromEntries(classes.map(c => [c.id, c.name]));
  let month = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();

  const gridBox = h("div");
  const drawGrid = () => {
    const y = month.getFullYear(), m = month.getMonth(), first = new Date(y, m, 1), startDow = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    const cells = []; for (let i = 0; i < startDow; i++) cells.push(h("div", { class: "cal-cell empty" }));
    for (let d = 1; d <= days; d++) {
      const key = ymd(new Date(y, m, d)), list = items.filter(e => e.date === key);
      cells.push(h("div", { class: "cal-cell" + (key === ymd() ? " today" : "") }, h("span", { class: "cal-day" }, d),
        list.map(e => h("span", { class: "cal-ev chip " + KINDS[e.kind]?.[1], title: e.title }, e.title))));
    }
    gridBox.replaceChildren(h("div", { class: "cal-head" },
      h("button", { class: "btn small secondary", "aria-label": "Previous month", onclick: () => { month = new Date(y, m - 1, 1); drawGrid(); } }, "‹"),
      h("strong", {}, first.toLocaleDateString(undefined, { month: "long", year: "numeric" })),
      h("button", { class: "btn small secondary", "aria-label": "Next month", onclick: () => { month = new Date(y, m + 1, 1); drawGrid(); } }, "›")),
      h("div", { class: "cal-grid" }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => h("div", { class: "cal-dow" }, d)), cells));
  };
  drawGrid();

  const upcoming = items.filter(e => e.date >= ymd());
  const shareText = (e) => `${subjectOf(subject).name}: ${e.title}, ${nice(e.date)}.${e.notes ? " " + e.notes : ""} ${siteLink()}`;
  const row = (e) => h("div", { class: "plan-row" }, h("span", { class: "chip " + KINDS[e.kind]?.[1] }, KINDS[e.kind]?.[0] || "Date"),
    h("div", { class: "grow" }, h("strong", {}, e.title), h("div", { class: "muted small" }, nice(e.date),
      teacher && (e.classIds || []).length ? " · " + e.classIds.map(id => cls[id] || "").filter(Boolean).join(", ") : "", e.notes ? " · " + e.notes : "")),
    teacher ? h("button", { class: "btn small ghost", onclick: () => whatsapp(shareText(e)) }, "WhatsApp") : null,
    teacher && !e.fromWork ? h("button", { class: "btn small ghost", onclick: () => form(e) }, "Edit") : null,
    teacher && !e.fromWork ? h("button", { class: "btn small ghost", onclick: async () => { if (!confirm(`Remove “${e.title}” from the calendar?`)) return; await api.deleteEvent(e.id); ctx.toast("Removed"); render(root, ctx); } }, "Remove") : null);

  const formBox = h("div");
  const form = (e = {}) => {
    const title = h("input", { type: "text", value: e.title || "", placeholder: "For example: Unit test on bonding", maxlength: 160 });
    const date = h("input", { type: "date", value: e.date || ymd() });
    const kind = h("select", {}, Object.entries(KINDS).map(([k, [label]]) => h("option", { value: k, selected: (e.kind || "test") === k }, label)));
    const notes = h("input", { type: "text", value: e.notes || "", placeholder: "Optional: what to bring, what to revise", maxlength: 600 });
    const boxes = classes.filter(c => !c.archived).map(c => h("label", { class: "check" }, h("input", { type: "checkbox", value: c.id, checked: !(e.classIds || []).length || e.classIds.includes(c.id) }), c.name));
    formBox.replaceChildren(h("section", { class: "card" }, h("h2", {}, e.id ? "Change this date" : "Add a date"),
      h("div", { class: "form-grid" }, h("label", {}, "What", title), h("label", {}, "Date", date), h("label", {}, "Type", kind), h("label", {}, "Notes", notes)),
      boxes.length ? h("div", {}, h("div", { class: "muted small" }, "Which classes see it"), h("div", { class: "row-gap" }, boxes)) : null,
      h("p", { class: "muted small" }, "Tip: add your class's CXC exam as type “CXC exam”. It sets the countdown and revision plan on every student's My progress page."),
      h("div", { class: "row-gap" }, h("button", { class: "btn", onclick: async (ev) => {
        if (!title.value.trim() || !date.value) return ctx.toast("Type what it is and pick a date", "bad");
        const ids = boxes.map(b => b.querySelector("input")).filter(i => i.checked).map(i => i.value);
        ev.target.disabled = true;
        await api.saveEvent({ id: e.id, title: title.value.trim(), date: date.value, kind: kind.value, notes: notes.value.trim(), classIds: ids.length === boxes.length ? [] : ids, subject });
        ctx.toast(e.id ? "Date changed" : "Added to the calendar"); render(root, ctx);
      } }, e.id ? "Save changes" : "Add to calendar"), h("button", { class: "btn ghost", onclick: () => formBox.replaceChildren() }, "Cancel"))));
    formBox.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "Calendar"), h("p", { class: "muted" }, teacher ? "Dates your students see: tests, homework, SBA deadlines, holidays and the CXC exam. Work with a due date appears by itself." : "Tests, homework and deadlines from your teacher.")),
    h("div", { class: "demo-buttons" },
      teacher ? h("button", { class: "btn", onclick: () => form() }, "Add a date") : null,
      h("button", { class: "btn secondary", onclick: () => upcoming.length ? downloadIcs(upcoming, "class-calendar") : ctx.toast("Nothing coming up yet", "bad") }, "Add to my phone calendar"),
      !teacher ? h("button", { class: "btn secondary", onclick: () => turnOnReminders(ctx) }, "Remind me on this device") : null),
    h("p", { class: "muted small" }, "“Add to my phone calendar” downloads a file. Open it and your phone adds every date, with a reminder the evening before."),
    formBox,
    h("section", { class: "card" }, h("h2", {}, "Coming up"), upcoming.length ? upcoming.slice(0, 30).map(row) : h("p", { class: "empty art-calendar" }, teacher ? "Nothing coming up. Press Add a date, or set a due date on any work." : "Nothing coming up. Dates from your teacher show here.")),
    h("section", { class: "card" }, gridBox));
}
