import { h } from './util.js';

// Surface One: the reading interface.
// No headers, no metadata, no progress, no share, no related content.
// The only way out is hidden: tap the very top edge, or press Escape.
export function renderReading(root, items, id, q) {
  document.body.classList.add('is-reading');
  const t = items.find(x => x.id === id);

  if (!t) {
    root.append(h('main', { class: 'home' },
      h('p', { class: 'line' }, 'This transmission is not here.'),
      h('nav', { class: 'home-nav' }, h('a', { href: '#/archive' }, 'the map'))));
    return;
  }

  const leave = () => { location.hash = '#/archive'; };

  const article = h('article', { class: 'tx' },
    t.movements.map((paras, i) =>
      h('section', { class: `mv m${i + 1}` }, paras.map(p => h('p', { class: 'fade' }, p)))));

  // Sequence mode: only when the reader chose to read a pattern as a sequence.
  const seq = (q.get('seq') || '').split(',').filter(Boolean);
  const at = seq.indexOf(id);
  const nextId = at >= 0 ? seq[at + 1] : null;
  const after = h('div', { class: 'after' },
    nextId && h('a', {
      class: 'next', 'aria-label': 'Continue the sequence',
      href: `#/read/${encodeURIComponent(nextId)}?seq=${seq.map(encodeURIComponent).join(',')}`,
    }, '·'));

  let timer;
  const back = h('button', { class: 'exit', type: 'button', 'aria-label': 'Leave the transmission', onclick: leave }, '←');
  const zone = h('div', {
    class: 'exit-zone',
    onclick: () => {
      back.classList.add('show');
      clearTimeout(timer);
      timer = setTimeout(() => back.classList.remove('show'), 4500);
    },
  });

  root.append(article, after, zone, back);

  window.__kalkiKey = e => { if (e.key === 'Escape') leave(); };
  addEventListener('keydown', window.__kalkiKey);

  // Paragraphs surface slowly as they are reached. Content is never hidden without JS observing it.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const els = article.querySelectorAll('.fade');
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    els.forEach(el => io.observe(el));
  }
}
