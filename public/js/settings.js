// Settings on this device: text size, easier-to-read font, high contrast, less motion, low-data mode,
// and saving the site for offline use. Kept in localStorage; applied before the first screen draws.
const KEY = "mcks-settings";
export const DEFAULTS = { size: "normal", font: "normal", contrast: false, motion: true, lite: false };
export function getSettings() { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { return { ...DEFAULTS }; } }
export function applySettings(s = getSettings()) {
  const c = document.documentElement.classList;
  c.toggle("text-lg", s.size === "large"); c.toggle("text-xl", s.size === "xlarge");
  c.toggle("font-easy", s.font === "easy"); c.toggle("contrast", !!s.contrast);
  c.toggle("reduce-motion", !s.motion); c.toggle("lite", !!s.lite);
}
export const isLite = () => document.documentElement.classList.contains("lite");
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} applySettings(s); }

const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v === null || v === undefined || v === false) continue; if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (k === "class") el.className = v; else el.setAttribute(k, v === true ? "" : v); }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
};

// ------------------------------------------------------------------ offline
async function offlineList() {
  try { const r = await fetch("offline-files.json", { cache: "no-store" }); if (r.ok) return await r.json(); } catch (e) {}
  // no list (for example when testing locally): save what this page has already loaded
  return [...new Set(performance.getEntriesByType("resource").map(e => e.name).filter(u => u.startsWith(location.origin)))];
}
export async function saveOffline(onStep) {
  if (!("serviceWorker" in navigator) || !("caches" in window)) throw new Error("This browser can't save the site for offline use.");
  const files = await offlineList(); let done = 0, failed = 0;
  const c = await caches.open("mcks-v1");
  const queue = files.slice();
  const worker = async () => { while (queue.length) { const f = queue.shift(); try { const res = await fetch(f, { cache: "no-cache" }); if (res.ok) await c.put(f, res); else failed++; } catch (e) { failed++; } onStep?.(++done, files.length); } };
  await Promise.all([worker(), worker(), worker()]);
  try { localStorage.setItem("mcks-offline", String(Date.now())); } catch (e) {}
  return { total: files.length, failed };
}

// ------------------------------------------------------------------ the settings window
export function openSettings({ toast } = {}) {
  const s = getSettings();
  const back = h("div", { class: "modal-back", role: "dialog", "aria-modal": "true", "aria-label": "Settings" });
  const close = () => back.remove();
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  const choice = (label, key, opts) => h("fieldset", { class: "set-group" }, h("legend", {}, label),
    opts.map(([v, text]) => h("label", { class: "check" }, h("input", { type: "radio", name: "set-" + key, checked: s[key] === v, onchange: () => { s[key] = v; save(s); } }), text)));
  const toggle = (label, key, help, invert = false) => h("label", { class: "check set-toggle" },
    h("input", { type: "checkbox", checked: invert ? !s[key] : !!s[key], onchange: (e) => { s[key] = invert ? !e.target.checked : e.target.checked; save(s); } }),
    h("span", {}, h("strong", {}, label), h("br"), h("span", { class: "muted small" }, help)));
  const status = h("div", { class: "muted small", "aria-live": "polite" });
  const last = Number(localStorage.getItem("mcks-offline") || 0);
  const offBtn = h("button", { class: "btn", onclick: async () => {
    offBtn.disabled = true;
    try {
      const r = await saveOffline((d, t) => { status.textContent = `Saving… ${d} of ${t} files`; });
      status.textContent = r.failed ? `Saved ${r.total - r.failed} of ${r.total} files. Try again with a better connection to get the rest.` : "Done. The site now opens on this device even with no internet.";
    } catch (e) { status.textContent = e.message; }
    offBtn.disabled = false;
  } }, last ? "Update the offline copy" : "Save the site for offline use");
  back.append(h("div", { class: "modal" },
    h("div", { class: "modal-head" }, h("h2", {}, "Settings"), h("button", { class: "btn tiny ghost", onclick: close }, "Close")),
    h("p", { class: "muted small" }, "These settings are kept on this device only."),
    choice("Text size", "size", [["normal", "Normal"], ["large", "Large"], ["xlarge", "Extra large"]]),
    choice("Font", "font", [["normal", "Normal"], ["easy", "Easier to read (OpenDyslexic, with more spacing)"]]),
    toggle("High contrast", "contrast", "Black text on white, stronger lines and underlined links."),
    toggle("Less motion", "motion", "Turns off moving effects and smooth scrolling.", true),
    toggle("Low-data mode", "lite", "Skips decorative pictures and web photos in animations, and uses your device's own voice instead of downloading one."),
    h("fieldset", { class: "set-group" }, h("legend", {}, "Offline mode"),
      h("p", { class: "small" }, "Save the site on this device (about 4 MB, once) so lessons, notes, simulations, flashcards and your work list open with no internet. Answers you give offline are kept and sent when you're back online."),
      last ? h("p", { class: "muted small" }, "Last saved " + new Date(last).toLocaleString()) : null,
      offBtn, status)));
  document.body.append(back);
  back.querySelector("input")?.focus();
}
