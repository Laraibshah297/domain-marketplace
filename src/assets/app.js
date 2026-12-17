(() => {
  const d = document;
  const root = d.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = window.SITE || {};

  /* Header: steps aside on scroll down, returns on scroll up */
  const hdr = d.querySelector('.hdr');
  const dock = d.querySelector('.dock');
  const ftr = d.querySelector('.ftr');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    const y = scrollY;
    hdr.classList.toggle('scrolled', y > 8);
    hdr.classList.toggle('hide', y > 240 && y > lastY && !d.querySelector('dialog[open]'));
    if (dock && ftr) dock.classList.toggle('off', ftr.getBoundingClientRect().top < innerHeight - 40);
    lastY = y; ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Reveal on enter */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  d.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  /* Signature: the address bar types the portfolio, one name at a time */
  const bar = d.querySelector('[data-bar]');
  if (bar) {
    const names = JSON.parse(bar.dataset.names);
    const nameEl = bar.querySelector('.bar-name');
    const label = bar.querySelector('[data-bar-label]');
    const measure = d.createElement('span');
    measure.style.cssText = 'position:fixed;top:0;left:0;pointer-events:none;visibility:hidden;white-space:nowrap;font-weight:850;letter-spacing:-.055em;font-size:100px;font-family:var(--font)';
    d.body.appendChild(measure);
    const maxPx = () => Math.min(innerWidth * 0.105, 168);
    const fit = (text) => {
      measure.textContent = text;
      const w = measure.getBoundingClientRect().width / 100;
      const avail = bar.clientWidth - (bar.querySelector('.bar-lock').offsetWidth + 60);
      const fs = Math.max(28, Math.min(maxPx(), avail / w));
      nameEl.style.fontSize = fs + 'px';
      bar.querySelector('.bar-caret').style.height = fs * 0.8 + 'px';
    };
    const render = (n, animate) => {
      const [base, ...rest] = n.name.split('.');
      const tld = '.' + rest.join('.');
      nameEl.innerHTML = '';
      [...base].concat([...tld].map((c) => ({ c, t: 1 }))).forEach((ch, i) => {
        const s = d.createElement('span'); s.className = 'ch';
        const inner = d.createElement('i');
        const isT = typeof ch === 'object';
        inner.textContent = isT ? ch.c : ch;
        if (isT) s.classList.add('tld');
        if (animate) { inner.style.transform = 'translateY(105%)'; inner.style.transitionDelay = i * 28 + 'ms'; }
        s.appendChild(inner); nameEl.appendChild(s);
      });
      fit(n.name);
      bar.href = n.href;
      bar.setAttribute('aria-label', 'View ' + n.name);
      if (label) label.textContent = n.name;
      if (animate) requestAnimationFrame(() => requestAnimationFrame(() => nameEl.querySelectorAll('i').forEach((i) => (i.style.transform = 'translateY(0)'))));
    };
    let idx = 0, timer = null, paused = false;
    render(names[0], false);
    const next = () => {
      if (paused || d.hidden) return;
      const out = nameEl.querySelectorAll('i');
      out.forEach((i, k) => { i.style.transitionDelay = k * 18 + 'ms'; i.style.transform = 'translateY(-105%)'; });
      setTimeout(() => { idx = (idx + 1) % names.length; render(names[idx], true); }, 420 + out.length * 18);
    };
    if (!reduce) timer = setInterval(next, 3200);
    bar.addEventListener('mouseenter', () => (paused = true));
    bar.addEventListener('mouseleave', () => (paused = false));
    bar.addEventListener('focus', () => (paused = true));
    bar.addEventListener('blur', () => (paused = false));
    addEventListener('resize', () => fit(names[idx].name));
    d.fonts && d.fonts.ready.then(() => fit(names[idx].name));
  }

  /* Portfolio filters and search */
  const list = d.querySelector('[data-index]');
  if (list) {
    const rows = [...list.querySelectorAll('.row')];
    const chips = [...d.querySelectorAll('[data-filter]')];
    const q = d.querySelector('#q');
    const count = d.querySelector('[data-count]');
    const empty = d.querySelector('[data-empty]');
    let filter = 'all';
    const apply = () => {
      const term = (q.value || '').trim().toLowerCase();
      let n = 0;
      rows.forEach((r) => {
        const okF = filter === 'all' || r.dataset.tld === filter || r.dataset.cat === filter;
        const okQ = !term || r.dataset.search.includes(term);
        r.hidden = !(okF && okQ); if (!r.hidden) n++;
      });
      d.querySelectorAll('[data-group]').forEach((g) => (g.hidden = !g.querySelector('.row:not([hidden])')));
      count.textContent = n === 1 ? '1 name shown' : n + ' names shown';
      empty.hidden = n !== 0;
    };
    chips.forEach((c) => c.addEventListener('click', () => {
      filter = c.dataset.filter;
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
      apply();
    }));
    q.addEventListener('input', apply);
  }

  /* Offer dialog */
  const dlg = d.getElementById('offer');
  if (!dlg) return;
  const form = dlg.querySelector('form');
  const sel = form.querySelector('[name=domain]');
  const status = form.querySelector('.status');
  const title = dlg.querySelector('[data-offer-title]');
  let opener = null;
  const planF = form.querySelector('[data-plan-field]');
  const domF = form.querySelector('[data-domain-field]');
  const amtLabel = form.querySelector('[data-amount-label]');
  const syncNeed = () => {
    const need = form.querySelector('[name=need]:checked').value;
    planF.hidden = need === 'Domain only';
    domF.hidden = need === 'Hosting only';
    sel.required = need !== 'Hosting only';
    const amt = form.querySelector('[name=amount]');
    amt.required = need !== 'Hosting only';
    form.querySelector('[data-amount-field]').hidden = need === 'Hosting only';
    amtLabel.textContent = need === 'Domain + hosting' ? 'Your offer for the domain (hosting billed separately)' : 'Your offer for the domain';
    const t = need === 'Hosting only' ? 'Hosting request' : sel.value ? 'Offer on ' + sel.value : 'Make an offer';
    title.textContent = t;
  };
  form.querySelectorAll('[name=need]').forEach((r) => r.addEventListener('change', syncNeed));
  const open = (domain, el) => {
    opener = el || null;
    const plan = el && el.dataset.plan;
    form.querySelector(`[name=need][value="${plan ? 'Domain + hosting' : 'Domain only'}"]`).checked = true;
    if (plan) { const o = [...form.plan.options].find((x) => x.value.toLowerCase() === plan); if (o) form.plan.value = o.value; }
    dlg.classList.remove('sent');
    status.textContent = ''; status.classList.remove('err');
    if (domain) sel.value = domain;
    syncNeed();
    dlg.showModal();
    setTimeout(() => form.querySelector('[name=name]').focus(), 60);
  };
  sel.addEventListener('change', syncNeed);
  d.addEventListener('click', (e) => {
    const t = e.target.closest('[data-offer]');
    if (t) { e.preventDefault(); open(t.dataset.offer, t); }
  });
  dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => opener && opener.focus());

  // Open from a link like ?offer=Lend.pk or #offer
  const p = new URLSearchParams(location.search).get('offer');
  if (p || location.hash === '#offer') open(p || sel.dataset.default || '', null);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.querySelector('[name=company_site]').value) return; // honeypot
    const em = form.querySelector('[name=email]');
    em.setCustomValidity(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em.value.trim()) ? '' : 'Please enter a valid email address so we can reply to your offer.');
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    delete data.company_site;
    const hostOnly = data.need === 'Hosting only';
    if (hostOnly) { delete data.domain; delete data.amount; }
    if (data.need === 'Domain only') delete data.plan;
    const amount = hostOnly ? '' : Number(data.amount).toLocaleString('en-US') + ' ' + data.currency;
    const subject = hostOnly ? 'Hosting request: ' + data.plan + ' plan' : 'Offer for ' + data.domain + ': ' + amount + (data.plan ? ' + ' + data.plan + ' hosting' : '');
    const btn = form.querySelector('[type=submit]');
    if (cfg.endpoint) {
      btn.disabled = true; status.textContent = 'Sending your offer…'; status.classList.remove('err');
      try {
        const body = { ...data, subject, from_name: data.name, page: location.href };
        if (cfg.accessKey) body.access_key = cfg.accessKey;
        const r = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
        if (!r.ok) throw new Error(String(r.status));
        dlg.querySelector('[data-done-domain]').textContent = data.domain || data.plan + ' hosting';
        dlg.classList.add('sent'); form.reset();
      } catch (err) {
        status.textContent = 'The offer could not be sent. Please try again, or email ' + cfg.email + '.';
        status.classList.add('err');
      } finally { btn.disabled = false; }
      return;
    }
    // No form service configured yet: open a pre-filled email instead.
    const lines = [
      'Request: ' + data.need, data.domain ? 'Domain: ' + data.domain : '', amount ? 'Offer: ' + amount : '', data.plan ? 'Hosting plan: ' + data.plan : '', 'Name: ' + data.name, 'Email: ' + data.email,
      data.phone ? 'Phone / WhatsApp: ' + data.phone : '', '', data.message || '',
    ].filter((l, i, a) => l !== '' || i === a.length - 2);
    location.href = 'mailto:' + cfg.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    dlg.querySelector('[data-done-domain]').textContent = data.domain || data.plan + ' hosting';
    dlg.classList.add('sent');
  });
})();
