# Notes for Claude — MCK Schools Hub (repo mcks-cxc-chem)

Owner: a CSEC Chemistry teacher in Jamaica (not a programmer). They ask for changes in plain words; do the whole job, test it, push, and report in plain language.

## How it is built
- Plain HTML/CSS/JavaScript modules in `public/` — no build step, no frameworks.
- `public/js/app.js` — all screens (login, teacher: classes / work & tests / gradebook / marking / printing; student: dashboard / taking work / results).
- `public/js/backend-firebase.js` — live data (Firebase Auth + Firestore, SDK 10.12.2 from gstatic CDN). `backend-demo.js` — same API on localStorage, used when `firebaseConfig` is null (handy for local testing).
- `public/js/marking.js` — auto-marking rules. `avatar.js` — Prof. Atom. `sample-quiz.js` — starter CSEC quiz.
- Firebase project: `mcks-cxc-chem` (Spark/free plan). Teacher account: the owner's Gmail (it is set in the live Firestore rules in the Firebase console; in this public copy it is replaced by TEACHER_EMAIL_HERE — put the real address back only when pasting rules into Firebase).
- Teachers can also use "Continue with Google" (`api.teacherGoogle(subjects)`: popup, falls back to redirect; a new Google teacher gets a profile like sign-up, pending unless the owner). Google provider is on in Firebase (public name "MCK Schools Hub") and `sorenmckenzi-code.github.io` is an authorized domain.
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
- `subjects.js`: 12 subjects with syllabus topic lists (ids C01…, BIO01…, AGR…, HSB…, PHY…, INT…, ENV…, MTH…, ENG…, IT…, GEO…, POB…). Chemistry alone has built-in lessons and the question bank; the others use `lib-<subject>.js`.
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

## Simulations, cast, library, auto-save, owner view (added Dec 2026)
- `sims.js` (index) + `sims-phys.js`, `sims-life.js`, `sims-land.js`, helpers in `sims-kit.js`: 47 sims, each `{title, blurb, subjects, topics, render(box, {host})}` and a "The science behind it" rule box. Virtual lab shows sims for every subject (chemistry also keeps `demos.js`). Topic pages show `simButtons`; lessons have a `sim` block.
- `cast.js`: code-drawn SVG animal hosts, one per subject (fox chemistry, frog biology, cow agriculture, panda HSB, owl physics, cat integrated, turtle environmental) with moods, blinking and lip-sync; `hostNode` puts one in the whiteboard (talks with the voice, recorded into videos); `stickFigure` rig. Style inspired by the owner's reference pictures; all original code.
- Ready-made library (`library.js`, teacher tab "Ready-made"): content in `lib-<subject>.js` (original notes, key terms, tip, 4 MCQs, 3 structured homework questions with mark schemes per topic); chemistry uses its lessons + bank. Items: lesson, explainer animation, topic quiz, homework, unit tests, Practice Paper 1 and 2. "Add to my space" saves drafts tagged `lib: {id, hash}`; "Update subject" lists new/changed items; `lock: true` ("Keep as is") is never changed; published assignments are never changed. Editing a library lesson auto-locks it. Hand-marked questions: `type "short"`, key `{manual: true, explanation: "Mark scheme: …"}`, `q.long` gives a big answer box.
- `pptx-import.js`: .pptx → draft lesson (slide text, notes, up to 12 pictures, whiteboard) + optional AI quiz; uses self-hosted `vendor/jszip.min.js`. Re-uploading the same file updates the lesson unless locked.
- `autosave.js` `draftKeeper`: device copy every few seconds + automatic cloud save of unpublished drafts; used by the assignment, lesson and paper editors and the whiteboard script. Student answers are kept on the device (`mcks-draft:ans:<uid>:<aid>`) and re-sent when back online.
- Owner view: Admin → "Open their space" → `api.actAs(uid)` (all reads/writes use that teacher's uid; rules allow `isAdmin()` on teacher-owned collections and student user docs). `api.stopActing()` returns.
- `tests/run.mjs` also checks every library topic's content.

## Documents, printing, reports, live quiz, SBA, usage (added Dec 2026)
- `printables.js`: `checkKey` (blocks publishing on blank options/missing answers), question paper + answer sheet, Print / Save as Word (.doc HTML) / Save as PDF. `preview.js`: student view of any work, nothing saved.
- `docs.js`: editable documents (collection `docs`, sanitised HTML, images as `data-img` ids), templates, `lessonPlanHtml` lesson plan generator, "Share with my classes" → student Handouts.
- `reports.js`: question analysis, topic report, parent reports. Notices: collection `notices` (Classes page; student home).
- `livequiz.js`: `rooms/{code}` (+ `answers`) with a `session` field; teacher hosts, students join with the code. `sba.js`: `sba/{classId}` marks per practical/skill.
- `privacy.js` plain-language privacy page; teacher "Forgot password?" uses `api.resetPassword`.
- Library has Practice Paper 1/2 Sets A/B (`exam:p1a` etc., original questions; not CXC copies). Topic pages show `examPractice`.
- Read-saving: backend caches READS for 60 s (any write clears it; `api.forgetCache()`), images cached in Cache Storage `mcks-img-v1`, daily read/write counts in `usage/{date}`; Admin shows a usage meter (advise Blaze when it warns).
- Whiteboard: side pictures sit in x 600–830 and demos in x 440–820 so the animal host (bottom-right 112 px) never covers them; per-section demos match the section heading only.

## Progress, calendar, attendance, parents, sharing, backup, settings, 5 new subjects (added Dec 2026)
- Students: `progress.js` (My progress tab): CXC countdown (calendar event kind `cxc` or the student's own date), predicted grade (`predict`: work + mocks, bands I ≥75, II ≥60, III ≥50, IV ≥40, V ≥30), spaced-repetition planner (`planDays`/`rate`, boxes 1-2-4-8-16-32 days), timed Paper 1 mock from `library.questionPool(subject)` (resumes from localStorage `mcks-mock:<uid>:<subject>`), streaks (`markActive` on submit) and badges. One record per student: `study/{uid}`.
- `calendar.js` (Calendar tab, both roles): `events` collection; work due dates shown automatically; `.ics` download with alarms the evening before; "Remind me on this device" (Notification API, checked on student home). `whatsapp(text)` helper used on work rows, notices and dates.
- `attendance.js`: `attendance/{classId}_{yyyy-mm}` {days: {date: {uid: P|A|L|E}}}, auto-saves, monthly summary, print, CSV.
- `parents.js`: `parentViews/{16-char code}` snapshots (first name + last initial, work status, marks, attendance, predicted grade); `?parent=CODE` renders read-only with no sign-in (`allow get: if true`, never list).
- `shared.js`: `shared` collection, readable by approved teachers; pictures travel inside as `imageData` and are re-saved on "Add to my space".
- `backup.js`: JSON of everything + CSV of all marks (uses `api.listAssignmentsAll` etc., unfiltered by subject).
- `settings.js` (header "Settings"): text size, OpenDyslexic (self-hosted, OFL), high contrast, less motion, low-data mode (`html.lite`: no web photos, device voice), offline save (fetches `offline-files.json`, generated in pages.yml). Firestore uses `persistentLocalCache`; `sw.js` keeps Firebase SDK and fonts in `mcks-libs-v1`.
- New subjects: Mathematics (rabbit host), English A (parrot), Information Technology (mouse), Geography (bear), Principles of Business (lion); content in `lib-mathematics.js`, `lib-english-a.js`, `lib-information-technology.js`, `lib-geography.js`, `lib-principles-of-business.js` (6 MCQs per topic); sims in `sims-more.js`; Flow pictures `img/subject-<id>.jpg`.

## Look and artwork (added Dec 2026)
- Desk photo bands (`img/desk-<name>.jpg`, made in Google Flow, owner's account): `tabs(active, art)` adds one under the menu on Lessons, Virtual lab (list), Calendar, My progress, Ready-made, Tools (list) and the student Live quiz. Hidden in low-data mode and print.
- Empty states (`.empty`) show original hand-drawn doodles from `img/doodles/` (book default; `art-calendar`, `art-done`, `art-quiz`; `no-art` to hide).
- Front page "What's inside" uses real screenshots in `img/shots/` (retake them in demo mode if the screens change).
- Menus wrap onto a second line on wide screens; on phones the header buttons get their own row.

## Learning games (added Dec 2026)
- `games.js` (student tab "Games", teacher Tools → "Learning games", lesson pages "Play a game on this topic" via `gameButtons`): topic pack from `library.topicData` (MCQs with `why`, key words; few key words → note heading + first sentence) or AI (`genquiz` + `flashcards` + `teach`) for any typed concept. Flow: Learn it → Watch how to play (`game.html#demo`, robot plays with captions, iframe not clickable) → Ready → `#play`. Results come back by postMessage `mcks-game` (or by watching `game.mode` for Light Work); students get `markActive`.
- Games in `public/games/` are single HTML files built with the game-studio kit; sources in `games-src/` (see its README). Gate Glider and Pair Lab work for every topic (tests/run.mjs checks all 202). Light Work (studio's finished optics game) shows for PHY09/PHY10; the hub drives its robot for the demo and restores the player's saves (`keepSaves`, demo frame removed before restoring).
- Game saves are per topic (`gs-gg-<pack id>-…`, `gs-pl-<pack id>-…`).
