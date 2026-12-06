import { loadAll } from './store.js';
import { renderHome } from './home.js';
import { renderReading } from './reading.js';
import { renderArchive } from './archive.js';
import { renderWorkspace } from './workspace.js';

const root = document.getElementById('root');
let token = 0;

async function route() {
  const my = ++token;
  const [path, qs] = (location.hash || '#/').split('?');
  const q = new URLSearchParams(qs || '');

  if (window.__kalkiKey) { removeEventListener('keydown', window.__kalkiKey); window.__kalkiKey = null; }
  document.body.className = '';

  const items = await loadAll();
  if (my !== token) return; // a newer navigation superseded this one
  root.replaceChildren();

  let m;
  if ((m = path.match(/^#\/read\/(.+)$/))) renderReading(root, items, decodeURIComponent(m[1]), q);
  else if (path === '#/archive') renderArchive(root, items);
  else if (path === '#/workspace') renderWorkspace(root, items);
  else renderHome(root, items);
  window.scrollTo(0, 0);
}

addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
