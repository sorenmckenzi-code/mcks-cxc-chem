// LIVE backend: Firebase Authentication + Cloud Firestore (free Spark plan).
import { firebaseConfig, TUTOR_URL } from "./config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, initializeAuth, inMemoryPersistence, onAuthStateChanged,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where,
  getDocs, serverTimestamp, runTransaction, writeBatch, increment, onSnapshot,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
// Keeps a copy of data already seen on this device, so pages still open with no internet (Offline mode).
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { db = getFirestore(app); }
// A second, invisible sign-in used only to create student accounts,
// so the teacher stays signed in while adding students.
const helperApp = initializeApp(firebaseConfig, "student-maker");
const helperAuth = initializeAuth(helperApp, { persistence: inMemoryPersistence });

const STUDENT_DOMAIN = "students.chemclass.app";
const studentEmail = (code, no) => `${String(code).trim().toLowerCase()}-${String(no).trim()}@${STUDENT_DOMAIN}`;

const TIME_FIELDS = ["startedAt", "submittedAt", "createdAt", "markedAt", "lastSaved", "updatedAt"];
function out(snap) {
  if (!snap.exists()) return null;
  const d = { id: snap.id, ...snap.data() };
  for (const f of TIME_FIELDS) if (d[f] && typeof d[f].toMillis === "function") d[f] = d[f].toMillis();
  return d;
}
// ---- usage counting (shown on the Admin page so the owner can see how close the site is to the free daily limit) ----
const usage = { reads: 0, writes: 0 };
const getDocsC = async (q) => { const r = await getDocs(q); usage.reads += Math.max(1, r.size); return r; };
const getDocC = async (ref) => { const r = await getDoc(ref); usage.reads += 1; return r; };
const w = (n = 1) => { usage.writes += n; };
const all = async (q) => (await getDocsC(q)).docs.map(out);

function friendly(e) {
  const c = e?.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-email"))
    return new Error("Those sign-in details are not correct.");
  if (c.includes("email-already-in-use")) return new Error("That email already has an account. Sign in instead.");
  if (c.includes("weak-password")) return new Error("Password must be at least 6 characters.");
  if (c.includes("too-many-requests")) return new Error("Too many tries. Wait a few minutes and try again.");
  if (c.includes("permission-denied")) return new Error("You are not allowed to do that (permission denied).");
  if (c.includes("popup-closed-by-user") || c.includes("cancelled-popup-request")) return new Error("Google sign-in was closed before it finished. Try again.");
  if (c.includes("operation-not-allowed")) return new Error("Google sign-in isn't switched on for this site yet. Use your email and password for now.");
  if (c.includes("unauthorized-domain")) return new Error("Google sign-in isn't allowed on this web address yet. Use your email and password for now.");
  if (c.includes("account-exists-with-different-credential")) return new Error("That email already has an account. Sign in with your email and password.");
  if (c.includes("network-request-failed")) return new Error("No internet connection. Check it and try again.");
  return e instanceof Error ? e : new Error(String(e));
}

let current = null, realProfile = null;
const imgCache = new Map();
const IMG_CACHE = "mcks-img-v1";
let authCb = null;
let googleBusy = false;
let emitSeq = 0;
async function emit(user) {
  const seq = ++emitSeq;
  realProfile = null;
  if (!user) { current = null; authCb && authCb(null); return; }
  const snap = await getDocC(doc(db, "users", user.uid)).catch(() => null);
  if (seq !== emitSeq) return; // a newer sign-in event already took over
  const data = snap && snap.exists() ? snap.data() : null;
  // A teacher who came back from a Google sign-in page (redirect) and has no profile yet: make one now
  if (!data && snap && !googleBusy && user.providerData.some(p => p.providerId === "google.com")) {
    let subjects = []; try { subjects = JSON.parse(sessionStorage.getItem("mcks-google-subjects") || "[]"); sessionStorage.removeItem("mcks-google-subjects"); } catch (e) {}
    try { await makeTeacherProfile(user, user.displayName || user.email.split("@")[0], subjects); return; } catch (e) { console.error(e); }
  }
  current = data ? { uid: user.uid, ...data } : { uid: user.uid, role: "none", email: user.email };
  authCb && authCb({ ...current });
}
async function makeTeacherProfile(fbUser, name, subjects) {
  const base = { name, email: fbUser.email.toLowerCase(), subjects: subjects && subjects.length ? subjects : ["chemistry"] };
  try {
    // The site owner (listed in the security rules) becomes a teacher and admin straight away…
    w(); await setDoc(doc(db, "users", fbUser.uid), { ...base, role: "teacher", admin: true });
  } catch (e) {
    if (!(e.code || "").includes("permission-denied")) throw e;
    // …everyone else waits for the owner to approve them.
    w(); await setDoc(doc(db, "users", fbUser.uid), { ...base, role: "pending", requestedAt: serverTimestamp() });
  }
  await emit(fbUser);
}
function me() { if (!current) throw new Error("Not signed in."); return current; }
function teacher() { const u = me(); if (u.role !== "teacher") throw new Error("Teachers only."); return u; }
const wrap = (fn) => async (...args) => { try { return await fn(...args); } catch (e) { throw friendly(e); } };

export const api = {
  mode: "firebase",
  tutorAvailable: !!TUTOR_URL,

  onAuth(cb) { authCb = cb; onAuthStateChanged(auth, emit); getRedirectResult(auth).catch(e => console.warn("Google redirect:", e?.code || e)); },
  // Teachers can also sign in (or sign up) with their Google account. New Google teachers wait for approval like everyone else.
  teacherGoogle: wrap(async (subjects = []) => {
    const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: "select_account" });
    googleBusy = true;
    try {
      let cred;
      try { cred = await signInWithPopup(auth, provider); }
      catch (e) {
        const c = e?.code || "";
        if (c.includes("popup-blocked") || c.includes("operation-not-supported")) { // e.g. some phone apps: go to Google's page instead
          googleBusy = false; try { sessionStorage.setItem("mcks-google-subjects", JSON.stringify(subjects)); } catch (x) {}
          await signInWithRedirect(auth, provider); return;
        }
        throw e;
      }
      const snap = await getDocC(doc(db, "users", cred.user.uid));
      if (!snap.exists()) await makeTeacherProfile(cred.user, cred.user.displayName || cred.user.email.split("@")[0], subjects);
      else await emit(cred.user);
    } finally { googleBusy = false; }
  }),
  teacherSignIn: wrap(async (email, pw) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), pw);
    // Finish a teacher profile that was interrupted during sign-up
    const snap = await getDocC(doc(db, "users", cred.user.uid));
    if (!snap.exists() && !cred.user.email.endsWith("@" + STUDENT_DOMAIN)) {
      await makeTeacherProfile(cred.user, cred.user.email.split("@")[0], []);
    }
  }),
  teacherSignUp: wrap(async (name, email, pw, subjects) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pw);
    await makeTeacherProfile(cred.user, name.trim(), subjects);
  }),
  updateMyProfile: wrap(async (patch) => {
    const u = me();
    w(); await updateDoc(doc(db, "users", u.uid), patch);
    Object.assign(current, patch);
  }),
  async claimAdmin() { // the owner's older account gets the admin flag (allowed only for emails in the rules)
    const u = me();
    try { w(); await updateDoc(doc(db, "users", u.uid), { admin: true }); current.admin = true; return true; } catch (e) { return false; }
  },
  // ---------- owner: approve teachers, see errors ----------
  // The site owner opens a teacher's space: every read and write then uses that teacher's id,
  // so lessons, classes and work stay owned by the teacher. Security rules allow this only for the owner.
  actAs: wrap(async (uid) => {
    const real = realProfile || current; if (!real?.admin) throw new Error("Only the site owner can do this.");
    const snap = await getDocC(doc(db, "users", uid)); if (!snap.exists() || snap.data().role !== "teacher") throw new Error("That teacher isn't approved yet.");
    realProfile = real; current = { ...snap.data(), uid, actingAs: true, admin: false, ownerName: real.name };
    return { ...current };
  }),
  stopActing() { if (realProfile) { current = realProfile; realProfile = null; } return current ? { ...current } : null; },
  listTeachers: wrap(async () => {
    const [p, t] = await Promise.all(["pending", "teacher"].map(r => all(query(collection(db, "users"), where("role", "==", r)))));
    return [...p, ...t].map(x => ({ ...x, uid: x.id }));
  }),
  setTeacherRole: wrap(async (uid, role) => { w(); await updateDoc(doc(db, "users", uid), { role, approvedAt: serverTimestamp() }); }),
  async logError(info) {
    try {
      const u = current;
      w(); await setDoc(doc(collection(db, "errors")), { uid: u?.uid || "", role: u?.role || "", msg: String(info.msg || "").slice(0, 500),
        stack: String(info.stack || "").slice(0, 1500), page: String(info.page || "").slice(0, 200), ua: navigator.userAgent.slice(0, 200), at: serverTimestamp() });
    } catch (e) { /* never let error logging cause errors */ }
  },
  listErrors: wrap(async () => {
    const list = await all(query(collection(db, "errors")));
    return list.map(e => ({ ...e, at: e.at?.toMillis ? e.at.toMillis() : e.at })).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 200);
  }),
  deleteError: wrap(async (id) => { w(); await deleteDoc(doc(db, "errors", id)); }),
  async resetPassword(email) {
    if (String(email).toLowerCase().endsWith("@" + STUDENT_DOMAIN)) throw new Error("Students: ask your teacher for a new pass key.");
    try { await sendPasswordResetEmail(auth, String(email).trim()); } catch (e) { if (!String(e.code || "").includes("user-not-found")) throw friendly(e); }
  },
  studentSignIn: wrap(async (code, no, pin) => {
    await signInWithEmailAndPassword(auth, studentEmail(code, no), String(pin).trim());
  }),
  signOut: wrap(async () => { await signOut(auth); }),

  // ---------- classes & students ----------
  listClasses: wrap(async () => {
    const t = teacher();
    const list = await all(query(collection(db, "classes"), where("teacherUid", "==", t.uid)));
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }),
  createClass: wrap(async (name, subject = "chemistry") => {
    const t = teacher();
    const ref = doc(collection(db, "classes"));
    const code = (Math.random().toString(36).slice(2, 6) + ref.id.slice(0, 2)).toUpperCase();
    const data = { teacherUid: t.uid, name, code, subject, nextNo: 1, archived: false, createdAt: serverTimestamp() };
    w(); await setDoc(ref, data);
    return { id: ref.id, ...data, createdAt: Date.now() };
  }),
  updateClass: wrap(async (id, patch) => { teacher(); w(); await updateDoc(doc(db, "classes", id), patch); }),
  deleteClass: wrap(async (id) => { teacher(); w(); await deleteDoc(doc(db, "classes", id)); }),
  listStudents: wrap(async (classId) => {
    const t = teacher();
    const list = await all(query(collection(db, "users"), where("teacherUid", "==", t.uid), where("classId", "==", classId)));
    return list.map(s => ({ ...s, uid: s.id })).sort((a, b) => a.studentNo - b.studentNo);
  }),
  addStudents: wrap(async (classId, names) => {
    const t = teacher();
    const classRef = doc(db, "classes", classId);
    // Reserve student numbers safely
    const { start, code, subject } = await runTransaction(db, async (tx) => {
      const c = (await tx.get(classRef)).data();
      tx.update(classRef, { nextNo: c.nextNo + names.length });
      return { start: c.nextNo, code: c.code, subject: c.subject || "chemistry" };
    });
    const created = [];
    for (let i = 0; i < names.length; i++) {
      const no = start + i;
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      const cred = await createUserWithEmailAndPassword(helperAuth, studentEmail(code, no), pin);
      const data = { role: "student", name: names[i], classId, teacherUid: t.uid, studentNo: no, pin, status: "active", subject };
      w(); await setDoc(doc(db, "users", cred.user.uid), data);
      await signOut(helperAuth);
      created.push({ uid: cred.user.uid, ...data });
    }
    return created;
  }),
  updateStudent: wrap(async (id, patch) => { teacher(); w(); await updateDoc(doc(db, "users", id), patch); }),
  removeStudent: wrap(async (id) => {
    const t = teacher();
    const subs = await getDocsC(query(collection(db, "submissions"), where("teacherUid", "==", t.uid), where("uid", "==", id)));
    const batch = writeBatch(db);
    subs.docs.forEach(d => batch.delete(d.ref));
    batch.delete(doc(db, "users", id));
    w(); await batch.commit();
  }),

  // ---------- assignments ----------
  listAssignments: wrap(async () => {
    const u = me();
    let list;
    if (u.role === "teacher") {
      list = await all(query(collection(db, "assignments"), where("teacherUid", "==", u.uid)));
    } else {
      list = await all(query(collection(db, "assignments"), where("teacherUid", "==", u.teacherUid), where("published", "==", true)));
      list = list.filter(a => (a.classIds || []).includes(u.classId));
    }
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }),
  getAssignment: wrap(async (id) => out(await getDocC(doc(db, "assignments", id)))),
  saveAssignment: wrap(async (a, key) => {
    const t = teacher();
    const ref = a.id ? doc(db, "assignments", a.id) : doc(collection(db, "assignments"));
    const data = { ...a, teacherUid: t.uid };
    delete data.id;
    data.createdAt = a.createdAt ? new Date(a.createdAt) : serverTimestamp();
    w(); await setDoc(ref, data);
    if (key) { w(); await setDoc(doc(db, "keys", ref.id), { teacherUid: t.uid, answers: key }); }
    return ref.id;
  }),
  updateAssignment: wrap(async (id, patch) => { teacher(); w(); await updateDoc(doc(db, "assignments", id), patch); }),
  deleteAssignment: wrap(async (id) => {
    const t = teacher();
    const subs = await getDocsC(query(collection(db, "submissions"), where("teacherUid", "==", t.uid), where("aid", "==", id)));
    const batch = writeBatch(db);
    subs.docs.forEach(d => batch.delete(d.ref));
    batch.delete(doc(db, "keys", id));
    batch.delete(doc(db, "assignments", id));
    w(); await batch.commit();
  }),
  async getKey(id) {
    try { return out(await getDocC(doc(db, "keys", id))); } catch (e) { return null; }
  },

  // ---------- submissions ----------
  listSubmissions: wrap(async (aid) => {
    const t = teacher();
    return all(query(collection(db, "submissions"), where("teacherUid", "==", t.uid), where("aid", "==", aid)));
  }),
  listSubmissionsForClass: wrap(async (classId) => {
    const t = teacher();
    return all(query(collection(db, "submissions"), where("teacherUid", "==", t.uid), where("classId", "==", classId)));
  }),
  updateSubmission: wrap(async (sid, patch) => { w(); await updateDoc(doc(db, "submissions", sid), patch); }),
  deleteSubmission: wrap(async (sid) => { teacher(); w(); await deleteDoc(doc(db, "submissions", sid)); }),
  setManualScore: wrap(async (a, student, score) => {
    const t = teacher();
    const sid = a.id + "_" + student.uid;
    w(); await setDoc(doc(db, "submissions", sid), {
      aid: a.id, uid: student.uid, teacherUid: t.uid, classId: student.classId, name: student.name,
      status: "submitted", manual: true, score: Number(score), total: Number(a.totalMarks) || 0,
      submittedAt: serverTimestamp(), answers: {},
    });
  }),
  // "Teach until I understand" progress: progress/{aid}_{uid}
  async getMyProgress(aid) {
    const u = me();
    try { return out(await getDocC(doc(db, "progress", aid + "_" + u.uid))); } catch (e) { return null; }
  },
  saveMyProgress: wrap(async (a, data) => {
    const u = me();
    w(); await setDoc(doc(db, "progress", a.id + "_" + u.uid), {
      aid: a.id, uid: u.uid, teacherUid: a.teacherUid, classId: u.classId || "",
      mastered: data.mastered || {}, attempts: data.attempts || {}, updatedAt: serverTimestamp(),
    });
  }),
  listProgress: wrap(async (aid) => {
    const t = teacher();
    return all(query(collection(db, "progress"), where("teacherUid", "==", t.uid), where("aid", "==", aid)));
  }),
  listMySubmissions: wrap(async () => { const u = me(); return all(query(collection(db, "submissions"), where("uid", "==", u.uid))); }),
  async getMySubmission(aid) {
    const u = me();
    try { return out(await getDocC(doc(db, "submissions", aid + "_" + u.uid))); } catch (e) { return null; }
  },
  startSubmission: wrap(async (a, order) => {
    const u = me();
    const ref = doc(db, "submissions", a.id + "_" + u.uid);
    const existing = await getDocC(ref).catch(() => null);
    if (existing && existing.exists()) return out(existing);
    w(); await setDoc(ref, {
      aid: a.id, uid: u.uid, teacherUid: a.teacherUid, classId: u.classId, name: u.name,
      status: "in_progress", startedAt: serverTimestamp(), answers: {}, events: [], order,
    });
    return out(await getDocC(ref));
  }),
  saveMyAnswers: wrap(async (aid, answers, events) => {
    const u = me();
    const patch = { answers, lastSaved: serverTimestamp() };
    if (events) patch.events = events.slice(-200);
    w(); await updateDoc(doc(db, "submissions", aid + "_" + u.uid), patch);
  }),
  submitMine: wrap(async (aid, answers, events) => {
    const u = me();
    const patch = { answers, status: "submitted", submittedAt: serverTimestamp() };
    if (events) patch.events = events.slice(-200);
    w(); await updateDoc(doc(db, "submissions", aid + "_" + u.uid), patch);
  }),

  // ---------- teacher-made lessons ----------
  listMyLessons: wrap(async () => {
    const u = me();
    if (u.role === "teacher") return all(query(collection(db, "lessons"), where("teacherUid", "==", u.uid)));
    if (!u.teacherUid) return [];
    const list = await all(query(collection(db, "lessons"), where("teacherUid", "==", u.teacherUid), where("published", "==", true)));
    return list.filter(l => !(l.classIds || []).length || l.classIds.includes(u.classId));
  }),
  getMyLesson: wrap(async (id) => { me(); return out(await getDocC(doc(db, "lessons", id))); }),
  saveMyLesson: wrap(async (lesson) => {
    const t = teacher();
    const ref = lesson.id ? doc(db, "lessons", lesson.id) : doc(collection(db, "lessons"));
    const { id, ...data } = lesson;
    data.teacherUid = t.uid; data.updatedAt = serverTimestamp();
    if (!id) data.createdAt = serverTimestamp(); else delete data.createdAt;
    w(); await setDoc(ref, data, { merge: !!id });
    return ref.id;
  }),
  deleteMyLesson: wrap(async (id) => {
    teacher();
    const l = out(await getDocC(doc(db, "lessons", id)));
    for (const b of (l?.blocks || [])) if (b.type === "image" && b.imageId) { w(); await deleteDoc(doc(db, "images", b.imageId)).catch(() => {}); }
    w(); await deleteDoc(doc(db, "lessons", id));
  }),
  saveImage: wrap(async (dataUrl) => {
    const t = teacher();
    const ref = doc(collection(db, "images"));
    w(); await setDoc(ref, { teacherUid: t.uid, data: dataUrl, createdAt: serverTimestamp() });
    return ref.id;
  }),
  getImage: wrap(async (id) => {
    if (imgCache.has(id)) return imgCache.get(id);
    // Pictures never change once uploaded, so each one is fetched once per device and kept (saves database reads).
    const key = "/__img/" + encodeURIComponent(id);
    try { const c = await caches.open(IMG_CACHE); const hit = await c.match(key); if (hit) { const url = await hit.text(); imgCache.set(id, url); return url; } } catch (e) {}
    const d = out(await getDocC(doc(db, "images", id)));
    const url = d?.data || ""; imgCache.set(id, url);
    if (url) try { const c = await caches.open(IMG_CACHE); await c.put(key, new Response(url)); } catch (e) {}
    return url;
  }),
  deleteImage: wrap(async (id) => { teacher(); w(); await deleteDoc(doc(db, "images", id)); }),

  // ---------- live class quiz (real-time: each change costs one read per person watching) ----------
  createRoom: wrap(async (room) => {
    const t = teacher();
    for (let i = 0; i < 5; i++) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const ref = doc(db, "rooms", code);
      const ex = await getDocC(ref).catch(() => "taken"); if (ex === "taken" || ex.exists()) continue; // someone else's room, or one in use
      const session = Math.random().toString(36).slice(2, 10);
      try { w(); await setDoc(ref, { ...room, code, session, teacherUid: t.uid, state: "lobby", qIndex: -1, createdAt: serverTimestamp() }); } catch (e) { continue; }
      return code;
    }
    throw new Error("Couldn't make a room code. Try again.");
  }),
  updateRoom: wrap(async (code, patch) => { teacher(); if (patch.qStartedAt === "now") patch = { ...patch, qStartedAt: serverTimestamp() }; w(); await updateDoc(doc(db, "rooms", code), patch); }),
  deleteRoom: wrap(async (code) => {
    teacher();
    const ans = await getDocsC(query(collection(db, "rooms", String(code), "answers"))).catch(() => null);
    const batch = writeBatch(db); ans?.docs.forEach(d => batch.delete(d.ref)); batch.delete(doc(db, "rooms", code)); w((ans?.size || 0) + 1); await batch.commit();
  }),
  watchRoom(code, cb, onErr) { return onSnapshot(doc(db, "rooms", String(code)), (snap) => { usage.reads++; cb(snap.exists() ? { id: snap.id, ...snap.data() } : null); }, (e) => onErr && onErr(friendly(e))); },
  watchAnswers(code, cb) { return onSnapshot(query(collection(db, "rooms", String(code), "answers")), (snap) => { usage.reads += Math.max(1, snap.docChanges().length); cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))); }); },
  sendLiveAnswer: wrap(async (code, qIndex, choice, session = "") => {
    const u = me(); w();
    await setDoc(doc(db, "rooms", String(code), "answers", `${u.uid}_${qIndex}`), { uid: u.uid, name: u.name || "", qIndex, choice, session, at: serverTimestamp() });
  }),

  // ---------- SBA marks (one record per class) ----------
  getSba: wrap(async (classId) => { teacher(); return out(await getDocC(doc(db, "sba", classId))); }),
  saveSba: wrap(async (classId, data) => { const t = teacher(); const { id, ...rest } = data; w(); await setDoc(doc(db, "sba", classId), { ...rest, classId, teacherUid: t.uid, updatedAt: serverTimestamp() }); }),

  // ---------- a student's revision planner, mock exams and streak (one record per student) ----------
  getStudy: wrap(async () => { const u = me(); return out(await getDocC(doc(db, "study", u.uid))); }),
  saveStudy: wrap(async (data) => { const u = me(); const { id, ...rest } = data; w(); await setDoc(doc(db, "study", u.uid), { ...rest, uid: u.uid, teacherUid: u.teacherUid || "", updatedAt: serverTimestamp() }); }),
  listStudy: wrap(async () => { const t = teacher(); return all(query(collection(db, "study"), where("teacherUid", "==", t.uid))); }),

  // ---------- attendance (one record per class per month) ----------
  getAttendance: wrap(async (classId, month) => { teacher(); return out(await getDocC(doc(db, "attendance", `${classId}_${month}`))); }),
  saveAttendance: wrap(async (classId, month, days) => { const t = teacher(); w(); await setDoc(doc(db, "attendance", `${classId}_${month}`), { classId, month, days, teacherUid: t.uid, updatedAt: serverTimestamp() }); }),

  // ---------- calendar events (tests, homework, SBA deadlines, the CXC exam) ----------
  listEvents: wrap(async () => {
    const u = me();
    if (u.role === "teacher") return all(query(collection(db, "events"), where("teacherUid", "==", u.uid)));
    if (!u.teacherUid) return [];
    const list = await all(query(collection(db, "events"), where("teacherUid", "==", u.teacherUid)));
    return list.filter(e => !(e.classIds || []).length || e.classIds.includes(u.classId));
  }),
  saveEvent: wrap(async (e) => {
    const t = teacher(); const ref = e.id ? doc(db, "events", e.id) : doc(collection(db, "events"));
    const data = { title: String(e.title || "").slice(0, 160), date: e.date, kind: e.kind || "other", notes: String(e.notes || "").slice(0, 600), classIds: e.classIds || [], subject: e.subject || "", teacherUid: t.uid, updatedAt: serverTimestamp() };
    w(); await setDoc(ref, data); return ref.id;
  }),
  deleteEvent: wrap(async (id) => { teacher(); w(); await deleteDoc(doc(db, "events", id)); }),

  // ---------- teachers' shared bank (lessons and quizzes shared with every approved teacher) ----------
  listShared: wrap(async (subject) => { teacher(); return all(query(collection(db, "shared"), where("subject", "==", subject))); }),
  shareItem: wrap(async (item) => {
    const t = teacher(); const ref = doc(collection(db, "shared"));
    const data = { ...item, ownerUid: t.uid, ownerName: t.name || "A teacher", createdAt: serverTimestamp() };
    if (JSON.stringify(data).length > 900000) throw new Error("This is too big to share. Remove some pictures first.");
    w(); await setDoc(ref, data); return ref.id;
  }),
  deleteShared: wrap(async (id) => { teacher(); w(); await deleteDoc(doc(db, "shared", id)); }),

  // ---------- parent pages (read-only, opened with an unguessable code; no sign-in) ----------
  getParentView: wrap(async (code) => out(await getDocC(doc(db, "parentViews", String(code))))),
  listParentViews: wrap(async () => { const t = teacher(); return all(query(collection(db, "parentViews"), where("teacherUid", "==", t.uid))); }),
  saveParentView: wrap(async (code, data) => { const t = teacher(); w(); await setDoc(doc(db, "parentViews", String(code)), { ...data, teacherUid: t.uid, updatedAt: serverTimestamp() }); }),
  deleteParentView: wrap(async (code) => { teacher(); w(); await deleteDoc(doc(db, "parentViews", String(code))); }),

  // ---------- class notices ----------
  listNotices: wrap(async () => {
    const u = me();
    if (u.role === "teacher") return all(query(collection(db, "notices"), where("teacherUid", "==", u.uid)));
    if (!u.teacherUid) return [];
    const list = await all(query(collection(db, "notices"), where("teacherUid", "==", u.teacherUid)));
    return list.filter(n => !(n.classIds || []).length || n.classIds.includes(u.classId));
  }),
  saveNotice: wrap(async (n) => { const t = teacher(); const ref = doc(collection(db, "notices")); w(); await setDoc(ref, { text: String(n.text || "").slice(0, 600), classIds: n.classIds || [], subject: n.subject || "", teacherUid: t.uid, createdAt: serverTimestamp() }); return ref.id; }),
  deleteNotice: wrap(async (id) => { teacher(); w(); await deleteDoc(doc(db, "notices", id)); }),

  // ---------- documents (lesson plans, worksheets, handouts) ----------
  listDocs: wrap(async () => {
    const u = me();
    if (u.role === "teacher") return all(query(collection(db, "docs"), where("teacherUid", "==", u.uid)));
    if (!u.teacherUid) return [];
    const list = await all(query(collection(db, "docs"), where("teacherUid", "==", u.teacherUid), where("published", "==", true)));
    return list.filter(d => !(d.classIds || []).length || d.classIds.includes(u.classId));
  }),
  getDoc: wrap(async (id) => { me(); return out(await getDocC(doc(db, "docs", id))); }),
  saveDoc: wrap(async (d) => {
    const t = teacher();
    const ref = d.id ? doc(db, "docs", d.id) : doc(collection(db, "docs"));
    const { id, ...data } = d; data.teacherUid = t.uid; data.updatedAt = serverTimestamp(); if (!id) data.createdAt = serverTimestamp(); else delete data.createdAt;
    if (JSON.stringify(data).length > 900000) throw new Error("This document is too big to save. Split it into two.");
    w(); await setDoc(ref, data, { merge: !!id });
    return ref.id;
  }),
  deleteDoc: wrap(async (id) => { teacher(); w(); await deleteDoc(doc(db, "docs", id)); }),

  // ---------- past CXC papers ----------
  listPapers: wrap(async () => {
    const u = me();
    if (u.role === "teacher") return all(query(collection(db, "papers"), where("teacherUid", "==", u.uid)));
    if (!u.teacherUid) return [];
    const list = await all(query(collection(db, "papers"), where("teacherUid", "==", u.teacherUid), where("published", "==", true)));
    return list.filter(p => !(p.classIds || []).length || p.classIds.includes(u.classId));
  }),
  savePaper: wrap(async (paper) => {
    const t = teacher();
    const ref = paper.id ? doc(db, "papers", paper.id) : doc(collection(db, "papers"));
    const { id, ...data } = paper;
    data.teacherUid = t.uid; data.updatedAt = serverTimestamp();
    if (!id) data.createdAt = serverTimestamp(); else delete data.createdAt;
    w(); await setDoc(ref, data, { merge: !!id });
    return ref.id;
  }),
  deletePaper: wrap(async (id) => {
    teacher();
    const p = out(await getDocC(doc(db, "papers", id)));
    for (const q of (p?.questions || [])) if (q.imageId) { w(); await deleteDoc(doc(db, "images", q.imageId)).catch(() => {}); }
    w(); await deleteDoc(doc(db, "papers", id));
  }),

  // ---------- AI tutor ----------
  /** Natural AI voice: returns { audio (base64), type, engine }. */
  async speakAudio(text, opts = {}) {
    if (!TUTOR_URL) throw new Error("Voice not connected.");
    const token = await auth.currentUser.getIdToken();
    const res = await timedFetch(TUTOR_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ mode: "tts", text, speaker: opts.speaker, engine: opts.engine }) }, 15000);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.audio) throw new Error(data.error || "The voice is busy.");
    return data;
  },
  async askTutor(payload) {
    if (!TUTOR_URL) throw new Error("Tutor not connected.");
    const token = await auth.currentUser.getIdToken();
    const res = await timedFetch(TUTOR_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(payload),
    }, 60000);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "The tutor is busy. Try again in a minute.");
    return data.text;
  },
};

// ------------------------------------------------------------------ read savings
// Lists are kept for a short time, so moving between screens doesn't re-read the same documents.
// Any change (save, delete, submit…) clears the kept copies, so nobody sees stale data after editing.
// A request that hangs on a weak connection gives up, so the page can fall back (device voice, local explanation).
async function timedFetch(url, opts, ms) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), ms) : null;
  try { return await fetch(url, ctl ? { ...opts, signal: ctl.signal } : opts); }
  catch (e) { throw new Error(e?.name === "AbortError" ? "The connection is too slow right now. Please try again." : (e?.message || "Network problem")); }
  finally { if (t) clearTimeout(t); }
}
const copyOf = (v) => (typeof structuredClone === "function" ? structuredClone(v) : (v === undefined ? v : JSON.parse(JSON.stringify(v))));
const READS = ["listClasses", "listStudents", "listAssignments", "getAssignment", "getKey", "listSubmissions", "listSubmissionsForClass",
  "getMyProgress", "listProgress", "getMySubmission", "listMySubmissions", "listMyLessons", "getMyLesson", "listPapers", "listDocs", "getDoc", "listNotices", "getSba", "getStudy", "listStudy", "getAttendance", "listEvents", "listShared", "getParentView", "listParentViews", "listTeachers", "listErrors", "getUsage"];
const KEEP_MS = 60_000;
const kept = new Map();
const NOT_CHANGES = new Set([...READS, "mode", "tutorAvailable", "onAuth", "logError", "resetPassword", "watchRoom", "watchAnswers", "getImage", "speakAudio", "askTutor", "stopActing"]);
for (const name of Object.keys(api)) {
  const fn = api[name]; if (typeof fn !== "function") continue;
  if (READS.includes(name)) {
    api[name] = async (...args) => {
      const k = (current?.uid || "") + "|" + name + "|" + JSON.stringify(args);
      const hit = kept.get(k);
      if (hit && Date.now() - hit.t < KEEP_MS) return copyOf(hit.v);
      const v = await fn(...args);
      kept.set(k, { t: Date.now(), v: copyOf(v) });
      return v;
    };
  } else if (!NOT_CHANGES.has(name)) {
    api[name] = async (...args) => { try { return await fn(...args); } finally { kept.clear(); } };
  }
}
api.forgetCache = () => kept.clear();

// ------------------------------------------------------------------ usage meter
// Each device adds up its own reads and writes and adds them to today's total every few minutes (one small write).
const dayKey = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()); // Firebase's day resets at midnight Pacific
let flushing = false;
async function flushUsage() {
  if (flushing || !auth.currentUser || (usage.reads + usage.writes) < 1) return;
  flushing = true; const r = usage.reads, wr = usage.writes + 1; usage.reads = 0; usage.writes = 0;
  try { const d = dayKey(); await setDoc(doc(db, "usage", d), { day: d, reads: increment(r), writes: increment(wr) }, { merge: true }); }
  catch (e) { usage.reads += r; usage.writes += wr - 1; }
  flushing = false;
}
setInterval(flushUsage, 4 * 60_000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushUsage(); });
api.getUsage = wrap(async () => {
  const days = []; const now = Date.now();
  for (let i = 0; i < 7; i++) days.push(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date(now - i * 86400000)));
  const docs = await Promise.all(days.map(d => getDocC(doc(db, "usage", d)).then(out).catch(() => null)));
  return days.map((d, i) => ({ day: d, reads: docs[i]?.reads || 0, writes: docs[i]?.writes || 0 }));
});
