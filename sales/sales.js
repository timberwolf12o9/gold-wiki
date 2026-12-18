/* Gold Wiki, Sales by player page (ah_wiki_sales.py copies this file to sales/sales.js).
   One tab per player. A player's rows load on first open from sales/<player>.js (SALES_DATA(slug, {n, s, x})):
     s (sales):           [time, item, pieces, each after the cut, sale after the cut, we paid, profit, bought at,
                           failed listings before it sold, 1 = rebuilt, 2 = from the mail log]
     x (failed listings): [time, item, listings, deposit each, deposit lost]
   Money in copper; times in seconds on the owner's PC clock (shown as written, the same days as the by-day table). */
(function () {
  'use strict';
  const app = document.getElementById('sl-app');
  if (!app) return;
  const built = document.body.dataset.built || '';
  const DATA = {}, WAIT = {};
  window.SALES_DATA = function (slug, d) {
    DATA[slug] = d;
    (WAIT[slug] || []).forEach(f => f());
    delete WAIT[slug];
  };
  function need(slug, f, fail) {
    if (DATA[slug]) return f();
    if (WAIT[slug]) { WAIT[slug].push(f); return; }
    WAIT[slug] = [f];
    const s = document.createElement('script');
    s.src = 'sales/' + encodeURIComponent(slug) + '.js?' + built;
    s.onerror = () => { delete WAIT[slug]; fail(); };
    document.body.appendChild(s);
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n0 = v => Number(v).toLocaleString('en-US');
  const g = c => {
    const s = (Math.abs(c) / 1e4).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + 'g';
    return c < 0 ? '−' + s : s;
  };
  const gcsv = c => (c / 1e4).toFixed(4);
  const iso = t => new Date(t * 1000).toISOString();
  const when = t => t ? iso(t).slice(0, 16).replace('T', ' ') : '';
  const day = t => iso(t).slice(0, 10);
  const nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

  // ------------------------------------------------------------------ columns
  const COLS = {
    s: [
      { h: 'Sold at', k: r => r[0], f: r => when(r[0]), csv: r => when(r[0]) },
      { h: 'Item', k: (r, n) => n[r[1]], f: (r, n) => esc(n[r[1]]) + (r[9] === 2 ? '<span class="sl-tag" title="TSM missed this sale; it was taken from the sale mail the price addon logged">from the mail</span>' : r[9] ? '<span class="sl-tag" title="TSM missed this sale (a gap in its records); it was rebuilt from the gold that came in and the auction house snapshots">rebuilt</span>' : ''), cls: 'it', csv: (r, n) => n[r[1]] },
      { h: 'Pieces', k: r => r[2], f: r => n0(r[2]), r: 1, sum: 2, csv: r => r[2] },
      { h: 'Each, after the 5% cut', k: r => r[3], f: r => g(r[3]), r: 1, csv: r => gcsv(r[3]) },
      { h: 'Sale after the cut', k: r => r[4], f: r => g(r[4]), r: 1, sum: 4, money: 1, csv: r => gcsv(r[4]) },
      { h: 'We paid', k: r => r[5], f: r => g(r[5]), r: 1, sum: 5, money: 1, csv: r => gcsv(r[5]) },
      { h: 'Profit', k: r => r[6], f: r => `<span class="${r[6] < 0 ? 'sl-neg' : ''}">${g(r[6])}</span>`, r: 1, sum: 6, money: 1, csv: r => gcsv(r[6]) },
      { h: 'Failed first', k: r => r[8], f: r => r[8] ? n0(r[8]) : '', r: 1, csv: r => r[8], t: 'Failed listings of this piece before it sold' },
      { h: 'We bought it', k: r => r[7], f: r => when(r[7]), csv: r => when(r[7]) },
      { h: 'Rebuilt', hide: 1, csv: r => r[9] === 2 ? 'from the mail' : r[9] ? 'yes' : '' },
    ],
    x: [
      { h: 'Ended at', k: r => r[0], f: r => when(r[0]), csv: r => when(r[0]) },
      { h: 'Item', k: (r, n) => n[r[1]], f: (r, n) => esc(n[r[1]]), cls: 'it', csv: (r, n) => n[r[1]] },
      { h: 'Listings', k: r => r[2], f: r => n0(r[2]), r: 1, sum: 2, csv: r => r[2] },
      { h: 'Deposit each', k: r => r[3], f: r => g(r[3]), r: 1, csv: r => gcsv(r[3]) },
      { h: 'Deposit lost', k: r => r[4], f: r => g(r[4]), r: 1, sum: 4, money: 1, csv: r => gcsv(r[4]) },
    ],
  };
  const WHAT = { s: 'sale rows', x: 'failed listing rows' };
  const PAGE = 400;

  // ------------------------------------------------------------------ one player's lists
  const ST = {};          // slug -> {view, q, day, sort: {s: [col, dir], x: [...]}, limit}
  function state(slug) {
    return ST[slug] || (ST[slug] = { view: 's', q: '', day: '', sort: { s: [0, -1], x: [0, -1] }, limit: PAGE });
  }
  function rowsOf(slug) {
    const D = DATA[slug], S = state(slug), cols = COLS[S.view];
    const q = S.q.trim().toLowerCase();
    let rows = D[S.view];
    if (S.day) rows = rows.filter(r => day(r[0]) === S.day);
    if (q) rows = rows.filter(r => D.n[r[1]].toLowerCase().includes(q));
    const [ci, dir] = S.sort[S.view], key = cols[ci].k;
    rows = rows.slice().sort((a, b) => {
      const x = key(a, D.n), y = key(b, D.n);
      return (x < y ? -1 : x > y ? 1 : 0) * dir || (a[0] - b[0]) * dir;
    });
    return rows;
  }
  function render(slug) {
    const box = app.querySelector(`.sl-list[data-slug="${slug}"]`);
    if (!box) return;
    if (!DATA[slug]) {
      box.innerHTML = '<div class="sl-load">Loading every row…</div>';
      need(slug, () => render(slug), () => { box.innerHTML = '<div class="sl-load">The rows could not be loaded. Reload the page to try again.</div>'; });
      return;
    }
    const D = DATA[slug], S = state(slug), cols = COLS[S.view].filter(c => !c.hide);
    const days = [...new Set(D.s.map(r => day(r[0])).concat(D.x.map(r => day(r[0]))))].sort().reverse();
    if (!box.firstChild || !box.querySelector('.sl-bar')) {
      box.innerHTML = `<div class="sl-bar"><span class="sw"><button data-v="s">Sales (${n0(D.s.reduce((a, r) => a + r[2], 0))} pieces)</button><button data-v="x">Failed listings (${n0(D.x.reduce((a, r) => a + r[2], 0))})</button></span>` +
        `<input type="search" placeholder="Search items or suffixes" aria-label="Search items">` +
        `<select aria-label="Day"><option value="">All days</option>${days.map(d => `<option value="${d}">${nice(d)}</option>`).join('')}</select>` +
        `<button class="dl" title="Download the rows shown, as a spreadsheet (CSV)">Download CSV</button></div>` +
        `<p class="sl-count"></p><div class="tscroll"><table class="t"><thead></thead><tbody></tbody><tfoot></tfoot></table></div><div class="sl-foot"></div>`;
      box.querySelectorAll('.sw button').forEach(b => b.onclick = () => { S.view = b.dataset.v; S.limit = PAGE; render(slug); });
      const inp = box.querySelector('input');
      let tmr = 0;
      inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { S.q = inp.value; S.limit = PAGE; render(slug); }, 150); };
      box.querySelector('select').onchange = e => setDay(slug, e.target.value, false);
      box.querySelector('.dl').onclick = () => download(slug);
    }
    box.querySelectorAll('.sw button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
    box.querySelector('input').value = S.q;
    box.querySelector('select').value = S.day;
    const rows = rowsOf(slug), all = D[S.view];
    const sums = {};
    cols.forEach(c => { if (c.sum != null) sums[c.sum] = rows.reduce((a, r) => a + r[c.sum], 0); });
    const what = WHAT[S.view], cut = rows.length > S.limit;
    const money = S.view === 's' ? `${n0(sums[2])} pieces, ${g(sums[4])} after the cut` : `${n0(sums[2])} failed listings, ${g(sums[4])} in deposits`;
    box.querySelector('.sl-count').innerHTML = `${n0(rows.length)} of ${n0(all.length)} ${what}` +
      (S.day ? ` on ${nice(S.day)}` : '') + (S.q.trim() ? ` matching “${esc(S.q.trim())}”` : '') + `: <b>${money}</b>.` +
      (cut ? ` The first ${n0(S.limit)} rows are listed; the totals and the CSV cover all ${n0(rows.length)}.` : '');
    const [ci, dir] = S.sort[S.view];
    const full = COLS[S.view];
    box.querySelector('thead').innerHTML = '<tr>' + cols.map(c => {
      const i = full.indexOf(c);
      return `<th data-c="${i}"${c.r ? ' class="r"' : ''}${c.t ? ` title="${esc(c.t)}"` : ''} aria-sort="${i === ci ? (dir > 0 ? 'ascending' : 'descending') : 'none'}">${esc(c.h)}${i === ci ? (dir > 0 ? ' ▴' : ' ▾') : ''}</th>`;
    }).join('') + '</tr>';
    box.querySelectorAll('thead th').forEach(th => th.onclick = () => {
      const i = +th.dataset.c, cur = S.sort[S.view];
      S.sort[S.view] = [i, cur[0] === i ? -cur[1] : (i <= 1 ? 1 : -1)];
      render(slug);
    });
    const shown = rows.slice(0, S.limit);
    box.querySelector('tbody').innerHTML = shown.length ? shown.map(r => '<tr>' + cols.map(c =>
      `<td class="${[c.r ? 'r' : '', c.cls || ''].join(' ').trim()}">${c.f(r, D.n)}</td>`).join('') + '</tr>').join('')
      : `<tr><td colspan="${cols.length}" class="sl-load">No ${what} match.</td></tr>`;
    box.querySelector('tfoot').innerHTML = rows.length ? '<tr>' + cols.map((c, j) =>
      `<td${c.r ? ' class="r"' : ''}>${j === 0 ? (cut ? `Total, all ${n0(rows.length)} rows` : 'Total') : c.sum != null ? (c.money ? g(sums[c.sum]) : n0(sums[c.sum])) : ''}</td>`).join('') + '</tr>' : '';
    box.querySelector('.sl-foot').innerHTML = rows.length > shown.length
      ? `<button class="sl-more">Show all ${n0(rows.length)} rows (${n0(rows.length - shown.length)} more)</button>` : '';
    const more = box.querySelector('.sl-more');
    if (more) more.onclick = () => { S.limit = Infinity; render(slug); };
  }
  function setDay(slug, d, scroll) {
    const S = state(slug);
    S.day = d;
    S.limit = PAGE;
    app.querySelectorAll(`#sl-p-${slug} tr.sl-day`).forEach(tr => tr.classList.toggle('on', tr.dataset.day === d));
    render(slug);
    if (scroll) {
      const box = app.querySelector(`.sl-list[data-slug="${slug}"]`);
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  function download(slug) {
    const D = DATA[slug], S = state(slug), cols = COLS[S.view], rows = rowsOf(slug);
    const q = v => { const s = String(v == null ? '' : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = cols.map(c => c.h + (c.money || /Each|each/.test(c.h) ? ' (g)' : ''));
    const lines = [head.map(q).join(',')].concat(rows.map(r => cols.map(c => q(c.csv(r, D.n))).join(',')));
    const blob = new Blob(['﻿' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}-${S.view === 's' ? 'sales' : 'failed-listings'}${S.day ? '-' + S.day : ''}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ------------------------------------------------------------------ tabs
  const tabs = [...app.querySelectorAll('.sl-tabs button')];
  function open(slug, push) {
    if (!tabs.some(b => b.dataset.slug === slug)) slug = tabs[0] && tabs[0].dataset.slug;
    if (!slug) return;
    tabs.forEach(b => { const on = b.dataset.slug === slug; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    app.querySelectorAll('.sl-panel').forEach(p => { p.hidden = p.dataset.slug !== slug; });
    if (push && location.hash !== '#' + slug) history.replaceState(null, '', '#' + slug);
    render(slug);
  }
  tabs.forEach(b => b.onclick = () => open(b.dataset.slug, true));
  app.querySelectorAll('tr.sl-day').forEach(tr => {
    tr.tabIndex = 0;
    const go = () => {
      const slug = tr.closest('.sl-panel').dataset.slug, S = state(slug);
      setDay(slug, S.day === tr.dataset.day ? '' : tr.dataset.day, S.day !== tr.dataset.day);
    };
    tr.onclick = go;
    tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
  window.addEventListener('hashchange', () => open(location.hash.slice(1), false));
  open(location.hash.slice(1), false);
})();
