// Code shared by the pages with tabs: the dashboard (index.html) and the plugins page (plugins/index.html).
// A classic script loaded before each page's own one: everything hangs from window.guppy.

window.guppy = (() => {
  const REFETCH_MS = 5 * 60 * 1000;   // pick up new statuses without a reload
  const REDRAW_MS = 60 * 1000;        // keep the "ago" times fresh
  const $ = (id) => document.getElementById(id);

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const UNITS = [['year', 31557600], ['month', 2629800], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
  function ago(unix) {
    const s = unix - Date.now() / 1000;
    const [unit, size] = UNITS.find(([, size]) => Math.abs(s) >= size) || UNITS[UNITS.length - 1];
    return rtf.format(Math.round(s / size), unit);
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Projects without an icon get their initials on a color derived from their id, so it never changes.
  function hue(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
  function initials(title) {
    const words = title.replace(/[^\p{L}\p{N} -]/gu, ' ').split(/[\s-]+/).filter(Boolean);
    if (!words.length) return '?';
    return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
  }
  function icon(p) {
    const span = el('span', 'icon');
    span.style.setProperty('--h', hue(p.id));
    if (p.icon) {
      // A real icon is assumed to be precomposed (background, effects, corners): shown as is.
      span.classList.add('has-image');
      const img = el('img');
      img.src = p.icon;
      img.alt = '';
      span.append(img);
    } else {
      span.textContent = initials(p.title);
    }
    return span;
  }

  function matches(p, q) {
    return !q || [p.title, p.description, p.status_text, p.id, p.wporg_slug].join(' ').toLowerCase().includes(q);
  }

  const isCurrent = (p) => p.status !== 'archived';
  const isPlugin = (p) => p.type === 'wordpress-plugin';

  // Loads projects.json now and every few minutes, fills the tab counts and wires the search box.
  // onData(data) receives each new copy; render() draws the page and is also called to refresh it.
  function start({ dataUrl, onData, render }) {
    let loaded = false;
    async function load() {
      try {
        // no-cache revalidates with the server: an unchanged file costs a 304.
        const res = await fetch(dataUrl, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        loaded = true;
        const current = data.projects.filter(isCurrent);
        $('n-projects').textContent = current.length;
        $('n-plugins').textContent = current.filter(isPlugin).length;
        onData(data);
        render();
      } catch (err) {
        $('stamp').textContent = loaded ? 'Offline: showing the last data' : 'Could not load the projects. Retrying in 5 minutes.';
      }
    }

    // The search band is collapsed until asked for. Closing it clears the search, so no filter stays hidden.
    const q = $('q');
    const toggle = $('search-toggle');
    function openSearch(open) {
      $('search').classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (open) return q.focus();
      q.value = '';
      render();
    }
    toggle.addEventListener('click', () => openSearch(toggle.getAttribute('aria-expanded') !== 'true'));
    q.addEventListener('input', render);
    q.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = document.querySelector('#items a');
        if (first) location.href = first.href;
      }
      if (e.key === 'Escape') {
        openSearch(false);
        toggle.focus();
      }
    });
    // Typing anywhere starts a search, except the space bar, which scrolls the page or presses a button.
    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || e.key === ' ') return;
      openSearch(true);
    });

    load();
    setInterval(load, REFETCH_MS);
    setInterval(render, REDRAW_MS);
  }

  return { $, ago, el, icon, matches, isCurrent, isPlugin, start };
})();
