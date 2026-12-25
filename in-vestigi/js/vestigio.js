/* ══════════════════════════════════════════════════════════════════
   in/vestigi — il tuo vestigio
   Durante la visita la pagina tiene traccia del passaggio: dove va il cursore
   (sul telefono i tocchi e lo scorrere), dove la visita si ferma e quale opera
   viene guardata più a lungo.
   Il risultato: quell'opera, in caratteri, resta sotto la soglia (appena
   visibile) tranne lungo il passaggio, dove l'immagine affiora. Ogni visita
   fa affiorare una parte diversa.
   La card ha un QR: il link contiene tutta la traccia (dopo #v=), quindi non si
   salva niente da nessuna parte. Chi apre il link vede la card di qualcun altro
   e può lasciare la propria.
   Usa le variabili globali della pagina: OPERE, FONT, EN, fermo, gsap, lenis.
   ══════════════════════════════════════════════════════════════════ */
var VESTIGIO = (function () {
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var TESTO = "neue-haas-grotesk-text, 'Neue Haas Grotesk Text', 'Helvetica Neue', Arial, sans-serif";
  var T = EN ? {
    frase: ["As you passed,", "the image surfaced."], numero: "VESTIGE NO.", qr: "Scan to take it with you",
    opere: function (n) { return n + (n === 1 ? " work" : " works"); }, file: "in-vestigi_vestige-"
  } : {
    frase: ["Al tuo passaggio,", "l'immagine è affiorata."], numero: "VESTIGIO N.", qr: "Inquadra per portarla con te",
    opere: function (n) { return n + (n === 1 ? " opera" : " opere"); }, file: "in-vestigi_vestigio-"
  };
  var FUOCO = { 0: .323 };                        // dove tenere il centro dell'inquadratura (la croce sta a un terzo)

  /* ---------- 1. registrare il passaggio ---------- */
  var punti = [], inizio = Date.now(), opereAperte = 0, altezza = 1;
  var mouse = matchMedia("(hover:hover)").matches, pos = null, mossoIl = 0, tocco = null, scrollPrima = scrollY, cartaAperta = false;
  var attenzione = OPERE.map(function () { return 0; }), aperta = -1, sotto = -1;
  var griglia = document.getElementById("griglia"), visore = document.getElementById("visore");
  function misura() { altezza = Math.max(1, document.documentElement.scrollHeight); }
  misura(); addEventListener("resize", misura); addEventListener("load", misura);
  function docY(y) { return Math.min(1, Math.max(0, (y + scrollY) / altezza)); }
  function aggiungi(x, y, peso) {                 // x: 0–1 della finestra, y: 0–1 della pagina intera
    var u = punti[punti.length - 1];
    if (u && Math.abs(u.x - x) < .004 && Math.abs(u.y - y) < .0015) { u.w += peso; return; }
    punti.push({ x: x, y: y, w: peso });
    if (punti.length > 8000) {                    // visite lunghissime: si dimezza la risoluzione
      var meno = [];
      for (var i = 0; i < punti.length; i += 2) { var a = punti[i], b = punti[i + 1]; meno.push(b ? { x: a.x, y: a.y, w: a.w + b.w } : a); }
      punti = meno;
    }
  }
  function indice(el) { var o = el && el.closest && el.closest(".opera"); return o && griglia ? Array.prototype.indexOf.call(griglia.children, o) : -1; }
  if (mouse) {
    addEventListener("pointermove", function (e) {
      if (cartaAperta || e.pointerType === "touch") return;
      pos = { x: e.clientX, y: e.clientY }; mossoIl = Date.now();
      aggiungi(e.clientX / innerWidth, docY(e.clientY), 0);
    });
    document.addEventListener("pointerover", function (e) { sotto = indice(e.target); });
    document.documentElement.addEventListener("mouseleave", function () { pos = null; sotto = -1; });
  }
  function tocca(e) { var t = e.touches[0]; if (!t || cartaAperta) return; tocco = { x: t.clientX, y: t.clientY }; aggiungi(t.clientX / innerWidth, docY(t.clientY), 0); }
  addEventListener("touchstart", tocca, { passive: true });
  addEventListener("touchmove", tocca, { passive: true });
  // ogni quarto di secondo: se il cursore è fermo (o la pagina non scorre) la presenza si accumula in quel punto;
  // intanto si conta quanto ogni opera viene guardata (aperta pesa di più, poi sotto il cursore o a fuoco sul telefono)
  setInterval(function () {
    if (document.hidden || cartaAperta) return;
    misura();
    if (mouse && pos) {
      aggiungi(pos.x / innerWidth, docY(pos.y), Date.now() - mossoIl > 300 ? 1 : 0);
    } else if (!mouse) {
      var fermaQui = Math.abs(scrollY - scrollPrima) < 2; scrollPrima = scrollY;
      aggiungi(tocco ? tocco.x / innerWidth : .5, docY(innerHeight * .5), fermaQui ? 1 : 0);
    }
    var vista = visore && getComputedStyle(visore).visibility === "visible";
    if (vista && aperta >= 0) attenzione[aperta] += 3;
    else if (mouse && sotto >= 0) attenzione[sotto] += 1;
    else if (!mouse) { var f = document.querySelector(".opera.a-fuoco"); if (f) { var i = indice(f); if (i >= 0) attenzione[i] += 1; } }
  }, 250);

  /* ---------- 2. dalla traccia a un codice corto (sta tutto nel link del QR) ---------- */
  // la traccia viene ricampionata in 32 punti alla stessa distanza; ogni punto ha x, y e il tempo che vi è rimasta
  function ricampiona(P, N) {
    if (!P.length) return [];
    var cum = [0], L = 0, i;
    for (i = 1; i < P.length; i++) { L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); cum.push(L); }
    var tot = 0; P.forEach(function (p) { tot += p.w; });
    if (L < 1e-4) return [{ x: P[0].x, y: P[0].y, w: tot }];
    var n = Math.min(N, Math.max(2, Math.ceil(L / .01))), out = [], j = 0;
    for (var k = 0; k < n; k++) {
      var s = L * k / (n - 1);
      while (j < P.length - 2 && cum[j + 1] < s) j++;
      var t = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
      out.push({ x: P[j].x + (P[j + 1].x - P[j].x) * t, y: P[j].y + (P[j + 1].y - P[j].y) * t, w: 0 });
    }
    for (i = 0; i < P.length; i++) out[Math.round(cum[i] / L * (n - 1))].w += P[i].w;
    return out;
  }
  function inquadra(P) {                          // la traccia viene centrata nel riquadro (e allargata se è troppo stretta)
    if (!P.length) return P;
    var x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    P.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    var kx = Math.min(.86 / Math.max(x1 - x0, 1e-3), 1.8), ky = Math.min(.9 / Math.max(y1 - y0, 1e-3), 1.8), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return P.map(function (p) { return { x: .5 + (p.x - cx) * kx, y: .5 + (p.y - cy) * ky, w: p.w }; });
  }
  // l'opera guardata più a lungo; se nessuna è stata guardata davvero (almeno 2 secondi), la croce della home
  function scelta() { var m = 0; attenzione.forEach(function (v, i) { if (v > attenzione[m]) m = i; }); return attenzione[m] >= 8 ? m : 0; }
  function fotografa() {                         // lo stato della visita in questo momento, già quantizzato
    var adesso = new Date();
    var giorno = Math.round((Date.UTC(adesso.getFullYear(), adesso.getMonth(), adesso.getDate()) - Date.UTC(2026, 0, 1)) / 864e5);
    var Q = inquadra(ricampiona(punti, 32)).map(function (p) {
      return { x: Math.round(Math.max(0, Math.min(1, p.x)) * 31), y: Math.round(Math.max(0, Math.min(1, p.y)) * 63), w: Math.min(15, Math.round(Math.log2(1 + p.w) * 2.2)) };
    });
    return { giorno: giorno, minuti: adesso.getHours() * 60 + adesso.getMinutes(), durata: Math.round((Date.now() - inizio) / 1000),
             opere: opereAperte, foto: scelta(), Q: Q };
  }
  // i campi stanno uno dopo l'altro in bit, poi diventano caratteri sicuri per un link (64 simboli)
  function codifica(D) {
    var bit = [];
    function metti(v, n) { v = Math.max(0, Math.min((1 << n) - 1, Math.round(v))); for (var i = n - 1; i >= 0; i--) bit.push((v >> i) & 1); }
    metti(D.giorno, 12); metti(D.minuti, 11); metti(D.durata / 2, 12); metti(D.opere, 6); metti(D.foto, 4); metti(D.Q.length, 6);
    D.Q.forEach(function (p) { metti(p.x, 5); metti(p.y, 6); metti(p.w, 4); });
    while (bit.length % 6) bit.push(0);
    var c = "2";
    for (var i = 0; i < bit.length; i += 6) c += B64[bit[i] << 5 | bit[i + 1] << 4 | bit[i + 2] << 3 | bit[i + 3] << 2 | bit[i + 4] << 1 | bit[i + 5]];
    return c;
  }
  function decodifica(c) {
    if (!/^2[A-Za-z0-9_-]{9,90}$/.test(c)) return null;
    var bit = [], k = 0;
    for (var i = 1; i < c.length; i++) { var v = B64.indexOf(c[i]); for (var b = 5; b >= 0; b--) bit.push((v >> b) & 1); }
    function leggi(n) { var v = 0; for (var i = 0; i < n; i++) v = v * 2 + (bit[k++] || 0); return v; }
    var D = { giorno: leggi(12), minuti: leggi(11), durata: leggi(12) * 2, opere: leggi(6), foto: leggi(4), Q: [] }, n = leggi(6);
    if (D.minuti > 1439 || n > 32 || k + n * 15 > bit.length || D.foto >= OPERE.length) return null;
    for (var j = 0; j < n; j++) D.Q.push({ x: leggi(5), y: leggi(6), w: leggi(4) });
    return D;
  }
  function impronta(c) {                         // il numero del vestigio nasce dalla traccia stessa
    var h = 2166136261;
    for (var i = 0; i < c.length; i++) { h ^= c.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function casuale(seme) {                       // caratteri sempre uguali per la stessa traccia
    return function () { seme |= 0; seme = seme + 0x6D2B79F5 | 0; var t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- 3. l'opera sotto la soglia e il passaggio che la fa affiorare ---------- */
  var CORPO = 9;                                  // corpo dei caratteri, in unità della card (540 x 720)
  var immagini = {}, toni = {};
  function carica(i) {
    if (!immagini[i]) immagini[i] = new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = OPERE[i].src; });
    return immagini[i];
  }
  function cella(ctx) { ctx.font = "600 " + CORPO + "px " + FONT; return { cw: Math.round(ctx.measureText("0").width * 1.6), ch: Math.round(CORPO * 1.6) }; }
  function tonoFoto(i, img, C, R) {              // la foto in C x R celle: il buio della foto diventa luce, come nella home
    var k = i + ":" + C + "x" + R; if (toni[k]) return toni[k];
    var t = new Float32Array(C * R);
    if (img) {
      var S2 = 3, c = document.createElement("canvas"); c.width = C * S2; c.height = R * S2;
      var x = c.getContext("2d", { willReadFrequently: true }), asp = (C * cellaW) / (R * cellaH), iw = img.naturalWidth, ih = img.naturalHeight;
      var sw = iw, sh = ih; if (iw / ih > asp) sw = ih * asp; else sh = iw / asp;
      var f = FUOCO[i] == null ? .5 : FUOCO[i], sx = Math.min(iw - sw, Math.max(0, f * iw - sw / 2)), sy = (ih - sh) / 2;
      x.imageSmoothingQuality = "high"; x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      var d = x.getImageData(0, 0, c.width, c.height).data;
      for (var r = 0; r < R; r++) for (var q = 0; q < C; q++) {
        var s = 0;
        for (var yy = 0; yy < S2; yy++) for (var xx = 0; xx < S2; xx++) { var j = ((r * S2 + yy) * c.width + q * S2 + xx) * 4; s += (d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11) / 255; }
        t[r * C + q] = s / (S2 * S2);
      }
      var o = Array.from(t).sort(function (a, b) { return a - b; }), lo = o[(o.length * .01) | 0], hi = o[(o.length * .99) | 0];
      for (var z = 0; z < t.length; z++) t[z] = Math.pow(1 - Math.min(1, Math.max(0, (t[z] - lo) / (hi - lo || 1))), 1.6);
    }
    return (toni[k] = t);
  }
  var cellaW = 9, cellaH = 14;
  // Dove passa la traccia l'immagine affiora. Il passaggio si calcola su blocchi quasi quadrati (3 x 2 celle):
  // M = quanto affiora (0–1), O = quando (ordine lungo il percorso, per l'animazione).
  function passaggio(Q, BCv, BRv, BC, BR, asp) {
    var M = new Float32Array(BC * BR), O = new Float32Array(BC * BR).fill(1), mc = .8, mr = .8, n = Q.length;
    function dove(p) { return { c: mc + p.x / 31 * (BCv - 1 - 2 * mc), r: mr + p.y / 63 * (BRv - 1 - 2 * mr) }; }
    function disco(cx, cy, rag, quando) {
      var k = Math.ceil(rag + 1.5);
      for (var dy = -k; dy <= k; dy++) for (var dx = -k; dx <= k; dx++) {
        var c = Math.round(cx) + dx, r = Math.round(cy) + dy; if (c < 0 || r < 0 || c >= BC || r >= BR) continue;
        var d = Math.hypot((c - cx) * asp, r - cy), v = Math.max(0, Math.min(1, (rag - d) / 2 + .5));
        var i = r * BC + c; if (v > M[i]) M[i] = v; if (v > .2 && quando < O[i]) O[i] = quando;
      }
    }
    var prima = null;
    Q.forEach(function (p, i) {
      var q = dove(p), quando = n > 1 ? i / (n - 1) : 0;
      if (prima) {                               // il percorso: una fascia di un paio di blocchi
        var passi = Math.ceil(Math.max(Math.abs(q.c - prima.c), Math.abs(q.r - prima.r)) * 2) + 1;
        for (var s = 0; s <= passi; s++) disco(prima.c + (q.c - prima.c) * s / passi, prima.r + (q.r - prima.r) * s / passi, 1.7, quando);
      } else disco(q.c, q.r, 1.7, quando);
      if (p.w > 0) {                             // le soste: l'immagine affiora di più, tanto più quanto ci si è fermati
        var tempo = Math.pow(2, p.w / 2.2) - 1;
        disco(q.c, q.r, 1.7 + Math.min(4, Math.sqrt(tempo) * .5), quando);
      }
      prima = q;
    });
    return { M: M, O: O };
  }
  // i colori medi della foto, blocco per blocco (pixel grandi) e mezzo blocco per mezzo blocco (pixel piccoli)
  var medie = {};
  function mediaFoto(i, img, BC, BR, sx, sy, sw, sh) {
    var k = i + ":" + BC + "x" + BR; if (medie[k]) return medie[k];
    function campiona(w, h) {
      var c = document.createElement("canvas"); c.width = w * 4; c.height = h * 4;
      var x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high";
      x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      var d = x.getImageData(0, 0, c.width, c.height).data, out = new Uint8ClampedArray(w * h);
      for (var r = 0; r < h; r++) for (var q = 0; q < w; q++) {
        var s = 0;
        for (var yy = 0; yy < 4; yy++) for (var xx = 0; xx < 4; xx++) { var j = ((r * 4 + yy) * c.width + q * 4 + xx) * 4; s += d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11; }
        out[r * w + q] = s / 16;
      }
      return out;
    }
    return (medie[k] = { grandi: campiona(BC, BR), piccoli: campiona(BC * 2, BR * 2) });
  }
  // disegna nel riquadro (ox, oy, W, H) in unità della card; p = avanzamento della composizione (0–1).
  // Sotto: l'opera intera in caratteri, appena percepibile (sotto la soglia).
  // Lungo il passaggio la fotografia affiora per gradi: caratteri → pixel grandi → pixel piccoli → foto nitida.
  function opera(ctx, D, img, ox, oy, W, Hh, p) {
    var m = cella(ctx); cellaW = m.cw; cellaH = m.ch;
    var C = Math.floor(W / m.cw), R = Math.floor(Hh / m.ch), V = tonoFoto(D.foto, img, C, R), rnd = casuale(D.seme);
    var bw = m.cw * 3, bh = m.ch * 2, BC = Math.ceil(C / 3), BR = Math.ceil(R / 2), P = passaggio(D.Q, C / 3, R / 2, BC, BR, bw / bh);
    var x0 = ox + (W - C * m.cw) / 2, y0 = oy + (Hh - R * m.ch) / 2, gw = C * m.cw, gh = R * m.ch;
    var L = new Float32Array(BC * BR);                                 // a che punto è ogni blocco, adesso
    for (var b = 0; b < L.length; b++) L[b] = P.M[b] * Math.max(0, Math.min(1, (p - P.O[b] * .7) / .3));
    var NUM = "0123456789", LET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    function car(r) { return r < .7 ? NUM[(r / .7 * 10) | 0] : LET[((r - .7) / .3 * LET.length) | 0]; }
    ctx.textBaseline = "top";
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var i = r * C + c, v = V[i], lettera = car(rnd()), l = L[((r / 2) | 0) * BC + ((c / 3) | 0)];
      if (img && l >= .3) continue;                                      // qui c'è già la foto (in pixel o nitida)
      var bordo = Math.min(1, Math.min(c, C - 1 - c) / (C * .1), Math.min(r, R - 1 - r) / (R * .1));
      var g = (13 + v * 19) * Math.max(.35, bordo);                     // l'opera intera, appena percepibile
      if (l > 0) { g += ((p < 1 ? 210 : 120) - g) * Math.min(1, l / .3); if (p < 1) lettera = car(Math.random()); }   // sta per affiorare: i caratteri si accendono (poi restano appena più chiari, sulla soglia)
      if (g < 7) continue;
      var gg = Math.round(g); ctx.fillStyle = "rgb(" + gg + "," + gg + "," + gg + ")";
      ctx.fillText(lettera, x0 + c * m.cw, y0 + r * m.ch);
    }
    if (!img) return;
    var iw = img.naturalWidth, ih = img.naturalHeight, asp = (BC * bw) / (BR * bh), sw = iw, sh = ih;
    if (iw / ih > asp) sw = ih * asp; else sh = iw / asp;
    var f = FUOCO[D.foto] == null ? .5 : FUOCO[D.foto], sx = Math.min(iw - sw, Math.max(0, f * iw - sw / 2)), sy = (ih - sh) / 2;
    var A = mediaFoto(D.foto, img, BC, BR, sx, sy, sw, sh);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, gw, gh); ctx.clip();
    var nitidi = [];
    for (var br = 0; br < BR; br++) for (var bc = 0; bc < BC; bc++) {
      var lv = L[br * BC + bc], X = x0 + bc * bw, Y = y0 + br * bh, g2;
      if (lv < .3) continue;
      if (lv < .55) {                                                    // pixel grandi: un colore per blocco
        g2 = A.grandi[br * BC + bc]; ctx.fillStyle = "rgb(" + g2 + "," + g2 + "," + g2 + ")"; ctx.fillRect(X, Y, bw + .3, bh + .3);
      } else if (lv < .8) {                                              // pixel piccoli: quattro per blocco
        for (var sy2 = 0; sy2 < 2; sy2++) for (var sx2 = 0; sx2 < 2; sx2++) {
          g2 = A.piccoli[(br * 2 + sy2) * BC * 2 + bc * 2 + sx2]; ctx.fillStyle = "rgb(" + g2 + "," + g2 + "," + g2 + ")";
          ctx.fillRect(X + sx2 * bw / 2, Y + sy2 * bh / 2, bw / 2 + .3, bh / 2 + .3);
        }
      } else nitidi.push([X, Y]);
    }
    if (nitidi.length) {                                                 // la foto nitida, solo nei blocchi arrivati in fondo
      ctx.beginPath(); nitidi.forEach(function (q) { ctx.rect(q[0], q[1], bw + .3, bh + .3); }); ctx.clip();
      ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, sx, sy, sw, sh, x0, y0, BC * bw, BR * bh);
    }
    ctx.restore();
  }

  /* ---------- 4. la card ---------- */
  var W = 540, H = 720, S = 2;                    // unità della card; il canvas è a doppia risoluzione
  var tracciato = document.getElementById("tracciato-logo");
  var logo = tracciato ? new Path2D(tracciato.getAttribute("d")) : null;
  function due(n) { return (n < 10 ? "0" : "") + n; }
  function datiRiga(D) {
    var g = new Date(Date.UTC(2026, 0, 1) + D.giorno * 864e5), d = D.durata, t;
    t = d < 60 ? d + " s" : d < 3600 ? Math.floor(d / 60) + " min " + due(d % 60) + " s" : Math.floor(d / 3600) + " h " + due(Math.floor(d % 3600 / 60)) + " min";
    var parti = [OPERE[D.foto].titolo, due(g.getUTCDate()) + "." + due(g.getUTCMonth() + 1) + "." + g.getUTCFullYear(), due(Math.floor(D.minuti / 60)) + ":" + due(D.minuti % 60), t];
    if (D.opere) parti.push(T.opere(D.opere));
    return parti.join("  ·  ");
  }
  function link(codice) { return location.href.split("#")[0].replace(/index\.html$/, "") + "#v=" + codice; }
  function spaziatura(ctx, v) { if ("letterSpacing" in ctx) ctx.letterSpacing = v; }
  function disegnaCarta(cv, D, img, p) {
    var ctx = cv.getContext("2d");
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    opera(ctx, D, img, 32, 92, 476, 448, p);
    var t = Math.max(0, Math.min(1, (p - .45) / .4));            // i testi arrivano dopo la traccia
    ctx.globalAlpha = t;
    ctx.save(); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.strokeRect(.5, .5, W - 1, H - 1); ctx.restore();
    if (logo) { ctx.save(); ctx.translate(32, 32); ctx.scale(150 / 1800, 150 / 1800); ctx.fillStyle = "#fff"; ctx.fill(logo, "evenodd"); ctx.restore(); }
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "right";
    ctx.font = "400 11px " + TESTO; spaziatura(ctx, ".6px");
    ctx.fillStyle = "#757575"; var num = String(D.numero).padStart(4, "0");
    ctx.fillText(T.numero + " ", W - 32 - ctx.measureText(num).width, 63);
    ctx.fillStyle = "#fff"; ctx.fillText(num, W - 32, 63);
    ctx.textAlign = "left"; spaziatura(ctx, "-.3px");
    ctx.font = "400 22px " + TESTO; ctx.fillStyle = "#fff";
    ctx.fillText(T.frase[0], 32, 618); ctx.fillText(T.frase[1], 32, 642);   // interlinea 24 su corpo 22
    ctx.font = "400 10px " + TESTO; spaziatura(ctx, ".3px"); ctx.fillStyle = "#757575"; ctx.fillText(datiRiga(D).toUpperCase(), 32, 688);
    // il QR: moduli bianchi sul nero, come la card
    var qa = Math.max(0, Math.min(1, (p - .7) / .3)); ctx.globalAlpha = t * qa;
    var n = D.qr.getModuleCount(), lato = 104, mod = lato / n, qx = W - 32 - lato, qy = 562;
    ctx.fillStyle = "#fff";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (D.qr.isDark(r, c)) ctx.fillRect(qx + c * mod, qy + r * mod, mod + .02, mod + .02);
    ctx.globalAlpha = t; ctx.textAlign = "right"; ctx.font = "400 10px " + TESTO; spaziatura(ctx, ".2px"); ctx.fillStyle = "#757575";
    ctx.fillText(T.qr, W - 32, 688);
    ctx.globalAlpha = 1; ctx.textAlign = "left"; spaziatura(ctx, "0px");
  }
  function prepara(D, codice) {
    D.codice = codice; D.seme = impronta(codice); D.numero = D.seme % 9999 + 1; D.link = link(codice);
    var q = qrcode(0, "L"); q.addData(D.link); q.make(); D.qr = q;
    return D;
  }

  /* ---------- 5. la finestra della card ---------- */
  var box = document.getElementById("carta"), velo = box.querySelector(".velo"), cv = box.querySelector(".card");
  var sopraTesto = box.querySelector(".sopra"), azioni = box.querySelector(".azioni");
  var bLascia = box.querySelector(".lascia"), bScarica = box.querySelector(".scarica"), bCondividi = box.querySelector(".condividi"), bChiudi = box.querySelector(".chiudi");
  var corrente = null, immagine = null, anima = 0;
  cv.width = W * S; cv.height = H * S;
  function misuraCarta() {
    var spazio = innerHeight - (innerWidth <= 800 ? 120 : 150), larg = Math.min(innerWidth - 40, spazio * W / H, 600);
    cv.style.width = larg + "px"; cv.style.height = larg * H / W + "px";
  }
  addEventListener("resize", function () { if (cartaAperta) misuraCarta(); });
  if (navigator.share) bCondividi.hidden = false;
  function apri(D, ricevuta) {
    if (cartaAperta) return; cartaAperta = true; corrente = D; immagine = null;
    sopraTesto.hidden = !ricevuta; bLascia.hidden = !ricevuta;
    cv.setAttribute("aria-label", (EN ? "Vestige no. " : "Vestigio n. ") + D.numero + ". " + T.frase.join(" ") + " " + datiRiga(D));
    misuraCarta();
    document.body.classList.add("bloccato"); if (window.lenis) lenis.stop();
    gsap.set(box, { visibility: "visible" });
    gsap.to(velo, { opacity: 1, duration: fermo ? 0 : .5, ease: "power2.out" });
    gsap.fromTo(cv, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: fermo ? 0 : .7, ease: "power3.out" });
    gsap.fromTo([sopraTesto, azioni], { opacity: 0 }, { opacity: 1, duration: fermo ? 0 : .5, delay: fermo ? 0 : 1.6 });
    var caratteri = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("400 22px " + TESTO), document.fonts.load("600 9px " + FONT)]) : Promise.resolve();
    Promise.all([caratteri.catch(function () {}), carica(D.foto)]).then(function (r) {
      immagine = r[1];
      var t0 = performance.now(), durata = fermo ? 0 : 2600, mio = ++anima;
      (function passo(ora) {
        if (mio !== anima) return;
        var p = durata ? Math.min(1, (ora - t0) / durata) : 1;
        disegnaCarta(cv, D, immagine, p);
        if (p < 1) requestAnimationFrame(passo);
      })(t0);
    });
  }
  function chiudi() {
    if (!cartaAperta) return; anima++;
    gsap.to([sopraTesto, azioni, cv], { opacity: 0, duration: fermo ? 0 : .3 });
    gsap.to(velo, { opacity: 0, duration: fermo ? 0 : .5, onComplete: function () {
      gsap.set(box, { visibility: "hidden" }); cartaAperta = false;
      document.body.classList.remove("bloccato"); if (window.lenis) lenis.start();
    } });
  }
  velo.addEventListener("click", chiudi);
  bChiudi.addEventListener("click", chiudi);
  addEventListener("keydown", function (e) { if (e.key === "Escape") chiudi(); });
  bLascia.addEventListener("click", function () {
    history.replaceState(null, "", location.pathname + location.search);
    chiudi(); if (window.lenis) lenis.scrollTo(0, { immediate: true }); else scrollTo(0, 0);
  });
  function nomeFile() { return T.file + String(corrente.numero).padStart(4, "0") + ".png"; }
  function immagineFinale(fatto) { anima++; disegnaCarta(cv, corrente, immagine, 1); cv.toBlob(fatto, "image/png"); }
  bScarica.addEventListener("click", function () {
    immagineFinale(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nomeFile();
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  });
  bCondividi.addEventListener("click", function () {
    var dati = { title: "in/vestigi", text: T.frase.join(" "), url: corrente.link };
    immagineFinale(function (b) {
      var f = b && typeof File === "function" ? new File([b], nomeFile(), { type: "image/png" }) : null;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) dati.files = [f];
      navigator.share(dati).catch(function () {});
    });
  });

  /* ---------- 6. la sezione in fondo alla pagina: la traccia che cresce ---------- */
  var anteprima = document.querySelector("#vestigio .anteprima"), visibile = false;
  function disegnaAnteprima() {
    var r = anteprima.getBoundingClientRect(); if (!r.width) return;
    var D = fotografa(); D.seme = 20261221;      // seme fisso: i caratteri non cambiano a ogni aggiornamento
    carica(D.foto).then(function (img) {
      var dpr = Math.min(devicePixelRatio || 1, 2), sc = r.width / 476;
      anteprima.width = Math.round(r.width * dpr); anteprima.height = Math.round(r.height * dpr);
      var ctx = anteprima.getContext("2d"); ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, 476, 448);
      opera(ctx, D, img, 0, 0, 476, 448, 1);
    });
  }
  if (anteprima) {
    new IntersectionObserver(function (v) { visibile = v[0].isIntersecting; if (visibile) disegnaAnteprima(); }).observe(anteprima);
    setInterval(function () { if (visibile && !cartaAperta) disegnaAnteprima(); }, 1000);
    addEventListener("resize", function () { if (visibile) disegnaAnteprima(); });
  }
  var prendi = document.querySelector("#vestigio .prendi");
  if (prendi) prendi.addEventListener("click", function () { var D = fotografa(), c = codifica(D); apri(prepara(D, c), false); });

  /* ---------- 7. chi arriva da un QR: vede la card di qualcun altro ---------- */
  var m = location.hash.match(/^#v=([A-Za-z0-9_-]+)$/);
  if (m) {
    var ricevuta = decodifica(m[1]);
    if (ricevuta) {
      prepara(ricevuta, m[1]);
      (function aspetta() { if (document.getElementById("loader")) return setTimeout(aspetta, 120); apri(ricevuta, true); })();
    }
  }

  return { opera: function (i) { opereAperte++; if (i >= 0) aperta = i; }, punti: function () { return punti; },
           attenzione: function () { return attenzione; }, codifica: codifica, decodifica: decodifica, fotografa: fotografa };
})();
