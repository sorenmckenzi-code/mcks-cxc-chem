# Notes for Claude — MCK Schools Hub (repo mcks-cxc-chem)

Owner: a CSEC Chemistry teacher in Jamaica (not a programmer). They ask for changes in plain words; do the whole job, test it, push, and report in plain language.

## How it is built
- Plain HTML/CSS/JavaScript modules in `public/` — no build step, no frameworks.
- `public/js/app.js` — all screens (login, teacher: classes / work & tests / gradebook / marking / printing; student: dashboard / taking work / results).
- `public/js/backend-firebase.js` — live data (Firebase Auth + Firestore, SDK 10.12.2 from gstatic CDN). `backend-demo.js` — same API on localStorage, used when `firebaseConfig` is null (handy for local testing).
- `public/js/marking.js` — auto-marking rules. `avatar.js` — Prof. Atom. `sample-quiz.js` — starter CSEC quiz.
- Firebase project: `mcks-cxc-chem` (Spark/free plan). Teacher account: the owner's Gmail (it is set in the live Firestore rules in the Firebase console; in this public copy it is replaced by TEACHER_EMAIL_HERE — put the real address back only when pasting rules into Firebase).
- Students log in with username `CLASSCODE-NN` + 6-digit pass key (Firebase email `code-n@students.chemclass.app`).

## Deploying
- GitHub Pages serves `public/` via `.github/workflows/pages.yml` and redeploys on every push to `main`. Live: https://sorenmckenzi-code.github.io/mcks-cxc-chem/
- Push with: `git -c push.negotiate=true push origin main`. The workflow stamps `?v=<commit>` onto CSS/JS/module imports so browsers pick up changes; keep imports in the form `from "./name.js"` / `import("./name.js")` so the stamp applies. index.html itself may be cached up to 10 minutes.
- If you change data shapes or permissions, also update `firestore.rules` and tell the teacher it must be republished in Firebase (or republish it yourself through the Firebase console if a browser is available).

## Testing before pushing
- Syntax-check every changed JS file as an ES module (`cp f.js /tmp/x.mjs && node --check /tmp/x.mjs`).
- To click through in a browser, temporarily serve `public/` with `firebaseConfig = null` (demo mode) — never commit that change.

## Adding features
- New teacher tool or student activity (e.g. a simulator): put it in its own file `public/js/<feature>.js`, export a `render(container, ctx)` function, and link it from the relevant screen in `app.js`. Keep it self-contained, mobile-friendly, and in the site's existing style (`css/style.css` variables).
- Keep everything free-tier friendly; no paid services without asking.
- Never put student names into anything sent to an AI service.

## Hub structure (added Dec 2026)
- `subjects.js`: 7 subjects with syllabus topic lists (ids C01…, BIO01…, AGR…, HSB…, PHY…, INT…, ENV…). Chemistry alone has built-in lessons, the question bank and the virtual lab.
- Every class / assignment / teacher lesson / paper has `subject` (missing = chemistry). Teachers pick their subject in the header; `app.js` wraps the api list functions so everything is filtered to the current subject. Students carry `subject` on their user doc (copied from the class).
- Teacher sign-up: owner (email in rules `teacherEmails()`) becomes teacher + `admin`; everyone else is `role: "pending"` until approved on the Admin page. Every teacher's data is keyed by `teacherUid`, so teachers of the same subject have separate class spaces.
- Feature files (lazy loaded, each exports `render(container, ctx)`): `papers.js` (past CXC papers: PDF text via self-hosted pdf.js in `public/vendor/`, questions tagged to topics, shown on lesson pages), `tools.js` (whiteboard animator, PowerPoint maker with self-hosted pptxgenjs, flashcards, research, AI picture maker), `admin.js`, `review.js` (teach-until-I-understand), `cxc-quiz.js` (quiz builder).
- Worker modes: explain, hint, followup, teach, reteach, checkq, genquiz, tagtopics, whiteboard, slides, flashcards, image. Payloads carry `subject`.
- `tests/run.mjs` runs on GitHub Actions for every push. Errors in the browser are logged to the `errors` collection (Admin page).
- PWA: `manifest.webmanifest` + network-first `sw.js`.
- Whiteboard (`whiteboard.js` + `wb-demos.js`): self-hosted icons (`vendor/icons-tabler.json`) and handwriting font (`vendor/patrick-hand.woff2`); scripts from AI, Wikipedia (Simple English first; free, unlimited), chemistry lessons, or typed text; `demo` items are accurate built-in demonstrations (particles, waves, circuits, lenses, cells, cycles, graphs…).
- `help.js`: the in-site Help guide (header "Help" button). Update it when features change.
- Design: exercise-book identity (Bricolage Grotesque + Atkinson Hyperlegible, red margin rule). Motion via `motion.js` (GSAP + Lenis in vendor), only for user actions plus one front-page reveal; respects reduced motion. No school name anywhere (SITE.school is a tagline).
- Voice (`voice.js`): worker mode `tts` → Deepgram Aura-1 (2,000 chars per user per day, ~4,500 site-wide; MeloTTS was retired by Cloudflare in Nov 2026); audio cached in Cache Storage `mcks-voice-v1`; falls back to the best device voice. Used by the whiteboard (also recorded into downloaded videos) and Ask Prof. Atom.
