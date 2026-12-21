// Admin page (site owner only): approve new teachers and see errors people ran into.
import { SUBJECT } from "./subjects.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v; else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const when = (ms) => (ms ? new Date(ms).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");
const subjNames = (list) => ((list || []).length ? list : ["chemistry"]).map(x => SUBJECT[x]?.name).filter(Boolean).join(", ") || "Chemistry"; // no list yet = Chemistry, as everywhere else

// Database use today against the free daily limits (50,000 reads, 20,000 writes; resets at midnight Pacific = 2 or 3 AM Jamaica).
function usageCard(days) {
  const LIM = { reads: 50000, writes: 20000 };
  // The security checks Firebase runs also count as reads, so the warning starts early.
  const today = days[0], pr = today.reads / LIM.reads, pw = today.writes / LIM.writes, worst = Math.max(pr, pw);
  const bar = (label, v, lim) => { const f = Math.min(1, v / lim); return h("div", { class: "use-row" }, h("span", { class: "use-label" }, label), h("div", { class: "use-bar" }, h("span", { style: `width:${(f * 100).toFixed(1)}%`, class: f > 0.8 ? "hot" : f > 0.6 ? "warm" : "" })), h("span", { class: "use-num" }, `${v.toLocaleString()} of ${lim.toLocaleString()}`)); };
  const msg = worst > 0.8 ? "Very close to today's free limit. If it runs out, the site stops loading data until about 2–3 AM. Time to switch Firebase to the pay-as-you-go (Blaze) plan." : worst > 0.6 ? "Busy day. If this happens often, plan to switch Firebase to the pay-as-you-go (Blaze) plan." : "Comfortably within the free daily limit.";
  const week = days.slice(1).filter(d => d.reads || d.writes);
  return h("section", { class: "card" + (worst > 0.8 ? " use-hot" : "") }, h("h2", {}, "Database use today"),
    bar("Reads", today.reads, LIM.reads), bar("Writes", today.writes, LIM.writes), h("p", { class: worst > 0.6 ? "strong" : "muted small" }, msg),
    week.length ? h("p", { class: "muted small" }, "Last days: " + week.map(d => `${d.day.slice(5)}: ${d.reads.toLocaleString()} reads`).join(" · ")) : null,
    h("p", { class: "muted small" }, "Counted by the website itself; Firebase's own count is a little higher because its security checks also count. Exact figures: Firebase console → Firestore → Usage."));
}

export async function render(root, ctx) {
  if (!ctx.user.admin) { root.append(h("p", { class: "empty" }, "Only the site owner can see this page.")); return; }
  root.append(h("p", { class: "muted" }, "Loading…"));
  const [teachers, errors, usage] = await Promise.all([ctx.api.listTeachers().catch(e => { ctx.toast(e.message, "bad"); return []; }), ctx.api.listErrors().catch(() => []), ctx.api.getUsage ? ctx.api.getUsage().catch(() => null) : null]);
  const pending = teachers.filter(t => t.role === "pending"), approved = teachers.filter(t => t.role === "teacher");
  const set = (t, role, btn) => ctx.busy(btn, async () => { await ctx.api.setTeacherRole(t.uid, role); ctx.toast(role === "teacher" ? `${t.name} can now use the site` : `${t.name} was not approved`, "good"); root.replaceChildren(); render(root, ctx); });
  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "Admin"), h("p", { class: "muted" }, "Only you can see this page.")),
    usage ? usageCard(usage) : null,
    h("section", { class: "card" }, h("h2", {}, `Teachers waiting for approval (${pending.length})`),
      pending.length ? h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Name", "Email", "Subjects", ""].map(x => h("th", {}, x)))),
        h("tbody", {}, pending.map(t => h("tr", {}, h("td", {}, t.name), h("td", {}, t.email), h("td", {}, subjNames(t.subjects)),
          h("td", { class: "actions" }, h("button", { class: "btn tiny", onclick: (e) => set(t, "teacher", e.target) }, "Approve"),
            h("button", { class: "btn tiny danger", onclick: (e) => { if (confirm(`Don't approve ${t.name}?`)) set(t, "rejected", e.target); } }, "Reject"))))))
        : h("p", { class: "muted" }, "Nobody is waiting. New teachers sign up on the front page, then show up here."),
      h("p", { class: "muted small" }, "Each approved teacher gets their own private space: their own classes, students, lessons, papers and grades. Two teachers of the same subject never see each other's classes.")),
    h("section", { class: "card" }, h("h2", {}, `Teachers (${approved.length})`),
      h("table", { class: "table" }, h("thead", {}, h("tr", {}, ["Name", "Email", "Subjects", ""].map(x => h("th", {}, x)))),
        h("tbody", {}, approved.map(t => h("tr", {}, h("td", {}, t.name, t.admin ? h("span", { class: "chip blue" }, "owner") : null), h("td", {}, t.email), h("td", {}, subjNames(t.subjects)),
          h("td", { class: "actions" }, t.uid === ctx.user.uid || t.admin || t.role !== "teacher" || !ctx.openTeacherSpace ? null : h("button", { class: "btn tiny", onclick: () => ctx.openTeacherSpace(t.uid) }, "Open their space"), " ", t.uid === ctx.user.uid || t.admin ? null : h("button", { class: "btn tiny ghost", onclick: (e) => { if (confirm(`Remove ${t.name}'s access? Their classes stay saved; they just can't sign in to use them until you approve them again.`)) set(t, "pending", e.target); } }, "Remove access"))))))),
    h("section", { class: "card" }, h("h2", {}, `Error log (${errors.length})`),
      h("p", { class: "muted small" }, "Problems the website ran into for anyone using it (no student names are recorded). Send these to Claude to fix."),
      errors.length ? h("div", { class: "err-list" }, errors.slice(0, 60).map(e => h("details", { class: "err" },
        h("summary", {}, h("span", { class: "muted small" }, `${when(e.at)} · ${e.role || "visitor"} · ${e.page || ""} — `), String(e.msg || "").slice(0, 140)),
        h("pre", { class: "small" }, e.stack || "(no details)", "\n", e.ua || ""),
        h("button", { class: "btn tiny ghost", onclick: async (ev) => { await ctx.api.deleteError(e.id).catch(() => {}); ev.target.closest("details").remove(); } }, "Clear")))) : h("p", { class: "muted" }, "No errors recorded.")));
}
