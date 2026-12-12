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
    if (ex && out && !out.innerHTML) {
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
  function registrable(text) {
    let host = text.trim().toLowerCase();
    try { host = new URL(host.includes('://') ? host : 'http://' + host).hostname; } catch { return null; }
    host = host.replace(/\.$/, '');
    const p = host.split('.');
    if (p.length < 2 || !/^[a-z0-9.-]+$/.test(host)) return null;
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
  if (form) form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = registrable(input.value);
    if (!d) { out.textContent = 'That does not look like a link or a web address.'; return; }
    const spin = T ? T.spinner(out, `asking the registry about ${d}`) : null;
    if (!T) out.textContent = `Asking the registry about ${d}…`;
    const known = snapshot?.cases.find((c) => c.domain === d);
    try {
      const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(d)}`, { headers: { accept: 'application/rdap+json' } });
      spin?.stop();
      if (r.status === 404) {
        // rdap.org also answers 404 when a domain's registry has no RDAP service: ask DNS before saying it is free
        let dns = '';
        try {
          const q = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(d)}&type=NS`, { headers: { accept: 'application/dns-json' } });
          const jd = await q.json(); dns = jd.Status === 3 ? 'nxdomain' : jd.Status === 0 ? 'ok' : '';
        } catch { /* no DNS answer */ }
        if (dns === 'nxdomain') {
          out.innerHTML = `<strong>${d} is not registered</strong> (no registry record and no DNS record). Anyone can take it. If it was yours, register it again before someone else does; otherwise, tell whoever published the link.`;
        } else {
          out.innerHTML = `<strong>${d}</strong> ${dns === 'ok' ? 'is registered to someone (DNS has records), but its' : 'could not be checked: its'} registry does not answer RDAP, so this browser cannot see the registration date. Full record: <a href="https://lookup.icann.org/en/lookup?name=${encodeURIComponent(d)}">ICANN Lookup</a>.`;
        }
        return;
      }
      if (!r.ok) throw new Error('rdap ' + r.status);
      const j = await r.json();
      const evs = Object.fromEntries((j.events || []).map((e) => [e.eventAction, (e.eventDate || '').slice(0, 10)]));
      const reg = evs.registration, exp = evs.expiration;
      let msg = `<strong>${d}</strong> was registered on ${reg ? longDate(reg) : 'an unknown date'}`;
      msg += exp ? ` and is paid up until ${longDate(exp)}.` : '.';
      const soon = exp && (new Date(exp) - Date.now()) / 864e5 < 60;
      if (known) msg += ` ${found(known, 'found')} ${next(abuseEmail(j) || known.abuse_email)}`;
      else if (soon) msg += ' It expires within 60 days. If it is yours, renew it for several years.';
      else msg += ' If that date is later than the document you found the link in, the name was registered again since then, perhaps by someone else.';
      const rec = [['domain', d], ['registration', reg || '—'], ['expiration', exp || '—'], ['registrar', registrar(j) || '—'],
        ['status', (j.status || []).join(', ') || '—'], ['source', 'RDAP, via rdap.org, asked by this browser just now']];
      msg += `<code class="record" role="note">${rec.map(([k2, v]) => `<b>${k2.padEnd(13)}</b>${esc(v)}`).join("\n")}</code>`;
      out.innerHTML = msg;
    } catch {
      spin?.stop();
      // Some registries throttle RDAP (the .org registry does). Fall back to DNS, and to Lapsed's own measurement,
      // and say where each fact comes from.
      let dns = '';
      try {
        const q = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(d)}&type=NS`, { headers: { accept: 'application/dns-json' } });
        const j = await q.json();
        dns = j.Status === 3 ? 'nxdomain' : j.Status === 0 ? 'ok' : '';
      } catch { /* no DNS answer either */ }
      let msg = 'The registry is not answering this browser right now. ';
      if (dns === 'nxdomain') msg += `<strong>DNS has no record of ${d}:</strong> it is probably not registered, and anyone could take it. `;
      else if (dns === 'ok') msg += `DNS says <strong>${d}</strong> is registered to someone. `;
      if (known) msg += `${found(known, `measured on ${longDate(snapshot.measured_on)}`)} ${next(known.abuse_email)} `;
      msg += `Full record: <a href="https://lookup.icann.org/en/lookup?name=${encodeURIComponent(d)}">ICANN Lookup</a>.`;
      out.innerHTML = msg;
    }
  });
})();
