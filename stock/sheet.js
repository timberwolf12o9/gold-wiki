/* Gold Wiki, Stock page: the sheet of every piece and the deposits tab. ah_wiki_stock.py copies this file to
   stock/sheet.js and writes the data: window.SK_DATA (stock/data.js); per item + suffix details and per piece notes in
   stock/d<N>.js, item tooltips in stock/t<N>.js, both loaded the first time a row needs them. Plain static files: it
   works from GitHub Pages and from a local folder. */
(() => {
  'use strict';
  const D = window.SK_DATA;
  const app = document.getElementById('sk-app');
  if (!D || !app) return;
  const ROOT = document.body.dataset.root || '';
  const NOW = D.built;

  // ------------------------------------------------------------------ formatting
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const g = c => {                                       // 12.35g, 4.5g, 45s, 7c
    if (c == null) return '';
    const neg = c < 0;
    c = Math.abs(Math.round(c));
    let s;
    if (c >= 1e6) s = Math.round(c / 1e4).toLocaleString() + 'g';
    else if (c >= 1e4) s = (c / 1e4).toFixed(c >= 1e5 ? 1 : 2).replace(/\.0$/, '') + 'g';
    else if (c >= 100) s = Math.round(c / 100) + 's';
    else s = c + 'c';
    return (neg ? '−' : '') + s;
  };
  const coins = c => {                                   // the game's 12g 35s 10c (tooltips)
    c = Math.round(c || 0);
    const neg = c < 0;
    c = Math.abs(c);
    const o = [];
    if (c >= 1e4) o.push(`<span class="moneygold">${Math.floor(c / 1e4)}</span>`);
    if (c >= 100) o.push(`<span class="moneysilver">${Math.floor(c % 1e4 / 100)}</span>`);
    if (c < 1e4) o.push(`<span class="moneycopper">${c % 100}</span>`);
    return (neg ? '−' : '') + o.join(' ');
  };
  const signed = c => c == null ? '' : `<span class="${c >= 0 ? 'up' : 'down'}">${g(c)}</span>`;
  const day = t => {
    const d = new Date(t * 1000);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };
  const dayOnly = t => new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const ago = t => { const s = NOW - t; return s < 3600 ? 'under 1h ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
  const pct = x => x == null ? '' : Math.round(Math.min(0.99, Math.max(0, x)) * 100) + '%';
  const gl = c => c == null ? null : Math.round(c) / 1e4;   // gold, for number filters
  const first = s => String(s || '').split(' ')[0];

  // ------------------------------------------------------------------ the data
  const KEYS = D.keys.map(k => ({ ks: k[0], name: k[1], suffix: k[2], q: k[3], lvl: k[4], slot: k[5], gear: k[6], icon: k[7], shard: k[8], vendor: k[9] }));
  KEYS.forEach(k => { k.full = k.name + (k.suffix ? ' ' + k.suffix : ''); });
  let gmN = 0;
  const PEOPLE = D.people.map((p, i) => ({ ...p, i, cls: p.kind === 'owner' ? 'sk-c0' : p.kind === 'none' ? 'sk-cn' : (++gmN <= 2 ? 'sk-c' + gmN : 'sk-c3') }));
  const ST = D.status;
  const ROWS = D.rows.map((a, idx) => {
    const r = { idx };
    D.fields.forEach((f, i) => { r[f] = a[i]; });
    r.K = KEYS[r.k]; r.P = PEOPLE[r.p]; r.st = ST[r.s];
    r.exit = r.st === 'Sold' || r.st === 'Vendored';
    r.held = r.s <= 4;
    return r;
  });
  const heldDays = r => ((r.end || NOW) - r.b) / 86400;
  const heldTxt = r => { const d = heldDays(r); return d < 1 ? Math.max(1, Math.round(d * 24)) + ' h' : d.toFixed(d < 10 ? 1 : 0) + ' d'; };

  // ------------------------------------------------------------------ details and tooltips, loaded per shard
  const SH = { t: {}, d: {} }, WAIT = { t: {}, d: {} };
  const done = (kind, n) => { const w = WAIT[kind][n] || []; delete WAIT[kind][n]; w.forEach(f => f()); };
  window.SK_TT = (n, o) => { SH.t[n] = o; done('t', n); };
  window.SK_D = (n, o) => { SH.d[n] = o; done('d', n); };
  function need(kind, n, cb) {
    if (SH[kind][n]) { cb(); return; }
    if (WAIT[kind][n]) { WAIT[kind][n].push(cb); return; }
    WAIT[kind][n] = [cb];
    const s = document.createElement('script');
    s.src = `${ROOT}stock/${kind}${n}.js?${D.built}`;
    s.onerror = () => { SH[kind][n] = kind === 'd' ? { k: {}, p: {} } : {}; done(kind, n); };
    document.head.appendChild(s);
  }
  const both = (K, cb) => need('t', K.shard, () => need('d', K.shard, cb));
  const kdet = K => {
    const sh = SH.d[K.shard] || {}, k = (sh.k || {})[K.ks];
    if (!k) return {};
    if (!k.chart) {                                      // identical-stat sales, shared per stat group and level (hour, copper)
      sh.cc = sh.cc || {};
      if (!sh.cc[k.cg]) sh.cc[k.cg] = ((sh.c || {})[k.cg] || []).map(p => [Math.max(0, NOW / 3600 - p[0]), p[1]]).filter(p => p[0] <= 168);
      k.chart = sh.cc[k.cg];
      k.hist = (k.hist || []).map(x => [Math.max(0, (NOW - x[0]) / 60), x[1]]);   // -> minutes ago
    }
    if (typeof k.basis === 'number') k.basis = D.basis[k.basis] || '';
    return k;
  };
  const pdet = r => {
    const p = ((SH.d[r.K.shard] || {}).p || {})[r.id] || ['', [], null, null];
    if (!p[0] && r.exit) p[0] = `${r.st === 'Sold' ? 'sold' : 'sold to a vendor'} by ${r.P.name} ${day(r.end)} (ledger)`;
    return p;
  };
  const postsIn = (r, k) => {                            // distinct listing prices seen while we had this piece, newest first
    const t1 = (r.end || NOW) + 3600, seen = new Map();
    (k.posts || []).forEach(p => { if (p[1] >= r.b - 60 && p[1] <= t1 && (!seen.has(p[0]) || seen.get(p[0])[1] < p[1])) seen.set(p[0], p); });
    return [...seen.values()].sort((a, b) => b[1] - a[1]);
  };
  const salesBefore = (r, k) => (k.sales || []).filter(s => s[0] < (r && r.st === 'Sold' ? r.end : NOW + 1));

  // ------------------------------------------------------------------ cells
  const icon = (K, cls) => K.icon ? `<img class="${cls || ''}" src="${D.iconUrl.replace('{}', K.icon)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="sk-noic ${cls || ''}"></span>`;
  const nameCell = r => `<span class="sk-item">${icon(r.K)}<span class="sk-it q${r.K.q}" data-i="${r.idx}">${esc(r.K.full)}</span></span>`;
  const keyCell = (K, ki) => `<span class="sk-item">${icon(K)}<span class="sk-it q${K.q}" data-k="${ki}">${esc(K.full)}</span></span>`;
  const person = p => `<span class="sk-pk ${p.cls}"></span>${esc(p.name)}`;
  const PILL = { 'Sold': 'sold', 'Vendored': 'sold', 'On the AH': 'ah', 'Not placed': 'unk', 'Listed earlier, not seen since': 'unk', 'Not traced': 'unk' };
  const ICONS = { 'Sold': '✓', 'Vendored': '✓', 'On the AH': '↑', 'In the mailbox': '✉', 'In bags or bank': '▣', 'Listed earlier, not seen since': '?', 'Not placed': '?', 'Not traced': '?' };
  const pill = s => `<span class="sk-pill ${PILL[s] || ''}">${ICONS[s] || ''} ${esc(s)}</span>`;

  // ------------------------------------------------------------------ the hover tooltip: the game's item tooltip, Flip Finder's price lines, the ledger's lines
  const tip = document.createElement('div');
  tip.id = 'sk-tt';
  document.body.appendChild(tip);
  const vt = document.createElement('div');              // small chart tooltips
  vt.id = 'sk-vt';
  document.body.appendChild(vt);
  let hovered = null, lastEv = null;
  const dl = (l, v, note) => note && String(note).replace(/<[^>]+>/g, '').length > 26
    ? `<div class="dl"><span class="l">${l}</span><span class="v">${v}</span></div><div class="dn">${note}</div>`
    : `<div class="dl"><span><span class="l">${l}</span>${note ? ` <span class="n">${note}</span>` : ''}</span><span class="v">${v}</span></div>`;
  const avg24 = k => { const xs = (k.hist || []).filter(h => h[0] < 1440).map(h => h[1]); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
  function tipChart(k) {
    const W = 196, H = 74, L = 4, R = 4, T = 10, B = 12;
    const pts = (k.chart || []).filter(p => p[0] <= 168);
    if (pts.length < 2) return `<svg width="${W}" height="${H}"><text x="4" y="${H / 2}" fill="#9d9d9d" font-size="11">no identical-stat sales in 7 days</text></svg>`;
    const ymax = Math.max(k.est || 0, ...pts.map(p => p[1])) * 1.1;
    const x = h => L + (W - L - R) * (1 - h / 168), y = v => T + (H - T - B) * (1 - v / ymax);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#474747"/>`;
    s += `<text x="${L}" y="${H - 1}" fill="#9d9d9d" font-size="9.5">7d ago</text><text x="${W - R}" y="${H - 1}" fill="#9d9d9d" font-size="9.5" text-anchor="end">now</text><text x="${L}" y="8" fill="#9d9d9d" font-size="9.5">${g(ymax)}</text>`;
    if (k.est) s += `<line x1="${L}" x2="${W - R}" y1="${y(k.est)}" y2="${y(k.est)}" stroke="#ffd100" stroke-dasharray="3 3" opacity=".75"/>`;
    pts.forEach(p => { s += `<circle cx="${x(p[0]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="2.6" fill="#338ced" stroke="rgb(7,12,33)"/>`; });
    return s + '</svg>';
  }
  const valRange = k => k.lo === k.hi ? '' : `${g(k.lo)} to ${g(k.hi)}`;     // no range where the cheaper sales count (proposal 190)
  function tooltip(K, r) {
    const k = kdet(K);
    let h = ((SH.t[K.shard] || {})[K.ks] || `<b class="q${K.q}">${esc(K.full)}</b>`) + '<div class="gap"></div>';
    h += k.est ? dl('Value', `<span class="gold">${coins(k.est)}</span>`, valRange(k)) : dl('Value', 'not priced', 'not in the price file');
    if (r && r.held && r.ch != null) h += dl('Sale chance 24 H', pct(r.ch), 'listed at ' + g(r.post));
    const a24 = avg24(k);
    h += `<div class="gap"></div><div class="head"><span class="dim">7 days, identical stats</span><span><span class="gold">Recent sales</span> (${a24 ? 'avg ' + g(a24) + ', 24h' : 'none in 24h'})</span></div>`;
    h += `<div class="chartrow">${tipChart(k)}<div class="recent">` + ((k.hist || []).length
      ? k.hist.map(x => `<div><span>${x[0] < 60 ? 'under 1h' : x[0] < 1440 ? Math.floor(x[0] / 60) + 'h' : Math.floor(x[0] / 1440) + 'd'} ago</span><span>${g(x[1])}</span></div>`).join('')
      : '<div>none in 7 days</div>') + '</div></div>';
    if (r) {
      h += dl('Bought for', coins(r.paid), dayOnly(r.b));
      const n = r.exp + r.can;
      h += r.dep > 0 ? dl('Deposits lost', coins(r.dep), `est., ${n} failed listing${n === 1 ? '' : 's'}`) : dl('Deposits lost', 'none yet');
    }
    h += dl('Vendor', coins(K.vendor));
    h += '<div class="dn">Disenchant: not available yet</div>';
    if (k.basis && /cheaper sales/.test(k.basis)) h += '<div class="dim">Value counts its cheaper sales too</div>';
    else if (k.basis && /formula/.test(k.basis)) h += '<div class="dim">Value from the stat formula (few or no sales of identical pieces)</div>';
    else if (k.sup > 0 && k.sup < 5) h += `<div class="warn">Value based on only ${k.sup} sale${k.sup === 1 ? '' : 's'}</div>`;
    h += '<div class="sec"><div class="t">Trade ledger</div>';
    if (r) {
      if (r.exit) {
        h += dl(r.st === 'Sold' ? 'Sold for' : 'Vendored for', coins(r.out), `by ${esc(r.P.name)}, ${day(r.end)}`);
        h += dl('Profit', signed(r.ap), `after ${heldTxt(r)}, deposits included`);
      } else {
        h += dl('Held by', esc(r.P.name), `${heldTxt(r)} since the purchase`);
        if (r.ep != null) h += dl('Expected profit', signed(r.ep), `listed daily for up to ${D.relists} days`);
      }
      h += dl('Status', esc(r.st));
      const pp = postsIn(r, k);
      h += dl('Listed', r.lst ? 'at least ' + r.lst + 'x' : 'not yet', pp.length ? 'at ' + pp.slice(0, 4).map(p => g(p[0])).join(', ') + (pp.length > 4 ? ', ...' : '') + ' (newest first)' : '');
      h += dl('Expired', String(r.exp) + (r.can ? `, cancelled ${r.can}` : ''));
      const sb = salesBefore(r, k);
      h += dl('Sold before', sb.length ? sb.length + 'x' : 'never', sb.length ? 'last ' + g(sb[0][1]) : '');
    } else {
      const mine = ROWS.filter(x => x.K === K);
      h += dl('Our pieces', String(mine.length), `${mine.filter(x => x.held).length} held, ${mine.filter(x => x.st === 'Sold').length} sold`);
    }
    h += dl('Bought by others, 5 days', String(r ? r.o5 : (ROWS.find(x => x.K === K) || {}).o5 || 0), k.o5ours ? `+ ${k.o5ours} of ours` : '');
    h += '</div>';
    return `<div class="wrap">${K.icon ? `<img class="ic" src="${D.iconUrl.replace('{}', K.icon)}" onerror="this.style.display='none'">` : ''}<div class="body">${h}</div></div>`;
  }
  function place(box, ev, dx) {
    const w = box.offsetWidth, hh = box.offsetHeight;
    let x = ev.clientX + dx, y = ev.clientY + 14;
    if (x + w > innerWidth - 8) x = ev.clientX - w - dx;
    if (y + hh > innerHeight - 8) y = Math.max(8, innerHeight - hh - 8);
    box.style.left = Math.max(4, x) + 'px';
    box.style.top = y + 'px';
  }
  document.addEventListener('mouseover', ev => {
    lastEv = ev;
    const m = ev.target.closest('[data-vt]');
    if (m) { vt.innerHTML = m.dataset.vt; vt.style.display = 'block'; place(vt, ev, 12); }
    const el = ev.target.closest('.sk-it');
    if (!el || el === hovered) return;
    hovered = el;
    const r = el.dataset.i != null ? ROWS[+el.dataset.i] : null;
    const K = r ? r.K : KEYS[+el.dataset.k];
    both(K, () => { if (hovered !== el) return; tip.innerHTML = tooltip(K, r); tip.style.display = 'block'; place(tip, lastEv, 16); });
  });
  document.addEventListener('mousemove', ev => {
    lastEv = ev;
    if (tip.style.display === 'block') place(tip, ev, 16);
    if (vt.style.display === 'block') place(vt, ev, 12);
  });
  document.addEventListener('mouseout', ev => {
    const el = ev.target.closest('.sk-it');
    if (el && !el.contains(ev.relatedTarget)) { hovered = null; tip.style.display = 'none'; }
    const m = ev.target.closest('[data-vt]');
    if (m && !m.contains(ev.relatedTarget)) vt.style.display = 'none';
  });

  // ------------------------------------------------------------------ a spreadsheet with Excel-like filters (used twice)
  const FUNNEL = '<svg viewBox="0 0 10 10"><path d="M0 0h10L6 5v5L4 9V5z" fill="currentColor"/></svg>';
  const ARROW = '<svg viewBox="0 0 10 10"><path d="M1 3h8L5 8z" fill="currentColor"/></svg>';
  const RH = 26, LIST_MAX = 300;
  const menu = document.createElement('div');
  menu.className = 'sk-fmenu';
  document.body.appendChild(menu);
  let menuOk = null;

  function Sheet(o) {
    const S = { rows: o.rows, cols: o.cols, F: {}, sortBy: o.sort, sel: null, shown: [] };
    o.cols.forEach(c => {
      c.list = c.list || (r => { const v = c.val(r); return v == null || v === '' ? '(Blanks)' : String(v); });
      c.cell = c.cell || (r => { const v = c.val(r); return v == null ? '' : esc(v); });
    });
    const COL = S.COL = Object.fromEntries(o.cols.map(c => [c.k, c]));
    S.passes = (r, skip) => {
      for (const k in S.F) {
        if (k === skip) continue;
        const f = S.F[k], c = COL[k];
        if (f.excl && f.excl.size && f.excl.has(c.list(r))) return false;
        if (f.min != null || f.max != null) {
          const v = c.val(r);
          if (v == null || (f.min != null && v < f.min) || (f.max != null && v > f.max)) return false;
        }
      }
      return true;
    };
    S.active = k => !!S.F[k] && ((S.F[k].excl && S.F[k].excl.size) || S.F[k].min != null || S.F[k].max != null);
    S.values = k => [...new Set(S.rows.map(COL[k].list))];
    S.only = (k, keep) => { if (!keep) { delete S.F[k]; return; } S.F[k] = { excl: new Set(S.values(k).filter(v => !keep.includes(v))) }; };
    S.allowedOf = k => S.values(k).filter(v => !(S.F[k] && S.F[k].excl && S.F[k].excl.has(v)));
    const wrap = o.wrap;
    wrap.tabIndex = 0;
    const width = 46 + o.cols.reduce((a, c) => a + (c.w || 90), 0);
    wrap.innerHTML = `<table class="sk-xl" style="width:${width}px"><colgroup><col style="width:46px">${o.cols.map(c => `<col style="width:${c.w || 90}px">`).join('')}</colgroup><thead></thead><tbody></tbody></table>`;
    const table = wrap.firstChild, thead = table.tHead, tbody = table.tBodies[0];
    const NC = o.cols.length + 1;
    function head() {
      thead.innerHTML = '<tr><th class="rn"></th>' + o.cols.map(c => `<th class="${c.cls || ''}${c.type === 'num' ? ' r' : ''}${S.active(c.k) ? ' fon' : ''}" data-k="${c.k}"${c.tip ? ` title="${esc(c.tip)}"` : ''}>` +
        `<div class="hd"><span>${c.label}${S.sortBy.k === c.k ? (S.sortBy.dir > 0 ? ' ▲' : ' ▼') : ''}</span><button class="fb" data-f="${c.k}" aria-label="Filter ${esc(c.label)}">${S.active(c.k) ? FUNNEL : ARROW}</button></div></th>`).join('') + '</tr>';
    }
    let range = [-1, -1];
    function body(force) {
      const n = S.shown.length;
      const a = Math.max(0, Math.min(Math.floor(wrap.scrollTop / RH) - 8, n - 1));
      const b = Math.min(n, a + Math.ceil((wrap.clientHeight || 600) / RH) + 16);
      if (!force && a === range[0] && b === range[1]) return;
      range = [a, b];
      if (!n) { tbody.innerHTML = `<tr><td class="sk-empty" colspan="${NC}">${o.empty || 'Nothing matches these filters.'}</td></tr>`; return; }
      let h = `<tr class="sk-sp" style="height:${a * RH}px"><td colspan="${NC}"></td></tr>`;
      for (let i = a; i < b; i++) {
        const r = S.shown[i];
        h += `<tr data-i="${i}"${r === S.sel ? ' class="sel"' : ''}><td class="rn">${i + 1}</td>` + o.cols.map(c => `<td class="${c.cls || ''}${c.type === 'num' ? ' r' : ''}">${c.cell(r)}</td>`).join('') + '</tr>';
      }
      tbody.innerHTML = h + `<tr class="sk-sp" style="height:${(n - b) * RH}px"><td colspan="${NC}"></td></tr>`;
    }
    S.draw = () => {
      const c = COL[S.sortBy.k], dir = S.sortBy.dir;
      const vals = new Map();
      S.shown = S.rows.filter(r => S.passes(r));
      S.shown.forEach(r => vals.set(r, c.val(r)));
      S.shown.sort((a, b) => {
        const x = vals.get(a), y = vals.get(b);
        if (x == null && y == null) return 0;
        if (x == null) return 1;
        if (y == null) return -1;
        return (x > y ? 1 : x < y ? -1 : 0) * dir;
      });
      if (!S.shown.includes(S.sel)) S.sel = S.shown[0] || null;
      if (wrap.scrollTop > Math.max(0, S.shown.length * RH - wrap.clientHeight)) wrap.scrollTop = 0;   // fewer rows now
      head();
      body(true);
      if (o.onDraw) o.onDraw(S);
      if (o.onSelect) o.onSelect(S.sel);
    };
    S.select = (r, scroll) => {
      S.sel = r;
      const i = S.shown.indexOf(r);
      if (scroll && i >= 0) {
        const top = i * RH, view = wrap.clientHeight - thead.offsetHeight;
        if (top < wrap.scrollTop) wrap.scrollTop = top;
        else if (top + RH > wrap.scrollTop + view) wrap.scrollTop = top + RH - view;
      }
      tbody.querySelectorAll('tr.sel').forEach(tr => tr.classList.remove('sel'));
      const tr = tbody.querySelector(`tr[data-i="${i}"]`);
      if (tr) tr.classList.add('sel');
      body();
      if (o.onSelect) o.onSelect(r);
    };
    S.refresh = () => { range = [-1, -1]; body(true); };
    wrap.addEventListener('scroll', () => requestAnimationFrame(() => body()));
    tbody.addEventListener('click', ev => {
      if (ev.target.closest('a,button')) return;
      const tr = ev.target.closest('tr[data-i]');
      if (tr) S.select(S.shown[+tr.dataset.i]);
    });
    thead.addEventListener('click', ev => {
      const b = ev.target.closest('.fb');
      if (b) { ev.stopPropagation(); openMenu(S, b.dataset.f, b); return; }
      const sp = ev.target.closest('.hd span');
      if (!sp) return;
      const k = sp.closest('th').dataset.k;
      S.sortBy = { k, dir: S.sortBy.k === k ? -S.sortBy.dir : (COL[k].type === 'num' ? -1 : 1) };
      S.draw();
    });
    wrap.addEventListener('keydown', ev => {
      const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 20, PageUp: -20, Home: -1e9, End: 1e9 }[ev.key];
      if (!step || !S.shown.length) return;
      ev.preventDefault();
      const i = Math.max(0, Math.min(S.shown.length - 1, S.shown.indexOf(S.sel) + step));
      S.select(S.shown[i], true);
    });
    return S;
  }

  // the filter menu: sort, number range, search and tick boxes (values from the rows the OTHER filters leave)
  function openMenu(S, k, anchor) {
    const c = S.COL[k], f = S.F[k] || {};
    const counts = new Map(), sample = new Map();
    S.rows.forEach(r => {
      if (!S.passes(r, k)) return;
      const v = c.list(r);
      counts.set(v, (counts.get(v) || 0) + 1);
      if (!sample.has(v)) sample.set(v, c.val(r));
    });
    (f.excl || new Set()).forEach(v => { if (!counts.has(v)) counts.set(v, 0); });
    const order = [...counts.keys()].sort((a, b) => {
      if (a === '(Blanks)') return 1;
      if (b === '(Blanks)') return -1;
      if (c.type === 'num') return (sample.get(a) ?? 0) - (sample.get(b) ?? 0);
      return a.localeCompare(b);
    });
    const checked = new Map(order.map(v => [v, !(f.excl && f.excl.has(v))]));
    let q = '';
    const match = v => !q || v.toLowerCase().includes(q);
    const isNum = c.type === 'num' && c.unit !== 'date';
    menu.innerHTML = `<div class="mi" data-sort="1">↑ Sort ${c.type === 'num' ? 'smallest to largest' : 'A to Z'}</div>` +
      `<div class="mi" data-sort="-1">↓ Sort ${c.type === 'num' ? 'largest to smallest' : 'Z to A'}</div><div class="sep"></div>` +
      `<div class="mi clr${S.active(k) ? '' : ' dis'}" data-clear="1">Clear filter from "${esc(c.label)}"</div>` +
      (isNum ? `<div class="pad sk-mut">Number filter</div><div class="pad rng"><input type="number" step="any" id="sk-fmin" placeholder="at least" value="${f.min ?? ''}"><span class="sk-mut">to</span><input type="number" step="any" id="sk-fmax" placeholder="at most" value="${f.max ?? ''}"></div>` : '') +
      `<div class="pad"><input type="search" id="sk-fsearch" placeholder="Search"></div><div class="lst" id="sk-flist"></div>` +
      `<div class="btns"><button class="b" id="sk-fcancel">Cancel</button><button class="b pri" id="sk-fok">OK</button></div>`;
    const list = menu.querySelector('#sk-flist');
    function drawList() {
      const vis = order.filter(match);
      const all = vis.length && vis.every(v => checked.get(v));
      list.innerHTML = `<label><input type="checkbox" data-all="1"${all ? ' checked' : ''}> <b>(Select all${q ? ' search results' : ''})</b></label>` +
        vis.slice(0, LIST_MAX).map((v, i) => `<label><input type="checkbox" data-n="${order.indexOf(v)}"${checked.get(v) ? ' checked' : ''}> ${esc(v)}<span class="c">${counts.get(v)}</span></label>`).join('') +
        (vis.length > LIST_MAX ? `<div class="more">${vis.length - LIST_MAX} more: search or use the number filter</div>` : '');
    }
    drawList();
    list.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.all) order.filter(match).forEach(v => checked.set(v, t.checked));
      else checked.set(order[+t.dataset.n], t.checked);
      drawList();
    });
    menu.querySelector('#sk-fsearch').addEventListener('input', e => {       // like Excel: searching ticks what matches
      q = e.target.value.trim().toLowerCase();
      order.forEach(v => checked.set(v, match(v)));
      drawList();
    });
    menu.style.display = 'block';
    const rc = anchor.getBoundingClientRect();
    menu.style.left = Math.max(6, Math.min(rc.left, innerWidth - menu.offsetWidth - 6)) + 'px';
    menu.style.top = Math.max(6, Math.min(rc.bottom + 3, innerHeight - menu.offsetHeight - 6)) + 'px';
    menu.querySelectorAll('[data-sort]').forEach(m => { m.onclick = () => { S.sortBy = { k, dir: +m.dataset.sort }; closeMenu(); S.draw(); }; });
    menu.querySelector('[data-clear]').onclick = () => { delete S.F[k]; closeMenu(); S.draw(); };
    menu.querySelector('#sk-fcancel').onclick = closeMenu;
    menuOk = () => {
      const excl = new Set(order.filter(v => !(checked.get(v) && match(v))));
      const num = id => { const el = menu.querySelector(id); return el && el.value !== '' ? +el.value : null; };
      const nf = { excl, min: num('#sk-fmin'), max: num('#sk-fmax') };
      if (!excl.size && nf.min == null && nf.max == null) delete S.F[k]; else S.F[k] = nf;
      closeMenu();
      S.draw();
    };
    menu.querySelector('#sk-fok').onclick = menuOk;
    setTimeout(() => menu.querySelector('#sk-fsearch').focus(), 0);
  }
  function closeMenu() { menu.style.display = 'none'; menuOk = null; }
  document.addEventListener('mousedown', ev => { if (menu.style.display === 'block' && !menu.contains(ev.target) && !ev.target.closest('.fb')) closeMenu(); });
  document.addEventListener('keydown', ev => {
    if (menu.style.display !== 'block') return;
    if (ev.key === 'Escape') closeMenu();
    if (ev.key === 'Enter' && menuOk) { ev.preventDefault(); menuOk(); }
  });

  // ------------------------------------------------------------------ PIECES: people, the selected piece, quick filters, the sheet
  const statusOf = s => s;
  const COLS = [
    { k: 'item', label: 'Item', w: 280, cls: 'it', type: 'text', val: r => r.K.full, cell: nameCell },
    { k: 'suffix', label: 'Suffix', w: 120, type: 'text', val: r => r.K.suffix || '(none)' },
    { k: 'who', label: 'Who', w: 150, type: 'text', val: r => r.P.name, cell: r => person(r.P), tip: 'Held pieces: who has it now (worked out, see the box). Sold pieces: who sold it' },
    { k: 'status', label: 'Status', w: 200, type: 'text', val: r => statusOf(r.st), cell: r => pill(r.st) },
    { k: 'lvl', label: 'Level', w: 62, type: 'num', val: r => r.K.lvl },
    { k: 'slot', label: 'Slot', w: 100, type: 'text', val: r => r.K.slot || '(unknown)' },
    { k: 'gear', label: 'Type', w: 90, type: 'text', val: r => r.K.gear || '(unknown)' },
    { k: 'bought', label: 'Bought', w: 112, type: 'num', unit: 'date', val: r => r.b, list: r => dayOnly(r.b), cell: r => day(r.b) },
    { k: 'held', label: 'Held (days)', w: 90, type: 'num', val: r => +heldDays(r).toFixed(2), cell: heldTxt, list: heldTxt, tip: 'From the purchase to its sale, or to now' },
    { k: 'paid', label: 'Paid (g)', w: 78, type: 'num', val: r => gl(r.paid), cell: r => g(r.paid), list: r => g(r.paid) },
    { k: 'val', label: 'Value (g)', w: 80, type: 'num', val: r => gl(r.val), cell: r => g(r.val), list: r => r.val == null ? '(Blanks)' : g(r.val), tip: "The price file's value (what Flip Finder shows)" },
    { k: 'mult', label: 'Value / paid', w: 88, type: 'num', val: r => r.val != null && r.paid ? +(r.val / r.paid).toFixed(1) : null, cell: r => r.val != null && r.paid ? (r.val / r.paid).toFixed(1) + 'x' : '' },
    { k: 'ch', label: 'Sale chance 24 H (%)', w: 112, type: 'num', val: r => r.ch == null ? null : Math.round(Math.min(0.99, r.ch) * 100), cell: r => pct(r.ch), tip: "Held pieces: Flip Finder's chance that one 24-hour listing at its posting price sells" },
    { k: 'ep', label: 'Expected profit (g)', w: 118, type: 'num', val: r => gl(r.ep), cell: r => signed(r.ep), list: r => r.ep == null ? '(Blanks)' : g(r.ep), tip: `Held pieces: if it is listed once a day for up to ${D.relists} days and vendored if it never sells, after what was paid and every deposit` },
    { k: 'out', label: 'Sold for (g)', w: 86, type: 'num', val: r => r.exit ? gl(r.out) : null, cell: r => r.exit ? g(r.out) : '', list: r => r.exit ? g(r.out) : '(Blanks)', tip: 'After the 5% auction house cut' },
    { k: 'ap', label: 'Profit (g)', w: 86, type: 'num', val: r => gl(r.ap), cell: r => signed(r.ap), list: r => r.ap == null ? '(Blanks)' : g(r.ap), tip: 'Sold pieces: what it brought after the cut, minus what was paid and the deposits it lost' },
    { k: 'lst', label: 'Times listed', w: 84, type: 'num', val: r => r.lst, tip: 'Every price TSM saw it listed at, or its failed listings plus the one up now, whichever is more' },
    { k: 'exp', label: 'Expired', w: 70, type: 'num', val: r => r.exp, tip: "This piece's expired listings (shared over the copies held at the time)" },
    { k: 'can', label: 'Cancelled', w: 78, type: 'num', val: r => r.can },
    { k: 'dep', label: 'Deposits lost (g)', w: 108, type: 'num', val: r => gl(r.dep), cell: r => r.dep ? g(r.dep) : '', list: r => r.dep ? g(r.dep) : '0', tip: 'Estimated: 60% of the vendor price per failed 24-hour listing' },
    { k: 'prev', label: 'Sold before', w: 82, type: 'num', val: r => r.prev, tip: 'How often we sold this item + suffix before (before its own sale, for a sold piece)' },
    { k: 'up', label: 'On the AH now', w: 96, type: 'num', val: r => r.up, tip: 'Copies of this item + suffix listed at the newest snapshot (anyone, ours included)' },
    { k: 'o5', label: 'Bought by others, 5 d', w: 128, type: 'num', val: r => r.o5, tip: 'Sales of this item + suffix in the last 5 days that were not ours' },
    { k: 'last', label: 'Last AH sale (g)', w: 150, type: 'num', val: r => gl(r.last), cell: r => r.last == null ? '' : g(r.last) + ` <span class="sk-mut">${ago(r.lastT)}</span>`, list: r => r.last == null ? '(Blanks)' : g(r.last) },
  ];
  const HELD_ST = ST.slice(0, 5);
  const QUICK = [
    { id: 'held', label: 'Held now', status: HELD_ST }, { id: 'sold', label: 'Sold', status: ['Sold'] },
    { id: 'inv', label: 'In bags, bank or mail', status: ['In bags or bank', 'In the mailbox'] }, { id: 'ah', label: 'On the AH', status: ['On the AH'] },
    { id: 'unk', label: 'Not placed', status: ['Not placed', 'Listed earlier, not seen since', 'Not traced'] },
    { id: 'exp2', label: 'Expired 2+ times', col: 'exp', min: 2 }, { id: 'week', label: 'Held over a week', col: 'held', min: 7 },
    { id: 'never', label: 'Never listed', col: 'lst', max: 0 }, { id: 'prev', label: 'Sold before', col: 'prev', min: 1 },
    { id: 'eloss', label: 'Expected loss', col: 'ep', max: -0.0001 }, { id: 'loss', label: 'Sold at a loss', col: 'ap', max: -0.0001 },
  ];
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const present = new Set(ROWS.map(r => r.st));
  let P;                                                 // the pieces sheet
  const quickOn = q => {
    if (q.status) return P.active('status') && sameSet(P.allowedOf('status'), q.status.filter(s => present.has(s)));
    const f = P.F[q.col];
    return !!f && !(f.excl && f.excl.size) && (q.min == null ? f.min == null : f.min === q.min) && (q.max == null ? f.max == null : f.max === q.max);
  };
  function quick(q) {
    const on = quickOn(q);
    if (q.status) P.only('status', on ? null : q.status);
    else if (on) delete P.F[q.col];
    else P.F[q.col] = { min: q.min ?? null, max: q.max ?? null };
    P.draw();
  }
  const TOT = PEOPLE.map(() => ({ held: 0, value: 0, ep: 0, sold30: 0, profit30: 0 }));
  ROWS.forEach(r => {
    const T = TOT[r.p];
    if (r.held) { T.held++; T.value += r.val || 0; T.ep += r.ep || 0; }
    if (r.st === 'Sold' && r.end >= NOW - 30 * 86400) { T.sold30++; T.profit30 += r.ap || 0; }
  });
  function drawPeople() {
    const who = P.active('who') ? P.allowedOf('who') : null;
    const btn = (label, sub, on, names, mark, title) => `<button class="sk-pp${on ? ' on' : ''}" data-who='${esc(JSON.stringify(names))}'${title ? ` title="${esc(title)}"` : ''}>${mark || ''}<span><b>${label}</b><br>${sub}</span></button>`;
    const held = ROWS.filter(r => r.held).length;
    let h = btn('Everyone', `${held.toLocaleString()} held · ${(ROWS.length - held).toLocaleString()} sold or gone`, !who, null);
    PEOPLE.forEach(p => {
      const T = TOT[p.i];
      if (!T.held && !T.sold30) return;
      h += btn(esc(p.name), `${T.held.toLocaleString()} held · ${g(T.value)} value` + (T.sold30 ? ` · ${T.sold30.toLocaleString()} sold in 30 d` : ''),
        who && who.length === 1 && who[0] === p.name, [p.name], `<span class="sk-pk ${p.cls}"></span>`,
        p.role + (p.alts && p.alts.length ? ` (also: ${p.alts.join(', ')})` : '') + (p.saved ? `. TSM file saved ${day(p.saved)}` : ''));
    });
    const el = document.getElementById('sk-ppl');
    el.innerHTML = h;
    el.querySelectorAll('.sk-pp').forEach(b => { b.onclick = () => { P.only('who', JSON.parse(b.dataset.who)); P.draw(); }; });
  }
  function drawBar(S) {
    const any = Object.keys(S.F).some(S.active);
    const el = document.getElementById('sk-bar');
    el.innerHTML = '<span class="lbl">Show:</span>' + QUICK.map(q => `<button class="sk-qf${quickOn(q) ? ' on' : ''}" data-q="${q.id}">${q.label}</button>`).join('') +
      `<span class="count">Showing <b>${S.shown.length.toLocaleString()}</b> of ${S.rows.length.toLocaleString()} pieces</span>` +
      (any ? '<button class="sk-link" id="sk-clear">Clear all filters</button>' : '');
    el.querySelectorAll('.sk-qf').forEach(b => { b.onclick = () => quick(QUICK.find(q => q.id === b.dataset.q)); });
    const ca = document.getElementById('sk-clear');
    if (ca) ca.onclick = () => { Object.keys(S.F).forEach(k => delete S.F[k]); S.draw(); };
  }

  // the box: everything about the selected piece, compact
  function lifeline(r, k, p, W) {
    const L = 118, R = 14, lanes = ['Bought', 'Listed at', 'Failed (this piece)', r.exit ? 'Sales (ours filled)' : 'Sold on the AH'];
    const LH = 21, T = 12, H = T + lanes.length * LH + 13;
    const t0 = r.b - 7200, t1 = r.exit ? r.end + 3600 : NOW;
    const x = t => L + (W - L - R) * (Math.min(t1, Math.max(t0, t)) - t0) / Math.max(1, t1 - t0);
    const y = i => T + i * LH + LH / 2;
    const last = {};
    const lab = (lane, xx, text) => { if (last[lane] !== undefined && xx - last[lane] < 44) return ''; last[lane] = xx; return `<text x="${xx}" y="${y(lane) - 7}" text-anchor="middle">${text}</text>`; };
    const mk = (inner, t) => `<g data-vt="${esc(t)}">${inner}</g>`;
    let s = `<svg class="sk-viz" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    const days = (t1 - t0) / 86400, step = days > 20 ? 7 : days > 5 ? 2 : days > 1.5 ? 1 : 0.25;
    for (let d = 0; r.b + d * 86400 <= t1; d += step) {
      const xx = x(r.b + d * 86400);
      s += `<line x1="${xx}" x2="${xx}" y1="${T - 4}" y2="${H - 12}" stroke="#eeeeee"/><text x="${xx}" y="${H - 2}" text-anchor="middle">${step < 1 ? Math.round(d * 24) + 'h' : 'day ' + d}</text>`;
    }
    lanes.forEach((ln, i) => { s += `<text class="lane" x="0" y="${y(i) + 4}">${ln}</text><line x1="${L}" x2="${W - R}" y1="${y(i)}" y2="${y(i)}" stroke="#d6d9dd"/>`; });
    s += `<line x1="${x(t1)}" x2="${x(t1)}" y1="${T - 6}" y2="${H - 12}" stroke="#191919" stroke-dasharray="2 3"/>`;
    s += mk(`<circle cx="${x(r.b)}" cy="${y(0)}" r="5" fill="#191919" stroke="#fff" stroke-width="2"/>`, `<b>${g(r.paid)}</b><br>bought ${day(r.b)}`);
    postsIn(r, k).sort((a, b) => a[1] - b[1]).forEach(q => {
      const xx = x(q[1]);
      s += mk(`<circle cx="${xx}" cy="${y(1)}" r="5" fill="#257de0" stroke="#fff" stroke-width="2"/>${lab(1, xx, g(q[0]))}`, `<b>${g(q[0])}</b><br>listed by ${esc(q[2])}, last seen up ${day(q[1])}`);
    });
    (p[1] || []).forEach(f => {
      const xx = x(f[0]), yy = y(2);
      s += mk(`<path d="M${xx - 4} ${yy - 4}L${xx + 4} ${yy + 4}M${xx + 4} ${yy - 4}L${xx - 4} ${yy + 4}" stroke="#dc3c3d" stroke-width="2.2" stroke-linecap="round"/>`,
        `<b>${f[1] ? 'cancelled' : 'expired'}</b><br>${day(f[0])}, ${esc(f[2])}${f[3] ? '<br>deposit lost ' + g(f[3]) : ''}`);
    });
    const sales = (k.last5 || []).filter(sl => sl[0] >= t0 && sl[0] <= t1).map(sl => ({ t: sl[0], price: sl[1], ours: !!sl[2] }));
    if (r.st === 'Sold' && !sales.some(sl => Math.abs(sl.t - r.end) < 3 * 3600)) sales.push({ t: r.end, price: Math.round(r.out / 0.95), ours: true });
    sales.sort((a, b) => a.t - b.t).forEach(sl => {
      const xx = x(sl.t);
      s += mk(`<circle cx="${xx}" cy="${y(3)}" r="5" fill="${sl.ours ? '#257de0' : '#fff'}" stroke="${sl.ours ? '#fff' : '#f47230'}" stroke-width="2.2"/>${lab(3, xx, g(sl.price))}`,
        `<b>${g(sl.price)}</b><br>sold ${day(sl.t)}${sl.ours ? ' (ours)' : ''}`);
    });
    return s + '</svg>';
  }
  function priceChart(r, k, W) {
    const H = 104, L = 40, R = 70, T = 6, B = 14;
    const same = (k.chart || []).filter(q => q[0] <= 168), exact = (k.hist || []).filter(h => h[0] <= 168 * 60);
    const ymax = Math.max(k.est || 0, r.paid || 0, ...same.map(q => q[1]), ...exact.map(h => h[1]), 1) * 1.08;
    const x = hAgo => L + (W - L - R) * (1 - hAgo / 168), y = v => T + (H - T - B) * (1 - v / ymax);
    let s = `<svg class="sk-viz" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    for (let i = 0; i <= 2; i++) { const v = ymax * i / 2, yy = y(v); s += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" stroke="${i ? '#eeeeee' : '#c2c2c2'}"/><text x="${L - 4}" y="${yy + 3}" text-anchor="end">${g(v)}</text>`; }
    [7, 5, 3, 1, 0].forEach(d => { s += `<text x="${x(d * 24)}" y="${H - 2}" text-anchor="middle">${d ? d + 'd' : 'now'}</text>`; });
    const ref = (v, label, stroke, dash) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${stroke}" stroke-width="1.6"${dash ? ' stroke-dasharray="4 3"' : ''}/><text x="${W - R + 4}" y="${y(v) + 3}" style="fill:#191919">${label}</text>`;
    if (k.est) s += ref(k.est, 'value ' + g(k.est), '#b07a10', true);
    s += ref(r.paid, k.est && Math.abs(y(k.est) - y(r.paid)) < 10 ? '' : 'paid ' + g(r.paid), '#191919', false);
    same.forEach(q => { s += `<g data-vt="${esc(`<b>${g(q[1])}</b><br>identical stats, ${q[0] < 24 ? q[0] + ' h' : Math.round(q[0] / 24) + ' d'} ago`)}"><circle cx="${x(q[0]).toFixed(1)}" cy="${y(q[1]).toFixed(1)}" r="3.6" fill="#257de0" stroke="#fff" stroke-width="1.5"/></g>`; });
    exact.forEach(h => { s += `<g data-vt="${esc(`<b>${g(h[1])}</b><br>this item + suffix, ${ago(NOW - h[0] * 60)}`)}"><circle cx="${x(h[0] / 60).toFixed(1)}" cy="${y(h[1]).toFixed(1)}" r="5" fill="#f47230" stroke="#fff" stroke-width="1.5"/></g>`; });
    return s + '</svg>';
  }
  const mini = (rows, empty) => rows.length ? `<div class="sc"><table class="sk-mini">${rows.map(r => '<tr>' + r.map((v, i) => `<td class="${i === 1 ? 'r' : ''}">${v}</td>`).join('') + '</tr>').join('')}</table></div>` : `<div class="sk-na">${empty}</div>`;
  function profitLine(r, p) {
    if (r.exit) return `Profit ${signed(r.ap)} = ${r.st === 'Sold' ? 'sold for' : 'vendored for'} ${g(r.out)}${r.st === 'Sold' ? ' after the 5% cut' : ''} − ${g(r.paid)} paid − ${g(r.dep)} deposits lost (est.).`;
    if (r.ep == null) return 'Expected profit: not worked out (no value in the price file).';
    const x = p[2] || [0, 0, 0, 0];
    return `Expected profit ${signed(r.ep)}: ${pct(x[0])} chance it sells within ${D.relists} daily listings at ${g(r.post)} (${g(r.post * 0.95)} after the cut), else vendored for ${g(r.K.vendor)}; ` +
      `minus ${g(r.paid)} paid, ${g(r.dep)} deposits so far and about ${x[1].toFixed(1)} more failed listings (${g(x[3])}). One listing sells ${pct(r.ch)} of the time` +
      (p[3] != null ? ` with ${p[3]} cheaper or equal identical-stat piece${p[3] === 1 ? '' : 's'} listed now.` : '.');
  }
  let boxFor = null;
  function drawBox(r) {
    const box = document.getElementById('sk-dbox');
    boxFor = r;
    if (!r) { box.innerHTML = '<div class="sk-empty">No piece matches these filters. Pick a quick filter again or clear them.</div>'; return; }
    const k = kdet(r.K), p = pdet(r), loaded = !!SH.d[r.K.shard];
    const cw = box.clientWidth - 24, lw = Math.max(320, Math.floor((cw - 12) * 1.25 / 2.25)), pw = Math.max(260, Math.floor((cw - 12) / 2.25));
    const st = (key, v, s) => `<div class="st"><div class="k">${key}</div><div class="v">${v}</div><div class="s" title="${esc(String(s || '').replace(/<[^>]+>/g, ''))}">${s || '&nbsp;'}</div></div>`;
    const pp = loaded ? postsIn(r, k) : [], sb = loaded ? salesBefore(r, k) : [];
    let h = `<div class="dh">${icon(r.K, 'big')}<span class="nm"><span class="sk-it q${r.K.q}" data-i="${r.idx}">${esc(r.K.full)}</span></span>` +
      `<span class="meta">lvl ${r.K.lvl || '?'}${r.K.slot ? ' · ' + esc(r.K.slot) : ''}${r.K.gear ? ' · ' + esc(r.K.gear) : ''}</span>${pill(r.st)}` +
      `<span class="meta">${r.exit ? 'Sold by' : 'Held by'} ${person(r.P)}</span><span class="how" title="${esc(p[0])}">${esc(p[0])}</span></div>`;
    h += '<div class="stats">' +
      st(r.exit ? 'Held until sold' : 'Held', heldTxt(r), 'bought ' + day(r.b)) +
      st('Paid', g(r.paid), 'piece ' + esc(r.id)) +
      st('Value now', r.val == null ? '–' : g(r.val), loaded && k.est ? [valRange(k), esc(k.basis)].filter(Boolean).join(', ') : '') +
      (r.exit ? st(r.st === 'Sold' ? 'Sold for' : 'Vendored for', g(r.out), (r.st === 'Sold' ? 'after the 5% cut, ' : '') + day(r.end)) + st('Profit', signed(r.ap), 'after cut, cost and deposits')
        : st('Sale chance 24 H', r.ch == null ? '–' : pct(r.ch), r.post ? 'listed at ' + g(r.post) : '') + st('Expected profit', r.ep == null ? '–' : signed(r.ep), `listed daily up to ${D.relists} days`)) +
      st('Listed', r.lst ? r.lst + 'x' : 'not yet', pp.length ? 'last at ' + g(pp[0][0]) : '') +
      st('Expired', r.exp + (r.can ? ` + ${r.can}` : ''), r.dep ? g(r.dep) + ' deposits lost' : 'no deposit lost') +
      st('Sold before', r.prev ? r.prev + 'x' : 'never', sb.length ? 'last ' + g(sb[0][1]) : 'this item + suffix') +
      st('On the AH now', r.up, r.cheap ? 'cheapest ' + g(r.cheap) : 'no copy up') +
      st('Bought by others, 5 d', r.o5, loaded && k.o5ours ? '+ ' + k.o5ours + ' of ours' : '') + '</div>';
    h += `<div class="pl">${loaded ? profitLine(r, p) : '&nbsp;'}</div>`;
    if (loaded) {
      h += `<div class="viz2"><div><h3>${r.exit ? 'From purchase to sale' : 'From purchase to now'}</h3>${lifeline(r, k, p, lw)}</div>` +
        `<div><h3>Prices, last 7 days <span class="lg"><svg width="10" height="10"><circle cx="5" cy="5" r="3.6" fill="#257de0"/></svg>identical stats</span>` +
        `<span class="lg"><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="#f47230"/></svg>this item + suffix</span></h3>${priceChart(r, k, pw)}</div></div>`;
      h += '<div class="tabs4">' +
        `<div><h3>Listed at (any copy)</h3>${mini(pp.map(q => [day(q[1]), g(q[0]), esc(first(q[2]))]), 'Not seen listed.')}</div>` +
        `<div><h3>Failed listings (this piece)</h3>${mini((p[1] || []).slice().reverse().map(f => [day(f[0]), f[1] ? 'cancelled' : 'expired', esc(first(f[2])), f[3] ? g(f[3]) : '']), r.P.kind === 'gm' && /Paul/.test(r.P.name) ? "None in the ledger (Paul Magic's listing ends are not imported yet)." : 'None.')}</div>` +
        `<div><h3>Sold before (this item + suffix)</h3>${mini(sb.slice(0, 12).map(s => [day(s[0]), g(s[1]), 'profit ' + g(s[2]), esc(first((PEOPLE[s[3]] || {}).name))]), 'Never sold by us before.')}</div>` +
        `<div><h3>Last 5 sales on the AH</h3>${mini((k.last5 || []).map(s => [day(s[0]), g(s[1]), s[2] ? '<b>ours</b>' : '']), 'No sale seen.')}</div></div>`;
    } else {
      h += '<div class="sk-na">Loading this piece’s history…</div>';
      both(r.K, () => { if (boxFor === r) drawBox(r); });
    }
    box.innerHTML = h;
  }

  P = Sheet({
    wrap: document.getElementById('sk-grid'), rows: ROWS, cols: COLS, sort: { k: 'bought', dir: -1 },
    empty: 'No piece matches these filters.',
    onDraw: S => { drawPeople(); drawBar(S); },
    onSelect: r => drawBox(r),
  });
  const qs = new URLSearchParams(location.search).get('q');
  if (qs) {                                              // from the wiki's search box: stock.html?q=<item + suffix>
    const ql = qs.toLowerCase();
    const keep = P.values('item').filter(v => v.toLowerCase().includes(ql));
    if (keep.length) P.only('item', keep);
  }

  // ------------------------------------------------------------------ POSTS PER DAY, one small chart per person (same scale)
  let postsW = 0;
  function drawPosts() {
    const el = document.getElementById('sk-posts');
    if (!el || !D.posts) return;
    const days = D.dep.days, n = days.length, PB = D.posts.byDay;
    const who = PEOPLE.filter(p => PB[p.i] && PB[p.i].some(x => x[0] + x[1] + x[2] > 0));
    if (!who.length) { el.innerHTML = '<p class="sk-na">No listing has ended yet.</p>'; return; }
    const per = Math.min(3, who.length), W = Math.max(300, Math.floor((el.clientWidth - 14 * (per - 1)) / per)), H = 150, L = 40, R = 8, T = 8, B = 22;
    postsW = el.clientWidth;
    const max = Math.max(1, ...who.flatMap(p => PB[p.i].map(x => x[0] + x[1] + x[2])));
    const raw = max / 3, mag = Math.pow(10, Math.floor(Math.log10(raw))), stp = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
    const top = Math.ceil(max / stp) * stp;
    const y = v => T + (H - T - B) * (1 - v / top), bw = (W - L - R) / n, w = Math.max(2, Math.min(16, bw * 0.7));
    const every = Math.max(1, Math.ceil(n / 6));
    let h = '';
    who.forEach(p => {
      const rows = PB[p.i], last7 = rows.slice(-7).reduce((a, x) => a + x[0] + x[1] + x[2], 0), sold7 = rows.slice(-7).reduce((a, x) => a + x[0], 0);
      const noExp = rows.some(x => x[0]) && !rows.some(x => x[1] + x[2]);
      let s = `<svg class="sk-viz" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Listings that ended per day, ${esc(p.name)}">`;
      for (let v = 0; v <= top + 1e-9; v += stp) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#e7e7e7' : '#c2c2c2'}"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${Math.round(v)}</text>`;
      rows.forEach((x, i) => {
        const cx = L + bw * i + bw / 2, tot = x[0] + x[1] + x[2];
        const segs = [[x[0], '#257de0'], [x[1] + x[2], '#b9bec6']].filter(q => q[0] > 0);
        let acc = 0;
        segs.forEach((q, j) => {
          const y0 = y(acc), y1 = y(acc + q[0]);
          acc += q[0];
          const gap = j ? 2 : 0, hg = Math.max(0.5, y0 - y1 - gap);
          if (j === segs.length - 1) {
            const r = Math.min(3, hg, w / 2), x0 = cx - w / 2, yb = y1 + hg;
            s += `<path d="M${x0} ${yb}V${y1 + r}Q${x0} ${y1} ${x0 + r} ${y1}H${x0 + w - r}Q${x0 + w} ${y1} ${x0 + w} ${y1 + r}V${yb}Z" fill="${q[1]}"/>`;
          } else s += `<rect x="${cx - w / 2}" y="${y1}" width="${w}" height="${hg}" fill="${q[1]}"/>`;
        });
        const dd = new Date(days[i] + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        s += `<rect x="${L + bw * i}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent" data-vt="${esc(`<b>${esc(p.name)}, ${dd}</b><br>${tot} listings ended: ${x[0]} sold, ${x[1]} expired${x[2] ? ', ' + x[2] + ' cancelled' : ''}`)}"/>`;
        if (i % every === 0 || i === n - 1) s += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${new Date(days[i] + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</text>`;
      });
      h += `<div class="sk-pm"><div class="t">${person(p)} <span class="sk-mut">${Math.round(last7 / 7)} a day in the last 7 days (${Math.round(sold7 / 7)} sold)` +
        (D.posts.upNow[p.i] ? ` · ${D.posts.upNow[p.i].toLocaleString()} listed when the TSM file was saved` : '') + '</span></div>' + s + '</svg>' +
        (noExp ? '<div class="sk-na">No expired listings of theirs in the ledger yet: only the sales are counted.</div>' : '') + '</div>';
    });
    el.innerHTML = h;
  }

  // ------------------------------------------------------------------ DEPOSITS
  let depDone = false, depChartW = 0;
  const DEP = D.dep;
  const depPeople = PEOPLE.filter(p => DEP.byDay[p.i] && DEP.byDay[p.i].some(x => x[1] > 0));
  const COLOR = { 'sk-c0': '#257de0', 'sk-c1': '#f47230', 'sk-c2': '#00b894', 'sk-c3': '#9aa0a8', 'sk-cn': '#9aa0a8' };
  const sumDays = (pi, from) => DEP.byDay[pi].slice(from).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
  function depChart() {
    const el = document.getElementById('sk-depchart');
    const W = Math.max(520, el.clientWidth), H = 270, L = 56, R = 128, T = 14, B = 30;
    depChartW = W;
    const n = DEP.days.length;
    const tot = DEP.days.map((d, i) => depPeople.reduce((a, p) => a + DEP.byDay[p.i][i][0], 0));
    const max = Math.max(1, ...tot);
    const raw = max / 1e4 / 4, mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const stepG = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
    const top = Math.ceil(max / 1e4 / stepG) * stepG * 1e4;
    const y = v => T + (H - T - B) * (1 - v / top), bw = (W - L - R) / n, w = Math.max(2, Math.min(28, bw * 0.72));
    let s = `<svg class="sk-viz" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Deposits lost per day">`;
    for (let v = 0; v <= top + 1; v += stepG * 1e4) s += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#e7e7e7' : '#c2c2c2'}"/><text x="${L - 6}" y="${y(v) + 3}" text-anchor="end">${g(v)}</text>`;
    const every = Math.max(1, Math.ceil(n / 12));
    DEP.days.forEach((d, i) => {
      const cx = L + bw * i + bw / 2;
      let acc = 0;
      const segs = depPeople.map(p => ({ p, v: DEP.byDay[p.i][i][0], n: DEP.byDay[p.i][i][1] })).filter(q => q.v > 0);
      segs.forEach((q, j) => {
        const y0 = y(acc), y1 = y(acc + q.v);
        acc += q.v;
        const gap = j ? 2 : 0, hgt = Math.max(0.5, y0 - y1 - gap), yt = y1;
        if (j === segs.length - 1) {                     // the top segment gets the rounded end
          const r = Math.min(4, hgt, w / 2), x0 = cx - w / 2, yb = yt + hgt;
          s += `<path d="M${x0} ${yb}V${yt + r}Q${x0} ${yt} ${x0 + r} ${yt}H${x0 + w - r}Q${x0 + w} ${yt} ${x0 + w} ${yt + r}V${yb}Z" fill="${COLOR[q.p.cls]}"/>`;
        } else s += `<rect x="${cx - w / 2}" y="${yt}" width="${w}" height="${hgt}" fill="${COLOR[q.p.cls]}"/>`;
      });
      const lines = depPeople.map(p => { const x = DEP.byDay[p.i][i]; return x[1] ? `${esc(p.name)}: <b>${g(x[0])}</b>, ${x[1]} failed listing${x[1] === 1 ? '' : 's'}` : ''; }).filter(Boolean);
      const dd = new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      s += `<rect x="${L + bw * i}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent" data-vt="${esc(`<b>${dd}</b>: ${g(tot[i])} deposits lost<br>${lines.join('<br>') || 'no failed listing'}`)}"/>`;
      if (i % every === 0 || i === n - 1) s += `<text x="${cx}" y="${H - 10}" text-anchor="middle">${new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</text>`;
    });
    let acc = 0, lastY = 1e9;                              // direct labels beside the last day's segments
    depPeople.forEach(p => {
      const v = DEP.byDay[p.i][n - 1][0];
      if (!v) return;
      const ym = y(acc + v / 2);
      acc += v;
      if (y(acc - v) - y(acc) < 11 || Math.abs(lastY - ym) < 12) return;
      lastY = ym;
      s += `<text x="${W - R + 8}" y="${ym + 3}" style="fill:#191919">${esc(p.name)}</text>`;
    });
    el.innerHTML = s + '</svg>';
  }
  function drawDeposits() {
    const n = DEP.days.length;
    const all = depPeople.map(p => ({ p, a: sumDays(p.i, 0), w: sumDays(p.i, Math.max(0, n - 7)), d: sumDays(p.i, n - 1) }));
    const T = all.reduce((a, x) => ({ a: a.a + x.a[0], la: a.la + x.a[1], w: a.w + x.w[0], lw: a.lw + x.w[1], d: a.d + x.d[0] }), { a: 0, la: 0, w: 0, lw: 0, d: 0 });
    const soldR = ROWS.filter(r => r.st === 'Sold'), heldR = ROWS.filter(r => r.held);
    const depSold = soldR.reduce((a, r) => a + r.dep, 0), depHeld = heldR.reduce((a, r) => a + r.dep, 0);
    const profit = soldR.reduce((a, r) => a + r.ap, 0);
    const tile = (k, v, d, cls) => `<div class="tile"><div class="k">${k}</div><div class="v ${cls || ''}">${v}</div><div class="d">${d}</div></div>`;
    document.getElementById('sk-deptiles').innerHTML =
      tile('Deposits lost', g(T.a), `${T.la.toLocaleString()} failed listings since ${dayOnly(Date.parse(DEP.days[0] + 'T12:00:00') / 1000)}`, 'down') +
      tile('Last 7 days', g(T.w), `${T.lw.toLocaleString()} failed listings, ${g(T.w / 7)} a day`) +
      tile('Today so far', g(T.d), 'deposits lost') +
      tile('On pieces we sold', g(depSold), `${g(soldR.length ? depSold / soldR.length : 0)} a sold piece; their profit after deposits ${g(profit)}`) +
      tile('On pieces still held', g(depHeld), `${heldR.filter(r => r.dep > 0).length.toLocaleString()} held pieces have lost a deposit`);
    document.getElementById('sk-deplegend').innerHTML = depPeople.map(p => `<span><i style="background:${COLOR[p.cls]}"></i>${esc(p.name)}</span>`).join('');
    document.getElementById('sk-deppeople').innerHTML = '<table class="t"><thead><tr><th>Who listed it</th><th class="r">Failed listings</th><th class="r">Deposits lost</th><th class="r">Last 7 days</th><th class="r">Today</th></tr></thead><tbody>' +
      all.map(x => `<tr><td>${person(x.p)}</td><td class="r">${x.a[1].toLocaleString()}</td><td class="r">${g(x.a[0])}</td><td class="r">${g(x.w[0])}</td><td class="r">${g(x.d[0])}</td></tr>`).join('') +
      PEOPLE.filter(p => (p.kind === 'owner' || p.kind === 'gm') && !depPeople.includes(p)).map(p => `<tr><td>${person(p)}</td><td colspan="4" style="color:var(--text2)">no failed listings in the TSM file they shared${p.saved ? ' (saved ' + ago(p.saved) + ')' : ''}</td></tr>`).join('') + '</tbody></table>';
    depChart();
    const ITEMS = DEP.items.map((a, idx) => ({ idx, K: KEYS[a[0]], ki: a[0], exp: a[1], can: a[2], dep: a[3], unk: a[4], pieces: a[5], sold: a[6], held: a[7], profit: a[8], who: a[9].map(i => PEOPLE[i].name) }));
    const ICOLS = [
      { k: 'item', label: 'Item', w: 280, cls: 'it', type: 'text', val: r => r.K.full, cell: r => keyCell(r.K, r.ki) },
      { k: 'suffix', label: 'Suffix', w: 120, type: 'text', val: r => r.K.suffix || '(none)' },
      { k: 'lvl', label: 'Level', w: 62, type: 'num', val: r => r.K.lvl },
      { k: 'slot', label: 'Slot', w: 100, type: 'text', val: r => r.K.slot || '(unknown)' },
      { k: 'dep', label: 'Deposits lost (g)', w: 112, type: 'num', val: r => gl(r.dep), cell: r => g(r.dep), list: r => g(r.dep) },
      { k: 'exp', label: 'Expired', w: 72, type: 'num', val: r => r.exp },
      { k: 'can', label: 'Cancelled', w: 78, type: 'num', val: r => r.can },
      { k: 'each', label: 'Per listing (g)', w: 96, type: 'num', val: r => r.exp + r.can ? gl(r.dep / (r.exp + r.can)) : null, cell: r => r.exp + r.can ? g(r.dep / (r.exp + r.can)) : '', list: r => r.exp + r.can ? g(r.dep / (r.exp + r.can)) : '(Blanks)' },
      { k: 'pieces', label: 'Pieces bought', w: 96, type: 'num', val: r => r.pieces },
      { k: 'sold', label: 'Sold', w: 60, type: 'num', val: r => r.sold },
      { k: 'held', label: 'Held now', w: 74, type: 'num', val: r => r.held },
      { k: 'profit', label: 'Profit on sold (g)', w: 116, type: 'num', val: r => gl(r.profit), cell: r => r.sold ? signed(r.profit) : '', list: r => r.sold ? g(r.profit) : '(Blanks)', tip: 'What the sold pieces made after the cut, cost and their deposits' },
      { k: 'who', label: 'Who listed it', w: 190, type: 'text', val: r => r.who.join(', ') },
      { k: 'open', label: '', w: 96, type: 'text', val: () => '', cell: r => `<a href="#" class="sk-open" data-full="${esc(r.K.full)}">pieces ›</a>` },
    ];
    const IQ = [{ id: 'g1', label: 'Lost 1g or more', col: 'dep', min: 1 }, { id: 'ns', label: 'Never sold', col: 'sold', max: 0 }, { id: 'hn', label: 'Still held', col: 'held', min: 1 }];
    let IS;
    const iqOn = q => { const f = IS.F[q.col]; return !!f && !(f.excl && f.excl.size) && (q.min == null ? f.min == null : f.min === q.min) && (q.max == null ? f.max == null : f.max === q.max); };
    IS = Sheet({
      wrap: document.getElementById('sk-depgrid'), rows: ITEMS, cols: ICOLS, sort: { k: 'dep', dir: -1 }, empty: 'No item matches these filters.',
      onDraw: S => {
        const bar = document.getElementById('sk-depbar');
        bar.innerHTML = '<span class="lbl">Show:</span>' + IQ.map(q => `<button class="sk-qf${iqOn(q) ? ' on' : ''}" data-q="${q.id}">${q.label}</button>`).join('') +
          `<span class="count">Showing <b>${S.shown.length.toLocaleString()}</b> of ${S.rows.length.toLocaleString()} items + suffixes, ${g(S.shown.reduce((a, r) => a + r.dep, 0))} in deposits</span>` +
          (Object.keys(S.F).some(S.active) ? '<button class="sk-link" id="sk-dclear">Clear all filters</button>' : '');
        bar.querySelectorAll('.sk-qf').forEach(b => { b.onclick = () => { const q = IQ.find(x => x.id === b.dataset.q); if (iqOn(q)) delete IS.F[q.col]; else IS.F[q.col] = { min: q.min ?? null, max: q.max ?? null }; IS.draw(); }; });
        const c = document.getElementById('sk-dclear');
        if (c) c.onclick = () => { Object.keys(IS.F).forEach(k => delete IS.F[k]); IS.draw(); };
      },
    });
    document.getElementById('sk-depgrid').addEventListener('click', ev => {
      const a = ev.target.closest('.sk-open');
      if (!a) return;
      ev.preventDefault();
      Object.keys(P.F).forEach(k => delete P.F[k]);
      P.only('item', [a.dataset.full]);
      show('pieces');
      P.draw();
    });
    IS.draw();
  }

  // ------------------------------------------------------------------ tabs
  const tabs = document.querySelectorAll('.sk-tabs button');
  const TABS = [...tabs].map(b => b.dataset.tab).filter(t => t !== 'pieces');
  function show(name) {
    tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    document.querySelectorAll('.sk-panel').forEach(p => { p.hidden = p.id !== 'sk-p-' + name; });
    history.replaceState(null, '', (location.search || '') + (name === 'pieces' ? '' : '#' + name));
    if (name === 'pieces') { P.refresh(); drawBox(P.sel); if (!postsW) drawPosts(); }
    if (name === 'deposits' && !depDone) { depDone = true; drawDeposits(); }
  }
  tabs.forEach(b => { b.onclick = () => show(b.dataset.tab); });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); show(TABS.includes(h) ? h : 'pieces'); });
  addEventListener('resize', () => {
    if (!document.getElementById('sk-p-pieces').hidden) {
      P.refresh(); drawBox(P.sel);
      if (Math.abs(document.getElementById('sk-posts').clientWidth - postsW) > 20) drawPosts();
    }
    if (depDone && !document.getElementById('sk-p-deposits').hidden && Math.abs(document.getElementById('sk-depchart').clientWidth - depChartW) > 20) depChart();
  });
  const start = (location.hash || '').slice(1);
  show(TABS.includes(start) ? start : 'pieces');
  P.draw();
  if (qs) document.getElementById('sk-work').scrollIntoView({ block: 'start' });
})();
