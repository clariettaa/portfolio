/* ══════════════════════════════════════════════════════════════════
   Codice condiviso da tutte le pagine: navbar attiva, menu mobile,
   effetto scramble sui link e helper per le immagini.
   Va caricato DOPO gsap.min.js (e dopo data.js, se la pagina lo usa).
   ══════════════════════════════════════════════════════════════════ */
(function () {
    const SITE = (window.SITE = window.SITE || {});

    /* ══ Immagini ══
       id = "categoria/nome" (es. "street/street-01").
       size: 'sm' (640px), 'md' (1280px) oppure niente = originale. */
    SITE.img = (id, size) => size ? `images/_${size}/${id}.webp` : `images/${id}.webp`;
    SITE.srcset = id => `${SITE.img(id, 'sm')} 640w, ${SITE.img(id, 'md')} 1280w`;

    const data = window.SITE_DATA;
    if (data) {
        /* Categorie come { id, title, images: [{ id, w, h }] } */
        SITE.categories = data.categories.map(c => ({
            id: c.id,
            title: c.title,
            images: c.images.map(([name, w, h]) => ({ id: `${c.id}/${name}`, w, h }))
        }));
        SITE.category = id => SITE.categories.find(c => c.id === id);
    }

    /* ══ Navbar — stato attivo ══ */
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('[data-nav]').forEach(link => {
        const isActive = link.dataset.nav === 'home'
            ? (currentFile === 'index.html' || currentFile === '')
            : link.getAttribute('href').split('?')[0] === currentFile;
        if (isActive) link.classList.add('nav-active');
    });

    /* ══ Hamburger menu mobile ══ */
    const hamburger  = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobile-menu');

    if (hamburger && mobileMenu) {
        const setMenu = open => {
            hamburger.classList.toggle('is-open', open);
            hamburger.setAttribute('aria-expanded', String(open));
            mobileMenu.classList.toggle('hidden', !open);
            mobileMenu.classList.toggle('flex', open);
            mobileMenu.classList.toggle('is-open', open);
            document.body.style.overflow = open ? 'hidden' : '';
        };
        hamburger.addEventListener('click', () => setMenu(!hamburger.classList.contains('is-open')));
        mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && hamburger.classList.contains('is-open')) setMenu(false);
        });
        /* Tornando indietro (bfcache) il menu non deve restare aperto */
        window.addEventListener('pageshow', e => { if (e.persisted) setMenu(false); });
    }

    /* ══ Scramble GSAP sui link della navbar desktop ══ */
    if (window.gsap) {
        const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        document.querySelectorAll('header nav a').forEach(link => {
            const original = link.textContent.trim();
            link.setAttribute('aria-label', original); // gli screen reader leggono la parola, non le lettere
            const buildSpans = () => {
                link.innerHTML = '';
                return [...original].map(ch => {
                    const span = document.createElement('span');
                    span.className = 'scramble-char';
                    span.setAttribute('aria-hidden', 'true');
                    span.textContent = ch;
                    link.appendChild(span);
                    return span;
                });
            };
            buildSpans();
            let tweens = [];
            link.addEventListener('mouseenter', () => {
                tweens.forEach(t => t.kill());
                tweens = buildSpans().map((span, i) => {
                    if (original[i] === ' ') return null;
                    return gsap.to(span, {
                        duration: 0.03,
                        repeat: 6 + Math.floor(Math.random() * 4),
                        delay: i * 0.025,
                        onRepeat:   () => { span.textContent = CHARS[Math.floor(Math.random() * CHARS.length)]; },
                        onComplete: () => { span.textContent = original[i]; }
                    });
                }).filter(Boolean);
            });
        });
    }
})();
