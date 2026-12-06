import { h, svg, fmtDate } from './util.js';
import { MOVEMENTS, WEIGHTS, PHASES, PHASE_ORDER, domainInfo, domainOrder } from './store.js';

// Surface Two: the archive is a map, not a library.
// Metadata is visible here and never in the reading interface.

const DAY = 86400000;
const t = d => Date.parse(d);
const readHref = (id, seq) => `#/read/${encodeURIComponent(id)}${seq ? `?seq=${seq.map(encodeURIComponent).join(',')}` : ''}`;

export function renderArchive(root, items) {
  document.body.classList.add('is-archive');
  let view = sessionStorage.getItem('kalki.view') || 'domain';
  let query = '';

  const body = h('div', { class: 'a-body' });
  const search = h('input', {
    class: 'search', type: 'search', placeholder: 'search the transmissions', 'aria-label': 'Search transmissions',
    oninput: e => { query = e.target.value.trim(); draw(); },
  });

  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Navigate by' },
    [['domain', 'Domain'], ['archetype', 'Archetype'], ['territory', 'Territory']].map(([k, label]) =>
      h('button', { type: 'button', 'data-k': k, onclick: () => { view = k; sessionStorage.setItem('kalki.view', k); draw(); } }, label)));

  root.append(h('main', { class: 'a-wrap' },
    h('header', { class: 'a-head' }, h('a', { class: 'wordmark', href: '#/' }, 'The Mirror Transmission'), search),
    items.length ? buildMap(items) : h('p', { class: 'noresult' }, 'nothing has been transmitted yet'),
    mapKey(),
    tabs, body));

  function draw() {
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!query && b.dataset.k === view)));
    body.replaceChildren(...(query ? [results(items, query)] : groups(items, view)));
  }
  draw();
}

/* ── entries ─────────────────────────────────────────── */

function entry(tx, seq, extra) {
  const info = domainInfo(tx.domain);
  return h('a', { class: 'entry', href: readHref(tx.id, seq) },
    h('span', { class: 'bar', style: { background: info.color } }),
    h('span', { class: 'meta' }, [tx.domain, fmtDate(tx.date), tx.alchemical].join('  ·  ')),
    h('span', { class: 'surf' }, tx.surface),
    h('span', { class: 'wound' }, tx.wound),
    extra || h('span', { class: 'tags' }, (tx.archetype || []).join('  ·  ')));
}

function group(title, color, list, emptyNote) {
  const seq = list.map(x => x.id);
  return h('section', { class: 'group' + (list.length ? '' : ' none') },
    h('div', { class: 'group-head' },
      h('span', { class: 'sw', style: { background: color || 'transparent' } }),
      h('h2', null, title),
      list.length > 0 && h('a', { class: 'seq', href: readHref(seq[0], seq) }, 'read as a sequence')),
    list.length ? list.map(x => entry(x, seq)) : h('p', { class: 'empty' }, emptyNote || 'nothing yet'));
}

function groups(items, view) {
  const out = [];
  if (view === 'domain') {
    for (const name of domainOrder(items.map(x => x.domain))) {
      const list = items.filter(x => domainInfo(x.domain).slug === domainInfo(name).slug);
      out.push(group(name, domainInfo(name).color, list));
    }
  } else if (view === 'archetype') {
    const names = [...new Set(items.flatMap(x => x.archetype || []))].sort();
    if (!names.length) out.push(h('p', { class: 'noresult' }, 'no archetypal patterns named yet'));
    for (const n of names) out.push(group(n, '#c9c2b2', items.filter(x => (x.archetype || []).includes(n))));
  } else {
    for (const p of PHASE_ORDER)
      out.push(group(`${PHASES[p].label}`, PHASES[p].fill, items.filter(x => x.alchemical === p), `${PHASES[p].note}: not yet seen`));
  }
  return out;
}

/* ── weighted search ─────────────────────────────────── */
// A word in the Latent Wound or Open Threshold carries more signal than the same word in the Surface.

function results(items, q) {
  const terms = [...new Set(q.toLowerCase().split(/\s+/).filter(Boolean))];
  const scored = [];
  for (const tx of items) {
    let score = 0, best = null;
    tx.movements.forEach((paras, mi) => {
      paras.forEach(p => {
        const low = p.toLowerCase();
        let hits = 0, first = -1;
        for (const term of terms) {
          let from = 0, i;
          while ((i = low.indexOf(term, from)) !== -1) { hits++; if (first < 0 || i < first) first = i; from = i + term.length; }
        }
        if (!hits) return;
        const s = hits * WEIGHTS[mi];
        score += s;
        if (!best || s > best.s) best = { s, mi, p, first };
      });
    });
    // metadata lines count lightly so the archive still finds by named wound or pattern
    const meta = [tx.surface, tx.wound, ...(tx.archetype || []), tx.domain].join(' ').toLowerCase();
    for (const term of terms) if (meta.includes(term)) score += .5;
    if (score > 0) scored.push({ tx, score, best });
  }
  scored.sort((a, b) => b.score - a.score);
  if (!scored.length) return h('p', { class: 'noresult' }, 'nothing found');
  return h('section', { class: 'group' }, scored.map(({ tx, best }) =>
    entry(tx, null, best && h('span', { class: 'hit' },
      h('span', { class: 'tags' }, `in ${MOVEMENTS[best.mi].toLowerCase()}  ·  `),
      snippet(best.p, best.first, terms)))));
}

function snippet(p, at, terms) {
  const start = Math.max(0, at - 70);
  const end = Math.min(p.length, at + 150);
  const text = (start > 0 ? '…' : '') + p.slice(start, end) + (end < p.length ? '…' : '');
  const re = new RegExp('(' + terms.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return text.split(re).map((part, i) => i % 2 ? h('mark', null, part) : part);
}

/* ── the living map ──────────────────────────────────── */
// Time runs left to right, domains are lanes. A node's fill is its alchemical territory,
// its ring is its domain. Hollow dots mark adjacent domains a transmission touched.
// Faint threads join transmissions that worked the same archetypal pattern.

function buildMap(items) {
  const W = 1000, padL = 236, padR = 40, laneH = 56, padT = 30, padB = 44;
  const lanes = domainOrder(items.flatMap(x => [x.domain, ...(x.touches || [])]));
  const H = padT + lanes.length * laneH + padB;

  const times = items.map(x => t(x.date));
  const min = Math.min(...times), max = Math.max(...times, Date.now());
  const t0 = min - 24 * DAY;
  const t1 = Math.max(max, min + 150 * DAY) + 24 * DAY;
  const X = ms => padL + (ms - t0) / (t1 - t0) * (W - padL - padR);
  const laneOf = name => Math.max(0, lanes.findIndex(l => domainInfo(l).slug === domainInfo(name).slug));
  const Y = name => padT + laneH * laneOf(name) + laneH / 2;

  const g = [];
  // month ticks
  const d0 = new Date(t0), cur = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + 1, 1));
  while (cur.getTime() < t1) {
    const x = X(cur.getTime());
    g.push(svg('line', { x1: x, x2: x, y1: padT - 8, y2: H - padB + 6, stroke: '#e6e1d6', 'stroke-opacity': .06 }));
    g.push(svg('text', { x, y: H - padB + 22, 'text-anchor': 'middle', fill: '#67625a' },
      cur.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase()));
    cur.setUTCMonth(cur.getUTCMonth() + 1);
  }
  // lanes
  lanes.forEach((name, i) => {
    const info = domainInfo(name), y = padT + laneH * i + laneH / 2;
    g.push(svg('line', { x1: padL, x2: W - padR, y1: y, y2: y, stroke: info.color, 'stroke-opacity': .2, 'stroke-dasharray': '1 5' }));
    g.push(svg('text', { x: padL - 16, y: y + 4, 'text-anchor': 'end', fill: info.color, 'fill-opacity': .85 }, name.toUpperCase()));
  });
  // archetype threads
  const byArch = new Map();
  for (const tx of items) for (const a of tx.archetype || []) (byArch.get(a) || byArch.set(a, []).get(a)).push(tx);
  for (const list of byArch.values()) {
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i], b = list[i + 1];
      const x1 = X(t(a.date)), y1 = Y(a.domain), x2 = X(t(b.date)), y2 = Y(b.domain);
      const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - 34;
      g.push(svg('path', { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, fill: 'none', stroke: '#e6e1d6', 'stroke-opacity': .16 }));
    }
  }
  // touches + nodes
  for (const tx of items) {
    const x = X(t(tx.date)), y = Y(tx.domain), info = domainInfo(tx.domain);
    for (const n of tx.touches || []) {
      const ty = Y(n), ti = domainInfo(n);
      g.push(svg('line', { x1: x, x2: x, y1: y, y2: ty, stroke: ti.color, 'stroke-opacity': .35 }));
      g.push(svg('circle', { cx: x, cy: ty, r: 4, fill: '#0d0c0b', stroke: ti.color, 'stroke-width': 1.2 }));
    }
    g.push(svg('a', { href: readHref(tx.id), 'aria-label': `${tx.domain}, ${fmtDate(tx.date)}, ${tx.alchemical}` },
      svg('title', null, `${tx.domain} · ${fmtDate(tx.date)} · ${tx.alchemical}`),
      svg('circle', { class: 'node', cx: x, cy: y, r: 9, fill: (PHASES[tx.alchemical] || PHASES.nigredo).fill, stroke: info.color, 'stroke-width': 2 })));
  }

  return h('div', { class: 'map-box' },
    svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Map of transmissions across domains and time' }, g));
}

function mapKey() {
  return h('div', { class: 'map-key' },
    PHASE_ORDER.map(p => h('span', null, h('i', { style: { background: PHASES[p].fill } }), PHASES[p].label)),
    h('span', { class: 'cap' }, 'ring: domain  ·  hollow: domain touched  ·  line: shared pattern'));
}
