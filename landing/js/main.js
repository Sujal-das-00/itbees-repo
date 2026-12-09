// Shared helpers: header, footer, course cards and WhatsApp links for every page.
(function () {
  const SITE = window.SITE;

  const WHATSAPP_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="w-full h-full"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.39 9.39 0 0 1-1.44-5.01c0-5.19 4.23-9.42 9.43-9.42a9.36 9.36 0 0 1 6.66 2.76 9.36 9.36 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.43 9.42m8.02-17.44A11.27 11.27 0 0 0 12.05.75C5.8.75.72 5.83.72 12.08c0 2 .52 3.95 1.52 5.67L.62 23.25l5.63-1.48a11.3 11.3 0 0 0 5.8 1.48h.01c6.25 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.32-8.01"/></svg>';

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function waLink(message) {
    const text = message || `Hi ${SITE.name}, I would like to know more about your computer courses.`;
    return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  function courseEnquiry(course) {
    return waLink(`Hi ${SITE.name}, I'm interested in the "${course.title}" course. Please share the batch timings and admission details.`);
  }

  function courseUrl(course) {
    return `course.html?id=${encodeURIComponent(course.id)}`;
  }

  function formatFee(fee) {
    if (fee == null) return 'On request';
    return '₹' + Number(fee).toLocaleString('en-IN');
  }

  function telHref(phone) {
    return 'tel:' + (phone || SITE.phone).replace(/[^\d+]/g, '');
  }

  // State contact links fall back to the main numbers when a state has none of its own
  function stateWaLink(state, message) {
    const number = state.whatsapp || SITE.whatsapp;
    const text = message || `Hi ${SITE.name}, I'm from ${state.name}. I would like to know about your courses and batch timings.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  }

  // WhatsApp link for companies asking about staffing, payroll or vendorship
  function corporateWaLink(service) {
    const about = service ? `your ${service} services` : 'your staffing, third-party payroll and vendorship services';
    return waLink(`Hi, I'm contacting you on behalf of a company and would like to know more about ${about}.`);
  }

  // Hexagon mark (a honeycomb cell) + wordmark, unless a logo image is configured
  function logoHTML(dark) {
    const wordmark = `
      <span class="leading-none">
        <span class="block font-extrabold tracking-tight text-[1.15rem] ${dark ? 'text-surface' : 'text-ink'}">${esc(SITE.name)}</span>
        <span class="block mt-1 text-[11px] font-medium ${dark ? 'text-surface/50' : 'text-muted'}">${esc(SITE.tagline)}</span>
      </span>`;
    if (SITE.logo) {
      // The logo's navy strokes vanish on the dark footer, so sit it on a light tile there
      const img = `<img src="${esc(SITE.logo)}" alt="" class="h-11 w-auto flex-shrink-0">`;
      return (dark ? `<span class="flex-shrink-0 rounded-xl bg-surface px-1.5 py-1">${img}</span>` : img) + wordmark;
    }
    return `
      <svg viewBox="0 0 40 44" class="w-9 h-10 flex-shrink-0" aria-hidden="true">
        <path d="M20 1.5 37.5 11.5v21L20 42.5 2.5 32.5v-21Z" fill="#1f5bd8"/>
        <path d="M20 9.5 30.5 15.5v13L20 34.5 9.5 28.5v-13Z" fill="${dark ? '#0b1f3a' : '#f2f6fc'}"/>
        <text x="20" y="26.5" text-anchor="middle" font-family="Source Sans 3, sans-serif" font-weight="800" font-size="10.5" fill="${dark ? '#f2f6fc' : '#0b1f3a'}">IT</text>
      </svg>${wordmark}`;
  }

  // On the home page links are in-page anchors; elsewhere they point back home. Page links pass through.
  function navHref(hash) {
    if (!hash.startsWith('#')) return hash;
    return document.body.dataset.page === 'home' ? hash : 'index.html' + hash;
  }

  const NAV = [
    ['Courses', '#courses'],
    ['Locations', '#branches'],
    ['Why ITBEES', '#why-us'],
    ['Admission', '#how-it-works'],
    ['For Business', 'services.html'],
    ['FAQ', '#faq'],
    ['Contact', '#contact'],
  ];

  // Highlights the nav link for the page being viewed (in-page anchors are never "current")
  function isCurrent(href) {
    return !href.startsWith('#') && location.pathname.endsWith('/' + href);
  }

  function renderHeader() {
    const el = document.getElementById('site-header');
    if (!el) return;
    el.innerHTML = `
      <div id="promo-bar" class="hidden bg-brand-soft border-b border-line">
        <div class="max-w-7xl mx-auto pl-5 pr-2 sm:px-8 py-2.5 flex items-center gap-3">
          <p class="flex-1 text-center text-sm text-ink">
            <span class="mr-2 px-2 py-0.5 rounded bg-brand text-white text-[11px] font-bold uppercase tracking-wide align-[1px]">New</span>
            <span class="font-semibold">New courses</span><span class="hidden sm:inline">: AI, Cyber Security, Digital Marketing and Power BI</span>.
            <a href="${navHref('#courses')}" class="ml-1 font-bold text-brand hover:text-brand-deep underline underline-offset-2 whitespace-nowrap">Explore courses</a>
          </p>
          <button id="promo-close" class="w-8 h-8 flex-shrink-0 rounded-full hover:bg-white/70 flex items-center justify-center text-ink/60" aria-label="Dismiss announcement">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
      <header class="site-header sticky top-0 z-40 bg-surface/90 backdrop-blur-md transition-shadow">
        <div class="max-w-7xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-6">
          <a href="index.html" class="flex items-center gap-2.5" aria-label="${esc(SITE.name)} home">${logoHTML(false)}</a>
          <nav class="hidden lg:flex items-center gap-6 xl:gap-8 text-[15px] font-medium text-ink/70">
            ${NAV.map(([label, hash]) => `<a href="${navHref(hash)}" class="whitespace-nowrap hover:text-ink transition-colors ${isCurrent(hash) ? 'text-ink font-semibold' : ''}">${label}</a>`).join('')}
          </nav>
          <div class="flex items-center gap-3">
            <a href="${telHref()}" class="hidden xl:inline-flex items-center gap-2 text-sm font-semibold text-ink/80 hover:text-ink">
              <i data-lucide="phone" class="w-4 h-4"></i>${esc(SITE.phone)}
            </a>
            <a href="${waLink()}" target="_blank" rel="noopener"
               class="hidden sm:inline-flex items-center gap-2 h-11 px-5 rounded-full bg-ink hover:bg-ink-soft text-surface text-sm font-semibold transition-colors">
              <span class="w-4 h-4 text-whatsapp">${WHATSAPP_SVG}</span> Enquire now
            </a>
            <button id="menu-toggle" class="lg:hidden w-11 h-11 rounded-full border border-line bg-white flex items-center justify-center text-ink" aria-label="Open menu" aria-expanded="false">
              <i data-lucide="menu" class="w-5 h-5"></i>
            </button>
          </div>
        </div>
        <div id="mobile-menu" class="lg:hidden hidden border-t border-line bg-surface">
          <nav class="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-col">
            ${NAV.map(([label, hash]) => `<a href="${navHref(hash)}" class="py-3.5 border-b border-line font-display text-xl text-ink">${label}</a>`).join('')}
            <a href="${waLink()}" target="_blank" rel="noopener"
               class="mt-5 inline-flex justify-center items-center gap-2 h-12 rounded-full bg-ink text-surface font-semibold">
              <span class="w-5 h-5 text-whatsapp">${WHATSAPP_SVG}</span> Enquire on WhatsApp
            </a>
            <a href="${telHref()}" class="mt-3 mb-2 inline-flex justify-center items-center gap-2 h-12 rounded-full border border-line bg-white text-ink font-semibold">
              <i data-lucide="phone" class="w-4 h-4"></i> ${esc(SITE.phone)}
            </a>
          </nav>
        </div>
      </header>`;

    // Announcement bar stays hidden once dismissed (storage may be unavailable in private mode)
    const promo = document.getElementById('promo-bar');
    let promoDismissed = false;
    try {
      promoDismissed = localStorage.getItem('itb-promo-new-courses') === '1';
    } catch (e) {}
    if (!promoDismissed) promo.classList.remove('hidden');
    document.getElementById('promo-close').addEventListener('click', () => {
      promo.classList.add('hidden');
      try {
        localStorage.setItem('itb-promo-new-courses', '1');
      } catch (e) {}
    });

    const header = el.querySelector('.site-header');
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    toggle.addEventListener('click', () => {
      const open = !menu.classList.toggle('hidden');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.innerHTML = `<i data-lucide="${open ? 'x' : 'menu'}" class="w-5 h-5"></i>`;
      refreshIcons();
    });
    menu.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        menu.classList.add('hidden');
        toggle.setAttribute('aria-expanded', 'false');
      })
    );
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function renderFooter() {
    const el = document.getElementById('site-footer');
    if (!el) return;
    const year = new Date().getFullYear();
    el.innerHTML = `
      <footer class="relative bg-ink text-surface/70 overflow-hidden">
        <div class="absolute inset-0 bg-honeycomb opacity-[0.04] pointer-events-none"></div>
        <div class="relative max-w-7xl mx-auto px-5 sm:px-8 pt-20 pb-10">
          <div class="grid gap-12 lg:grid-cols-12">
            <div class="lg:col-span-4">
              <a href="index.html" class="inline-flex items-center gap-2.5">${logoHTML(true)}</a>
              <p class="mt-6 max-w-xs leading-relaxed">
                Practical computer education for students, job seekers and working professionals. Since ${esc(SITE.established)}.
              </p>
              <p class="mt-4 max-w-xs text-sm leading-relaxed">
                Staffing, payroll and vendorship for companies through ${esc(SITE.company)}.
                <a href="services.html" class="font-semibold text-blue-300 hover:text-surface whitespace-nowrap">Corporate services</a>
              </p>
              <div class="mt-6 flex gap-2">
                ${['facebook', 'instagram', 'youtube']
                  .map((key) => `<a href="${esc(SITE.social[key] || '#')}" aria-label="${key}" class="w-10 h-10 rounded-full border border-surface/15 hover:border-blue-300 hover:text-blue-300 flex items-center justify-center transition-colors"><i data-lucide="${key}" class="w-4 h-4"></i></a>`)
                  .join('')}
              </div>
            </div>
            <div class="lg:col-span-3">
              <h4 class="text-surface font-semibold">Courses</h4>
              <ul class="mt-5 space-y-3 text-[15px]">
                ${window.COURSES.slice(0, 6).map((c) => `<li><a href="${courseUrl(c)}" class="hover:text-surface transition-colors">${esc(c.title)}</a></li>`).join('')}
              </ul>
            </div>
            <div class="lg:col-span-2">
              <h4 class="text-surface font-semibold">Institute</h4>
              <ul class="mt-5 space-y-3 text-[15px]">
                ${NAV.map(([label, hash]) => `<li><a href="${navHref(hash)}" class="hover:text-surface transition-colors">${label}</a></li>`).join('')}
              </ul>
            </div>
            <div class="lg:col-span-3">
              <h4 class="text-surface font-semibold">Where we are</h4>
              <ul class="mt-5 space-y-4 text-[15px]">
                <li class="flex gap-3"><i data-lucide="map-pin" class="w-4 h-4 mt-1 flex-shrink-0 text-blue-300"></i>
                  <a href="${navHref('#branches')}" class="hover:text-surface">${(SITE.states || []).map((st) => esc(st.name)).join(', ')}</a>
                </li>
                <li class="flex gap-3"><i data-lucide="clock" class="w-4 h-4 mt-1 flex-shrink-0 text-blue-300"></i>${esc(SITE.hours)}</li>
                <li class="flex gap-3"><i data-lucide="phone" class="w-4 h-4 mt-1 flex-shrink-0 text-blue-300"></i><a href="${telHref()}" class="hover:text-surface">${esc(SITE.phone)}</a></li>
                <li class="flex gap-3"><i data-lucide="mail" class="w-4 h-4 mt-1 flex-shrink-0 text-blue-300"></i><a href="mailto:${esc(SITE.email)}" class="hover:text-surface break-all">${esc(SITE.email)}</a></li>
              </ul>
            </div>
          </div>
          <div class="mt-16 pt-8 border-t border-surface/10 flex flex-col sm:flex-row gap-3 justify-between text-sm text-surface/40">
            <span>© ${year} ${esc(SITE.name)} · ${esc(SITE.tagline)}</span>
            <span>Fees and batch timings may change. Please confirm on WhatsApp.</span>
          </div>
        </div>
      </footer>`;
  }

  function renderWhatsAppFab() {
    if (document.body.dataset.noFab !== undefined) return;
    const a = document.createElement('a');
    a.href = waLink();
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'Chat with us on WhatsApp');
    a.className =
      'fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 h-14 pl-4 pr-4 sm:pr-5 rounded-full bg-whatsapp hover:bg-whatsapp-dark text-white font-semibold shadow-[0_12px_30px_-8px_rgba(26,158,75,0.6)] transition-colors';
    a.innerHTML = `<span class="w-6 h-6">${WHATSAPP_SVG}</span><span class="hidden sm:inline">Chat with us</span>`;
    document.body.appendChild(a);
  }

  // Coloured level band across the top of each card (blue = advanced, green = intermediate, violet = beginner)
  const LEVEL_STYLES = [
    [/advanced/i, 'bg-sky-100 text-sky-900'],
    [/intermediate/i, 'bg-emerald-50 text-emerald-900'],
    [/./, 'bg-violet-50 text-violet-900'],
  ];

  function levelStyle(level) {
    return (LEVEL_STYLES.find(([re]) => re.test(level || '')) || LEVEL_STYLES[2])[1];
  }

  function credentialOf(c) {
    return c.credential || (c.category === 'Diploma' ? 'Diploma' : 'Certificate');
  }

  function courseCard(c) {
    const tag = c.isNew
      ? '<span class="absolute left-3 top-3 px-2 py-1 rounded bg-brand text-white text-[11px] font-bold uppercase tracking-wide">New</span>'
      : c.popular
        ? '<span class="absolute left-3 top-3 px-2 py-1 rounded bg-amber-400 text-ink text-[11px] font-bold uppercase tracking-wide">Popular</span>'
        : '';
    return `
      <article class="group h-full flex flex-col bg-white rounded-2xl border border-line shadow-[0_2px_12px_-6px_rgba(11,31,58,0.18)] overflow-hidden transition-shadow duration-300 hover:shadow-[0_20px_40px_-18px_rgba(11,31,58,0.35)]">
        <div class="h-8 px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] ${levelStyle(c.level)}">
          <i data-lucide="bar-chart-3" class="w-3.5 h-3.5 flex-shrink-0"></i><span class="truncate">${esc(c.level)} level</span>
        </div>
        <a href="${courseUrl(c)}" class="relative block aspect-[16/10] overflow-hidden bg-surface-deep" tabindex="-1" aria-hidden="true">
          <img src="${esc(c.image)}" alt="" loading="lazy" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]">
          ${tag}
          <span class="absolute right-3 top-3 inline-flex items-center gap-1 px-2 py-1 bg-white text-ink text-[11px] font-bold uppercase tracking-wide shadow-sm">
            <i data-lucide="award" class="w-3.5 h-3.5"></i>${esc(credentialOf(c))}
          </span>
        </a>
        <div class="h-9 px-4 flex items-center justify-between gap-3 bg-surface border-b border-line">
          <span class="text-[11px] font-bold uppercase tracking-wide text-ink/60">Available as</span>
          <span class="flex items-center gap-1.5 text-xs font-semibold text-ink truncate"><i data-lucide="map-pin" class="w-3.5 h-3.5 text-brand flex-shrink-0"></i>${esc(c.mode)}</span>
        </div>
        <div class="flex-1 flex flex-col p-4 sm:p-5">
          <h3 class="text-[1.06rem] font-semibold leading-snug text-ink min-h-[2.75em]">
            <a href="${courseUrl(c)}" class="hover:text-brand transition-colors">${esc(c.title)}</a>
          </h3>
          <div class="mt-4 space-y-2.5 text-sm text-muted">
            <div class="flex items-center gap-2">
              <i data-lucide="wallet" class="w-4 h-4 flex-shrink-0"></i>
              <span>Fee <b class="text-ink font-bold">${formatFee(c.fee)}</b>${c.oldFee ? ` <s class="ml-1 text-muted/70">${formatFee(c.oldFee)}</s>` : ''}</span>
            </div>
            <div class="flex items-center gap-5 flex-wrap">
              <span class="flex items-center gap-2"><i data-lucide="clock-3" class="w-4 h-4 flex-shrink-0"></i>${esc(c.duration)}</span>
              ${c.students ? `<span class="flex items-center gap-2"><i data-lucide="graduation-cap" class="w-4 h-4 flex-shrink-0"></i>${esc(c.students)} learners</span>` : ''}
            </div>
          </div>
          <div class="mt-auto pt-5 grid grid-cols-[auto_1fr] gap-2">
            <a href="${courseUrl(c)}" class="h-11 px-4 rounded-lg border border-line hover:border-ink/40 bg-white text-ink text-sm font-semibold inline-flex items-center justify-center whitespace-nowrap transition-colors">More Info</a>
            <a href="${courseEnquiry(c)}" target="_blank" rel="noopener" aria-label="Enquire about ${esc(c.title)} on WhatsApp"
               class="h-11 px-4 rounded-lg bg-green-700 hover:bg-green-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors">
              <span class="w-4 h-4">${WHATSAPP_SVG}</span> Enquire Now
            </a>
          </div>
        </div>
      </article>`;
  }

  // Fill any element marked with data-site="phone|email|address|hours|..."
  function bindSiteValues() {
    document.querySelectorAll('[data-site]').forEach((el) => {
      const value = el.dataset.site.split('.').reduce((obj, key) => (obj == null ? obj : obj[key]), SITE);
      if (value != null) el.textContent = value;
    });
    document.querySelectorAll('[data-wa]').forEach((el) => {
      el.href = waLink(el.dataset.wa || undefined);
      el.target = '_blank';
      el.rel = 'noopener';
    });
    document.querySelectorAll('[data-tel]').forEach((el) => (el.href = telHref()));
    document.querySelectorAll('[data-mail]').forEach((el) => (el.href = 'mailto:' + SITE.email));
    document.querySelectorAll('[data-wa-icon]').forEach((el) => (el.innerHTML = WHATSAPP_SVG));
  }

  function refreshIcons() {
    if (window.lucide) window.lucide.createIcons({ attrs: { 'stroke-width': 1.75 } });
  }

  window.ITB = { esc, waLink, courseEnquiry, courseUrl, formatFee, telHref, stateWaLink, corporateWaLink, courseCard, refreshIcons, WHATSAPP_SVG };

  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    renderWhatsAppFab();
    bindSiteValues();
    refreshIcons();
  });
})();
