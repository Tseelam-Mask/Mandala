import { h, LS, slug, csv, today, download, fmtDate } from './util.js';
import { MOVEMENTS, PHASE_ORDER, PHASES, DOMAIN_REGISTRY, domainInfo } from './store.js';

// Surface Three: the prompting workflow. Internal, not linked from anywhere public.
// It knows one question: is this transmission moving toward the latent layer or away from it?
// No word counts, no readability, no engagement prediction, no tags.

const K = { ws: 'kalki.workspace.v1', lib: 'kalki.library.v1', pub: 'kalki.published', priv: 'kalki.private', notes: 'kalki.libnotes' };

const ARCH = ['Contradiction', 'Latent wound', 'Archetypal pattern', 'Somatic signal'];
const STAGES = ['Domain and intention', 'Prompting panel', 'Raw material', 'Transmission writing', 'Longitudinal integration'];
const PRINCIPLES = [
  'Entry point, not destination.',
  'The gap always points toward the wound.',
  'What grief is wearing another face here?',
  'What has been earned by moving through the wound?',
  'What do you genuinely not know the answer to?',
];
const READ_QUESTIONS = [
  'What returned without resolution across multiple responses?',
  'What was the language protecting against?',
  'What arrived quietly at the end carrying the most weight?',
  'Where did the response stay on the surface despite the prompt’s depth orientation?',
  'What was conspicuously absent?',
];

// Seed library, drawn from the brief's own prompt architectures. The annotations that need
// lived experience (where it stays shallow, how to push, which domains) are left for the writer.
const SEED = [
  { architecture: 'Contradiction', title: 'Language versus behavior',
    text: 'Where does the language around {domain} diverge from the behavior? Where do people say one thing about {domain} and do another, and what is that gap protecting?',
    surfaces: 'The split between stated values and lived behavior. The gap points toward the wound.' },
  { architecture: 'Latent wound', title: 'Grief wearing another face',
    text: 'What grief or longing might be wearing the face of this conversation about {domain}?',
    surfaces: 'The grief or longing speaking through ideology, politics or aesthetic positioning.' },
  { architecture: 'Latent wound', title: 'Disproportionate heat',
    text: 'Why does {domain} generate heat disproportionate to its apparent stakes? What would have to be true underneath for that heat to be proportionate?',
    surfaces: 'Where heat exceeds stakes, which always signals a latent wound.' },
  { architecture: 'Archetypal pattern', title: 'The pattern lived unnamed',
    text: 'What ancient pattern is being lived in the conversation about {domain} without being named?',
    surfaces: 'The mythic or archetypal structure operating beneath the manifest narratives.' },
  { architecture: 'Somatic signal', title: 'The collective body',
    text: 'Where does this conversation about {domain} live in the body: chest, throat, belly, feet? What is the collective body doing while the language says something else?',
    surfaces: 'Keeps the body present at civilizational scale (the third law).' },
].map((e, i) => ({ id: `seed-${i}`, shallow: '', deeper: '', worked: '', modified: '', ...e }));

const blankSession = () => ({
  stage: 1, domain: '', intention: '', promptDraft: '', prompts: [], raw: '', ann: ['', '', '', '', ''],
  mv: ['', '', '', '', ''], opened: [true, false, false, false, false], done: [false, false, false, false, false],
  reflection: '', promptReflection: '', addedLib: [],
  meta: { date: today(), surface: '', wound: '', archetype: '', alchemical: '', touches: '', architectures: '', libraryAdded: '' },
});

export function renderWorkspace(root, items) {
  document.body.classList.add('is-workspace');
  let S = { ...blankSession(), ...LS.get(K.ws, {}) };
  S.meta = { ...blankSession().meta, ...S.meta };
  let lib = LS.get(K.lib, null) || SEED;
  let archFilter = 'all';
  let fullscreen = -1;
  let message = '';

  const save = () => LS.set(K.ws, S);
  const saveLib = () => LS.set(K.lib, lib);

  // text controls that write straight into state and never re-render (focus is never stolen)
  const area = (get, set, attrs = {}) => h('textarea', { ...attrs, value: get(), oninput: e => { set(e.target.value); save(); } });
  const line = (get, set, attrs = {}) => h('input', { type: 'text', ...attrs, value: get(), oninput: e => { set(e.target.value); save(); } });

  const main = h('main', { class: 'ws' });
  root.append(main);
  render();

  function go(n) { S.stage = n; save(); message = ''; render(); window.scrollTo(0, 0); }

  function render() {
    main.replaceChildren(
      h('a', { class: 'wordmark', href: '#/archive' }, 'The Mirror Transmission · workspace'),
      h('nav', { class: 'stagenav' }, STAGES.map((s, i) =>
        h('button', { type: 'button', 'aria-current': S.stage === i + 1 ? 'step' : null, onclick: () => go(i + 1) }, `${i + 1}  ${s}`))),
      [stage1, stage2, stage3, stage4, stage5][S.stage - 1](),
      footer());
  }

  /* ── Stage 1 ────────────────────────────────────── */
  function stage1() {
    const known = [...new Set([...DOMAIN_REGISTRY.map(d => d.name), ...items.map(x => x.domain)])];
    return h('section', null,
      h('label', { for: 'dom' }, 'Domain'),
      line(() => S.domain, v => { S.domain = v; }, { id: 'dom', list: 'domains', autocomplete: 'off', placeholder: 'the domain this transmission turns toward' }),
      h('datalist', { id: 'domains' }, known.map(n => h('option', { value: n }))),
      h('label', { class: 'q', for: 'intent' }, 'What keeps returning in this domain that hasn’t been named yet?'),
      area(() => S.intention, v => { S.intention = v; }, { id: 'intent', class: 'tall' }),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => go(2) }, 'Continue to prompting')));
  }

  /* ── Stage 2 ────────────────────────────────────── */
  function stage2() {
    const draft = area(() => S.promptDraft, v => { S.promptDraft = v; }, { class: 'tall', placeholder: 'Build the prompt from your own engagement with the domain. Use the library to sharpen what you have already sensed.' });
    const archSel = h('select', { 'aria-label': 'Prompt architecture' }, ARCH.map(a => h('option', { value: a }, a)));
    const logged = h('div', { class: 'logged' });

    const drawLogged = () => logged.replaceChildren(...S.prompts.map((p, i) => h('div', { class: 'card' },
      h('div', { class: 'arch' }, p.architecture),
      h('p', { class: 'pt' }, p.text),
      h('label', null, 'What it returned, where it stayed shallow, how it was reoriented'),
      area(() => p.note || '', v => { p.note = v; }, { rows: 3 }),
      h('div', { class: 'row' }, h('button', { class: 'btn quiet', type: 'button', onclick: () => { S.prompts.splice(i, 1); save(); drawLogged(); } }, 'remove')))));
    drawLogged();

    const libCol = h('div');
    const drawLib = () => {
      libCol.replaceChildren(
        h('div', { class: 'chips' }, ['all', ...ARCH].map(a =>
          h('button', { type: 'button', 'aria-pressed': String(archFilter === a), onclick: () => { archFilter = a; drawLib(); } }, a))),
        ...lib.filter(e => archFilter === 'all' || e.architecture === archFilter).map(libCard),
        newEntryForm(),
        recentNotes());
    };

    const libCard = e => {
      const ann = h('div', { hidden: true },
        [['surfaces', 'Designed to surface'], ['shallow', 'Where it tends to stay too shallow'], ['deeper', 'How to push deeper when the first return is insufficient'],
         ['worked', 'Domains it has worked well in'], ['modified', 'Domains that required modification']].map(([k, label]) =>
          [h('label', null, label), area(() => e[k] || '', v => { e[k] = v; saveLib(); }, { rows: 2 })]));
      return h('div', { class: 'card' },
        h('div', { class: 'arch' }, e.architecture),
        h('div', { class: 't' }, e.title),
        h('p', { class: 'pt' }, e.text),
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', onclick: () => {
            const t = e.text.replaceAll('{domain}', S.domain.trim() || 'this domain');
            S.promptDraft = S.promptDraft.trim() ? S.promptDraft.replace(/\s*$/, '\n\n') + t : t;
            save(); draft.value = S.promptDraft; archSel.value = e.architecture;
          } }, 'use'),
          h('button', { class: 'btn quiet', type: 'button', onclick: () => { ann.hidden = !ann.hidden; } }, 'annotation')),
        ann);
    };

    const newEntryForm = () => {
      const a = h('select', null, ARCH.map(x => h('option', { value: x }, x)));
      const title = h('input', { type: 'text', placeholder: 'a name for this prompt architecture' });
      const text = h('textarea', { rows: 3, placeholder: 'the prompt (use {domain} where the domain belongs)' });
      return h('div', { class: 'card' },
        h('div', { class: 'arch' }, 'add to the library'), a, title, text,
        h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => {
          if (!text.value.trim()) return;
          const entry = { id: `u-${Date.now()}`, architecture: a.value, title: title.value.trim() || a.value, text: text.value.trim(), surfaces: '', shallow: '', deeper: '', worked: '', modified: '' };
          lib.push(entry); saveLib(); S.addedLib.push(entry.title); save(); drawLib();
        } }, 'add')));
    };

    const recentNotes = () => {
      const notes = LS.get(K.notes, []).slice(-3).reverse();
      if (!notes.length) return h('span');
      return h('div', null, h('label', null, 'Recent session reflections'),
        notes.map(n => h('p', { class: 'small' }, `${fmtDate(n.date)} · ${n.domain}: ${n.text}`)));
    };
    drawLib();

    return h('section', { class: 'split' },
      h('div', null,
        h('label', null, 'The prompt being constructed'), draft,
        h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', onclick: async (ev) => {
            try { await navigator.clipboard.writeText(S.promptDraft); ev.target.textContent = 'copied'; setTimeout(() => { ev.target.textContent = 'copy'; }, 1600); } catch { /* clipboard blocked */ }
          } }, 'copy'),
          h('a', { class: 'btn', href: 'https://grok.com', target: '_blank', rel: 'noopener' }, 'open grok')),
        h('label', null, 'Document the prompt you used'),
        h('div', { class: 'row' }, archSel,
          h('button', { class: 'btn', type: 'button', onclick: () => {
            if (!S.promptDraft.trim()) return;
            S.prompts.push({ architecture: archSel.value, text: S.promptDraft.trim(), note: '' }); save(); drawLogged();
          } }, 'log it')),
        logged,
        h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => go(3) }, 'Continue to raw material'))),
      h('div', null, h('label', null, 'The prompting library'), libCol));
  }

  /* ── Stage 3 ────────────────────────────────────── */
  function stage3() {
    return h('section', { class: 'split' },
      h('div', null, h('label', null, 'What came back'),
        area(() => S.raw, v => { S.raw = v; }, { class: 'tall', placeholder: 'Paste the raw return. Read it the way you would read a dream report.' })),
      h('div', null, READ_QUESTIONS.map((q, i) => [
        h('label', { class: 'q', style: { marginTop: i ? '1.6rem' : '0', fontSize: '1.02rem' } }, q),
        area(() => S.ann[i], v => { S.ann[i] = v; }, { rows: 3 })]),
        h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => go(4) }, 'Continue to writing'))));
  }

  /* ── Stage 4 ────────────────────────────────────── */
  // A movement cannot be marked complete until the next one has been opened.
  function stage4() {
    const wrap = h('section');
    const draw = () => {
      wrap.replaceChildren(...MOVEMENTS.map((name, i) => {
        S.exp = S.exp || [true, false, false, false, false];
        const open = S.exp[i];
        const ready = i < 4 ? S.opened[i + 1] : true;
        const panel = h('div', { class: 'panel' + (fullscreen === i ? ' fs' : '') },
          h('button', { class: 'panel-head', type: 'button', 'aria-expanded': String(!!open), onclick: () => {
            S.exp[i] = !open; if (S.exp[i]) S.opened[i] = true; if (!S.exp[i] && fullscreen === i) fullscreen = -1; save(); draw(); } },
            h('span', { class: 'n' }, `${i + 1}`), h('span', { class: 'name' }, name),
            h('span', { class: 'st' }, S.done[i] ? 'complete' : S.opened[i] ? 'open' : '')),
          open && h('div', { class: 'panel-body' },
            area(() => S.mv[i], v => { S.mv[i] = v; }, { class: 'tall', 'aria-label': name }),
            h('div', null,
              h('p', { class: 'principle' }, PRINCIPLES[i]),
              h('div', { class: 'row' },
                h('button', { class: 'btn', type: 'button', onclick: () => { fullscreen = fullscreen === i ? -1 : i; draw(); } }, fullscreen === i ? 'return' : 'full screen'),
                h('button', { class: 'btn', type: 'button', disabled: !ready || !S.mv[i].trim(),
                  title: ready ? '' : 'Each movement opens something the next one requires.',
                  onclick: () => { S.done[i] = !S.done[i]; save(); draw(); } }, S.done[i] ? 'reopen' : 'mark complete')),
              !ready && h('p', { class: 'small', style: { marginTop: '.8rem' } }, 'Opens when the next movement has been opened.'))));
        return panel;
      }), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => go(5) }, 'Continue to integration')));
    };
    draw();
    return wrap;
  }

  /* ── Stage 5 ────────────────────────────────────── */
  function stage5() {
    const m = S.meta;
    if (!m.architectures) m.architectures = [...new Set(S.prompts.map(p => p.architecture))].join(', ');
    if (!m.libraryAdded && S.addedLib.length) m.libraryAdded = S.addedLib.join(', ');

    const dom = domainInfo(S.domain || '');
    const same = items.filter(x => domainInfo(x.domain).slug === dom.slug).slice(-3).reverse();
    const touched = new Set(csv(m.touches).map(n => domainInfo(n).slug));
    const adjacent = items.filter(x => domainInfo(x.domain).slug !== dom.slug &&
      (touched.has(domainInfo(x.domain).slug) || (x.touches || []).some(n => domainInfo(n).slug === dom.slug))).slice(-3).reverse();
    const nearby = list => list.length
      ? h('ul', { class: 'plain' }, list.map(x => h('li', null,
          h('a', { href: `#/read/${encodeURIComponent(x.id)}`, target: '_blank' }, `${fmtDate(x.date)} · ${x.domain}`),
          h('p', { class: 'small' }, x.wound))))
      : h('p', { class: 'small' }, 'none yet');

    const msg = h('p', { class: 'msg' }, message);
    const phase = h('select', { 'aria-label': 'Alchemical territory', onchange: e => { m.alchemical = e.target.value; save(); } },
      h('option', { value: '' }, 'choose'),
      PHASE_ORDER.map(p => h('option', { value: p, selected: m.alchemical === p }, p)));

    const f = (label, key, tall) => [h('label', null, label), (tall ? area : line)(() => m[key], v => { m[key] = v; }, tall ? { rows: 2 } : {})];

    return h('section', null,
      h('div', { class: 'split' },
        h('div', null, h('label', null, 'The three most recent in this domain'), nearby(same)),
        h('div', null, h('label', null, 'The three most recent in adjacent domains'), nearby(adjacent))),
      h('p', { class: 'lede', style: { marginTop: '1.4rem' } }, 'Read them not for content to reference but for pattern to notice. What is returning? What has shifted? What wound is persisting that this transmission needs to honor even if it doesn’t name it directly?'),
      h('label', { class: 'q' }, 'What does this transmission know that the previous ones didn’t? And what does it still not know that the next one will need to carry?'),
      area(() => S.reflection, v => { S.reflection = v; }, { class: 'tall', placeholder: 'Never published. It stays in the private record.' }),
      h('div', { class: 'split' },
        h('div', null,
          h('label', null, 'Domain'), line(() => S.domain, v => { S.domain = v; }, { list: 'domains' }),
          f('Adjacent domains touched (comma separated)', 'touches'),
          h('label', null, 'Date'), h('input', { type: 'date', value: m.date, oninput: e => { m.date = e.target.value; save(); } }),
          f('Surface signal in one sentence', 'surface', true),
          f('Latent wound in one sentence', 'wound', true)),
        h('div', null,
          f('Archetypal pattern (comma separated)', 'archetype'),
          h('label', null, 'Alchemical territory'), phase,
          f('Prompt architectures used this session', 'architectures'),
          f('What was added to the prompting library', 'libraryAdded', true),
          h('label', null, 'What worked, what needed reorientation, what new prompt architecture emerged'),
          area(() => S.promptReflection, v => { S.promptReflection = v; }, { rows: 2 }))),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: publish }, 'Publish')),
      msg);
  }

  function publish() {
    const m = S.meta;
    const movements = S.mv.map(t => t.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean));
    const missing = [];
    movements.forEach((p, i) => { if (!p.length) missing.push(MOVEMENTS[i].toLowerCase()); });
    if (!S.domain.trim()) missing.push('domain');
    if (!m.surface.trim()) missing.push('surface signal');
    if (!m.wound.trim()) missing.push('latent wound');
    if (!m.alchemical) missing.push('alchemical territory');
    if (missing.length) { message = `Not yet: ${missing.join(', ')}.`; render(); return; }

    const ids = new Set(items.map(x => x.id));
    const base = `${m.date}-${slug(S.domain)}`;
    let id = base, n = 2;
    while (ids.has(id)) id = `${base}-${n++}`;

    const tx = { id, domain: S.domain.trim(), touches: csv(m.touches), date: m.date, surface: m.surface.trim(), wound: m.wound.trim(),
      archetype: csv(m.archetype), alchemical: m.alchemical, movements };

    LS.set(K.pub, [...LS.get(K.pub, []), tx]);
    LS.set(K.priv, [...LS.get(K.priv, []), { id, date: m.date, domain: tx.domain, reflection: S.reflection,
      architectures: csv(m.architectures), libraryAdded: m.libraryAdded, prompts: S.prompts, intention: S.intention }]);
    if (S.promptReflection.trim()) LS.set(K.notes, [...LS.get(K.notes, []), { date: m.date, domain: tx.domain, text: S.promptReflection.trim() }]);
    S = blankSession(); save();
    location.hash = `#/read/${encodeURIComponent(id)}`;
  }

  /* ── footer: exports and backup ─────────────────── */
  function footer() {
    const file = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async e => {
      try {
        const data = JSON.parse(await e.target.files[0].text());
        for (const [k, key] of Object.entries(K)) if (data[k] != null) LS.set(key, data[k]);
        location.reload();
      } catch { message = 'That file could not be read.'; render(); }
    } });
    const published = LS.get(K.pub, []);
    return h('div', { class: 'foot' },
      published.map(tx => h('button', { class: 'btn quiet', type: 'button', onclick: () => download(`${tx.id}.json`, tx) }, `export ${tx.id}`)),
      h('button', { class: 'btn quiet', type: 'button', onclick: () => download('kalki-private-record.json', LS.get(K.priv, [])) }, 'export private record'),
      h('button', { class: 'btn quiet', type: 'button', onclick: () => download('kalki-backup.json', Object.fromEntries(Object.entries(K).map(([k, key]) => [k, LS.get(key, null)]))) }, 'back up workspace'),
      h('button', { class: 'btn quiet', type: 'button', onclick: () => file.click() }, 'restore backup'), file,
      h('button', { class: 'btn quiet', type: 'button', onclick: () => {
        if (confirm('Begin a new transmission? The current session will be cleared.')) { S = blankSession(); save(); render(); }
      } }, 'begin a new transmission'));
  }
}
