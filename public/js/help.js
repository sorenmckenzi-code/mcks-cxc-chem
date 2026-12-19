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
    "Click Create teacher account.",
    "The site owner checks new teacher accounts. You'll see “Waiting for approval” until they approve you. Click Check again later.",
    "Once you're approved, sign in with the same email and password any time.",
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
  ["Approve new teachers (site owner only)", "", [
    "Open the Admin tab.",
    "Under Teachers waiting for approval, click Approve or Reject.",
    "The error log below shows any problems people ran into on the site.",
  ], []],
];
const STUDENT = [
  ["Sign in", "", [
    "On the front page, find Student sign in.",
    "Type the username from your login slip (for example K7Q2AB-03) and your 6-digit pass key.",
    "Click Start learning.",
  ], ["Lost your slip? Ask your teacher. They can see your pass key."]],
  ["Do your work", "", [
    "My work lists everything your teacher has set. Click Start.",
    "Your answers save by themselves as you go.",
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
];
const BOTH = [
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
    h("p", { class: "muted" }, "Short step-by-step guides. Click a heading to open it."), search, list);
}
