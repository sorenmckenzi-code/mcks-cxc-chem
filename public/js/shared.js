// Shared by teachers: lessons and quizzes/tests that teachers of the same subject choose to share.
// Sharing copies the item (pictures included); students, classes and marks are never shared.
// "Add to my space" makes the teacher's own editable draft.
import { h } from "./sims-kit.js";
import { subjectOf } from "./subjects.js";

const KEEP_OUT = ["id", "teacherUid", "classIds", "published", "resultsReleased", "createdAt", "updatedAt", "lib", "lock", "status"];
const strip = (o) => { const c = JSON.parse(JSON.stringify(o)); for (const k of KEEP_OUT) delete c[k]; return c; };

// pictures live in the teacher's own picture store, so they travel inside the shared copy as data
async function packImages(obj, api) {
  const walk = async (x) => {
    if (Array.isArray(x)) { for (const y of x) await walk(y); return; }
    if (!x || typeof x !== "object") return;
    if (x.imageId) { try { const d = await api.getImage(x.imageId); if (d) x.imageData = d; } catch (e) {} delete x.imageId; }
    for (const v of Object.values(x)) await walk(v);
  };
  await walk(obj); return obj;
}
async function unpackImages(obj, api) {
  const walk = async (x) => {
    if (Array.isArray(x)) { for (const y of x) await walk(y); return; }
    if (!x || typeof x !== "object") return;
    if (x.imageData) { try { x.imageId = await api.saveImage(x.imageData); } catch (e) {} delete x.imageData; }
    for (const v of Object.values(x)) await walk(v);
  };
  await walk(obj); return obj;
}

async function share(item, { api, toast }) {
  const sj = subjectOf(item.subject).name;
  if (!confirm(`Share “${item.title}” with every approved ${sj} teacher on the site?\n\nThey get their own copy to use and edit. Your classes, students and marks are never shared.`)) return;
  try { toast("Sharing…"); await api.shareItem(item); toast("Shared with other teachers"); }
  catch (e) { toast(e.message || "Couldn't share this", "bad"); }
}
export async function shareAssignment(a, ctx) {
  const key = await ctx.api.getKey(a.id).catch(() => null);
  const data = await packImages(strip(a), ctx.api);
  return share({ kind: "assignment", subject: a.subject || ctx.subject || "chemistry", title: a.title, type: a.type, count: (a.questions || []).length, data, key: key?.answers || key || {} }, ctx);
}
export async function shareLesson(l, ctx) {
  const data = await packImages(strip(l), ctx.api);
  return share({ kind: "lesson", subject: l.subject || ctx.subject || "chemistry", title: l.title, count: (l.blocks || []).length, data }, ctx);
}

export async function render(root, ctx) {
  const { api, user } = ctx, subject = ctx.subject || "chemistry", sj = subjectOf(subject);
  root.replaceChildren(h("p", { class: "muted" }, "Loading…"));
  let list = [];
  try { list = (await api.listShared(subject)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); }
  catch (e) { root.replaceChildren(h("p", { class: "empty" }, "The shared bank couldn't load. Check your internet and try again.")); return; }
  const stage = h("div");
  const add = async (it, btn) => {
    btn.disabled = true;
    try {
      const data = await unpackImages(JSON.parse(JSON.stringify(it.data)), api);
      if (it.kind === "lesson") await api.saveMyLesson({ ...data, subject, classIds: [], published: false, sharedFrom: it.ownerName || "" });
      else await api.saveAssignment({ ...data, subject, classIds: [], published: false, resultsReleased: false, sharedFrom: it.ownerName || "" }, JSON.parse(JSON.stringify(it.key || {})));
      ctx.lessonsChanged?.(); ctx.toast(it.kind === "lesson" ? "Added to your Lessons as a draft" : "Added to Work & tests as a draft"); btn.textContent = "Added";
    } catch (e) { btn.disabled = false; ctx.toast(e.message || "Couldn't add it", "bad"); }
  };
  const preview = async (it) => {
    stage.replaceChildren(h("p", { class: "muted" }, "Building the preview…"));
    stage.scrollIntoView({ behavior: "smooth", block: "start" });
    if (it.kind === "lesson") {
      const { renderCustomLesson } = await import("./custom-lessons.js");
      const box = h("div"); stage.replaceChildren(h("section", { class: "card" }, h("h2", {}, "Preview: " + it.title), box));
      // pictures are shown straight from the shared copy
      const data = JSON.parse(JSON.stringify(it.data)); const pics = {};
      const walk = (x) => { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== "object") return; if (x.imageData) { const k = "shared-" + Math.random().toString(36).slice(2); pics[k] = x.imageData; x.imageId = k; delete x.imageData; } Object.values(x).forEach(walk); };
      walk(data);
      const papi = { ...api, getImage: async (id) => pics[id] || api.getImage(id) };
      renderCustomLesson(box, { ...data, id: "preview" }, { ...ctx, api: papi, openLesson: null, openList: () => stage.replaceChildren() });
    } else {
      const { previewAssignment } = await import("./preview.js");
      stage.replaceChildren(); previewAssignment(JSON.parse(JSON.stringify(it.data)), JSON.parse(JSON.stringify(it.key || {})), { api });
    }
  };
  root.replaceChildren(
    h("div", { class: "page-head" }, h("h1", {}, "Shared by teachers"), h("p", { class: "muted" }, `${sj.name} lessons, quizzes and tests shared by teachers on the site. Preview anything, then add your own copy to edit and use.`)),
    h("p", { class: "muted small" }, "To share your own: in Work & tests press “Share with teachers”, or open a lesson in the editor and press “Share with teachers”."),
    list.length ? h("div", { class: "lib-grid" }, list.map(it => h("div", { class: "card lib-card" },
      h("span", { class: "lib-kind" }, it.kind === "lesson" ? "Lesson" : (it.type === "test" ? "Test" : "Quiz / homework")),
      h("strong", {}, it.title), h("span", { class: "muted small" }, `${it.count || 0} ${it.kind === "lesson" ? "parts" : "questions"} · shared by ${it.ownerName || "a teacher"}${it.createdAt ? " · " + new Date(it.createdAt).toLocaleDateString() : ""}`),
      h("div", { class: "row-gap" }, h("button", { class: "btn small secondary", onclick: () => preview(it) }, "Preview"),
        h("button", { class: "btn small", onclick: (e) => add(it, e.target) }, "Add to my space"),
        it.ownerUid === user.uid || user.admin ? h("button", { class: "btn small ghost", onclick: async () => { if (!confirm("Stop sharing this? Teachers who already added it keep their copies.")) return; await api.deleteShared(it.id); ctx.toast("No longer shared"); render(root, ctx); } }, "Stop sharing") : null))))
      : h("p", { class: "empty" }, "Nothing shared yet for this subject. Be the first: share a lesson or quiz you're proud of."),
    stage);
}
