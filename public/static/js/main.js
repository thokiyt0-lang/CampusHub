/* CampusHub front-end: theme, menu, bookmarks, search, filters, eligibility. */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

// ---------- notifications ----------
function toast(message, type = 'success') {
  const box = document.createElement('div');
  box.className = 'toast ' + type;
  box.textContent = message;
  $('#toasts').append(box);
  setTimeout(() => box.remove(), 4000);
}
$$('.toast').forEach(t => setTimeout(() => t.remove(), 6000));

// ---------- dark mode and mobile menu ----------
function themeIcon() {
  $('#themeBtn i').className = 'fa-solid ' + (document.documentElement.dataset.theme === 'dark' ? 'fa-sun' : 'fa-moon');
}
$('#themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('ch-theme', next); } catch (e) {}
  themeIcon();
  document.dispatchEvent(new Event('themechange'));
});
themeIcon();
$('#menuBtn').addEventListener('click', () => {
  const open = $('#menu').classList.toggle('open');
  $('#menuBtn').setAttribute('aria-expanded', open);
});

// ---------- bookmarks (Local Storage) ----------
function getSaved() {
  try {
    const list = JSON.parse(localStorage.getItem('ch-saved'));
    return Array.isArray(list) ? list.filter(Number.isInteger) : [];
  } catch (e) { return []; }
}
function setSaved(list) {
  try { localStorage.setItem('ch-saved', JSON.stringify(list)); return true; }
  catch (e) { toast('Your browser is blocking storage, so this cannot be saved.', 'error'); return false; }
}
function paintBookmarks() {
  const saved = getSaved();
  $$('.save').forEach(btn => {
    const on = saved.includes(Number(btn.dataset.id));
    btn.setAttribute('aria-pressed', on);
    $('i', btn).className = (on ? 'fa-solid' : 'fa-regular') + ' fa-bookmark';
    $('span', btn).textContent = on ? 'Saved (remove)' : btn.dataset.label;
  });
  $('#savedCount').textContent = saved.length || '';
}
document.addEventListener('click', event => {
  const btn = event.target.closest('.save');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const saved = getSaved();
  const had = saved.includes(id);
  if (!setSaved(had ? saved.filter(x => x !== id) : [...saved, id])) return;
  toast(had ? 'Removed from saved benefits' : 'Saved to your benefits');
  paintBookmarks();
  if (had && $('#savedList')) loadSaved();
});
window.addEventListener('storage', paintBookmarks);  // keep other tabs in step

async function loadSaved() {
  const box = $('#savedList');
  try {
    const res = await fetch('/api/saved?ids=' + getSaved().join(','));
    if (!res.ok) throw new Error();
    box.innerHTML = await res.text();
    // forget bookmarks for listings the admin has deleted
    setSaved($$('.save', box).map(b => Number(b.dataset.id)));
    enhance(box);
  } catch (e) { box.innerHTML = '<p class="empty">Could not load saved items. Please refresh.</p>'; }
}

// ---------- scroll reveal, counters, countdowns ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const watcher = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('shown');
  const counter = $('.counter', e.target);
  if (counter && !calm) countUp(counter);
  watcher.unobserve(e.target);
}), { threshold: 0.08 });

function countUp(el) {
  const to = Number(el.dataset.to), start = performance.now();
  (function step(now) {
    const p = Math.min(Math.max((now - start) / 900, 0), 1);
    el.textContent = Math.round(to * p);
    if (p < 1) requestAnimationFrame(step);
  })(start);
}

function tick() {
  $$('[data-deadline]').forEach(el => {
    let s = Math.floor((new Date(el.dataset.deadline) - Date.now()) / 1000);
    if (s <= 0) { el.textContent = 'Deadline passed'; return; }
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    el.textContent = `⏳ ${d}d ${h}h ${m}m ${s % 60}s left`;
  });
}
setInterval(tick, 1000);

function enhance(root = document) {
  $$('.reveal', root).forEach(el => watcher.observe(el));
  paintBookmarks();
  tick();
}

// ---------- live search suggestions ----------
$$('input.suggest').forEach(input => {
  const list = input.parentElement.querySelector('.suggestions');
  let timer, latest = 0;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = input.value.trim(), mine = ++latest;
      if (q.length < 2) { list.hidden = true; return; }
      try {
        const data = await (await fetch('/api/suggest?q=' + encodeURIComponent(q))).json();
        if (mine !== latest) return;  // an older, slower reply
        list.replaceChildren(...data.map(item => {
          const li = document.createElement('li'), a = document.createElement('a'), small = document.createElement('small');
          a.href = item.url; a.textContent = item.title; small.textContent = item.type;
          a.append(small); li.append(a); return li;
        }));
        if (!data.length) list.innerHTML = '<li class="none">No suggestions</li>';
        list.hidden = false;
      } catch (e) { list.hidden = true; }
    }, 200);
  });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') list.hidden = true; });
  document.addEventListener('click', e => { if (!input.parentElement.contains(e.target)) list.hidden = true; });
});

// ---------- instant filtering ----------
const filters = $('#filters');
if (filters) {
  let timer, latest = 0;
  const apply = async () => {
    const params = new URLSearchParams([...new FormData(filters)].filter(([, v]) => v));
    const url = filters.getAttribute('action') + (params.size ? '?' + params : '');
    const box = $('#results'), mine = ++latest;
    box.classList.add('loading');
    try {
      const res = await fetch(url, { headers: { 'X-Partial': '1' }, cache: 'no-store' });
      if (!res.ok) throw new Error();
      const html = await res.text();
      if (mine !== latest) return;
      box.innerHTML = html;
      history.replaceState(null, '', url);
      enhance(box);
    } catch (e) { toast('Could not update results. Check that the server is running.', 'error'); }
    if (mine === latest) box.classList.remove('loading');
  };
  filters.addEventListener('submit', e => { e.preventDefault(); apply(); });
  filters.addEventListener('change', apply);
  filters.addEventListener('input', e => {
    if (e.target.type === 'search') { clearTimeout(timer); timer = setTimeout(apply, 300); }
  });
  $('#resetBtn').addEventListener('click', e => {
    e.preventDefault();
    $$('input', filters).forEach(i => i.value = '');
    $$('select', filters).forEach(s => s.selectedIndex = 0);
    apply();
    toast('Filters reset');
  });
}

// ---------- eligibility checker ----------
const eligForm = $('#eligForm');
if (eligForm) {
  eligForm.addEventListener('submit', async e => {
    e.preventDefault();
    const box = $('#matches');
    box.innerHTML = '<div class="loader" aria-label="Checking"></div>';
    try {
      const res = await fetch('/api/eligibility', {
        method: 'POST', body: new FormData(eligForm),
        headers: { 'X-CSRF-Token': $('meta[name=csrf]').content }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Please reload the page and try again.');
      }
      box.innerHTML = await res.text();
      enhance(box);
      toast('Results ready');
      box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    } catch (err) { box.innerHTML = ''; toast(err.message, 'error'); }
  });
  eligForm.addEventListener('reset', () => $('#matches').innerHTML = '');
}

// ---------- confirm before deleting ----------
$$('form[data-confirm]').forEach(f => f.addEventListener('submit', e => {
  if (!confirm(f.dataset.confirm)) e.preventDefault();
}));

enhance();
if ($('#savedList')) loadSaved();
