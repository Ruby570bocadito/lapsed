/* Lapsed — page behaviour: every number from data/snapshot.json, the ASCII before/after, the table of the 34,
   the live check (RDAP from the visitor's browser), the wordmark drawn with the domains. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const shortDate = (iso) => { if (!iso) return 'unknown'; const [y, m, d] = iso.split('-'); return `${+d} ${MONTHS[+m - 1]} ${y}`; };
  const longDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const KIND = {
    gambling: { cls: 'k-gambling', name: 'Gambling' }, spam: { cls: 'k-spam', name: 'Spam, piracy or redirects' },
    copy: { cls: 'k-copy', name: 'Copy of the old site' }, parked: { cls: 'k-quiet', name: 'For sale, parked or no website' },
    'no site': { cls: 'k-quiet', name: 'For sale, parked or no website' }, original: { cls: 'k-original', name: 'The original group again' },
  };
  const what = (c) => c.label || (c.now.labels[0] ? c.now.labels[0] + ' (not checked)' : 'Not checked yet');
  const form = $('#check'), out = $('#check-result'), input = $('#check-input');
  let snapshot = null;

  // ---------- numbers, the hand-check bar, the table ----------
  function anchorText(a) {
    const t = String(a || '').replace(/&quot;|&gt;|&lt;|&amp;|&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || t.length < 4) return 'a link on the page';
    if (/^https?:\/\//.test(t)) { try { return new URL(t.split(' ')[0]).hostname.replace(/^www\./, ''); } catch { return 'a link to the site'; } }
    return t.length > 90 ? t.slice(0, 88) + '…' : t;
  }
  function fill(s) {
    const t = s.totals, share = s.lapsed_share;
    const h = s.hand_check || { checked: 0, of: s.cases.length, by_kind: {} }, k = h.by_kind || {};
    const again = t.registered_again ?? t.reregistered_by_someone_else;
    const oneIn = share.k ? Math.round(share.n / share.k) : 0;
    const mail = s.cases.filter((c) => c.receives_mail && c.kind !== 'original').length;
    const values = {
      aid_pages_read: fmt(t.aid_pages_read), candidate_domains: fmt(t.candidate_domains), checkable: fmt(share.n),
      lapsed_k: fmt(share.k), pct: `${share.pct} %`, ci: `${share.ci95_pct[0]}–${share.ci95_pct[1]}`,
      reregistered: fmt(again), free: fmt(t.free_to_register), renewal: fmt(t.renewal_due_60_days), unknown: fmt(t.no_rdap_or_error),
      hc_gambling: fmt(k.gambling || 0), mail: fmt(mail), measured_on: longDate(s.measured_on), one_in: `1 in ${oneIn}`,
      key_lapsed: `outside sites linked from usaid.gov have lapsed: ${fmt(share.k)} of the ${fmt(share.n)} that could be checked`,
    };
    $$('[data-num]').forEach((el) => { const v = values[el.dataset.num]; if (v != null) el.textContent = v; });

    // the bar and its legend
    const parts = [['gambling', k.gambling || 0], ['spam', k.spam || 0], ['copy', k.copy || 0],
      ['parked', (k.parked || 0) + (k['no site'] || 0)], ['original', k.original || 0]];
    const total = parts.reduce((a, [, n]) => a + n, 0) || 1, bar = $('#bar'), legend = $('#legend');
    if (bar) {
      bar.innerHTML = '';
      parts.forEach(([kind, n]) => { const sp = document.createElement('span'); sp.className = KIND[kind].cls; sp.style.width = `${(100 * n) / total}%`; bar.append(sp); });
      bar.setAttribute('aria-label', parts.map(([kind, n]) => `${n} ${KIND[kind].name.toLowerCase()}`).join(', '));
    }
    if (legend) legend.innerHTML = parts.map(([kind, n]) => `<li><i class="${KIND[kind].cls}"></i>${esc(KIND[kind].name)} ${n}</li>`).join('');

    // the table of every domain registered again
    const rows = $('#case-rows');
    if (rows) {
      rows.innerHTML = '';
      for (const c of s.cases) {
        const kd = KIND[c.kind] || { cls: 'k-quiet', name: 'Not checked' };
        const tr = document.createElement('tr');
        tr.dataset.kind = c.kind === 'parked' || c.kind === 'no site' ? 'quiet' : (c.kind || 'quiet');
        tr.innerHTML = `<td><a></a></td><td></td><td class="when"></td><td><span class="tag"><i class="${kd.cls}"></i><span></span></span><small></small></td>`;
        const a = $('a', tr); a.textContent = c.domain; a.href = c.aid_page_archived; a.title = c.verified || 'The archived usaid.gov page that linked it';
        tr.children[1].textContent = anchorText(c.anchor);
        tr.children[2].textContent = shortDate(c.reregistered_on);
        $('.tag span', tr).textContent = what(c);
        $('small', tr).textContent = c.receives_mail ? 'accepts email' : '';
        const ev = document.createElement('span'); ev.className = 'evidence';
        ev.innerHTML = `<a href="https://rdap.org/domain/${encodeURIComponent(c.domain)}" title="The registry's record, live">registry ↗</a> · <a href="${esc(c.before_archived)}" title="The site when usaid.gov linked it">archive ↗</a>`;
        tr.children[0].append(ev);
        rows.append(tr);
      }
      const counts = { all: s.cases.length, gambling: k.gambling || 0, spam: k.spam || 0, copy: k.copy || 0,
        quiet: (k.parked || 0) + (k['no site'] || 0), original: k.original || 0 };
      $$('#filters button').forEach((b) => {
        const n = counts[b.dataset.kind];
        if (b.dataset.kind !== 'all' && n != null) b.textContent = `${b.textContent.replace(/\s\d+$/, '')} ${n}`;
      });
    }

    // before anyone types, what the measurement found for the example domain (no network request)
    const ex = s.cases.find((c) => c.domain === input?.placeholder);
    if (ex && out && !out.innerHTML && !new URLSearchParams(location.search).get('check')) {
      const rec = [['domain', ex.domain], ['registration', ex.reregistered_on], ['registrar', ex.registrar || '—'],
        ['linked since', `${ex.linked_since}, usaid.gov`], ['source', `the measurement of ${longDate(s.measured_on)}`]];
      out.innerHTML = `<span class="soft">Example from the measurement; press Check to ask the registry live.</span>`
        + `<code class="record" role="note">${rec.map(([k2, v]) => `<b>${k2.padEnd(13)}</b>${esc(v)}`).join('\n')}</code>`
        + ` ${found(ex, 'measured')} ${next(ex.abuse_email)}`;
    }
    const agree = $('#agree-note');
    if (agree && s.second_review) agree.textContent = s.second_review.text;

  }
  fetch('data/snapshot.json').then((r) => r.json()).then((s) => { snapshot = s; fill(s); }).catch(() => {});

  // CSV
  function csv(rows) {
    return rows.map((r) => r.map((v) => { const x = String(v ?? ''); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; }).join(',')).join('\r\n');
  }
  function save(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  $('#cases-csv')?.addEventListener('click', () => {
    if (!snapshot) return;
    const rows = [['domain', 'linked_by_usaid_gov_since', 'registered_again_on', 'registrar', 'kind', 'label', 'accepts_email', 'usaid_page_archived', 'site_archived_at_link', 'note']]
      .concat(snapshot.cases.map((c) => [c.domain, c.linked_since, c.reregistered_on, c.registrar, c.kind, c.label, c.receives_mail ? 'yes' : 'no', c.aid_page_archived, c.before_archived, c.verified]));
    save(`lapsed-34-domains-${snapshot.measured_on}.csv`, csv(rows), 'text/csv');
  });

  // filters
  $$('#filters button').forEach((b) => b.addEventListener('click', () => {
    $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('#case-rows tr').forEach((tr) => { tr.hidden = b.dataset.kind !== 'all' && tr.dataset.kind !== b.dataset.kind; });
  }));

  // ---------- the case at the top: real screenshots, and a terminal readout that types itself ----------
  const T = window.LapsedText;
  const winTitle = $('#win-title'), serves = $('#serves'), readout = $('#readout');
  const STATE = [
    { title: 'usaid.gov · HIV page · archived 19 April 2024', serves: 'served in 2024        an HIV quality tool' },
    { title: 'advancingpartners.org · 12 December 2026', serves: 'serves today          lottery · OLXTOTO' },
  ];
  let showing = 0;
  function show(to) {
    showing = to;
    $$('.toggle [data-to]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.to === to)));
    $$('#stage img').forEach((im) => im.classList.toggle('on', +im.dataset.pic === to));
    if (T) { T.scramble(winTitle, STATE[to].title, 420); T.scramble(serves, STATE[to].serves, 560); }
  }
  $$('.toggle [data-to]').forEach((b) => b.addEventListener('click', () => show(+b.dataset.to)));
  if (readout && T && !T.reduce) {
    const lines = $$('.ln', readout), texts = lines.map((l) => l.innerHTML);
    readout.classList.add('typing');
    lines.forEach((l, i) => { if (i) l.textContent = ''; });
    serves.textContent = ''; $$('#stage img').forEach((im) => im.classList.toggle('on', +im.dataset.pic === 0));
    winTitle.textContent = STATE[0].title;
    const io = new IntersectionObserver(async (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const cmd = lines[0]; cmd.textContent = ''; cmd.classList.add('on');
      await T.type(cmd, '$ lapsed check advancingpartners.org', 32);
      await T.sleep(250);
      lines[1].innerHTML = texts[1]; lines[1].classList.add('on'); await T.sleep(450);
      lines[2].innerHTML = texts[2]; lines[2].classList.add('on'); await T.sleep(700);
      lines[3].classList.add('on'); serves.textContent = STATE[0].serves; await T.sleep(900);
      show(1);
      setTimeout(() => readout.classList.remove('typing'), 600);
    }, { threshold: 0.5 });
    io.observe(readout);
    setTimeout(() => { // never leave the readout unfinished
      if (!readout.classList.contains('typing')) return;
      lines.forEach((l, i) => { l.innerHTML = texts[i]; l.classList.add('on'); }); serves.textContent = STATE[1].serves; show(1);
      readout.classList.remove('typing');
    }, 9000);
  }

  // ---------- text animations: the key numbers roll, the pipeline lights stage by stage, the banner types in ----------
  if (T && !T.reduce && 'IntersectionObserver' in window) {
    const once = (el, fn, threshold = 0.4) => {
      if (!el) return;
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold });
      io.observe(el);
    };
    once($('.keys'), () => $$('.keys b').forEach((b, i) => setTimeout(() => T.roll(b), i * 90)));
    const pipe = $('.pipe');
    once(pipe, async () => {
      const pls = $$('.pl', pipe); pipe.classList.add('scan');
      for (const pl of pls) { pl.classList.add('on'); await T.sleep(140); }
      pipe.classList.remove('scan');
    });
    const banner = $('.banner');
    if (banner) once(banner, () => T.reveal($$('.bl', banner), 90), 0.3);
  } else {
    $$('.banner .bl').forEach((l) => l.classList.add('on'));
  }

  // ---------- entrances ----------
  const risers = $$('.section-head, .timeline li, .steps li, .keys > div, .three li, .faq details, .before li, .would li, .funnel, .split');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    risers.forEach((el, i) => { el.classList.add('rise'); el.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(el); });
    setTimeout(() => risers.forEach((el) => el.classList.add('in')), 4000); // never leave anything faded
  }

  // ---------- the live check ----------
  const TWO_LEVEL = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'org.au', 'co.ke', 'or.ke', 'ac.ke', 'go.ke',
    'com.ng', 'org.ng', 'gov.ng', 'co.za', 'org.za', 'com.br', 'org.br', 'gov.br', 'co.in', 'org.in', 'com.pk', 'org.pk',
    'co.tz', 'or.tz', 'co.ug', 'or.ug', 'com.gh', 'org.gh', 'com.ph', 'org.ph', 'co.id', 'or.id', 'go.id', 'com.bd', 'org.bd']);
  // the registrable domain, with the ICANN section of the Public Suffix List (data/psl.json, the same section the
  // measurement uses), loaded once on the first check; a short built-in list if it cannot be loaded
  let PSL = null;
  async function loadPsl() {
    if (PSL !== null) return PSL;
    try {
      const j = await (await fetch('data/psl.json')).json();
      PSL = { rules: new Set(j.rules), wild: new Set(j.wildcards), excp: new Set(j.exceptions) };
    } catch { PSL = false; }
    return PSL;
  }
  function registrable(text) {
    let host = text.trim().toLowerCase();
    try { host = new URL(host.includes('://') ? host : 'http://' + host).hostname; } catch { return null; }
    host = host.replace(/\.$/, '');
    const p = host.split('.');
    if (p.length < 2 || !/^[a-z0-9.-]+$/.test(host)) return null;
    if (PSL) {
      let best = 1; // the default rule: the last label is a public suffix
      for (let i = 0; i < p.length; i++) {
        const cand = p.slice(i).join('.');
        if (PSL.excp.has(cand)) { best = p.length - i - 1; break; }
        if (PSL.rules.has(cand) || (i + 1 < p.length && PSL.wild.has(p.slice(i + 1).join('.')))) { best = Math.max(best, p.length - i); break; }
      }
      return p.length > best ? p.slice(p.length - best - 1).join('.') : null;
    }
    const last2 = p.slice(-2).join('.');
    return TWO_LEVEL.has(last2) && p.length >= 3 ? p.slice(-3).join('.') : last2;
  }
  function abuseEmail(j) {
    let mail = '';
    const walk = (ents = []) => ents.forEach((e) => {
      if (!mail && (e.roles || []).includes('abuse')) {
        const v = (e.vcardArray?.[1] || []).find((x) => x[0] === 'email');
        if (v) mail = String(v[3] || '');
      }
      walk(e.entities);
    });
    walk(j.entities);
    return /^[^\s@<>"]+@[^\s@<>"]+$/.test(mail) ? mail : '';
  }
  function registrar(j) {
    const r = (j.entities || []).find((e) => (e.roles || []).includes('registrar'));
    const fn = (r?.vcardArray?.[1] || []).find((x) => x[0] === 'fn');
    return fn ? String(fn[3]) : '';
  }
  function found(c, how) {
    return `<strong>Lapsed ${how} this one:</strong> linked by usaid.gov since ${shortDate(c.linked_since)}, registered again on ${shortDate(c.reregistered_on)}, now: ${esc(what(c).toLowerCase())}.`;
  }
  function next(abuse) {
    return `If it was yours, warn partners and anyone who prints the address${abuse ? `, and report it to the registrar at <a href="mailto:${esc(abuse)}">${esc(abuse)}</a>` : ''}.`;
  }
  // one domain: ask the registry (RDAP through rdap.org), with DNS as the fallback; never call a domain free unless
  // the registry and DNS both say so
  async function dnsState(d) {
    try {
      const q = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(d)}&type=NS`, { headers: { accept: 'application/dns-json' } });
      const j = await q.json(); return j.Status === 3 ? 'nxdomain' : j.Status === 0 ? 'ok' : '';
    } catch { return ''; }
  }
  async function lookup(d) {
    try {
      const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(d)}`, { headers: { accept: 'application/rdap+json' } });
      if (r.status === 404) { const dns = await dnsState(d); return { d, state: dns === 'nxdomain' ? 'free' : 'nordap', dns }; }
      if (!r.ok) throw new Error('rdap ' + r.status);
      const j = await r.json();
      const evs = Object.fromEntries((j.events || []).map((e) => [e.eventAction, (e.eventDate || '').slice(0, 10)]));
      return { d, state: 'registered', reg: evs.registration, exp: evs.expiration, registrar: registrar(j), status: (j.status || []).join(', '), abuse: abuseEmail(j) };
    } catch { const dns = await dnsState(d); return { d, state: 'unknown', dns }; }
  }
  // plain words for one result, given the document's date (the end of its month) if there is one
  function verdict(res, docEnd, known) {
    const days = res.exp ? (new Date(res.exp) - Date.now()) / 864e5 : Infinity;
    // a domain Lapsed measured: the reference date is the day usaid.gov first linked it
    if (known && !docEnd && res.state === 'registered' && res.reg && res.reg > known.linked_since)
      return { cls: 'v-bad', text: `Registered again on ${shortDate(res.reg)}, after usaid.gov linked it` };
    if (res.state === 'free') return { cls: 'v-free', text: 'Not registered: anyone can take it' };
    if (res.state === 'nordap') return { cls: 'v-unk', text: res.dns === 'ok' ? 'Registered, but its registry gives no dates' : 'Could not be checked' };
    if (res.state === 'unknown') return { cls: 'v-unk', text: res.dns === 'nxdomain' ? 'Probably not registered (no DNS record)' : 'Registry not answering right now' };
    if (docEnd && res.reg && new Date(res.reg) > docEnd) return { cls: 'v-bad', text: `Registered again after your document, on ${shortDate(res.reg)}` };
    if (days < 60) return { cls: 'v-due', text: `Renewal due on ${shortDate(res.exp)}` };
    if (docEnd) return { cls: 'v-ok', text: 'Same registration since before your document' };
    return { cls: 'v-ok', text: `Registered on ${shortDate(res.reg)}` };
  }
  function ics(d, exp) {
    const day = new Date(new Date(exp).getTime() - 30 * 864e5), ymd = (x) => x.toISOString().slice(0, 10).replace(/-/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lapsed//Renewal reminder//EN', 'BEGIN:VEVENT',
      `UID:${d}-${exp}@lapsed`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${ymd(day)}`, `SUMMARY:Renew ${d} (expires ${exp})`,
      `DESCRIPTION:${d} expires on ${exp}. Renew it for several years at its registrar\\, or hand it to a partner who will keep it.`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function domainsIn(text) {
    const found = new Set();
    for (const m of text.matchAll(/https?:\/\/[^\s"'<>()]+|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?:\/[^\s"'<>()]*)?/gi)) {
      const d = registrable(m[0].replace(/[.,;:]+$/, '')); if (d && !/^(usaid\.gov|web\.archive\.org)$/.test(d)) found.add(d);
    }
    return [...found];
  }
  function share(list, month) {
    const u = new URL(location.href); u.search = ''; u.hash = 'check';
    u.searchParams.set('check', list.join(',')); if (month) u.searchParams.set('date', month);
    return u.toString();
  }
  let lastResults = [];
  async function runCheck() {
    await loadPsl();
    const list = domainsIn(input.value), month = $('#check-date')?.value || '';
    const docEnd = month ? new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0, 23, 59)) : null;
    if (!list.length) { out.textContent = 'No link or web address found in that text.'; return; }
    const todo = list.slice(0, 40);
    if (todo.length === 1) return checkOne(todo[0], docEnd, month);
    const results = [];
    for (let i = 0; i < todo.length; i++) {
      const spin = T ? T.spinner(out, `checking ${i + 1} of ${todo.length}: ${todo[i]}`) : null;
      results.push(await lookup(todo[i])); spin?.stop();
      if (i < todo.length - 1) await new Promise((r) => setTimeout(r, 250));
    }
    lastResults = results.map((r) => ({ ...r, v: verdict(r, docEnd, snapshot?.cases.find((c) => c.domain === r.d)) }));
    const order = { 'v-bad': 0, 'v-free': 1, 'v-due': 2, 'v-unk': 3, 'v-ok': 4 };
    lastResults.sort((a, b) => order[a.v.cls] - order[b.v.cls]);
    const bad = lastResults.filter((r) => ['v-bad', 'v-free', 'v-due'].includes(r.v.cls)).length;
    out.innerHTML = `<strong>${todo.length} addresses checked${list.length > 40 ? ` (the first 40 of ${list.length})` : ''}; ${bad} need attention.</strong>`
      + `<table class="results"><thead><tr><th scope="col">Address</th><th scope="col">What it means</th><th scope="col">Expires</th></tr></thead><tbody>`
      + lastResults.map((r) => {
        const known = snapshot?.cases.find((c) => c.domain === r.d);
        return `<tr><td>${esc(r.d)}${known ? `<small>Lapsed: now ${esc(what(known).toLowerCase())}</small>` : ''}</td><td><span class="verdict ${r.v.cls}"><i></i>${esc(r.v.text)}</span></td><td>${r.exp ? esc(shortDate(r.exp)) : '—'}</td></tr>`;
      }).join('') + '</tbody></table>'
      + `<div class="result-tools"><button type="button" class="linkish" id="res-csv">Download these results (CSV)</button><a href="${esc(share(todo, month))}">Link to this check</a></div>`;
    $('#res-csv')?.addEventListener('click', () => save('lapsed-check.csv', csv([['address', 'state', 'what_it_means', 'registered', 'expires', 'registrar']]
      .concat(lastResults.map((r) => [r.d, r.state, r.v.text, r.reg || '', r.exp || '', r.registrar || '']))), 'text/csv'));
  }
  async function checkOne(d, docEnd, month) {
    const spin = T ? T.spinner(out, `asking the registry about ${d}`) : null;
    if (!T) out.textContent = `Asking the registry about ${d}…`;
    const res = await lookup(d); spin?.stop();
    const known = snapshot?.cases.find((c) => c.domain === d), v = verdict(res, docEnd, known);
    let msg = `<span class="verdict ${v.cls}"><i></i><strong>${esc(d)}: ${esc(v.text)}.</strong></span> `;
    if (res.state === 'free') msg += 'If it was yours, register it again before someone else does; otherwise, tell whoever published the link.';
    else if (res.state === 'nordap') msg += `This browser cannot see its registration date. Full record: <a href="https://lookup.icann.org/en/lookup?name=${encodeURIComponent(d)}">ICANN Lookup</a>.`;
    else if (res.state === 'unknown') msg += (known ? `${found(known, `measured on ${longDate(snapshot.measured_on)}`)} ${next(known.abuse_email)} ` : '') + `Full record: <a href="https://lookup.icann.org/en/lookup?name=${encodeURIComponent(d)}">ICANN Lookup</a>.`;
    else {
      msg += res.exp ? `Paid up until ${longDate(res.exp)}. ` : '';
      if (known) msg += `${found(known, 'found')} ${next(res.abuse || known.abuse_email)}`;
      else if (!docEnd) msg += 'Add the date of the document you found the link in, and Lapsed will tell you whether the name was registered again since.';
      const rec = [['domain', d], ['registration', res.reg || '—'], ['expiration', res.exp || '—'], ['registrar', res.registrar || '—'],
        ['status', res.status || '—'], ['source', 'RDAP, via rdap.org, asked by this browser just now']];
      msg += `<code class="record" role="note">${rec.map(([k2, val]) => `<b>${k2.padEnd(13)}</b>${esc(val)}`).join('\n')}</code>`;
    }
    msg += `<div class="result-tools">${res.exp && res.state === 'registered' && !known ? '<button type="button" class="linkish" id="res-ics">Add a renewal reminder to my calendar</button>' : ''}<a href="${esc(share([d], month))}">Link to this check</a></div>`;
    out.innerHTML = msg;
    $('#res-ics')?.addEventListener('click', () => save(`renew-${d}.ics`, ics(d, res.exp), 'text/calendar'));
  }
  if (form) form.addEventListener('submit', (ev) => { ev.preventDefault(); runCheck(); });
  // an example document: three links from the measurement's world, with the report's date
  $('#try-doc')?.addEventListener('click', () => {
    input.value = 'From a 2023 program report: the quality tool at advancingpartners.org, STI scheduling with trueeswatini.com, and guidance from who.int.';
    const dt = $('#check-date'); if (dt) dt.value = '2023-06';
    runCheck();
  });
  // a shared link fills the form and runs the check once
  const params = new URLSearchParams(location.search);
  if (form && params.get('check')) {
    input.value = params.get('check').split(',').join('\n');
    if (params.get('date') && $('#check-date')) $('#check-date').value = params.get('date');
    if (out) out.textContent = '';
    setTimeout(() => { $('#check')?.scrollIntoView({ block: 'center' }); runCheck(); }, 300);
  }
})();
