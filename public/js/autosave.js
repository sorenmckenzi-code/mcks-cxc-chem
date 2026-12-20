// Auto-save: keeps a copy of unsaved work on this device every few seconds, so nothing is lost if the page
// closes, the battery dies or the internet drops. Editors can also save drafts to the cloud automatically.
//
//   const keeper = draftKeeper("lesson:" + id, () => state, { onRestore: (saved) => …, banner: parentEl, cloudSave, canCloudSave })
//   keeper.changed();   // call after every edit
//   keeper.saved();     // call after a successful manual save (clears the device copy)
//   keeper.stop();      // when leaving the screen
const PREFIX = "mcks-draft:";
const now = () => Date.now();
function read(key) { try { const v = localStorage.getItem(PREFIX + key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function write(key, val) { try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); return true; } catch (e) { return false; } }
export function clearDraft(key) { try { localStorage.removeItem(PREFIX + key); } catch (e) {} }
export function readDraft(key) { return read(key); }

const when = (t) => { const m = Math.round((now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} minute${m === 1 ? "" : "s"} ago` : new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); };

export function draftKeeper(key, getState, opts = {}) {
  const status = opts.status || null; // an element to show "Saved on this device" etc.
  let dirty = false, timer = null, cloudTimer = null, alive = true, lastCloud = 0;
  const say = (t) => { if (status) status.textContent = t; };
  const keepLocal = () => {
    if (!alive || !dirty) return;
    let state; try { state = getState(); } catch (e) { return; }
    if (write(key, { t: now(), state })) say(opts.localText || "Auto-saved on this device");
  };
  const cloud = async () => {
    if (!alive || !dirty || !opts.cloudSave || (opts.canCloudSave && !opts.canCloudSave())) return;
    if (!navigator.onLine) { say("Offline: your work is kept on this device and will save when you're back online"); return; }
    try { await opts.cloudSave(); lastCloud = now(); dirty = false; clearDraft(key); say(opts.cloudText || "All changes saved"); }
    catch (e) { say("Couldn't save online, kept on this device. Will try again."); }
  };
  const onHide = () => { if (document.visibilityState === "hidden") keepLocal(); };
  const onOnline = () => cloud();
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("online", onOnline);
  window.addEventListener("pagehide", keepLocal);
  // Offer to bring back work that was never saved.
  const existing = read(key);
  if (existing && opts.onRestore && (!opts.isDifferent || opts.isDifferent(existing.state)) && opts.banner) {
    const bar = document.createElement("div"); bar.className = "draft-banner";
    bar.innerHTML = `<span>You have unsaved changes from <strong>${when(existing.t)}</strong> on this device.</span>`;
    const yes = document.createElement("button"); yes.className = "btn small"; yes.type = "button"; yes.textContent = "Bring them back";
    const no = document.createElement("button"); no.className = "btn small ghost"; no.type = "button"; no.textContent = "Discard";
    yes.onclick = () => { bar.remove(); opts.onRestore(existing.state); dirty = true; say("Changes brought back. Remember to save."); };
    no.onclick = () => { bar.remove(); clearDraft(key); };
    bar.append(yes, no); opts.banner.prepend(bar);
  }
  return {
    changed() {
      dirty = true; clearTimeout(timer); timer = setTimeout(keepLocal, opts.localDelay ?? 1500);
      if (opts.cloudSave) { clearTimeout(cloudTimer); cloudTimer = setTimeout(cloud, Math.max(opts.cloudDelay ?? 20000, 25000 - (now() - lastCloud))); }
    },
    saved() { dirty = false; clearTimeout(timer); clearTimeout(cloudTimer); clearDraft(key); },
    flush: keepLocal,
    stop() { keepLocal(); alive = false; clearTimeout(timer); clearTimeout(cloudTimer); document.removeEventListener("visibilitychange", onHide); window.removeEventListener("online", onOnline); window.removeEventListener("pagehide", keepLocal); },
    get dirty() { return dirty; },
  };
}
