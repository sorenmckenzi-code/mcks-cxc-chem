# Chemistry Class website — setup guide

A free website where your students do classwork, homework and tests, get help from **Prof. Atom** (an AI tutor), and you see every score in a gradebook and print marked tests.

**What's in this folder**

| File | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The website itself |
| `js/config.js` | **The only file you edit** — your school name, Firebase settings, tutor address |
| `firestore.rules` | Security rules (stops students seeing answers or changing scores) |
| `worker/tutor-worker.js` | Prof. Atom's AI "brain" (runs on Cloudflare) |

Until you finish step 2, the site runs in **demo mode**: sample class, sample students, sample CSEC quiz, all saved only in that browser. It's a safe way to click around.

> The site must be opened from a web address (step 5). Double-clicking `index.html` on your computer will just show "Loading…".

You need **three free accounts**: Google (for Firebase and the AI key) and Cloudflare. Allow about an hour the first time.

---

## Step 1 — Create the Firebase project (logins + database)

1. Go to **console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project**. Name it something like `mcks-cxc-chem`. You can switch Google Analytics **off**.
3. In the left menu open **Build → Authentication → Get started**. Under **Sign-in method**, choose **Email/Password**, switch on the first toggle, and click **Save**.
4. Open **Build → Firestore Database → Create database**. Pick the location closest to Jamaica (for example `us-east1`). Choose **Start in production mode**, then click **Create**.

You stay on the free **Spark** plan. Don't upgrade, and don't add a card.

## Step 2 — Connect the website to Firebase

1. In Firebase, click the ⚙️ gear → **Project settings**. Scroll to **Your apps** and click the **web icon `</>`**.
2. Give the app a nickname (anything), leave Hosting unticked, and click **Register app**.
3. Firebase shows some code with `const firebaseConfig = { ... }`. Copy the part from `{` to `}`.
4. Open `js/config.js` in Notepad. Replace `export const firebaseConfig = null;` so it reads:
   ```js
   export const firebaseConfig = {
     apiKey: "…",
     authDomain: "…",
     projectId: "…",
     storageBucket: "…",
     messagingSenderId: "…",
     appId: "…"
   };
   ```
   This apiKey is meant to be public: it only identifies your project. The rules in step 3 are what protect the data.
5. While you have the file open, check `SITE` at the top: the title, school name and tutor name.

## Step 3 — Turn on the security rules

1. Open `firestore.rules` in Notepad. On the line `function teacherEmails() { return ['your.email@gmail.com']; }`, put **your own email address** in lower case. Only emails on this list can create teacher accounts. To add a colleague, add theirs too: `['you@gmail.com', 'colleague@gmail.com']`.
2. In Firebase go to **Firestore Database → Rules**. Delete everything there, paste in the whole `firestore.rules` file, and click **Publish**.

## Step 4 — Give Prof. Atom an AI brain (optional, but recommended)

You can skip this step. Without it, Prof. Atom still explains wrong answers using the **worked explanation you type for each question**. With it, Prof. Atom gives a personal, step-by-step explanation, gives hints during homework, and answers follow-up questions.

**4a. Get a free Gemini key**
1. Go to **aistudio.google.com** and sign in.
2. Click **Get API key → Create API key** and copy it. Keep it secret.

**4b. Make the Cloudflare Worker**
1. Sign up at **dash.cloudflare.com** (the free plan is enough).
2. Go to **Workers & Pages → Create → Create Worker**. Name it `prof-atom` and click **Deploy**.
3. Click **Edit code**. Delete the sample code, paste the whole of `worker/tutor-worker.js`, and click **Deploy**.
4. Go back to the Worker and open **Settings → Variables and Secrets**. Add these:
   - `GEMINI_API_KEY`: type **Secret**, value is your key from 4a
   - `FIREBASE_PROJECT_ID`: your Project ID (shown in Firebase project settings)
   - `ALLOWED_ORIGINS`: leave this until step 6
5. Copy the Worker's address (it looks like `https://prof-atom.yourname.workers.dev`). In `js/config.js`, set `export const TUTOR_URL = "https://prof-atom.yourname.workers.dev";`

## Step 5 — Put the website online

1. In Cloudflare go to **Workers & Pages → Create → Pages → Upload assets**.
2. Name the project (e.g. `mcks-cxc-chem`). This name becomes your address: `https://mcks-cxc-chem.pages.dev`.
3. Drag in the **whole website folder** (the one containing `index.html`) and click **Deploy**.

**To update the site later** (for example after editing `config.js`), open the Pages project, click **Create new deployment**, and upload the folder again.

## Step 6 — Final link-up

1. In your Worker's **Settings → Variables**, set `ALLOWED_ORIGINS` to your site address with no slash at the end, e.g. `https://mcks-cxc-chem.pages.dev`. Click **Deploy**.
2. In Firebase go to **Authentication → Settings → Authorized domains**, click **Add domain**, and add `mcks-cxc-chem.pages.dev`.

## Step 7 — First use

1. Open your site and click **New teacher? Create an account**. Use the email you put in the rules.
2. **Classes & students → Create class**.
3. Open the class, paste your students' names (one per line), and click **Add students & make logins**. Each student gets:
   - a **username** like `K7Q2AB-03` (class code + student number)
   - a 6-digit **pass key**
4. Click **🖨 Print login slips**, cut them out, and hand them out.
5. **Work & tests → + New**. Choose Classwork, Homework, Test or Paper test, then add questions (or click **Load sample CSEC questions**). Click **Publish**.

---

## Everyday use

- **Marking:** multiple-choice and calculation questions are marked automatically. Calculations accept answers within the "allowed error %" you set (default 1%). For short answers, you list accepted words (e.g. `ionic, electrovalent`). Anything that doesn't match is flagged **Check** for you to mark by hand under **Results → View / mark**.
- **Tests:** results stay hidden from students until you click **Release results**.
- **Printing:** use **Results → 🖨 Print all marked tests**, or **Print** beside one student. Each sheet shows the student's answers, ✔/✘, marks, the correct answers, the score, and how many times they left the test screen. Choose **Save as PDF** in the print box if you want files instead of paper.
- **Paper tests:** create a "Paper test" with total marks, then type each student's score.
- **Gradebook:** shows every student × every piece of work as a %, with averages. Click a score to open that work. **Download CSV** opens in Excel.
- **Retakes:** **Results → Allow retake** clears a student's attempt so they can start again.
- **Forgotten pass key:** it's shown in the class's student list.

## End of year — graduated students

Open the class and scroll to **End of year: graduated students**.
1. **Graduate whole class** closes every student's login and archives the class. Their scores are still kept. You can also graduate one student at a time with **Graduate** in the student list.
2. **Download grades & delete graduated** saves the gradebook as a CSV file first, then permanently deletes those students and all their work.

You can also **Delete** a single student who has left. (Their old login stays in Firebase → Authentication, but it can't do anything. You may delete those entries there if you like.)

## Anti-cheating — what it does and doesn't do

For tests, the site:
- opens the test full-screen
- **records every time a student switches tab or app, clicks away, or leaves full-screen**, with the time, and shows a warning on their screen
- blocks copy, paste and right-click
- shuffles question and option order for each student
- runs a timer and auto-submits when time runs out
- allows one attempt only
- hides answers until you release them

Behind the scenes, the database rules stop students from reading the answer key before submitting, from changing answers after submitting, and from writing their own scores. The start and finish times come from Google's clock, not the student's device.

**What no website can stop:** a second phone, a textbook, or a friend in the room. For important tests, have students take them in class where you can see them, and use the "left screen" log to follow up.

## Privacy

- Prof. Atom is only sent the question and the student's answer, **never names or usernames**.
- On Google's free AI tier, Google may use what is sent to improve its products. Tell your principal and parents that an AI helper is part of the site.
- Student logins don't use real email addresses.

## Free limits

- **Firebase Spark plan:** free, with daily usage limits that one teacher's classes will normally stay well under. If a limit is ever reached, the site pauses until the next day. Nothing is charged.
- **Gemini free tier:** limited requests per minute and per day. If many students ask Prof. Atom at the same moment, some will see "the tutor is busy" and get your written explanation instead.
- **Cloudflare free plan:** plenty for a school.

## Troubleshooting

| Problem | Fix |
|---|---|
| "This email is not on the teacher list" | Add your email to `teacherEmails()` in the rules (step 3), click Publish, then sign in again. |
| Page stuck on "Loading…" | Open the site from its web address, not by double-clicking. Check `config.js` for a missing comma or quote. |
| "You are not allowed to do that" | The rules weren't published, or were pasted only partly. Paste the whole file again. |
| Prof. Atom only repeats your explanation | Check `TUTOR_URL` in config.js, the three Worker variables, and `ALLOWED_ORIGINS` (exact address, no slash at the end). |
| Adding a very large group of students stops part-way | Firebase limits how fast new accounts can be made. Wait a while, then add the remaining names. |
