// DEMO MODE backend: stores everything in this browser only (localStorage).
// Same functions as backend-firebase.js, so the app works identically.
import { SAMPLE_QUIZ } from "./sample-quiz.js";

const KEY = "chemclass-demo-v1";
let memory = null;

function load() {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) memory = JSON.parse(raw);
  } catch (e) { /* storage unavailable: keep in memory */ }
  if (!memory) memory = seed();
  return memory;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* ignore */ }
}
const uid = () => Math.random().toString(36).slice(2, 12);
// Live quiz rooms are shared between browser tabs in demo mode, so they are re-read from storage each time.
function freshRooms() { try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d && d.rooms) load().rooms = d.rooms; } catch (e) {} }
const clone = o => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const err = (msg) => { throw new Error(msg); };

function seed() {
  const now = Date.now();
  const db = { users: {}, classes: {}, assignments: {}, keys: {}, submissions: {}, session: null };
  db.users.t1 = { uid: "t1", role: "teacher", name: "Demo Teacher", email: "teacher@demo", subjects: ["chemistry", "biology"], admin: true };
  db.users.t2 = { uid: "t2", role: "pending", name: "Mr. Demo Physics", email: "physics@demo", subjects: ["physics"] };
  db.classes.c1 = { id: "c1", teacherUid: "t1", name: "Grade 10 Chemistry (10A)", code: "DEMO10", nextNo: 4, archived: false, createdAt: now };
  const names = ["Aaliyah Brown", "Jordan Campbell", "Tia Williams"];
  names.forEach((n, i) => {
    const id = "st" + (i + 1);
    db.users[id] = { uid: id, role: "student", name: n, classId: "c1", teacherUid: "t1",
      studentNo: i + 1, pin: String(111111 * (i + 1)).slice(0, 6), status: "active" };
  });
  db.assignments.a1 = {
    id: "a1", teacherUid: "t1", classIds: ["c1"], title: SAMPLE_QUIZ.title, type: "homework",
    questions: clone(SAMPLE_QUIZ.questions), published: true, resultsReleased: true,
    settings: { timeLimitMin: 0, shuffleQuestions: false, shuffleOptions: false, tutor: true, showAnswers: true },
    dueDate: "", createdAt: now - 86400000,
  };
  db.keys.a1 = { teacherUid: "t1", answers: clone(SAMPLE_QUIZ.answers) };
  const testQs = SAMPLE_QUIZ.questions.filter(q => ["s1", "s3", "s7", "s8", "s11"].includes(q.id));
  db.assignments.a2 = {
    id: "a2", teacherUid: "t1", classIds: ["c1"], title: "Unit Test 1 — Atomic Structure", type: "test",
    questions: clone(testQs), published: true, resultsReleased: false,
    settings: { timeLimitMin: 15, shuffleQuestions: true, shuffleOptions: true, tutor: false, showAnswers: true },
    dueDate: "", createdAt: now,
  };
  db.keys.a2 = { teacherUid: "t1", answers: Object.fromEntries(testQs.map(q => [q.id, clone(SAMPLE_QUIZ.answers[q.id])])) };
  // One finished homework so the gradebook has something in it
  db.submissions["a1_st2"] = {
    id: "a1_st2", aid: "a1", uid: "st2", teacherUid: "t1", classId: "c1", name: "Jordan Campbell",
    status: "submitted", startedAt: now - 3600000, submittedAt: now - 3000000, events: [],
    answers: { s1: 1, s2: 2, s3: 1, s4: 0, s5: "ionic bond", s6: "2+", s7: "44", s8: "0.5", s9: "50", s10: "48", s11: 0 },
  };
  return db;
}

let authCb = null;
function emitAuth() {
  const db = load();
  const u = db.session ? db.users[db.session] : null;
  authCb && authCb(u ? clone(u) : null);
}
let acting = null; // the owner's "open this teacher's space" view
function me() {
  const db = load();
  if (acting && db.users[acting]) return db.users[acting];
  const u = db.session && db.users[db.session];
  if (!u) err("Not signed in.");
  return u;
}
function teacher() {
  const u = me();
  if (u.role !== "teacher") err("Teachers only.");
  return u;
}

export const api = {
  mode: "demo",
  tutorAvailable: false,

  onAuth(cb) { authCb = cb; setTimeout(emitAuth, 0); },
  async demoLogin(role) {
    const db = load();
    db.session = role === "teacher" ? "t1" : "st1";
    save(); emitAuth();
  },
  async resetDemo() { memory = seed(); save(); emitAuth(); },
  async teacherSignIn() { return this.demoLogin("teacher"); },
  async teacherSignUp() { return this.demoLogin("teacher"); },
  async teacherGoogle() { return this.demoLogin("teacher"); },
  async updateMyProfile(patch) { const u = me(); Object.assign(load().users[u.uid], clone(patch)); save(); },
  async claimAdmin() { const u = me(); load().users[u.uid].admin = true; save(); return true; },
  async actAs(uid) { const db = load(); const real = db.users[db.session]; if (!real?.admin) err("Only the site owner can do this."); const t = db.users[uid]; if (!t || t.role !== "teacher") err("That teacher isn't approved yet."); acting = uid; return { ...clone(t), uid, actingAs: true, admin: false, ownerName: real.name }; },
  stopActing() { acting = null; const db = load(); return clone(db.users[db.session]); },
  forgetCache() {},
  async getSba(classId) { teacher(); return clone(load().sba?.[classId] || null); },
  async saveSba(classId, data) { const t = teacher(), db = load(); db.sba = db.sba || {}; db.sba[classId] = { ...clone(data), classId, teacherUid: t.uid, updatedAt: Date.now() }; save(); },
  // live quiz in demo mode: stored in this browser; other tabs see changes through the storage event
  async createRoom(room) { const t = teacher(), db = load(); db.rooms = db.rooms || {}; const code = String(Math.floor(100000 + Math.random() * 900000)); db.rooms[code] = { ...clone(room), id: code, code, session: "demo" + code, teacherUid: t.uid, state: "lobby", qIndex: -1, createdAt: Date.now(), answers: {} }; save(); return code; },
  async updateRoom(code, patch) { freshRooms(); const db = load(); if (patch.qStartedAt === "now") patch = { ...patch, qStartedAt: Date.now() }; Object.assign(db.rooms[code], clone(patch)); save(); window.dispatchEvent(new Event("demo-room")); },
  async deleteRoom(code) { freshRooms(); const db = load(); delete db.rooms?.[code]; save(); window.dispatchEvent(new Event("demo-room")); },
  watchRoom(code, cb) { const f = () => { freshRooms(); const r = load().rooms?.[code]; cb(r ? clone({ ...r, answers: undefined }) : null); }; const t = setInterval(f, 700); window.addEventListener("demo-room", f); f(); return () => { clearInterval(t); window.removeEventListener("demo-room", f); }; },
  watchAnswers(code, cb) { const f = () => (freshRooms(), 0) || cb(Object.entries(load().rooms?.[code]?.answers || {}).map(([id, v]) => ({ id, ...v }))); const t = setInterval(f, 700); window.addEventListener("demo-room", f); f(); return () => { clearInterval(t); window.removeEventListener("demo-room", f); }; },
  async sendLiveAnswer(code, qIndex, choice, session = "") { freshRooms(); const u = me(), db = load(); const r = db.rooms?.[code]; if (!r) err("That quiz has ended."); r.answers = r.answers || {}; r.answers[`${u.uid}_${qIndex}`] = { uid: u.uid, name: u.name, qIndex, choice, session, at: Date.now() }; save(); window.dispatchEvent(new Event("demo-room")); },
  async resetPassword() { /* demo mode: nothing to send */ },
  async listMySubmissions() { const u = me(); return clone(Object.values(load().submissions || {}).filter(x => x.uid === u.uid)); },
  async getStudy() { const u = me(); return clone(load().study?.[u.uid] || null); },
  async saveStudy(data) { const u = me(), db = load(); db.study = db.study || {}; db.study[u.uid] = { ...clone(data), id: u.uid, uid: u.uid, teacherUid: u.teacherUid || "", updatedAt: Date.now() }; save(); },
  async listStudy() { const t = teacher(); return clone(Object.values(load().study || {}).filter(x => x.teacherUid === t.uid)); },
  async getAttendance(classId, month) { teacher(); return clone(load().attendance?.[`${classId}_${month}`] || null); },
  async saveAttendance(classId, month, days) { const t = teacher(), db = load(); db.attendance = db.attendance || {}; db.attendance[`${classId}_${month}`] = { id: `${classId}_${month}`, classId, month, days: clone(days), teacherUid: t.uid, updatedAt: Date.now() }; save(); },
  async listEvents() { const u = me(), all = Object.values(load().events || {}); return clone(u.role === "teacher" ? all.filter(e => e.teacherUid === u.uid) : all.filter(e => e.teacherUid === u.teacherUid && (!(e.classIds || []).length || e.classIds.includes(u.classId)))); },
  async saveEvent(e) { const t = teacher(), db = load(); db.events = db.events || {}; const id = e.id || "EV" + uid(); db.events[id] = { id, title: String(e.title || "").slice(0, 160), date: e.date, kind: e.kind || "other", notes: String(e.notes || "").slice(0, 600), classIds: e.classIds || [], subject: e.subject || "", teacherUid: t.uid, updatedAt: Date.now() }; save(); return id; },
  async deleteEvent(id) { teacher(); const db = load(); delete db.events?.[id]; save(); },
  async listShared(subject) { teacher(); return clone(Object.values(load().shared || {}).filter(x => x.subject === subject)); },
  async shareItem(item) { const t = teacher(), db = load(); db.shared = db.shared || {}; const id = "SH" + uid(); db.shared[id] = { ...clone(item), id, ownerUid: t.uid, ownerName: t.name || "A teacher", createdAt: Date.now() }; save(); return id; },
  async deleteShared(id) { teacher(); const db = load(); delete db.shared?.[id]; save(); },
  async getParentView(code) { return clone(load().parentViews?.[code] || null); },
  async listParentViews() { const t = teacher(); return clone(Object.values(load().parentViews || {}).filter(x => x.teacherUid === t.uid)); },
  async saveParentView(code, data) { const t = teacher(), db = load(); db.parentViews = db.parentViews || {}; db.parentViews[code] = { ...clone(data), id: code, teacherUid: t.uid, updatedAt: Date.now() }; save(); },
  async deleteParentView(code) { teacher(); const db = load(); delete db.parentViews?.[code]; save(); },
  async listNotices() { const u = me(), db = load(); const all = Object.values(db.notices || {}); return clone(u.role === "teacher" ? all.filter(n => n.teacherUid === u.uid) : all.filter(n => n.teacherUid === u.teacherUid && (!(n.classIds || []).length || n.classIds.includes(u.classId)))); },
  async saveNotice(n) { const t = teacher(), db = load(); db.notices = db.notices || {}; const id = "N" + uid(); db.notices[id] = { id, text: String(n.text || "").slice(0, 600), classIds: n.classIds || [], subject: n.subject || "", teacherUid: t.uid, createdAt: Date.now() }; save(); return id; },
  async deleteNotice(id) { teacher(); const db = load(); delete db.notices?.[id]; save(); },
  async listDocs() { const u = me(), db = load(); const all = Object.values(db.docs || {}); if (u.role === "teacher") return clone(all.filter(d => d.teacherUid === u.uid)); return clone(all.filter(d => d.teacherUid === u.teacherUid && d.published && (!(d.classIds || []).length || d.classIds.includes(u.classId)))); },
  async getDoc(id) { me(); return clone(load().docs?.[id] || null); },
  async saveDoc(d) { const t = teacher(), db = load(); db.docs = db.docs || {}; const id = d.id || "D" + uid(); db.docs[id] = { ...clone(d), id, teacherUid: t.uid, updatedAt: Date.now(), createdAt: db.docs[id]?.createdAt || Date.now() }; save(); return id; },
  async deleteDoc(id) { teacher(); const db = load(); delete db.docs?.[id]; save(); },
  async getUsage() { const out = []; for (let i = 0; i < 7; i++) out.push({ day: new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), reads: i ? 0 : 1234, writes: i ? 0 : 210 }); return out; },
  async listTeachers() { return clone(Object.values(load().users).filter(u => ["pending", "teacher"].includes(u.role))); },
  async setTeacherRole(uid, role) { load().users[uid].role = role; save(); },
  async logError(info) { const db = load(); db.errors = db.errors || {}; const id = "E" + uid(); db.errors[id] = { id, msg: String(info.msg).slice(0, 500), stack: String(info.stack || "").slice(0, 1500), page: info.page || "", at: Date.now(), role: db.session ? db.users[db.session]?.role : "" }; save(); },
  async listErrors() { return clone(Object.values(load().errors || {}).sort((a, b) => b.at - a.at)); },
  async deleteError(id) { delete (load().errors || {})[id]; save(); },
  async listPapers() {
    const u = me(), db = load(); db.papers = db.papers || {};
    let list = Object.values(db.papers);
    if (u.role !== "teacher") list = list.filter(p => p.published && p.teacherUid === u.teacherUid && (!(p.classIds || []).length || p.classIds.includes(u.classId)));
    else list = list.filter(p => p.teacherUid === u.uid);
    return clone(list);
  },
  async savePaper(paper) { const t = teacher(), db = load(); db.papers = db.papers || {}; const id = paper.id || "P" + uid(); db.papers[id] = { ...clone(paper), id, teacherUid: t.uid, updatedAt: Date.now() }; save(); return id; },
  async deletePaper(id) { teacher(); delete (load().papers || {})[id]; save(); },
  async studentSignIn(code, no, pin) {
    const db = load();
    const cls = Object.values(db.classes).find(c => c.code.toUpperCase() === String(code).trim().toUpperCase());
    const u = cls && Object.values(db.users).find(x => x.classId === cls.id && String(x.studentNo) === String(no).trim());
    if (!u || u.pin !== String(pin).trim()) err("Class code, student number or PIN is wrong.");
    if (u.status === "graduated") err("This account has been closed (graduated).");
    db.session = u.uid; save(); emitAuth();
  },
  async signOut() { const db = load(); db.session = null; save(); emitAuth(); },

  // ---------- classes & students ----------
  async listClasses() {
    const t = teacher();
    return clone(Object.values(load().classes).filter(c => c.teacherUid === t.uid)
      .sort((a, b) => a.name.localeCompare(b.name)));
  },
  async createClass(name, subject = "chemistry") {
    const t = teacher(), db = load();
    const id = uid();
    let code;
    do { code = Math.random().toString(36).slice(2, 8).toUpperCase(); }
    while (Object.values(db.classes).some(c => c.code === code));
    db.classes[id] = { id, teacherUid: t.uid, name, code, subject, nextNo: 1, archived: false, createdAt: Date.now() };
    save(); return clone(db.classes[id]);
  },
  async updateClass(id, patch) {
    teacher(); const db = load();
    Object.assign(db.classes[id], patch); save();
  },
  async deleteClass(id) {
    teacher(); const db = load();
    delete db.classes[id]; save();
  },
  async listStudents(classId) {
    const t = teacher();
    return clone(Object.values(load().users)
      .filter(u => u.role === "student" && u.teacherUid === t.uid && u.classId === classId)
      .sort((a, b) => a.studentNo - b.studentNo));
  },
  async addStudents(classId, names) {
    const t = teacher(), db = load();
    const cls = db.classes[classId];
    const out = [];
    for (const name of names) {
      const id = uid();
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      const no = cls.nextNo++;
      db.users[id] = { uid: id, role: "student", name, classId, teacherUid: t.uid, studentNo: no, pin, status: "active", subject: cls.subject || "chemistry" };
      out.push(clone(db.users[id]));
    }
    save(); return out;
  },
  async updateStudent(id, patch) {
    teacher(); const db = load();
    Object.assign(db.users[id], patch); save();
  },
  async removeStudent(id) {
    teacher(); const db = load();
    for (const [sid, s] of Object.entries(db.submissions)) if (s.uid === id) delete db.submissions[sid];
    delete db.users[id]; save();
  },

  // ---------- assignments ----------
  async listAssignments() {
    const u = me(), db = load();
    let list = Object.values(db.assignments);
    if (u.role === "teacher") list = list.filter(a => a.teacherUid === u.uid);
    else list = list.filter(a => a.published && a.teacherUid === u.teacherUid && a.classIds.includes(u.classId));
    return clone(list.sort((a, b) => b.createdAt - a.createdAt));
  },
  async getAssignment(id) { me(); return clone(load().assignments[id]) || null; },
  async saveAssignment(a, key) {
    const t = teacher(), db = load();
    const id = a.id || uid();
    db.assignments[id] = { ...clone(a), id, teacherUid: t.uid, createdAt: a.createdAt || Date.now() };
    if (key) db.keys[id] = { teacherUid: t.uid, answers: clone(key) };
    save(); return id;
  },
  async updateAssignment(id, patch) { teacher(); Object.assign(load().assignments[id], clone(patch)); save(); },
  async deleteAssignment(id) {
    teacher(); const db = load();
    delete db.assignments[id]; delete db.keys[id];
    for (const sid of Object.keys(db.submissions)) if (db.submissions[sid].aid === id) delete db.submissions[sid];
    save();
  },
  async getKey(id) {
    const u = me(), db = load();
    const a = db.assignments[id], k = db.keys[id];
    if (!a || !k) return null;
    if (u.role === "teacher") return clone(k);
    const s = db.submissions[id + "_" + u.uid];
    const allowed = s && s.status === "submitted" && a.settings?.showAnswers !== false &&
      (a.type !== "test" || a.resultsReleased);
    return allowed ? clone(k) : null;
  },

  // ---------- submissions ----------
  async listSubmissions(aid) {
    const t = teacher();
    return clone(Object.values(load().submissions).filter(s => s.aid === aid && s.teacherUid === t.uid));
  },
  async listSubmissionsForClass(classId) {
    const t = teacher();
    return clone(Object.values(load().submissions).filter(s => s.classId === classId && s.teacherUid === t.uid));
  },
  async updateSubmission(sid, patch) { teacher(); Object.assign(load().submissions[sid], clone(patch)); save(); },
  async deleteSubmission(sid) { teacher(); delete load().submissions[sid]; save(); },
  async setManualScore(a, student, score) {
    const t = teacher(), db = load();
    const sid = a.id + "_" + student.uid;
    db.submissions[sid] = { ...(db.submissions[sid] || {}), id: sid, aid: a.id, uid: student.uid, teacherUid: t.uid,
      classId: student.classId, name: student.name, status: "submitted", manual: true,
      score: Number(score), total: Number(a.totalMarks) || 0, submittedAt: Date.now(), answers: {} };
    save();
  },
  async getMyProgress(aid) { const u = me(); return clone((load().progress || {})[aid + "_" + u.uid]) || null; },
  async saveMyProgress(a, data) {
    const u = me(), db = load(); db.progress = db.progress || {};
    db.progress[a.id + "_" + u.uid] = { id: a.id + "_" + u.uid, aid: a.id, uid: u.uid, teacherUid: a.teacherUid, classId: u.classId || "",
      mastered: clone(data.mastered || {}), attempts: clone(data.attempts || {}), updatedAt: Date.now() };
    save();
  },
  async listProgress(aid) { const t = teacher(); return clone(Object.values(load().progress || {}).filter(p => p.aid === aid && p.teacherUid === t.uid)); },
  async getMySubmission(aid) { const u = me(); return clone(load().submissions[aid + "_" + u.uid]) || null; },
  async startSubmission(a, order) {
    const u = me(), db = load();
    const sid = a.id + "_" + u.uid;
    if (db.submissions[sid]) return clone(db.submissions[sid]);
    db.submissions[sid] = { id: sid, aid: a.id, uid: u.uid, teacherUid: a.teacherUid, classId: u.classId,
      name: u.name, status: "in_progress", startedAt: Date.now(), answers: {}, events: [], order };
    save(); return clone(db.submissions[sid]);
  },
  async saveMyAnswers(aid, answers, events) {
    const u = me(), s = load().submissions[aid + "_" + u.uid];
    if (!s || s.status !== "in_progress") return;
    s.answers = clone(answers);
    if (events) s.events = clone(events).slice(-200);
    save();
  },
  async submitMine(aid, answers, events) {
    const u = me(), s = load().submissions[aid + "_" + u.uid];
    if (!s || s.status !== "in_progress") return;
    s.answers = clone(answers);
    if (events) s.events = clone(events).slice(-200);
    s.status = "submitted"; s.submittedAt = Date.now();
    save();
  },

  // ---------- teacher-made lessons (demo: stored in this browser) ----------
  async listMyLessons() {
    const u = me(), db = load(); db.lessons = db.lessons || {};
    let list = Object.values(db.lessons);
    if (u.role !== "teacher") list = list.filter(l => l.published && l.teacherUid === u.teacherUid && (!(l.classIds || []).length || l.classIds.includes(u.classId)));
    else list = list.filter(l => l.teacherUid === u.uid);
    return clone(list);
  },
  async getMyLesson(id) { me(); return clone((load().lessons || {})[id]) || null; },
  async saveMyLesson(lesson) {
    const t = teacher(), db = load(); db.lessons = db.lessons || {};
    const id = lesson.id || "L" + uid();
    db.lessons[id] = { ...clone(lesson), id, teacherUid: t.uid, updatedAt: Date.now(), createdAt: db.lessons[id]?.createdAt || Date.now() };
    save(); return id;
  },
  async deleteMyLesson(id) { teacher(); const db = load(); const l = (db.lessons || {})[id]; (l?.blocks || []).forEach(b => b.imageId && delete (db.images || {})[b.imageId]); delete db.lessons[id]; save(); },
  async saveImage(dataUrl) { teacher(); const db = load(); db.images = db.images || {}; const id = "I" + uid(); db.images[id] = dataUrl; save(); return id; },
  async getImage(id) { me(); return (load().images || {})[id] || ""; },
  async deleteImage(id) { teacher(); delete (load().images || {})[id]; save(); },

  async askTutor() { err("No AI connected in demo mode."); },
};
