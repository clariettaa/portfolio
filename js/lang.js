/* ══════════════════════════════════════════════════════════════════
   Lingua del sito: inglese (originale) e italiano.
   Va caricato DOPO data.js e PRIMA di site.js, così le voci tradotte
   sono già al loro posto quando partono le animazioni.
   "This is Clarietta" e "CLARIETTA" non si traducono.
   La scelta viene ricordata nel browser (localStorage, chiave "lingua").
   ══════════════════════════════════════════════════════════════════ */
(function () {
    let scelta = null;
    try { scelta = localStorage.getItem('lingua'); } catch (e) {}
    if (scelta !== 'it' && scelta !== 'en') {
        scelta = (navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en';
    }
    window.LINGUA = scelta;
    document.documentElement.lang = scelta;

    /* Testo inglese esatto → italiano */
    const IT = {
        // titoli delle schede del browser
        'Clarietta — Photographer & Graphic Designer': 'Clarietta — Fotografa e graphic designer',
        'Clarietta — Projects': 'Clarietta — Progetti',
        'Clarietta — Gallery': 'Clarietta — Galleria',
        'Clarietta — About': 'Clarietta — Chi è',
        'Clarietta — Contact': 'Clarietta — Contatti',
        'Clarietta — Privacy & Legal': 'Clarietta — Privacy e note legali',
        // descrizioni per i motori di ricerca
        'Clarietta is a graphic designer and photographer. Portfolio of landscape, street, portrait, fashion and fine art photography.':
            'Clarietta è graphic designer e fotografa. Portfolio di fotografia di paesaggio, street, ritratto, moda e fine art.',
        'Clarietta is a graphic designer and photographer, and a professional collector of “wait, this could be a nice shot” moments.':
            'Clarietta è graphic designer e fotografa, e collezionista professionista di momenti “aspetta, questa potrebbe essere una bella foto”.',
        // menu
        'PROJECTS': 'PROGETTI',
        'GALLERY': 'GALLERIA',
        'ABOUT': 'CHI È',
        'CONTACT': 'CONTATTI',
        // home
        'unfortunately, she has a camera': 'purtroppo, ha una macchina fotografica',
        '© 2026 Clarietta (Clara Corti) - All Rights Reserved ·': '© 2026 Clarietta (Clara Corti) - Tutti i diritti riservati ·',
        // projects / gallery
        'Projects': 'Progetti',
        '← BACK TO PROJECTS': '← TORNA AI PROGETTI',
        'Drag or scroll to explore': 'Trascina o scorri per esplorare',
        'Gallery': 'Galleria',
        // about
        'Portrait of Clarietta': 'Ritratto di Clarietta',
        'About Clarietta': 'Chi è Clarietta',
        'PHOTOGRAPHER.': 'FOTOGRAFA.',
        'PROFESSIONAL COLLECTOR OF "WAIT, THIS COULD BE A NICE SHOT" MOMENTS.':
            'COLLEZIONISTA PROFESSIONISTA DI MOMENTI "ASPETTA, QUESTA POTREBBE ESSERE UNA BELLA FOTO".',
        'THIS IS A SELECTION OF THE PHOTOGRAPHS SHE LIKES ENOUGH TO SHOW OTHER HUMANS.':
            'QUESTA È UNA SELEZIONE DELLE FOTOGRAFIE CHE LE PIACCIONO ABBASTANZA DA MOSTRARLE AD ALTRI ESSERI UMANI.',
        'THE REST WILL PROBABLY STAY HIDDEN FOREVER.': 'IL RESTO RESTERÀ PROBABILMENTE NASCOSTO PER SEMPRE.',
        'SHE ALSO TALKS ABOUT HERSELF IN THIRD PERSON.': 'PARLA ANCHE DI SÉ IN TERZA PERSONA.',
        "AT THIS POINT, IT'S TOO LATE TO STOP.": 'A QUESTO PUNTO, È TROPPO TARDI PER SMETTERE.',
        // contact
        'Contact Clarietta': 'Contatta Clarietta',
        'SAY HELLO!': 'SALUTALA!',
        "She doesn't bite. Probably.": 'Non morde. Probabilmente.'
    };

    /* Nomi delle categorie (vengono da data.js) */
    const CATEGORIE_IT = { 'LANDSCAPE': 'PAESAGGIO', 'PORTRAITS': 'RITRATTI', 'FASHION': 'MODA', 'COMMERCIAL': 'COMMERCIALE' };

    if (scelta === 'it') {
        if (window.SITE_DATA) {
            window.SITE_DATA.categories.forEach(c => { if (CATEGORIE_IT[c.title]) c.title = CATEGORIE_IT[c.title]; });
        }
        if (IT[document.title]) document.title = IT[document.title];
        document.querySelectorAll('meta[name="description"]').forEach(m => {
            const t = IT[m.getAttribute('content')]; if (t) m.setAttribute('content', t);
        });
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode: n => n.parentNode.closest('script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
        });
        const nodi = []; while (walker.nextNode()) nodi.push(walker.currentNode);
        nodi.forEach(n => {
            const chiave = n.nodeValue.replace(/\s+/g, ' ').trim();
            if (IT[chiave]) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), IT[chiave]);
        });
        document.querySelectorAll('[alt], [aria-label]').forEach(el => {
            ['alt', 'aria-label'].forEach(a => { const v = el.getAttribute(a); if (v && IT[v]) el.setAttribute(a, IT[v]); });
        });
    }

    /* Selettore IT · EN: in alto a destra, dopo il menu su desktop e accanto all'hamburger su telefono */
    function selettore() {
        const box = document.createElement('div');
        box.className = 'lingua-switch font-subtitle';
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', scelta === 'it' ? 'Lingua' : 'Language');
        ['it', 'en'].forEach((l, i) => {
            if (i) { const s = document.createElement('span'); s.textContent = '·'; s.setAttribute('aria-hidden', 'true'); box.appendChild(s); }
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = l.toUpperCase();
            b.setAttribute('aria-pressed', String(l === scelta));
            b.setAttribute('aria-label', l === 'it' ? 'Italiano' : 'English');
            b.addEventListener('click', () => {
                if (l === scelta) return;
                try { localStorage.setItem('lingua', l); } catch (e) {}
                location.reload();
            });
            box.appendChild(b);
        });
        return box;
    }
    const stile = document.createElement('style');
    stile.textContent =
        '.lingua-switch{display:inline-flex;align-items:center;gap:6px;color:rgba(255,255,255,.5)}' +
        '.lingua-switch button{background:none;border:0;padding:0;margin:0;color:inherit;font:inherit;letter-spacing:inherit;cursor:pointer}' +
        '.lingua-switch button[aria-pressed="true"]{color:#fff}' +
        '.lingua-switch button:hover{color:#fff}' +
        '.lingua-switch--mobile{position:absolute;right:68px;top:50%;transform:translateY(-50%);font-size:12px}' +
        /* lo scramble del menu mette ogni lettera in un riquadro: senza questo lo spazio di "CHI È" sparisce */
        '.scramble-char{white-space:pre}';
    document.head.appendChild(stile);

    const navDestra = document.querySelector('header nav.pr-8 > div');
    if (navDestra) navDestra.appendChild(selettore());
    const headerMobile = document.querySelector('header.md\\:hidden');
    if (headerMobile) { const s = selettore(); s.classList.add('lingua-switch--mobile'); headerMobile.appendChild(s); }

    /* Pagine con blocchi nelle due lingue (privacy): si mostra solo quello giusto */
    document.querySelectorAll('[data-lingua]').forEach(el => { el.hidden = el.dataset.lingua !== scelta; });
})();
