// ============================================================
//  SITE SETTINGS — this is the only file you need to edit.
//  See README.md for step-by-step instructions.
// ============================================================

export const SITE = {
  title: "MCK Schools Hub",          // shown at the top of every page
  school: "CSEC classes",            // short line shown under the title (no school name)
  tutorName: "Prof. Atom",           // the avatar's name
};

// Paste the "firebaseConfig" object from Firebase here (README step 2).
// While this is null, the site runs in DEMO MODE: everything is saved
// only in this browser, so you can try it out safely.
export const firebaseConfig = {
  apiKey: "AIzaSyCy1RpQ1Pl8qvhl0Gn2XD1Nwws4jigmF_c",
  authDomain: "mcks-cxc-chem.firebaseapp.com",
  projectId: "mcks-cxc-chem",
  storageBucket: "mcks-cxc-chem.firebasestorage.app",
  messagingSenderId: "378485195627",
};
// To go back to DEMO MODE, replace the block above with:  export const firebaseConfig = null;

// Paste your Cloudflare Worker address here (README step 4).
// Leave it as "" and the tutor will use your own written explanations only.
export const TUTOR_URL = "https://mcks-tutor.sorenmckenzi.workers.dev";
