import { h } from './util.js';

export function renderHome(root, items) {
  document.body.classList.add('is-home');
  const latest = items[items.length - 1];
  root.append(
    h('main', { class: 'home' },
      h('p', { class: 'mark' }, 'The Mirror Transmission'),
      h('p', { class: 'line' },
        'A longitudinal depth reading of collective psyche at civilizational threshold.'),
      h('nav', { class: 'home-nav' },
        latest && h('a', { href: `#/read/${encodeURIComponent(latest.id)}` }, 'enter'),
        h('a', { href: '#/archive' }, 'the map'),
      ),
    ),
  );
}
