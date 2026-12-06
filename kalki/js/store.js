import { LS, slug } from './util.js';

export const MOVEMENTS = ['The Surface', 'The Contradiction', 'The Latent Wound', 'The Bridge', 'The Open Threshold'];
// Search weight per movement: depth signal is densest in the Latent Wound and Open Threshold.
export const WEIGHTS = [1, 1.5, 3, 2, 3];

export const PHASES = {
  nigredo:    { label: 'nigredo',    fill: '#3a3632', note: 'dissolution' },
  albedo:     { label: 'albedo',     fill: '#ece8de', note: 'washing, first light' },
  citrinitas: { label: 'citrinitas', fill: '#d8b44c', note: 'dawning' },
  rubedo:     { label: 'rubedo',     fill: '#a5392b', note: 'embodied return' },
};
export const PHASE_ORDER = ['nigredo', 'albedo', 'citrinitas', 'rubedo'];

// Domain colour signatures: diagnostic, not decorative.
// Add a domain here to give it a fixed register; unknown domains get a stable derived hue.
export const DOMAIN_REGISTRY = [
  { name: 'Civilizational threshold', color: '#a893b8' }, // dusk violet: the threshold itself
  { name: 'AI and consciousness',     color: '#6f93b5' }, // cold steel: signal, optimisation
  { name: 'Masculine identity',       color: '#9c4a3c' }, // oxidised iron: the unmarked rite
  { name: 'Ancestral transmission',   color: '#7f9470' }, // lichen: root, soil, what is lost under it
  { name: 'Economics',                color: '#b8923a' }, // tarnished gold: worth, anxiety in the chest
  { name: 'Climate',                  color: '#5f8d89' }, // deep water: the somatic event
];

export function domainInfo(name) {
  const s = slug(name);
  const hit = DOMAIN_REGISTRY.find(d => slug(d.name) === s);
  if (hit) return { ...hit, slug: s };
  let n = 0;
  for (const c of s) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return { name, slug: s, color: `hsl(${n % 360} 28% 58%)` };
}

export function domainOrder(names) {
  const reg = DOMAIN_REGISTRY.map(d => d.name);
  const extra = [...new Set(names)].filter(n => !reg.some(r => slug(r) === slug(n))).sort();
  return [...reg, ...extra];
}

// Transmission shape:
// { id, domain, touches:[domain], date:'YYYY-MM-DD', surface, wound,
//   archetype:[string], alchemical:'nigredo'|..., movements:[[para]x5] }
export async function loadAll() {
  let repo = [];
  try {
    const r = await fetch('data/transmissions.json', { cache: 'no-cache' });
    if (r.ok) repo = await r.json();
  } catch { /* offline or missing: local layer still works */ }
  const local = LS.get('kalki.published', []).map(t => ({ ...t, local: true }));
  const ids = new Set(repo.map(t => t.id));
  const all = [...repo, ...local.filter(t => !ids.has(t.id))];
  return all.sort((a, b) => (a.date + a.id).localeCompare(b.date + b.id));
}
