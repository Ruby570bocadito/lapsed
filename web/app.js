/* Lapsed — page behaviour: data from data/snapshot.json, the pinned reel and zoom, entrances, the live check. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two',
    'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const shortDate = (iso) => { if (!iso) return 'unknown'; const [y, m, d] = iso.split('-'); return `${+d} ${MONTHS[+m - 1]} ${y}`; };
  const longDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  let snapshot = null;
  const form = document.querySelector('#check'), out = document.querySelector('#check-result');

  // ---------- data ----------
  const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // What the hand check found, in plain words; unchecked domains fall back to the automatic label.
  const what = (c) => c.label || (c.now.labels[0] ? c.now.labels[0][0].toUpperCase() + c.now.labels[0].slice(1) + ' (not checked)' : 'Not checked yet');
  function fill(s) {
    const t = s.totals, share = s.lapsed_share;
    const h = s.hand_check || { checked: 0, of: s.cases.length, by_kind: {} }, k = h.by_kind || {};
    const again = t.registered_again ?? t.reregistered_by_someone_else;
    const oneIn = share.k ? Math.round(share.n / share.k) : 0;
    const [whole, dec = '0'] = String(share.pct.toFixed(1)).split('.');
    const values = {
      aid_pages_read: fmt(t.aid_pages_read), candidate_domains: fmt(t.candidate_domains),
      pct_whole: whole, pct_dec: '.' + dec, ci: `${share.ci95_pct[0]}–${share.ci95_pct[1]}`,
      lapsed_k: fmt(share.k), checkable: fmt(share.n),
      reregistered: fmt(again), free: fmt(t.free_to_register),
      renewal: fmt(t.renewal_due_60_days), unknown: fmt(t.no_rdap_or_error),
      hand_checked: fmt(h.checked), hc_bad: fmt((k.gambling || 0) + (k.spam || 0)), hc_original: fmt(k.original || 0),
      hc_quiet: fmt((k.parked || 0) + (k['no site'] || 0)),
      measured_on: longDate(s.measured_on), one_in: `1 in ${oneIn}`, one_in_words: WORDS[oneIn] || String(oneIn),
    };
    $$('[data-num]').forEach((el) => { const v = values[el.dataset.num]; if (v != null) el.textContent = v; });
    const title = $('#cases-title span');
    if (title) title.textContent = `${again < WORDS.length ? WORDS[again][0].toUpperCase() + WORDS[again].slice(1) : again} domains`;
    const link = (c) => {
      const a = document.createElement('a');
      a.textContent = c.domain; a.href = c.aid_page_archived;
      a.title = c.verified || 'The archived usaid.gov page that linked it';
      return a;
    };
    const row = (c) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="kind"></span><span class="place"><small></small></span><span class="value"></span>`;
      li.querySelector('.kind').textContent = what(c) + (c.receives_mail ? ', gets email' : '');
      li.querySelector('.place').prepend(link(c));
      li.querySelector('small').textContent = (c.health ? 'Health · ' : '') + (c.anchor || 'linked from usaid.gov');
      li.querySelector('.value').textContent = shortDate(c.reregistered_on);
      return li;
    };
    // The ones that serve something else get a row each; the quiet ones and the original groups read as sentences.
    const list = $('#case-list');
    list.innerHTML = '';
    s.cases.filter((c) => !['parked', 'no site', 'original'].includes(c.kind)).forEach((c) => list.append(row(c)));
    const sentence = (el, intro, items) => {
      if (!el) return;
      if (!items.length) { el.hidden = true; return; }
      el.innerHTML = `<strong>${esc(intro)}</strong> `;
      items.forEach((c, i) => {
        const notes = [c.kind === 'parked' ? c.label.toLowerCase() : '', c.receives_mail ? 'gets email' : ''].filter(Boolean);
        el.append(link(c), document.createTextNode((notes.length ? ` (${notes.join(', ')})` : '') + (i < items.length - 1 ? ', ' : '.')));
      });
    };
    const quiet = s.cases.filter((c) => c.kind === 'parked' || c.kind === 'no site');
    const original = s.cases.filter((c) => c.kind === 'original');
    sentence($('#case-quiet'), `For sale, parked or no website (${quiet.length}):`, quiet);
    sentence($('#case-original'), `The original group again (${original.length}):`, original);
    const lead = $('#case-lead');
    if (lead) lead.textContent = `Checked by hand: ${h.checked === h.of ? 'all ' + h.of : h.checked + ' of ' + h.of}. Each domain links to the usaid.gov page that pointed to it.`;
    // Before anyone types, show what the measurement found for the example domain (no network request).
    const ex = s.cases.find((c) => c.domain === $('#check-input')?.placeholder);
    if (ex && out && !out.innerHTML) out.innerHTML = `<span class="soft">Example, from the measurement:</span> ${found(ex, 'measured')} ${next(ex.abuse_email)}`;
  }
  fetch('data/snapshot.json').then((r) => r.json()).then((s) => { snapshot = s; fill(s); }).catch(() => {});

  // ---------- pinned hero reel ----------
  const hero = $('.hero'), track = $('.reel-track');
  const frames = track ? track.children.length : 0;
  function progress(el) {
    const r = el.getBoundingClientRect();
    const total = el.offsetHeight - innerHeight;
    return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
  }
  const showcase = $('.showcase'), zoom = $('.zoom-frame');
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (innerWidth > 760) {
        if (hero && track) track.style.setProperty('--step', Math.min(frames - 1, Math.floor(progress(hero) * frames * 0.999)));
        if (showcase && zoom) {
          const st = Math.min(2, Math.floor(progress(showcase) * 3 * 0.999));
          zoom.dataset.stage = st; showcase.dataset.stage = st;
        }
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // ---------- entrances: heading, then text, then picture ----------
  const groups = [
    ['.method', ['.method-title']],
    ['.cases', ['.cases-title span']],
  ];
  // CSS scroll-driven entrances (styles.css: .reveal): the element's own position drives it, so nothing is ever
  // left hidden, and browsers without scroll timelines simply show the content.
  for (const [scope, sels] of groups) {
    const root = $(scope); if (!root) continue;
    let i = 0;
    for (const sel of sels) for (const el of $$(sel, root)) { el.classList.add('reveal'); el.style.setProperty('--i', Math.min(i++, 4)); }
  }
  if (!reduce && 'IntersectionObserver' in window) {
    const pio = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.classList.toggle('is-in', e.isIntersecting);
    }, { threshold: 0.35 });
    $$('.panel').forEach((p) => pio.observe(p));
  }

  // ---------- proof: one name lit at a time ----------
  const names = $$('.names .name');
  if (names.length) {
    let k = 0; names[0].classList.add('lit');
    if (!reduce) setInterval(() => { names[k].classList.remove('lit'); k = (k + 1) % names.length; names[k].classList.add('lit'); }, 2000);
  }

  // ---------- the live check ----------
  const TWO_LEVEL = new Set(['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'org.au', 'co.ke', 'or.ke', 'ac.ke', 'go.ke',
    'com.ng', 'org.ng', 'gov.ng', 'co.za', 'org.za', 'com.br', 'org.br', 'gov.br', 'co.in', 'org.in', 'com.pk', 'org.pk',
    'co.tz', 'or.tz', 'co.ug', 'or.ug', 'com.gh', 'org.gh', 'com.ph', 'org.ph', 'co.id', 'or.id', 'go.id', 'com.bd', 'org.bd']);
  function registrable(input) {
    let host = input.trim().toLowerCase();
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
  function found(c, how) {
    return `<strong>Lapsed ${how} this one:</strong> linked by usaid.gov since ${shortDate(c.linked_since)}, registered again on ${shortDate(c.reregistered_on)}, now: ${esc(what(c).toLowerCase())}.`;
  }
  function next(abuse) {
    return `If it was yours, warn partners and anyone who prints the address${abuse ? `, and report it to the registrar at <a href="mailto:${esc(abuse)}">${esc(abuse)}</a>` : ''}.`;
  }
  if (form) form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = registrable($('#check-input').value);
    if (!d) { out.textContent = 'That does not look like a link or a domain.'; return; }
    out.textContent = `Asking the registry about ${d}…`;
    const known = snapshot?.cases.find((c) => c.domain === d);
    try {
      const r = await fetch(`https://rdap.org/domain/${encodeURIComponent(d)}`, { headers: { accept: 'application/rdap+json' } });
      if (r.status === 404) {
        out.innerHTML = `<strong>${d} is not registered.</strong> Anyone can buy it. If it was yours, register it again before someone else does; otherwise, tell whoever published the link.`;
        return;
      }
      if (!r.ok) throw new Error('rdap ' + r.status);
      const j = await r.json();
      const ev2 = Object.fromEntries((j.events || []).map((e) => [e.eventAction, (e.eventDate || '').slice(0, 10)]));
      const reg = ev2.registration, exp = ev2.expiration;
      let msg = `<strong>${d}</strong> was registered on ${reg ? longDate(reg) : 'an unknown date'}`;
      msg += exp ? ` and is paid up until ${longDate(exp)}.` : '.';
      const soon = exp && (new Date(exp) - Date.now()) / 864e5 < 60;
      if (known) msg += ` ${found(known, 'found')} ${next(abuseEmail(j) || known.abuse_email)}`;
      else if (soon) msg += ' It expires within 60 days. If it is yours, renew it for several years.';
      else msg += ' If that date is later than the document you found the link in, the name was registered again since then, perhaps by someone else.';
      out.innerHTML = msg;
    } catch {
      // Some registries throttle RDAP (the .org registry does). Fall back to DNS, and to Lapsed's own measurement,
      // and say where each fact comes from.
      let dns = '';
      try {
        const q = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(d)}&type=NS`, { headers: { accept: 'application/dns-json' } });
        const j = await q.json();
        dns = j.Status === 3 ? 'nxdomain' : j.Status === 0 ? 'ok' : '';
      } catch { /* no DNS answer either */ }
      let msg = 'The registry is not answering this browser right now. ';
      if (dns === 'nxdomain') msg += `<strong>DNS has no record of ${d}:</strong> it is probably not registered, and anyone could buy it. `;
      else if (dns === 'ok') msg += `DNS says <strong>${d}</strong> is registered to someone. `;
      if (known) msg += `${found(known, `measured on ${longDate(snapshot.measured_on)}`)} ${next(known.abuse_email)} `;
      msg += `Full record: <a href="https://lookup.icann.org/en/lookup?name=${encodeURIComponent(d)}">ICANN Lookup</a>.`;
      out.innerHTML = msg;
    }
  });
})();
