// Website builder: walks someone through making their OWN free copy of this site with their OWN accounts
// (GitHub for hosting, Firebase for sign-in and the database, optionally Cloudflare for the AI tutor and voice).
// People sign in to those services themselves; the builder writes their files and checks each connection.
// Everything typed here stays in this browser (localStorage) until they paste it into their own accounts.

const UP = { owner: "sorenmckenzi-code", repo: "mcks-cxc-chem" };
const RAW = `https://raw.githubusercontent.com/${UP.owner}/${UP.repo}/main/`;
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const KEY = "mcks-builder-v1";

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (k === "class") el.className = v; else if (k === "value") el.value = v; else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
};
const link = (href, text) => h("a", { href, target: "_blank", rel: "noopener" }, text);
const strong = (t) => h("strong", {}, t);

let S = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } })();
S = { step: 0, title: "", school: "CSEC classes", tutorName: "Prof. Atom", email: "", ghUser: "", repo: UP.repo, fbText: "", tutorUrl: "", done: {}, ...S };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

// ------------------------------------------------------------------ helpers
const ghUser = () => S.ghUser.trim().replace(/^@/, "");
const repo = () => (S.repo.trim() || UP.repo).replace(/\s+/g, "-");
const host = () => `${ghUser().toLowerCase()}.github.io`;
const siteUrl = () => (repo().toLowerCase() === host() ? `https://${host()}/` : `https://${host()}/${repo()}/`);
const emails = () => S.email.split(/[,;\s]+/).map(e => e.trim().toLowerCase()).filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));

/** Reads the firebaseConfig object out of whatever the person pasted from Firebase. */
export function parseFirebase(text) {
  const out = {}; const re = /(\w+)\s*:\s*["'`]([^"'`]+)["'`]/g; let m;
  while ((m = re.exec(String(text || "")))) if (["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "measurementId"].includes(m[1])) out[m[1]] = m[2].trim();
  return out.apiKey && out.projectId && out.authDomain ? out : null;
}
const fb = () => parseFirebase(S.fbText);

function copyBox(text, { rows = 6, label = "Copy" } = {}) {
  const ta = h("textarea", { class: "b-code", rows, readonly: true, spellcheck: "false" }); ta.value = text;
  const msg = h("span", { class: "muted small", "aria-live": "polite" });
  const btn = h("button", { class: "btn small", type: "button", onclick: async () => {
    try { await navigator.clipboard.writeText(text); } catch (e) { ta.select(); document.execCommand("copy"); }
    msg.textContent = "Copied. Now paste it where the step says.";
  } }, label);
  return h("div", { class: "b-copy" }, ta, h("div", { class: "row-gap" }, btn, msg));
}
const copyLine = (text) => h("span", { class: "b-line" }, h("code", {}, text), h("button", { class: "btn tiny ghost", type: "button", onclick: async (e) => { try { await navigator.clipboard.writeText(text); e.target.textContent = "Copied"; } catch (er) { prompt("Copy this:", text); } } }, "Copy"));
const steps = (...items) => h("ol", { class: "b-steps" }, items.map(i => h("li", {}, i)));
const field = (label, input, help) => h("label", { class: "b-field" }, h("span", { class: "b-label" }, label), input, help ? h("span", { class: "muted small" }, help) : null);
const input = (key, attrs = {}) => h("input", { type: "text", value: S[key] || "", ...attrs, oninput: (e) => { S[key] = e.target.value; save(); } });
const result = () => h("div", { class: "b-result", "aria-live": "polite" });
const say = (box, kind, ...msg) => box.replaceChildren(h("div", { class: "b-msg " + kind }, ...msg));
const timeout = (ms, what) => new Promise((_, rej) => setTimeout(() => rej(new Error(what)), ms));

async function fetchText(url) { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(r.status + ""); return r.text(); }
let rulesCache = null, workerCache = null, configCache = null;
async function rulesText() {
  rulesCache = rulesCache || await fetchText(RAW + "firestore.rules");
  const list = emails().map(e => `'${e}'`).join(", ") || "'your.email@gmail.com'";
  return rulesCache.replace("['TEACHER_EMAIL_HERE']", `[${list}]`);
}
async function configText() {
  configCache = configCache || await fetchText("js/config.js").catch(() => fetchText(RAW + "public/js/config.js"));
  const c = fb(), j = (v) => JSON.stringify(String(v || ""));
  const fbBlock = c ? "export const firebaseConfig = {\n" + Object.entries(c).map(([k, v]) => `  ${k}: ${j(v)},`).join("\n") + "\n};" : "export const firebaseConfig = null;";
  return configCache
    .replace(/export const SITE = \{[\s\S]*?\n\};/, `export const SITE = {\n  title: ${j(S.title || "My School Hub")},          // shown at the top of every page\n  school: ${j(S.school || "CSEC classes")},            // short line shown under the title\n  tutorName: ${j(S.tutorName || "Prof. Atom")},           // the avatar's name\n};`)
    .replace(/export const firebaseConfig = (\{[\s\S]*?\n\}|null);/, fbBlock)
    .replace(/export const TUTOR_URL = "[^"]*";/, `export const TUTOR_URL = ${j(S.tutorUrl.trim().replace(/\/$/, ""))};`)
    .replace("//  SITE SETTINGS — this is the only file you need to edit.", "//  SITE SETTINGS — made with the website builder. This is the only file you need to edit.");
}

// ------------------------------------------------------------------ the steps
const STEPS = [
  { title: "Your site", render: stepSite },
  { title: "GitHub: your copy", render: stepGitHub },
  { title: "Firebase: sign-in and data", render: stepFirebase },
  { title: "Security rules", render: stepRules },
  { title: "Connect your site", render: stepConfig },
  { title: "Go live", render: stepLive },
  { title: "AI tutor and voice (optional)", render: stepAI },
];

function stepSite() {
  return [
    h("p", {}, "You'll make your own copy of this website, with your own free accounts. Your students, marks and lessons live in your accounts only: nobody else, including the person who made the original, can see them."),
    h("div", { class: "b-need" }, h("strong", {}, "You need: "), "a Google account (for Firebase) and about 45 minutes. A free GitHub account is made in step 2. Cloudflare is only needed for the optional AI tutor. Everything stays on free plans: never add a card."),
    field("Website name", input("title", { placeholder: "e.g. Riverside Science Hub", maxlength: 60 }), "Shown at the top of every page."),
    field("Short line under the name", input("school", { placeholder: "e.g. CSEC classes", maxlength: 60 })),
    field("Tutor's name", input("tutorName", { placeholder: "Prof. Atom", maxlength: 30 })),
    field("Your email address (the site owner)", input("email", { type: "email", placeholder: "you@gmail.com" }), "Use the address you'll sign in with. Only this address can approve other teachers. To add co-owners, separate addresses with commas."),
  ];
}

function stepGitHub() {
  const res = result();
  return [
    h("p", {}, "GitHub hosts your website for free at an address like ", h("code", {}, "yourname.github.io/mcks-cxc-chem"), "."),
    steps(
      [link("https://github.com/signup", "Make a free GitHub account"), " (or ", link("https://github.com/login", "sign in"), " if you have one)."],
      [link(`https://github.com/${UP.owner}/${UP.repo}/fork`, "Press here to make your copy"), " and then press ", strong("Create fork"), ". You can change the name if you like."],
      ["Type your GitHub username and the name of your copy below."],
      ["Switch on automatic publishing: ", ghUser() ? link(`https://github.com/${ghUser()}/${repo()}/actions`, "open the Actions page of your copy") : "open the Actions tab of your copy", " and press ", strong("I understand my workflows, go ahead and enable them"), "."],
      ["Turn on the website: ", ghUser() ? link(`https://github.com/${ghUser()}/${repo()}/settings/pages`, "open Settings → Pages") : "open Settings → Pages", ". Under ", strong("Build and deployment → Source"), ", choose ", strong("GitHub Actions"), "."]),
    h("div", { class: "b-grid" },
      field("Your GitHub username", input("ghUser", { placeholder: "e.g. riverside-teacher", autocapitalize: "off", spellcheck: "false" })),
      field("Name of your copy", input("repo", { placeholder: UP.repo, autocapitalize: "off", spellcheck: "false" }))),
    h("div", { class: "row-gap" }, h("button", { class: "btn", type: "button", onclick: async () => {
      if (!ghUser()) return say(res, "bad", "Type your GitHub username first.");
      say(res, "wait", "Checking GitHub…");
      try {
        const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(ghUser())}/${encodeURIComponent(repo())}`);
        if (r.status === 404) return say(res, "bad", "I can't find ", strong(`${ghUser()}/${repo()}`), " yet. Check the spelling, and that you pressed Create fork.");
        if (!r.ok) return say(res, "warn", "GitHub didn't answer just now (it limits checks). If you made the copy, carry on.");
        const d = await r.json();
        S.done[1] = true; save(); drawNav();
        say(res, "ok", "Found your copy ", strong(d.full_name), ". Your website address will be ", strong(siteUrl()), ". Make sure you did steps 4 and 5 above, then go on.");
      } catch (e) { say(res, "warn", "I couldn't reach GitHub to check. If you made the copy, carry on."); }
    } }, "Check my copy"), h("button", { class: "btn ghost", type: "button", onclick: () => draw() }, "Refresh the links above")),
    res,
  ];
}

async function testFirebase(c, res) {
  say(res, "wait", "Testing your Firebase project…");
  const problems = [], good = [];
  try {
    const r = await Promise.race([fetch(`https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${encodeURIComponent(c.apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier: emails()[0] || "check@example.com", continueUri: location.origin }) }).then(x => x.json()), timeout(12000, "slow")]);
    const m = r.error?.message || "";
    if (/API_KEY_INVALID|API key not valid/i.test(m)) problems.push("The apiKey isn't right. Copy the whole firebaseConfig again from Project settings → Your apps.");
    else if (/CONFIGURATION_NOT_FOUND/i.test(m)) problems.push("Sign-in isn't switched on yet: open Authentication → Get started, then switch on Email/Password.");
    else if (m) problems.push("Sign-in answered with: " + m);
    else good.push("Sign-in (Authentication) is switched on.");
  } catch (e) { problems.push("I couldn't reach Firebase sign-in. Check your internet and try again."); }
  let app = null;
  try {
    const { initializeApp, deleteApp } = await import(FB + "firebase-app.js");
    const { getFirestore, doc, getDoc } = await import(FB + "firebase-firestore.js");
    app = initializeApp(c, "builder-" + Date.now());
    try {
      await Promise.race([getDoc(doc(getFirestore(app), "parentViews", "builder-connection-check")), timeout(15000, "slow")]);
      good.push("The database answers, and your security rules from step 4 are in place.");
      S.done[3] = true;
    } catch (e) {
      const code = e.code || "", msg = e.message || "";
      if (code === "permission-denied") good.push("The database answers. (Its rules are still Firebase's starting rules: step 4 replaces them.)");
      else if (code === "not-found" || /does not exist/i.test(msg)) problems.push("The database hasn't been made yet: open Firestore Database → Create database.");
      else if (msg === "slow" || code === "unavailable") problems.push("The database didn't answer. Check you pressed Firestore Database → Create database, wait a minute, and test again.");
      else problems.push("The database answered with: " + (code || msg));
    }
    deleteApp(app).catch(() => {});
  } catch (e) { problems.push("I couldn't load Firebase to test it. Check your internet and try again."); }
  if (!problems.length) { S.done[2] = true; save(); drawNav(); }
  say(res, problems.length ? "bad" : "ok", h("ul", {}, [...good.map(t => h("li", {}, "✓ " + t)), ...problems.map(t => h("li", {}, "✗ " + t))]),
    problems.length ? "Fix the ✗ items, then press Test again." : "All good. Go on to the next step.");
}

function stepFirebase() {
  const res = result(), parsed = h("div", { class: "muted small" });
  const ta = h("textarea", { class: "b-code", rows: 9, spellcheck: "false", placeholder: "Paste here. It looks like:\nconst firebaseConfig = {\n  apiKey: \"…\",\n  authDomain: \"…\",\n  projectId: \"…\",\n  …\n};",
    oninput: (e) => { S.fbText = e.target.value; save(); showParsed(); } });
  ta.value = S.fbText;
  const showParsed = () => { const c = fb(); parsed.textContent = c ? `Found project “${c.projectId}”.` : S.fbText.trim() ? "That doesn't look complete yet: it needs apiKey, authDomain and projectId." : ""; };
  showParsed();
  return [
    h("p", {}, "Firebase (by Google) gives your site its sign-in and its database, free."),
    steps(
      [link("https://console.firebase.google.com/", "Open the Firebase console"), " and sign in with your Google account."],
      ["Press ", strong("Create a project"), " (or ", strong("Add project"), "). Give it a name. You can switch Google Analytics off."],
      ["In the left menu: ", strong("Build → Authentication → Get started"), ". Choose ", strong("Email/Password"), ", switch on the first switch, and press ", strong("Save"), ". Then press ", strong("Add new provider → Google"), ", switch it on, pick your email as the support email, and press ", strong("Save"), " (this gives teachers a Continue with Google button)."],
      [strong("Build → Firestore Database → Create database"), ". Pick a location near you (for Jamaica, ", h("code", {}, "us-east1"), "), choose ", strong("production mode"), ", and press ", strong("Create"), "."],
      [strong("Authentication → Settings → Authorized domains → Add domain"), ", and add ", ghUser() ? copyLine(host()) : h("em", {}, "your GitHub address from step 2 (yourname.github.io)"), "."],
      ["Press the ⚙️ gear → ", strong("Project settings"), ". Under ", strong("Your apps"), " press the web button ", h("code", {}, "</>"), ", type any nickname, and press ", strong("Register app"), ". Copy everything Firebase shows from ", h("code", {}, "const firebaseConfig = {"), " to ", h("code", {}, "};"), " and paste it below."]),
    h("p", { class: "muted small" }, "These details are meant to be public: they only name your project. The security rules in the next step are what protect your data."),
    ta, parsed,
    h("div", { class: "row-gap" }, h("button", { class: "btn", type: "button", onclick: () => { const c = fb(); if (!c) return say(res, "bad", "Paste the firebaseConfig first (step 6 above)."); testFirebase(c, res); } }, "Test my Firebase project")),
    res,
  ];
}

function stepRules() {
  const res = result(), box = h("div", {}, h("p", { class: "muted" }, "Writing your rules…"));
  const c = fb();
  rulesText().then(t => box.replaceChildren(copyBox(t, { rows: 10, label: "Copy the rules" }))).catch(() => box.replaceChildren(h("p", { class: "b-msg bad" }, "I couldn't fetch the rules. Check your internet and press Next, then Back, to try again.")));
  return [
    h("p", {}, "Security rules decide who can see and change what: students see only their own work, teachers only their own classes, and only you can approve new teachers."),
    emails().length ? h("p", {}, "Your rules make ", strong(emails().join(", ")), " the site owner.") : h("p", { class: "b-msg bad" }, "Go back to step 1 and type your email address first."),
    steps(
      ["Press ", strong("Copy the rules"), " below."],
      [c ? link(`https://console.firebase.google.com/project/${encodeURIComponent(c.projectId)}/firestore/databases/-default-/security/rules`, "Open your Firestore rules") : "In Firebase open Firestore Database → Rules", "."],
      ["Click in the rules box, select everything (Ctrl+A, or ⌘A on a Mac), paste (Ctrl+V), and press ", strong("Publish"), "."]),
    box,
    h("div", { class: "row-gap" }, h("button", { class: "btn", type: "button", onclick: async () => {
      if (!c) return say(res, "bad", "Finish step 3 first.");
      say(res, "wait", "Checking your rules…");
      try {
        const { initializeApp, deleteApp } = await import(FB + "firebase-app.js");
        const { getFirestore, doc, getDoc } = await import(FB + "firebase-firestore.js");
        const app = initializeApp(c, "rules-" + Date.now());
        try { await Promise.race([getDoc(doc(getFirestore(app), "parentViews", "builder-connection-check")), timeout(15000, "slow")]); S.done[3] = true; save(); drawNav(); say(res, "ok", "Your rules are published. Go on to the next step."); }
        catch (e) { say(res, "bad", e.code === "permission-denied" ? "The new rules aren't published yet. Paste them and press Publish, wait a few seconds, then check again." : "The database didn't answer: " + (e.code || e.message)); }
        deleteApp(app).catch(() => {});
      } catch (e) { say(res, "bad", "I couldn't load Firebase to check. Check your internet and try again."); }
    } }, "Check my rules")), res,
  ];
}

function stepConfig() {
  const box = h("div", {}, h("p", { class: "muted" }, "Writing your settings file…"));
  configText().then(t => box.replaceChildren(copyBox(t, { rows: 12, label: "Copy my settings file" }))).catch(() => box.replaceChildren(h("p", { class: "b-msg bad" }, "I couldn't build the file. Check your internet and try again.")));
  const missing = [!S.title && "a website name (step 1)", !ghUser() && "your GitHub username (step 2)", !fb() && "your Firebase details (step 3)"].filter(Boolean);
  return [
    h("p", {}, "This file connects your copy of the website to your Firebase project and puts your website's name on it."),
    missing.length ? h("p", { class: "b-msg warn" }, "Still missing: " + missing.join(", ") + ". You can come back to this step after.") : null,
    steps(
      ["Press ", strong("Copy my settings file"), " below."],
      [ghUser() ? link(`https://github.com/${ghUser()}/${repo()}/edit/main/public/js/config.js`, "Open the file on GitHub") : "Open public/js/config.js in your copy on GitHub and press the pencil ✏️", "."],
      ["Click in the file, select everything (Ctrl+A), paste (Ctrl+V), then press ", strong("Commit changes…"), " and ", strong("Commit changes"), " again."],
      ["GitHub now publishes your site by itself. It takes 1 to 3 minutes."]),
    box,
  ];
}

function stepLive() {
  const res = result();
  return [
    h("p", {}, "Your website: ", ghUser() ? link(siteUrl(), siteUrl()) : "finish step 2 to see your address."),
    h("div", { class: "row-gap" }, h("button", { class: "btn", type: "button", onclick: async () => {
      const c = fb(); if (!ghUser() || !c) return say(res, "bad", "Finish steps 2 and 3 first.");
      say(res, "wait", "Looking at your website…");
      try {
        const r = await fetch(siteUrl() + "js/config.js?check=" + Date.now(), { cache: "no-store" });
        if (r.status === 404) return say(res, "bad", "Your website isn't published yet. Check: ", h("ul", {},
          h("li", {}, "Actions are switched on (step 2, item 4): ", link(`https://github.com/${ghUser()}/${repo()}/actions`, "your Actions page"), ". A green tick means published; a red cross means it failed."),
          h("li", {}, "Settings → Pages → Source is “GitHub Actions” (step 2, item 5)."),
          h("li", {}, "You committed the settings file (step 5). Publishing starts after that, and takes a few minutes.")));
        const t = await r.text();
        if (!t.includes(c.projectId)) return say(res, "warn", "Your website is up, but it isn't connected to your Firebase project yet. Do step 5 (or wait two minutes if you just did), then check again.");
        S.done[4] = S.done[5] = true; save(); drawNav();
        say(res, "ok", strong("Your website is live and connected!"), h("ol", {},
          h("li", {}, link(siteUrl(), "Open your website"), ". In the Teacher sign in box press ", strong("New teacher? Create an account"), " and sign up with ", strong(emails()[0] || "your email"), ". You become the owner."),
          h("li", {}, "Make a class, add students, and print their login slips."),
          h("li", {}, "Other teachers can sign up too. You approve them on the Admin page.")),
          h("p", { class: "muted small" }, "Tip: on your website, open Settings at the top to save it for offline use."));
      } catch (e) { say(res, "warn", "I couldn't reach your website. If you only just committed, wait two minutes and check again."); }
    } }, "Check my website")), res,
    h("p", { class: "muted small" }, "Want the AI tutor (Prof. Atom), natural voice and AI pictures? They're optional: see the last step."),
  ];
}

function stepAI() {
  const res = result(), c = fb(), wbox = h("div", {}, h("p", { class: "muted" }, "Getting the tutor code…"));
  (workerCache ? Promise.resolve(workerCache) : fetchText(RAW + "worker/tutor-worker.js")).then(t => { workerCache = t; wbox.replaceChildren(copyBox(t, { rows: 6, label: "Copy the tutor code" })); })
    .catch(() => wbox.replaceChildren(h("p", { class: "b-msg bad" }, "I couldn't fetch the tutor code. Check your internet and try again.")));
  return [
    h("p", {}, "Without this step your site works fully, and the tutor explains using the explanations you type. With it, the tutor writes personal explanations and hints, and animations get a natural voice. It runs on Cloudflare's free plan."),
    steps(
      [link("https://dash.cloudflare.com/sign-up", "Make a free Cloudflare account"), " (or ", link("https://dash.cloudflare.com/login", "sign in"), ")."],
      [strong("Workers & Pages → Create → Create Worker"), ". Name it ", h("code", {}, "prof-atom"), " and press ", strong("Deploy"), "."],
      ["Press ", strong("Edit code"), ", delete the sample, paste the tutor code below, and press ", strong("Deploy"), "."],
      ["Open the worker's ", strong("Settings → Bindings → Add → Workers AI"), " and name it ", copyLine("AI"), "."],
      ["In ", strong("Settings → Variables and Secrets"), ", add ", h("code", {}, "FIREBASE_PROJECT_ID"), " = ", c ? copyLine(c.projectId) : h("em", {}, "your project id (step 3)"), " and ", h("code", {}, "ALLOWED_ORIGINS"), " = ", ghUser() ? copyLine(`https://${host()}`) : h("em", {}, "your GitHub address (step 2)"), ". Press ", strong("Deploy"), "."],
      ["Optional, for even better answers: a free Gemini key from ", link("https://aistudio.google.com/apikey", "Google AI Studio"), ", added as a ", strong("Secret"), " named ", h("code", {}, "GEMINI_API_KEY"), "."],
      ["Copy your worker's address (it looks like ", h("code", {}, "https://prof-atom.yourname.workers.dev"), ") and paste it below. Then go back to step 5, copy the settings file again and commit it."]),
    wbox,
    field("Your worker's address", input("tutorUrl", { placeholder: "https://prof-atom.yourname.workers.dev", autocapitalize: "off", spellcheck: "false" })),
    h("div", { class: "row-gap" },
      h("button", { class: "btn", type: "button", onclick: async () => {
        const u = S.tutorUrl.trim(); if (!/^https:\/\/[^\s/]+\.workers\.dev\/?$/i.test(u) && !/^https:\/\//.test(u)) return say(res, "bad", "Paste the full address starting with https://");
        say(res, "wait", "Checking your worker…");
        try { await Promise.race([fetch(u, { method: "GET", mode: "no-cors" }), timeout(12000, "slow")]); say(res, "ok", "Your worker answers. Now redo step 5 (copy the settings file again and commit it) so your site uses it."); }
        catch (e) { say(res, "bad", "I couldn't reach that address. Check it, and that you pressed Deploy."); }
      } }, "Check my worker"),
      h("button", { class: "btn secondary", type: "button", onclick: () => go(4) }, "Go to step 5")),
    res,
  ];
}

// ------------------------------------------------------------------ the page
const root = document.getElementById("builder");
const nav = h("ol", { class: "b-nav" });
const panel = h("section", { class: "card b-panel" });
function drawNav() {
  nav.replaceChildren(...STEPS.map((st, i) => h("li", { class: (i === S.step ? "now " : "") + (S.done[i] ? "done" : "") },
    h("button", { type: "button", onclick: () => go(i), "aria-current": i === S.step ? "step" : null }, h("span", { class: "b-num" }, S.done[i] ? "✓" : String(i + 1)), st.title))));
}
function go(i) { S.step = Math.max(0, Math.min(STEPS.length - 1, i)); save(); draw(); panel.scrollIntoView({ behavior: "smooth", block: "start" }); }
function draw() {
  drawNav();
  const i = S.step, st = STEPS[i];
  panel.replaceChildren(h("div", { class: "muted small" }, `Step ${i + 1} of ${STEPS.length}`), h("h2", {}, st.title), ...st.render(),
    h("div", { class: "b-foot" },
      i > 0 ? h("button", { class: "btn ghost", type: "button", onclick: () => go(i - 1) }, "← Back") : h("span"),
      i < STEPS.length - 1 ? h("button", { class: "btn", type: "button", onclick: () => {
        if (i === 0) { if (!S.title.trim()) return alert("Type a name for your website."); if (!emails().length) return alert("Type a valid email address for the site owner."); S.done[0] = true; save(); }
        go(i + 1);
      } }, "Next →") : h("span", { class: "muted small" }, "That's everything. Enjoy your website!")));
}
root.replaceChildren(
  h("div", { class: "page-head" }, h("h1", {}, "Make your own free school website"),
    h("p", { class: "muted" }, "A copy of this site for your school, on your own free accounts: classes, work and tests with auto-marking, lessons for 12 CSEC subjects, simulations, a gradebook and more. Your progress is saved in this browser, so you can stop and come back.")),
  h("div", { class: "b-layout" }, h("nav", { "aria-label": "Builder steps" }, nav,
    h("button", { class: "btn tiny ghost b-reset", type: "button", onclick: () => { if (confirm("Clear everything typed in this builder and start again?")) { localStorage.removeItem(KEY); location.reload(); } } }, "Start over")), panel));
draw();
