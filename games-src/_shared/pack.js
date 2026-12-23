// Topic pack shared by the MCK Schools Hub learning games.
// The hub puts the pack on window.__mcksGamePack (parent page) and in sessionStorage before it opens the game.
// pack = { id, title, subject, items:[{q, o:[options], a:index, why}], terms:[[word, meaning]] }
// Without a hub (robot tests, a game opened on its own) the sample pack below is used.
const SAMPLE = {
  id: 'sample', title: 'States of matter', subject: 'Chemistry',
  // Facts as in the CSEC Chemistry syllabus (kinetic particle theory); checked against the site's own lesson C01.
  items: [
    { q: 'In which state are the particles furthest apart?', o: ['Solid', 'Liquid', 'Gas'], a: 2, why: 'Gas particles are far apart and move fast in all directions, so a gas fills its container.' },
    { q: 'What happens to particles when a solid melts?', o: ['They get bigger', 'They gain energy and start to slide past each other', 'They stop moving', 'They turn into new particles'], a: 1, why: 'Heating gives particles more energy. They vibrate more until they break free of fixed positions and can slide past each other.' },
    { q: 'Why can you smell perfume across a room?', o: ['Diffusion: gas particles spread out', 'The air pushes the smell', 'Perfume particles grow', 'Light carries the smell'], a: 0, why: 'Particles of perfume gas move randomly and spread from where there are many to where there are few. This is diffusion.' },
    { q: 'Which change is called sublimation?', o: ['Liquid to gas', 'Solid straight to gas', 'Gas to liquid', 'Liquid to solid'], a: 1, why: 'Sublimation is a solid turning straight into a gas without becoming a liquid, like solid carbon dioxide (dry ice).' },
    { q: 'Which state has a fixed volume but no fixed shape?', o: ['Solid', 'Liquid', 'Gas'], a: 1, why: 'Liquid particles stay close together, so the volume stays the same, but they slide around, so a liquid takes the shape of its container.' },
    { q: 'What is the melting point of pure water at normal pressure?', o: ['0 °C', '100 °C', '37 °C', '-10 °C'], a: 0, why: 'Pure ice melts at 0 °C at normal air pressure, and pure water boils at 100 °C.' },
  ],
  terms: [['Diffusion', 'particles spreading from where there are many to where there are few'], ['Melting', 'a solid turning into a liquid when heated'], ['Evaporation', 'a liquid turning into a gas at its surface, below the boiling point'], ['Sublimation', 'a solid turning straight into a gas'], ['Condensation', 'a gas cooling and turning into a liquid'], ['Freezing', 'a liquid cooling and turning into a solid']],
};
const clean = (p) => {
  if (!p || typeof p !== 'object') return null;
  const items = (Array.isArray(p.items) ? p.items : []).map(x => ({ q: String(x.q || '').slice(0, 220), o: (x.o || []).map(o => String(o).slice(0, 90)).slice(0, 4), a: x.a | 0, why: String(x.why || '').slice(0, 400) }))
    .filter(x => x.q && x.o.length >= 2 && x.a >= 0 && x.a < x.o.length);
  const terms = (Array.isArray(p.terms) ? p.terms : []).map(t => [String(t[0] || '').slice(0, 40), String(t[1] || '').slice(0, 140)]).filter(t => t[0] && t[1]);
  if (items.length < 2 && terms.length < 3) return null;
  return { id: String(p.id || 'pack').replace(/[^\w-]/g, '').slice(0, 40) || 'pack', title: String(p.title || 'Topic').slice(0, 80), subject: String(p.subject || ''), items, terms };
};
export function getPack() {
  let p = null;
  try { if (window.parent !== window) p = clean(window.parent.__mcksGamePack); } catch (e) {}
  if (!p) try { p = clean(JSON.parse(sessionStorage.getItem('mcks-game-pack') || 'null')); } catch (e) {}
  return p || SAMPLE;
}
// #demo: the hub shows a robot playing as the "how to play" film. #play: the hub already explained, start at once.
export const MODE = /demo/.test(location.hash) ? 'demo' : /play/.test(location.hash) ? 'play' : '';
export function tell(event, data = {}) { try { if (window.parent !== window) window.parent.postMessage({ type: 'mcks-game', event, ...data }, location.origin); } catch (e) {} }
// mixes a list the same way for the same seed
export function mix(list, R) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// wraps words into lines that fit a width (ctx.font must be set)
export function wrap(x, text, w, max = 3) {
  const out = []; let line = '';
  for (const word of String(text).split(/\s+/)) { const t = line ? line + ' ' + word : word; if (x.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line);
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…'; }
  return out;
}
