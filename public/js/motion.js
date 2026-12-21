// Motion: smooth scrolling (Lenis) and a few purposeful animations (GSAP).
// Animation only answers something a person did — getting an answer right, fixing a mistake —
// plus one reveal on the front page. Everything is skipped when the device asks for reduced motion.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("reduce-motion");
let gsap = null, lenis = null, ready = null;

function load(src) {
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = new URL(src, import.meta.url).href; s.onload = res; s.onerror = rej; document.head.append(s); });
}
export function start() {
  if (reduce || ready) return ready;
  ready = (async () => {
    await Promise.all([load("../vendor/gsap.min.js"), load("../vendor/lenis.min.js")]);
    gsap = window.gsap;
    // Smooth wheel scrolling on computers; phones keep their own natural scrolling.
    if (window.Lenis && matchMedia("(pointer: fine)").matches) {
      lenis = new window.Lenis({ lerp: 0.12, wheelMultiplier: 1, smoothWheel: true });
      gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    }
    watch();
  })().catch(() => {});
  return ready;
}
/** Jump to the top of a new screen without a long smooth scroll. */
export function toTop() { if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0); }

/** Front page: the subject photos slide into place once. */
export async function heroReveal(root) {
  if (reduce) return;
  await start(); if (!gsap || !root?.isConnected) return;
  const tiles = root.querySelectorAll(".hero-strip figure");
  gsap.from(root.querySelector(".hero-title"), { y: 18, opacity: 0, duration: .7, ease: "power3.out" });
  gsap.from(tiles, { clipPath: "inset(100% 0% 0% 0%)", duration: .9, ease: "power3.inOut", stagger: .08, delay: .15 });
}

// React to state changes made anywhere in the app, without each screen needing to know about motion.
function watch() {
  const seen = new WeakSet();
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      const el = m.target;
      if (m.type !== "attributes" || !(el instanceof HTMLElement) || seen.has(el)) continue;
      const c = el.classList;
      // a right answer
      if (c.contains("right") && (c.contains("quiz-opt") || c.contains("option") || c.contains("fix-opt"))) { seen.add(el); gsap.fromTo(el, { scale: .97 }, { scale: 1, duration: .45, ease: "back.out(3)" }); }
      // a wrong answer: a small shake
      else if ((c.contains("wrong") || c.contains("no")) && (c.contains("quiz-opt") || c.contains("fix-opt"))) { seen.add(el); gsap.fromTo(el, { x: -5 }, { x: 0, duration: .4, ease: "elastic.out(1, .3)" }); }
      // a mistake fixed
      else if (c.contains("mastered") && c.contains("review-q")) { seen.add(el); gsap.fromTo(el, { boxShadow: "0 0 0 0 rgba(34,197,94,.45)" }, { boxShadow: "0 0 0 14px rgba(34,197,94,0)", duration: .9, ease: "power2.out" }); }
    }
  });
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
}
