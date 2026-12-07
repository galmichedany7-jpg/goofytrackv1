// 2.30, screens laid out as in the Figma design, where the layout needs more than CSS (apex-theme.css does the rest):
// - Settings: a list of the categories on the left (one per section title of the settings); a click scrolls to it,
//   and the one in view is lit while scrolling.
// - Patch notes: the versions in a list on the left, the notes of the one picked on the right.
(() => {
  'use strict';

  // ---------------------------------------------------------------- settings: the categories on the left
  function settingsNav(menu) {
    const container = menu.querySelector(':scope > .container');
    if (!container) return;
    const titles = [...container.querySelectorAll(':scope > h2')];
    let nav = menu.querySelector(':scope > .apex-settings-nav');
    const key = titles.map(h => h.textContent.trim()).join('|');
    if (nav && nav.dataset.key === key) return;
    if (!nav) {
      nav = document.createElement('nav');
      nav.className = 'apex-settings-nav';
      menu.appendChild(nav);
      container.addEventListener('scroll', () => light(menu), { passive: true });
    }
    nav.dataset.key = key;
    nav.textContent = '';
    titles.forEach((h, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'apex-settings-tab' + (i === 0 ? ' selected' : '');
      b.textContent = h.textContent.trim();
      b.addEventListener('click', () => {
        container.scrollTo({ top: offset(container, h) - 8, behavior: 'smooth' });
        nav.querySelectorAll('.apex-settings-tab').forEach(x => x.classList.toggle('selected', x === b));
      });
      nav.appendChild(b);
    });
  }
  // where a title is in the scrolled panel, whatever the panel's position
  const offset = (container, h) => h.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
  function light(menu) {
    const container = menu.querySelector(':scope > .container'), nav = menu.querySelector(':scope > .apex-settings-nav');
    if (!container || !nav) return;
    const titles = [...container.querySelectorAll(':scope > h2')];
    let current = 0;
    titles.forEach((h, i) => { if (offset(container, h) <= container.scrollTop + 40) current = i; });
    if (container.scrollTop + container.clientHeight >= container.scrollHeight - 4) current = titles.length - 1;
    [...nav.children].forEach((b, i) => b.classList.toggle('selected', i === current));
  }

  // ---------------------------------------------------------------- patch notes: the versions on the left
  function notesNav(notes) {
    const list = notes.querySelector('.panel > .list'), panel = notes.querySelector('.panel');
    if (!list || !panel) return;
    const versions = [...list.querySelectorAll(':scope > details')];
    if (!versions.length || panel.querySelector(':scope > .apex-notes-nav')?.childElementCount === versions.length) return;
    panel.querySelector(':scope > .apex-notes-nav')?.remove();
    const nav = document.createElement('nav');
    nav.className = 'apex-notes-nav';
    const pick = d => {
      versions.forEach(x => { x.open = x === d; });
      [...nav.children].forEach((b, i) => b.classList.toggle('selected', versions[i] === d));
      list.scrollTop = 0;
    };
    versions.forEach(d => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'apex-notes-tab';
      const v = d.querySelector('summary .version'), t = d.querySelector('summary .title');
      b.appendChild(document.createElement('b')).textContent = v ? v.textContent : '';
      b.appendChild(document.createElement('span')).textContent = t ? t.textContent : '';
      b.addEventListener('click', () => pick(d));
      nav.appendChild(b);
    });
    panel.classList.add('apex-notes-split');
    panel.appendChild(nav);
    pick(versions.find(d => d.open) || versions[0]);
  }

  // ---------------------------------------------------------------- garage: the car beside the panels
  // The garage draws its car shifted by window.apexGarageShift (a fraction of the screen width, patch_bundle.js):
  // to the middle of the space between the panel on the left (the parts) and the one on the right (the colours).
  function garageShift() {
    const ui = document.querySelector('#ui .customization-panel-ui');
    if (!ui) { window.apexGarageShift = 0; return; }
    const W = window.innerWidth, shown = el => el && !el.classList.contains('hidden') && el.getBoundingClientRect().width > 0;
    // the garage keeps a panel per tab: the ones shown count
    const edge = (sel, side, none) => [...ui.querySelectorAll(sel)].filter(shown).map(el => el.getBoundingClientRect()[side])[0] ?? none;
    const left = edge(':scope > .options-panel', 'right', 0), right = edge(':scope > .color-panel', 'left', W);
    window.apexGarageShift = right > left ? ((left + right) / 2 - W / 2) / W : 0;
  }
  // ---------------------------------------------------------------- the header of every page (2.30)
  // ONE header for every page, as in the design: a 96px bar, back as a square arrow at the left, the page's title after
  // a red mark, the page's tabs as text after the title, and on the right the page's own buttons then the Goofy Coins
  // in a gold pill. Every page builds its header its own way: here each one's parts are found and marked
  // (apx-hdr-back, apx-hdr-title, apx-hdr-tabs, apx-hdr-right), and apex-theme.css puts the marked parts at the same
  // place, the same size, on every page. What a page does not have (a title, the pill) is added.
  const french = () => String(window.apexLanguage || navigator.language || '').toLowerCase().startsWith('fr');
  const BACK = 'button:has(> img[src*="back"]), .button:has(> img[src*="back"])';
  const PAGES = [
    // play: the track selection
    { root: '.track-selection-ui', back: ':scope > .bar > .button:first-child', title: ['JOUER', 'PLAY'], titleIn: ':scope > .bar',
      tabs: ':scope > .image-button-container', right: [':scope > .bar > .search-bar-container'], coins: true },
    // a track's page
    { root: '.track-info-ui', back: ':scope > .leaderboard-ui > .button-wrapper > ' + BACK.split(', ').join(', :scope > .leaderboard-ui > .button-wrapper > '),
      titleEl: ':scope > .side-panel > h2', coins: true },
    // the garage
    { root: '.customization-ui', back: ':scope > .top > .button:first-child', title: ['GARAGE', 'GARAGE'], titleIn: ':scope > .top',
      tabs: ':scope > .customization-panel-ui > .tab-bar', right: [':scope > .top > .button.right'], coins: true },
    // multiplayer: the rooms, then hosting
    { root: '.multiplayer-ui:has(> .join:not(.hidden))', back: ':scope > .join > .main-box > .buttons > .button:first-child',
      titleEl: ':scope > .join > .main-box > h2', right: [':scope > .join > .main-box > .apex-code', ':scope > .join > .main-box > .buttons > .button.join'] },
    { root: '.multiplayer-ui:not(.apex-vote):not(.apex-change-track):has(> .host:not(.hidden))', back: ':scope > .host > .main-box ' + BACK.split(', ').join(', :scope > .host > .main-box '),
      titleEl: ':scope > .host > .main-box > h2' },
    // settings
    { root: '.settings-menu-ui', back: ':scope > .button-wrapper > .cancel', titleEl: ':scope > h2',
      right: [':scope > .button-wrapper > .button:not(.cancel):not(.apply)', ':scope > .button-wrapper > .apply'] },
    // the driver card on its Friends tab
    { root: '.apex-account:not(.docked) .panel:has(> .body > .add-friend)', back: ':scope > .header > .close', titleEl: ':scope > .header > .who',
      tabs: ':scope > .card-tabs' },
    // the mod's pages
    { root: '.apex-tournament > .panel', back: ':scope > .header > .close', titleEl: ':scope > .header > h2', coins: true },
    { root: '.apex-rankings > .panel', back: ':scope > .header > .close', titleEl: ':scope > .header > h2', coins: true },
    { root: '.apex-shop', back: ':scope > .page > .top > .back', titleEl: ':scope > .page > .top > .apex-header-title',
      tabs: ':scope > .page > .tabs', coins: true },
    { root: '.apex-crate-scene', back: ':scope > .bar .back', titleEl: ':scope > .bar > .title', coins: true },
    // the editor
    { root: '.editor-ui', back: ':scope > .top > .button-bar > .button:first-child', titleEl: ':scope > .top > .track-settings-container',
      right: [':scope > .top > .button-bar > .button:not(:first-child)'] },
  ];
  const mark = (el, cls) => { if (el && !el.classList.contains(cls)) el.classList.add(cls); return el; };
  function header(page, root) {
    mark(root, 'apx-hdr-page');
    if (!root.querySelector(':scope > .apx-hdr-bg')) root.prepend(Object.assign(document.createElement('div'), { className: 'apx-hdr-bg' }));
    const parts = [];
    const back = root.querySelector(page.back);
    if (back) parts.push(mark(back, 'apx-hdr-back'));
    let title = page.titleEl ? root.querySelector(page.titleEl) : null;
    if (!title && page.title) {
      const holder = root.querySelector(page.titleIn) || root;
      title = holder.querySelector(':scope > .apex-header-title');
      if (!title) {
        title = holder.appendChild(Object.assign(document.createElement('span'), { className: 'apex-header-title' }));
      }
      const text = french() ? page.title[0] : page.title[1];
      if (title.textContent !== text) title.textContent = text;
    }
    if (title) parts.push(mark(title, 'apx-hdr-title'));
    const tabs = page.tabs ? root.querySelector(page.tabs) : null;
    if (tabs) {
      parts.push(mark(tabs, 'apx-hdr-tabs'));
      const end = title ? Math.round(title.getBoundingClientRect().right) + 24 : 116;
      if (root.style.getPropertyValue('--apx-tabs-left') !== end + 'px') root.style.setProperty('--apx-tabs-left', end + 'px');
    }
    // on the right, from the right edge: the coins last, then the page's buttons before them
    const right = [];
    for (const sel of page.right || []) right.push(...root.querySelectorAll(sel));
    if (page.coins) right.push(coins(root));
    let x = 48;
    for (const el of right.reverse()) {
      if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
      parts.push(mark(el, 'apx-hdr-right'));
      if (el.style.getPropertyValue('--apx-r') !== x + 'px') el.style.setProperty('--apx-r', x + 'px');
      x += Math.round(el.getBoundingClientRect().width) + 12;
    }
    // what is between the page and its parts must not hold them in place (a transform, a blur: the parts are fixed)
    for (const p of parts) {
      for (let a = p.parentElement; a && a !== root.parentElement; a = a.parentElement) {
        if (a.classList.contains('apx-hdr-flat')) continue;
        const c = getComputedStyle(a);
        if (c.transform !== 'none' || c.filter !== 'none' || (c.backdropFilter && c.backdropFilter !== 'none') || (c.webkitBackdropFilter && c.webkitBackdropFilter !== 'none')) a.classList.add('apx-hdr-flat');
      }
    }
  }
  function coins(root) {
    let pill = root.querySelector(':scope > .apex-header-gc');
    if (!pill) {
      pill = root.appendChild(document.createElement('div'));
      pill.className = 'apex-header-gc';
      pill.appendChild(document.createElement('span')).className = 'amount';
      pill.appendChild(document.createElement('span')).className = 'unit';
      pill.lastChild.textContent = 'GC';
    }
    const e = window.ApexAccount?.economy;
    const text = e == null ? '–' : Math.round(e.coins).toLocaleString(french() ? 'fr-FR' : 'en-GB');
    if (pill.firstChild.textContent !== text) pill.firstChild.textContent = text;
    return pill;
  }
  function headers() {
    for (const page of PAGES) {
      for (const root of document.querySelectorAll('#ui ' + page.root)) {
        if (root.getBoundingClientRect().width > 0) header(page, root);
      }
    }
  }

  // the tabs only switch classes, and the panels can change size: checked a few times a second (a few queries
  // outside these pages); a page built or rebuilt gets its header at once, before it is drawn (below)
  setInterval(() => { garageShift(); headers(); }, 200);

  const watch = new MutationObserver(() => {
    headers();
    const menu = document.querySelector('#ui .settings-menu-ui');
    if (menu) settingsNav(menu);
    const notes = document.querySelector('#ui .apex-notes');
    if (notes) notesNav(notes);
  });
  window.addEventListener('DOMContentLoaded', () => {
    const ui = document.getElementById('ui');
    if (ui) watch.observe(ui, { childList: true, subtree: true });
  });
})();
