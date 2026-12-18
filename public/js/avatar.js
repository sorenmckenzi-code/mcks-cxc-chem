// "Prof. Atom" — the tutor avatar. Talks in a speech bubble and (optionally) out loud.
import { SITE } from "./config.js";

const SVG = `
<svg viewBox="0 0 160 160" class="atom-svg" aria-hidden="true">
  <g class="orbits">
    <ellipse cx="80" cy="78" rx="74" ry="24" fill="none" stroke="#7dd3c8" stroke-width="2.5" opacity=".8"/>
    <ellipse cx="80" cy="78" rx="74" ry="24" fill="none" stroke="#f9b27c" stroke-width="2.5" opacity=".8" transform="rotate(60 80 78)"/>
    <ellipse cx="80" cy="78" rx="74" ry="24" fill="none" stroke="#a5b4fc" stroke-width="2.5" opacity=".8" transform="rotate(-60 80 78)"/>
    <circle class="e e1" cx="154" cy="78" r="5" fill="#0f766e"/>
    <circle class="e e2" cx="43" cy="14" r="5" fill="#c2410c"/>
    <circle class="e e3" cx="43" cy="142" r="5" fill="#4f46e5"/>
  </g>
  <path d="M40 150 Q80 118 120 150 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <path d="M72 128 L80 142 L88 128" fill="#0f766e"/>
  <circle cx="80" cy="80" r="40" fill="#14b8a6"/>
  <circle cx="80" cy="80" r="40" fill="url(#shine)"/>
  <defs><radialGradient id="shine" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <rect x="50" y="50" width="60" height="16" rx="8" fill="#334155"/>
  <circle cx="66" cy="58" r="6" fill="#bae6fd" stroke="#334155" stroke-width="2"/>
  <circle cx="94" cy="58" r="6" fill="#bae6fd" stroke="#334155" stroke-width="2"/>
  <g class="eyes">
    <circle cx="67" cy="80" r="5" fill="#0f172a"/><circle cx="93" cy="80" r="5" fill="#0f172a"/>
    <circle cx="69" cy="78" r="1.6" fill="#fff"/><circle cx="95" cy="78" r="1.6" fill="#fff"/>
  </g>
  <circle cx="58" cy="92" r="5" fill="#f472b6" opacity=".35"/><circle cx="102" cy="92" r="5" fill="#f472b6" opacity=".35"/>
  <path class="mouth-closed" d="M70 96 Q80 104 90 96" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
  <ellipse class="mouth-open" cx="80" cy="99" rx="8" ry="6" fill="#0f172a"/>
</svg>`;

export class Avatar {
  constructor(container) {
    this.el = container;
    this.voiceOn = false;
    this.el.innerHTML = `
      <div class="avatar-card">
        <div class="avatar-figure">${SVG}</div>
        <div class="avatar-body">
          <div class="avatar-head">
            <strong>${SITE.tutorName}</strong>
            <button class="btn tiny ghost voice-btn" type="button" title="Read answers aloud">🔈 Voice off</button>
          </div>
          <div class="bubble" aria-live="polite"></div>
          <form class="ask-row hidden">
            <input type="text" maxlength="400" placeholder="Ask a follow-up question…" aria-label="Ask the tutor a question">
            <button class="btn small" type="submit">Ask</button>
          </form>
        </div>
      </div>`;
    this.bubble = this.el.querySelector(".bubble");
    this.form = this.el.querySelector(".ask-row");
    this.figure = this.el.querySelector(".avatar-figure");
    const vb = this.el.querySelector(".voice-btn");
    if (!("speechSynthesis" in window)) vb.classList.add("hidden");
    vb.addEventListener("click", () => {
      this.voiceOn = !this.voiceOn;
      vb.textContent = this.voiceOn ? "🔊 Voice on" : "🔈 Voice off";
      if (!this.voiceOn) try { speechSynthesis.cancel(); } catch (e) {}
    });
    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = this.form.querySelector("input");
      const q = input.value.trim();
      if (q && this.onAsk) { input.value = ""; this.onAsk(q); }
    });
  }

  thinking() {
    this.bubble.textContent = "Hmm, let me think about that…";
    this.bubble.classList.add("thinking");
  }

  say(text, { allowFollowUp = false } = {}) {
    this.bubble.classList.remove("thinking");
    this.bubble.textContent = "";
    // Render **bold** and line breaks safely (no HTML from the AI is trusted)
    String(text).split(/\n+/).forEach((line) => {
      const p = document.createElement("p");
      line.split(/(\*\*[^*]+\*\*)/).forEach((part) => {
        if (/^\*\*[^*]+\*\*$/.test(part)) {
          const b = document.createElement("strong"); b.textContent = part.slice(2, -2); p.appendChild(b);
        } else p.appendChild(document.createTextNode(part));
      });
      this.bubble.appendChild(p);
    });
    this.form.classList.toggle("hidden", !allowFollowUp);
    this.talk(text);
  }

  talk(text) {
    const plain = String(text).replace(/\*\*/g, "");
    const ms = Math.min(6000, 800 + plain.length * 25);
    this.figure.classList.add("talking");
    clearTimeout(this._t);
    if (this.voiceOn && "speechSynthesis" in window) {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(plain);
        u.rate = 1; u.pitch = 1.1;
        u.onend = () => this.figure.classList.remove("talking");
        speechSynthesis.speak(u);
        return;
      } catch (e) { /* fall back to animation only */ }
    }
    this._t = setTimeout(() => this.figure.classList.remove("talking"), ms);
  }
}

/** Used when no AI is connected: explains with the teacher's own notes. */
export function localTutor(p) {
  if (p.mode === "hint") {
    return p.explanation
      ? "Here's a nudge: think about the key idea in this topic" + (p.topic ? ` (**${p.topic}**)` : "") +
        ". Write down what you know from the question first, then decide which formula or rule links it to what you need."
      : "Read the question again slowly and underline what it gives you and what it asks for. Which rule or formula connects them?";
  }
  if (p.mode === "followup") {
    return "That's a good question! My AI brain isn't connected yet, so ask your teacher about it in class." +
      (p.explanation ? `\nHere is the worked answer again:\n${p.explanation}` : "");
  }
  const lines = [];
  lines.push(p.studentAnswer && p.studentAnswer !== "(no answer)"
    ? `You answered **${p.studentAnswer}**, but the correct answer is **${p.correctAnswer}**.`
    : `This one was left blank. The correct answer is **${p.correctAnswer}**.`);
  if (p.explanation) lines.push(`Here's why: ${p.explanation}`);
  lines.push("Try a similar question on your own to lock it in!");
  return lines.join("\n");
}
export const AVATAR_SVG = SVG;
