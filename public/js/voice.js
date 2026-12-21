// Voice for the whiteboard and Prof. Atom.
// "Natural" voices are made by the site's AI helper (Deepgram Aura) from a daily free share. Every sentence is
// saved on the device after the first time, so replays are free and instant. When the share is used up or the
// helper can't be reached, the device's own best voice reads instead.
const CACHE = "mcks-voice-v1";
const mem = new Map();
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const clean = (t) => String(t || "").replace(/\*\*/g, "").replace(/\[\[[^\]]+\]\]/g, "").replace(/[#*_`>]/g, "").replace(/\s+/g, " ").trim();
/** Splits text into chunks of whole sentences, each short enough for one voice request. */
export function chunks(text, max = 480) {
  const parts = clean(text).split(/(?<=[.!?])\s+/); const out = []; let cur = "";
  for (const p of parts) { if ((cur + " " + p).trim().length > max && cur) { out.push(cur); cur = p; } else cur = (cur + " " + p).trim(); }
  if (cur) out.push(cur.slice(0, 680));
  return out;
}
// Best voice the device has: neural/online voices first, Caribbean or British/US English after that.
export function deviceVoices() {
  if (!("speechSynthesis" in window)) return [];
  const score = (v) => (/natural|neural/i.test(v.name) ? 50 : 0) + (/online|google|premium|enhanced|siri/i.test(v.name) ? 25 : 0) + (/en[-_]JM/i.test(v.lang) ? 12 : /en[-_](GB|US)/i.test(v.lang) ? 6 : 0) + (v.localService ? 0 : 5);
  return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a));
}

export function createVoice(api) {
  const audio = new Audio(); audio.preload = "auto"; audio.crossOrigin = "anonymous";
  let mode = (() => { try { return localStorage.getItem("mcks-voice") || "natural-f"; } catch (e) { return "natural-f"; } })();
  let current = null, stopped = false, paused = false, onRate = 1, downUntil = 0, onNote = null;
  const natural = () => mode.startsWith("natural") && !document.documentElement.classList.contains("lite") && api?.tutorAvailable && api.speakAudio && Date.now() > downUntil;
  const speaker = () => (mode === "natural-m" ? "orion" : "asteria");

  async function getUrl(text) {
    const key = speaker() + "|" + text;
    if (mem.has(key)) return mem.get(key);
    const p = (async () => {
      const id = await hash(key), req = new Request(`/__voice/${id}.mp3`);
      try { const c = await caches.open(CACHE); const hit = await c.match(req); if (hit) return URL.createObjectURL(await hit.blob()); } catch (e) {}
      const r = await api.speakAudio(text, { speaker: speaker() });
      const bin = atob(r.audio), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: r.type || "audio/mpeg" });
      try { const c = await caches.open(CACHE); await c.put(req, new Response(blob, { headers: { "Content-Type": blob.type } })); } catch (e) {}
      return URL.createObjectURL(blob);
    })();
    mem.set(key, p);
    p.catch(() => mem.delete(key));
    return p;
  }
  /** Starts making the audio early so there's no gap when it's needed. */
  function prefetch(text) { if (natural()) for (const c of chunks(text)) getUrl(c).catch(() => {}); }

  function deviceSay(text) {
    return new Promise((res) => {
      if (!("speechSynthesis" in window) || !text) return res();
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean(text)); u.rate = 0.98 * onRate;
        const name = mode.startsWith("device:") ? mode.slice(7) : "";
        const v = deviceVoices().find(x => x.name === name) || deviceVoices()[0]; if (v) u.voice = v;
        let done = false; const fin = () => { if (!done) { done = true; res(); } };
        u.onend = fin; u.onerror = fin; speechSynthesis.speak(u);
        setTimeout(fin, (3000 + text.length * 95) / onRate);
      } catch (e) { res(); }
    });
  }
  function play(url) {
    return new Promise((res) => {
      audio.src = url; audio.playbackRate = onRate;
      // If the sound stalls (weak connection, phone interruption), move on instead of waiting for ever.
      let lastT = -1, still = 0;
      const dog = setInterval(() => { if (paused) { still = 0; return; } if (audio.currentTime === lastT) still++; else { still = 0; lastT = audio.currentTime; } if (still >= 8) fin(); }, 1000);
      const fin = () => { clearInterval(dog); audio.onended = audio.onerror = null; res(); };
      audio.onended = fin; audio.onerror = fin;
      audio.play().catch(fin);
    });
  }
  /** Says the text and resolves when it has finished (or straight away if the voice is off). */
  async function speak(text) {
    stopped = false;
    if (mode === "off" || !clean(text)) return;
    const token = current = {};
    if (natural()) {
      try {
        const list = chunks(text);
        for (let i = 0; i < list.length; i++) {
          const url = await getUrl(list[i]);
          if (list[i + 1]) getUrl(list[i + 1]).catch(() => {});
          if (stopped || current !== token) return;
          await play(url);
          while (paused && current === token && !stopped) await new Promise(r => setTimeout(r, 120));
        }
        return;
      } catch (e) { downUntil = Date.now() + 10 * 60000; onNote?.("The natural voice is used up for today, so your device's voice is reading instead."); }
    }
    if (current === token && !stopped) await deviceSay(text);
  }
  function stop() { stopped = true; current = null; try { audio.pause(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} }
  function pause() { paused = true; try { audio.pause(); } catch (e) {} try { speechSynthesis.pause(); } catch (e) {} }
  function resume() { paused = false; try { if (audio.src && !audio.ended) audio.play().catch(() => {}); } catch (e) {} try { speechSynthesis.resume(); } catch (e) {} }
  // For video downloads: route the natural voice into a recording.
  let ctxA = null, dest = null;
  function recordStream() {
    if (!natural()) return null;
    try {
      ctxA ||= new (window.AudioContext || window.webkitAudioContext)();
      if (!dest) { const src = ctxA.createMediaElementSource(audio); dest = ctxA.createMediaStreamDestination(); src.connect(dest); src.connect(ctxA.destination); }
      ctxA.resume?.();
      return dest.stream;
    } catch (e) { return null; }
  }
  /** A <select> for choosing the voice; remembers the choice on this device. */
  function picker() {
    const sel = document.createElement("select"); sel.className = "wb-voice"; sel.setAttribute("aria-label", "Voice");
    const fill = () => {
      const opts = [];
      if (api?.tutorAvailable && api.speakAudio) opts.push(["natural-f", "Natural voice (female)"], ["natural-m", "Natural voice (male)"]);
      for (const v of deviceVoices().slice(0, 12)) opts.push(["device:" + v.name, "Device: " + v.name.slice(0, 32)]);
      opts.push(["off", "No voice (captions only)"]);
      sel.replaceChildren(...opts.map(([v, l]) => { const o = document.createElement("option"); o.value = v; o.textContent = l; if (v === mode) o.selected = true; return o; }));
      if (!opts.some(o => o[0] === mode)) { mode = opts[0][0]; sel.value = mode; }
    };
    fill(); try { speechSynthesis.addEventListener("voiceschanged", fill); } catch (e) {}
    sel.addEventListener("change", () => { mode = sel.value; try { localStorage.setItem("mcks-voice", mode); } catch (e) {} stop(); });
    return sel;
  }
  return { set onNote(f) { onNote = f; }, speak, prefetch, stop, pause, resume, picker, recordStream, get mode() { return mode; }, set rate(r) { onRate = r; }, isNatural: () => !!natural() };
}
