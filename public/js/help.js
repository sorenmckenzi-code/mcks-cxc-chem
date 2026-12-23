// Help guide: plain step-by-step instructions for teachers and students.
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

// Each guide: [title, intro, [steps], [tips]]
const TEACHER = [
  ["Create your teacher account", "Do this once.", [
    "On the front page, find Teacher sign in and click “New teacher? Create an account”.",
    "Type your name the way students should see it (for example Ms. Brown), tick the subjects you teach, then type your email and a password of at least 6 characters.",
    "Click Create teacher account. Or, after ticking your subjects, press Continue with Google to use your Google account instead of a password.",
    "The site owner checks new teacher accounts. You'll see “Waiting for approval” until they approve you. Click Check again later.",
    "Once you're approved, sign in the same way any time: your email and password, or Continue with Google.",
  ], ["Your classes, students and marks are private to you. Other teachers, even in the same subject, can't see them."]],
  ["Choose or change your subject", "If you teach more than one subject, each one has its own classes, lessons, papers and work.", [
    "Use the subject box at the top of the page to switch subjects.",
    "To add or remove a subject, open that box and choose “Add / change subjects…”.",
    "Tick the subjects you teach and click Save.",
  ], []],
  ["Make a class", "", [
    "Open Classes & students.",
    "Type a class name (for example Grade 10 Chemistry 10A) and click Create class.",
    "The class gets its own code. Students' usernames start with it.",
  ], ["The class belongs to the subject that's chosen at the top of the page.", "You can also make a class straight from Work & tests or the Gradebook if you haven't made one yet.", "Made a class by mistake? Open it and click Delete this class (only while it has no students)."]],
  ["Add students and give them their logins", "Students don't need an email address.", [
    "Open the class.",
    "Type or paste the students' names, one name per line.",
    "Click Add students & make logins. Each student gets a username (like K7Q2AB-03) and a 6-digit pass key.",
    "Click Print login slips and hand each student their slip.",
  ], ["Students who forget their pass key: open the class and read it from the list.", "Never share one student's slip with another."]],
  ["Set classwork, homework or a test", "", [
    "Open Work & tests and click + New.",
    "Give it a title, pick the type (classwork, homework, test or paper test) and tick the classes.",
    "Add questions: click Build a CXC quiz to use the question bank, your past papers or AI-written questions, or add your own questions one by one.",
    "For each multiple-choice question, tick the correct answer. You can also write why each wrong answer is wrong, which students see afterwards.",
    "Click Publish to students. Or Save as draft to finish later.",
  ], ["Tests open full-screen, record if a student leaves the screen, and hide results until you click Release results.", "A paper test has no online questions. You type each student's score in yourself."]],
  ["See results and mark", "", [
    "Open Work & tests and click Results beside the work.",
    "Multiple-choice and number answers are marked automatically. Short answers that don't match your accepted answers are flagged “Check”.",
    "Click View / mark to look at a student's answers and change any mark.",
    "For a test, click Release results when you want students to see their marks.",
  ], ["The Fixed mistakes column shows how many wrong answers each student went back and learned properly.", "Gradebook shows every student's marks for a class. You can download it as a spreadsheet."]],
  ["Add your own lessons", "Your notes, pictures, videos and questions appear on the topic's page for your students.", [
    "Open Lessons and click + New lesson (or open a topic and click Add a lesson to this topic).",
    "Give it a title and choose which topic it belongs to.",
    "Add parts: text, a picture, a video link (YouTube or Google Drive), a link to a worksheet, a highlight box, a quiz question or a whiteboard animation.",
    "Choose which classes can see it, tick Published, then click Save.",
  ], ["For videos, upload to YouTube as Unlisted or share from Google Drive as “Anyone with the link”, then paste the link."]],
  ["Add a past CXC paper", "Its questions then show up on the right lesson pages, and you can make quizzes from them.", [
    "Open Past papers and click + Add a past paper.",
    "Choose the year, the sitting and the paper.",
    "Click Upload the PDF. The site reads the questions out of it (the file stays on your computer). If that doesn't work, open “Paste the text instead”.",
    "Paste the answer key (for example 1 B 2 D 3 A) and click Apply answer key.",
    "Click Link questions to topics. Check each question's topic and fix any that look wrong.",
    "Add a picture to any question that has a diagram, graph or table.",
    "Click Save & show to students.",
  ], ["Past papers are only shown to your own students.", "If the PDF is a scan (a photo of the pages), the text can't be read. Type the questions instead, or paste them from another copy."]],
  ["Make a whiteboard animation", "Works for any topic in any subject, free and with no limit.", [
    "Open Teacher tools and choose Whiteboard animator.",
    "Type a topic, or pick one from the list.",
    "Choose how it's written: Prof. Atom (AI), Wikipedia (free, no limit) or, for chemistry, our lesson notes.",
    "Click Make the animation, then Play.",
    "Change any words in “Write or edit the script yourself”, then click Play my script.",
    "Click Save as a lesson to give it to your students.",
  ], ["Choose a Natural voice (female or male) for a realistic voice. There is a free daily amount; after that your device's best voice reads instead. Each sentence is saved on your device after the first play, so replays are instant and free.", "Download video saves it with the natural voice and captions."]],
  ["Make a PowerPoint", "", [
    "Open Teacher tools and choose PowerPoint maker.",
    "Type a topic, choose the number of slides and click Write the slides.",
    "Check each slide. Click Find pictures and choose a picture for any slide.",
    "Click Download PowerPoint.",
  ], ["Each picture's credit is printed on the slide, as its licence requires."]],
  ["End of the school year", "", [
    "Open the class and click 1. Graduate whole class. The students can no longer sign in.",
    "When you no longer need their work, click 2. Download grades & delete graduated. This saves the marks to a file and then deletes the students.",
  ], []],
  ["Use the ready-made library", "Lessons, explainer animations, quizzes, homework and practice exams for every subject, written for the CSEC syllabus.", [
    "Open Ready-made. It shows everything for the subject chosen at the top of the page.",
    "Press Preview on anything to see it first: lessons open in full, and quizzes and homework show the answers and mark schemes.",
    "Press Add to my space for the ones you want. They arrive as drafts in Lessons or Work & tests, and students see nothing yet.",
    "Open the draft, change anything you like, tick your classes and publish it.",
  ], ["Homework and Paper 2 questions are marked by you: the mark scheme shows when you mark them.", "Quizzes and tests mix up the answer letters each time you add them."]],
  ["Update subject: get everything new", "One button finds what's new or improved in the library.", [
    "Open Ready-made and press Update subject.",
    "It lists every new item and every item with an update. Preview any of them.",
    "Untick anything you don't want, then press Add the ticked items.",
  ], ["Anything marked “Keep as is (do not update)” is never changed.", "Work that students can already see (published) is never changed by an update.", "When you edit a lesson that came from the library, it is kept as is automatically, so your changes are safe."]],
  ["Keep as is (do not update)", "Protect your own version of a lesson or a piece of work.", [
    "Open the lesson (Edit this lesson) or the work in Work & tests.",
    "Tick “Keep as is (do not update)” and save.",
    "Untick it any time if you want library updates again.",
  ], []],
  ["Make a lesson from your PowerPoint", "Turn your slides into a lesson your students can open on any phone.", [
    "Open Ready-made and press Upload a PowerPoint.",
    "Choose your .pptx file and the topic it belongs to.",
    "Leave “Also write a quiz” ticked if you want Prof. Atom to write quiz questions from your slides.",
    "Press Make the lesson. It builds a draft lesson with your slide text, pictures and a whiteboard animation.",
    "Open it, check it and publish it.",
  ], ["Old .ppt files: open them in PowerPoint and choose File → Save As → PowerPoint Presentation (.pptx) first.", "Upload a newer version of the same file and the lesson is updated, unless you marked it “Keep as is”."]],
  ["Use the simulations", "Every subject has hands-on simulations that follow CSEC content.", [
    "Open Virtual lab and pick a simulation. Move the sliders and watch what changes.",
    "Each simulation explains the science and the formula it uses under “The science behind it”.",
    "To put one in a lesson, edit the lesson and press + Simulation.",
  ], ["Topic pages show a “Try the simulation” button when one fits."]],
  ["Auto-save: your work is never lost", "", [
    "While you write a lesson, a quiz or a past paper, the site keeps a copy on your device every few seconds.",
    "Drafts that students can't see yet also save online by themselves.",
    "If the page closes before you save, open the same editor again and press Bring them back.",
  ], ["Published work is only changed when you press Save, so students never see half-finished edits."]],
  ["Print a test and its answer sheet", "Every quiz and test comes with a checked answer sheet.", [
    "In Work & tests, click Print / save next to the work (or press it inside the editor).",
    "Choose Question paper, Answer sheet, or both.",
    "Press Print, Save as PDF, or Save as Word to get a file you can edit.",
  ], ["Before you publish, the site checks every answer key. If a question has a blank option or no correct answer, it tells you which one to fix."]],
  ["See work the way students will", "", [
    "Click Preview next to any work, lesson or Ready-made item.",
    "You can answer the questions and see the marking. Nothing is saved or sent to students.",
  ], []],
  ["Pictures in questions and swapping a question", "", [
    "In the editor, press Add picture under a question to put in a diagram or photo. Large photos are shrunk so they load fast.",
    "Press Replace to swap a question for a similar one on the same topic, or Duplicate to copy it.",
    "For an answer you mark yourself, choose a hand-marked question and type your mark scheme.",
  ], []],
  ["Documents and lesson plans", "Write worksheets, schemes of work, lab reports and letters, and share them with classes.", [
    "Open Documents and, under Make a new document, pick a template or Blank document.",
    "Type straight onto the page. It saves by itself.",
    "Press Lesson plan generator to fill in a CSEC lesson plan for any topic in seconds, then edit it.",
    "Press Share with my classes to show it under your students' Handouts. Print, Word and PDF buttons are on every document.",
  ], []],
  ["Practice papers and exam practice", "", [
    "Open Ready-made. Each subject has Practice Paper 1 (multiple choice) and Practice Paper 2 (structured), Sets A and B, with mark schemes.",
    "Topic and lesson pages also have Exam practice questions in the CXC style, with feedback.",
  ], ["These are written for this site. Official CXC past papers can be bought from the CXC store, and your own copies can be uploaded under Past papers for your students only."]],
  ["Reports for your classes", "", [
    "In the results of a quiz, press Question analysis to see which questions most students got wrong.",
    "In the Gradebook, press Topic report to see each topic's average, and Parent reports to print one page per student.",
  ], []],
  ["Class notices", "", [
    "On the Classes page, type a notice and press Post notice. Your students see it on their home page.",
  ], []],
  ["Learning games", "Games for any topic.", [
    "Open Teacher tools and press Learning games (students have a Games tab).",
    "Pick a topic. Gate Glider and Pair Lab are made from the topic's notes, key words and questions with explanations. Physics light topics also have Light Work.",
    "Each game goes: the idea first, then a how-to-play film where the computer plays, then Ready and play.",
    "Students' scores come back to the Games page with explanations of what they missed. Playing counts toward their streak.",
  ], ["Type any concept to have the AI make games for it. Check AI questions before using them in class."]],
  ["Run a live class quiz", "Like a game show: students answer on their phones and see a leaderboard.", [
    "Open Teacher tools and press Live class quiz.",
    "Pick a Ready-made topic quiz or one of your own, and choose the time per question.",
    "Show the room code on the board. Students open Live quiz and type it.",
    "Press Start, then Next after each question. Faster correct answers score more.",
  ], []],
  ["SBA helper", "Keep SBA marks for each practical by skill.", [
    "Open Teacher tools and press SBA helper, then choose the class.",
    "Add each practical and tick the skills it assesses (ORR, MM, AI, PD, DR).",
    "Type marks in the grid. The summary adds them up and can scale them to the CXC total.",
    "Print the summary or download it as a spreadsheet (CSV).",
  ], []],
  ["Calendar and reminders", "Tests, homework, SBA deadlines, holidays and the CXC exam date in one place.", [
    "Open the Calendar tab and press Add a date. Choose the type, the date and which classes see it.",
    "Add your class's CXC exam with the type “CXC exam”. Every student's countdown and revision plan then uses that date.",
    "Work with a due date appears on the calendar by itself.",
    "Press WhatsApp next to a date to tell a class group, or “Add to my phone calendar” to put every date on your phone with reminders.",
  ], []],
  ["Attendance register", "", [
    "Open Teacher tools → Attendance register (or the Attendance button on a class page).",
    "Choose the class and the day, press “Mark everyone else present”, then tap A, L or E for anyone absent, late or excused.",
    "It saves by itself. The monthly summary shows each student's attendance; print it or download it as a spreadsheet.",
  ], ["Late counts as present in the percentage. Below 80% is shown in red."]],
  ["Parent pages", "A private, read-only page for each student's parent or guardian.", [
    "Open Teacher tools → Parent pages and choose the class.",
    "Press “Make or update all parent pages”.",
    "Send each family its own link with Copy link or WhatsApp. Parents need no password.",
    "Press Update after marking so the page shows the newest marks. “Switch off” stops a link working at once.",
  ], ["Each link shows only that student's marks, missing work, attendance and predicted grade. Give it only to that family."]],
  ["Share with other teachers", "", [
    "In Work & tests press “Share with teachers” next to a quiz or test, or press it in the lesson editor after saving a lesson.",
    "Other teachers of the subject find it under Teacher tools → Shared by teachers, preview it and add their own copy.",
  ], ["Only the lesson or quiz is shared, never your classes, students or marks. You can stop sharing at any time."]],
  ["Send work and notices on WhatsApp", "", [
    "Press WhatsApp next to published work, or “Send on WhatsApp” under a notice, and choose your class group.",
  ], []],
  ["Back up your work", "", [
    "Open Teacher tools → Back up my work and press Download my backup.",
    "You get a complete backup file and a spreadsheet of every mark. Keep them somewhere private, such as your own Google Drive.",
  ], ["The backup includes students' pass keys. Back up at the end of each term."]],
  ["Approve new teachers (site owner only)", "", [
    "Open the Admin tab.",
    "Under Teachers waiting for approval, click Approve or Reject.",
    "The error log below shows any problems people ran into on the site.",
  ], []],
  ["Open a teacher's space (site owner only)", "See and edit any teacher's classes, students, lessons, papers and work.", [
    "Open the Admin tab.",
    "Next to the teacher's name, click Open their space.",
    "A dark bar at the top shows whose space you're in. Anything you add or change is saved to their space.",
    "Click Back to my space when you're done.",
  ], []],
];
const STUDENT = [
["Sign in", "", [
    "On the front page, find Student sign in.",
    "Type the username from your login slip (for example K7Q2AB-03) and your 6-digit pass key.",
    "Click Start learning.",
  ], ["Lost your slip? Ask your teacher. They can see your pass key."]],
  ["Learning games", "Learn a topic by playing.", [
    "Open Games. Pick a topic, or type any concept and the AI makes the games for it.",
    "Choose a game and press Learn it, then play. First you read the idea: short notes and key words.",
    "Press Show me how to play. The computer plays the game for you with captions, like a short video.",
    "Press Ready when you're set. Now you play. Wrong answers stop the game and explain the right answer.",
    "At the end you see your score and the questions to look at again, with their explanations.",
  ], ["Every lesson page also has a Play a game on this topic button.", "Gate Glider and Pair Lab work for every topic. Physics light topics also have Light Work, a puzzle game built on the real laws of light."]],
  ["Do your work", "", [
    "My work lists everything your teacher has set. Click Start.",
    "Your answers save by themselves as you go. If the internet drops, they are kept on your phone or computer and sent as soon as you're back online.",
    "Click Submit when you've finished.",
  ], ["In a test, stay on the test screen. Leaving it, switching tabs or exiting full screen is recorded for your teacher. You get one try, and it hands in by itself when time runs out."]],
  ["Fix your mistakes", "After a quiz you can learn each question you got wrong.", [
    "Open the work from My work and click See results.",
    "For each red question, read why the right answer is right and why your answer was wrong.",
    "If it makes sense, click I understand and answer the check question.",
    "If it doesn't, click Not yet. Prof. Atom explains it another way. Keep going until it clicks.",
  ], ["The bar at the top shows how many mistakes you've fixed. Your teacher can see it too."]],
  ["Learn a topic", "", [
    "Open Lessons and choose a topic.",
    "Read the notes, watch the video if there is one, and try the quick quiz and the past CXC questions.",
    "Stuck? Use the buttons under each part, or open Ask Prof. Atom and type your question.",
  ], ["Don't type personal information into Ask Prof. Atom."]],
  ["Revise with the study tools", "", [
    "Open Study tools.",
    "Flashcards: type a topic, flip each card, then click Got it or Again.",
    "Whiteboard animator: type any topic to watch a short animated lesson.",
    "Research: look things up on Wikipedia and find pictures.",
  ], []],
  ["My progress: plan, predicted grade and mock exams", "", [
    "Open My progress. The countdown shows the days to your CXC exam.",
    "Today's revision lists topics to study. Press Study it, read and practise, then say how it went (Hard, OK or Easy). Hard topics come back sooner.",
    "Do a mock exam (full or half Paper 1). It's timed and marked straight away, with explanations.",
    "Your predicted grade comes from your marks and mock exams. Earn badges and keep your streak going by working every day.",
  ], ["The predicted grade is only an estimate. CXC sets its own grade boundaries each year."]],
  ["Calendar and reminders", "", [
    "Open Calendar to see tests, homework and deadlines from your teacher.",
    "Press “Add to my phone calendar” to put every date on your phone with a reminder the evening before, or “Remind me on this device”.",
  ], []],
  ["Join a live quiz", "", [
    "When your teacher shows a room code, open Live quiz and type it.",
    "Tap your answer quickly. Faster correct answers score more.",
  ], []],
  ["Handouts and notices", "", [
    "Handouts shows worksheets and notes your teacher shared. Notices from your teacher appear on My work.",
  ], []],
];
const BOTH = [
  ["Settings: bigger text, easier reading, low data and offline", "", [
    "Press Settings at the top of any page.",
    "Choose a larger text size, the easier-to-read font, high contrast or less motion.",
    "Turn on Low-data mode to skip decorative pictures and downloaded voices.",
    "Press “Save the site for offline use” once on Wi-Fi. Lessons, notes, simulations and your work list then open with no internet.",
  ], ["Settings are kept on that device only."]],
  ["Forgot your password? (teachers)", "", [
    "On the sign-in page type your email, press Forgot password? and check your inbox for a reset link.",
  ], ["Students use a pass key instead. Ask your teacher if you've lost it."]],
  ["Put the site on your phone like an app", "", [
    "Open the site in Chrome (Android) or Safari (iPhone).",
    "Android: tap the ⋮ menu, then Add to Home screen or Install app. iPhone: tap Share, then Add to Home Screen.",
    "Open it from your home screen like any other app.",
  ], []],
];

export function render(root, ctx) {
  const role = ctx.user?.role === "teacher" ? "teacher" : ctx.user?.role === "student" ? "student" : "all";
  const search = h("input", { type: "search", placeholder: "Search the help, e.g. add students, past paper, pass key", class: "lesson-search" });
  const list = h("div", { class: "help-list" });
  const group = (title, items, open) => h("section", { class: "help-group" }, h("h2", { class: "unit-title" }, title),
    items.map(([t, intro, steps, tips], i) => h("details", { class: "card help-item", open: open && i === 0 ? true : null, "data-text": (t + " " + intro + " " + steps.join(" ") + " " + tips.join(" ")).toLowerCase() },
      h("summary", {}, t),
      intro ? h("p", { class: "muted" }, intro) : null,
      h("ol", { class: "help-steps" }, steps.map(s => h("li", {}, s))),
      tips.length ? h("div", { class: "help-tips" }, tips.map(s => h("p", {}, s))) : null)));
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    list.querySelectorAll(".help-item").forEach(d => { const show = !q || q.split(/\s+/).every(w => d.dataset.text.includes(w)); d.hidden = !show; if (q && show) d.open = true; });
    list.querySelectorAll(".help-group").forEach(g => { g.hidden = ![...g.querySelectorAll(".help-item")].some(d => !d.hidden); });
  };
  search.addEventListener("input", draw);
  list.append(
    role !== "student" ? group("For teachers", TEACHER, role === "teacher") : null,
    role !== "teacher" ? group("For students", STUDENT, role === "student") : null,
    group("Phones and tablets", BOTH, false));
  root.append(h("div", { class: "page-head" }, h("h1", {}, "Help"), ctx.back ? h("button", { class: "btn ghost small", onclick: ctx.back }, "Back") : null),
    h("p", { class: "muted" }, "Short step-by-step guides. Click a heading to open it."), search, list,
    ctx.openPrivacy ? h("p", { class: "muted small" }, h("button", { class: "linkish", onclick: ctx.openPrivacy }, "Privacy: what this site keeps and who can see it")) : null);
}
