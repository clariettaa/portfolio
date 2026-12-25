/* ══════════════════════════════════════════════════════════════════
   in/vestigi — neve (versione natalizia della home)
   Cade la neve e si accumula, morbida, sul logo in/vestigi e sul fondo.
   Trascinando sulla neve si fa rotolare una palla che diventa più grande;
   le palle si possono prendere, lanciare e impilare: due o tre una sopra
   l'altra diventano un pupazzo, numerato come tutto nel sito.
   Resta accesa fino a Capodanno compreso: dal 2 gennaio 2027 si spegne da
   sola e il sito torna normale, senza toccare niente (il controllo della
   data lo fa il browser di chi visita, quindi vale anche su GitHub Pages).
   Dopo si può cancellare la cartella natale/ e la sua riga in index.html.
   Per provarla fuori periodo: index.html?neve ; per spegnerla: index.html?neve=0
   Usa le variabili globali della pagina: EN, fermo.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  var q = new URLSearchParams(location.search).get("neve"), oggi = new Date();
  var periodo = oggi >= new Date(2026, 11, 1) && oggi < new Date(2027, 0, 2);   // dal 1° dicembre 2026 a Capodanno compreso
  if (q === "0" || (q === null && !periodo) || window.fermo) return;

  var home = document.getElementById("home"), svg = home && home.querySelector("h1 svg"), titolo = home && home.querySelector(".titolo");
  if (!home || !svg) return;
  var tracciato = svg.querySelector("path"), LOGO = new Path2D(tracciato.getAttribute("d"));
  var TESTO = "neue-haas-grotesk-text, 'Neue Haas Grotesk Text', 'Helvetica Neue', Arial, sans-serif";
  var T = EN ? { aiuto: "Drag across the snow to roll a ball · stack them", pupazzo: "SNOWMAN NO. " }
             : { aiuto: "Trascina sulla neve per fare una palla · impilale", pupazzo: "PUPAZZO N. " };

  svg.style.pointerEvents = "none";   // con la neve il logo della home non si scioglie: la neve si posa sulla sua forma
  var cv = document.createElement("canvas"); cv.className = "neve"; cv.setAttribute("aria-hidden", "true");
  var aiuto = document.createElement("p"); aiuto.className = "neve-aiuto"; aiuto.textContent = T.aiuto;
  home.appendChild(cv); home.appendChild(aiuto);
  var st = document.createElement("style");
  st.textContent = "#home .neve{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}" +
    "#home .neve-aiuto{position:absolute;left:0;right:0;text-align:center;z-index:4;font-size:11px;text-transform:uppercase;color:#9a9a9a;" +
    "opacity:0;transition:opacity .8s;pointer-events:none;margin:0}#home .neve-aiuto.su{opacity:1}" +
    "body.neve-presa,body.neve-presa *{cursor:grabbing!important;user-select:none}#home{-webkit-user-select:none;user-select:none}";
  document.head.appendChild(st);

  var ctx = cv.getContext("2d"), dpr = 1, W = 0, H = 0, B = 3;      // B: larghezza delle colonne in cui si calcola la neve
  var cols = 0, sup = null, alt = null, logoCol = null, capLogo = 30, capFondo = 20, baseLogoTop = 0;
  var coperto = null, fiocchi = [], palle = [], pupazzi = {}, contaPupazzi = 0, presa = null, idPalla = 0, attivo = false, visibile = true, partenza = 0;
  var tel = function () { return innerWidth <= 800; };

  /* ---------- superfici: la cima del logo, colonna per colonna, e il fondo della home ---------- */
  function misura() {
    var vecchiaW = W, r = home.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr;
    cols = Math.ceil(W / B);
    var sr = svg.getBoundingClientRect(), lx = sr.left - r.left, ly = sr.top - r.top, lw = sr.width, lh = sr.height;
    var s = Math.min(lw / 1800, lh / 395), ox = lx + (lw - 1800 * s) / 2, oy = ly + (lh - 395 * s) / 2;
    var off = document.createElement("canvas"); off.width = W; off.height = Math.ceil(oy + 395 * s + 2);
    var o = off.getContext("2d", { willReadFrequently: true });
    o.setTransform(s, 0, 0, s, ox, oy); o.fill(LOGO, "evenodd");
    var dati = o.getImageData(0, 0, off.width, off.height).data;
    var nuovaSup = new Float32Array(cols), nuovaLogo = new Uint8Array(cols);
    var y0 = Math.max(0, Math.floor(oy)), y1 = off.height;
    for (var c = 0; c < cols; c++) {
      nuovaSup[c] = H;
      cerca: for (var y = y0; y < y1; y++) for (var x = c * B; x < Math.min(W, c * B + B); x++) {
        if (dati[(y * off.width + x) * 4 + 3] > 120) { nuovaSup[c] = y; nuovaLogo[c] = 1; break cerca; }
      }
    }
    baseLogoTop = sr.top - r.top; spostamento = spostamentoPrima = 0;                          // per seguire il logo quando la pagina scorre (rispetto alla home)
    capLogo = Math.max(10, lh * .12); capFondo = tel() ? 12 : 22;
    if (!alt || vecchiaW !== W) alt = new Float32Array(cols);  // cambia la larghezza: la neve riparte
    sup = nuovaSup; logoCol = nuovaLogo;
    aiuto.style.top = Math.max(70, (oy - 30)) + "px";
  }
  // di quanto si è spostato il logo (all'uscita dalla home sale e sfuma) e quanto è visibile
  var spostamento = 0, spostamentoPrima = 0, opacitaLogo = 1;
  function seguiLogo() {
    var r = svg.getBoundingClientRect(), h = home.getBoundingClientRect(); spostamento = (r.top - h.top) - baseLogoTop;
    opacitaLogo = titolo ? parseFloat(getComputedStyle(titolo).opacity) : 1;
  }
  function superficie(c) { return logoCol[c] ? sup[c] + spostamento : H; }
  function livello(c) { c = Math.max(0, Math.min(cols - 1, c)); return superficie(c) - alt[c]; }   // dove sta la cima della neve
  function limite(c) { return logoCol[c] ? capLogo : capFondo; }

  /* ---------- fiocchi ---------- */
  function nuovoFiocco(sopra) {
    var z = Math.random();
    return { x: Math.random() * W, y: sopra ? -10 - Math.random() * H * .2 : Math.random() * H, v: .7 + z * 1.6, s: 1.6 + z * 2.6,
             a: .35 + z * .6, f: Math.random() * 6.28, w: .3 + Math.random() * .8 };
  }
  function deposita(c, quanto) {                          // la neve si posa su una colonna e un po' sulle vicine
    for (var k = -1; k <= 1; k++) {
      var i = c + k; if (i < 0 || i >= cols || (coperto && coperto[i])) continue;
      var q2 = k ? quanto * .45 : quanto;
      if (alt[i] < limite(i)) alt[i] = Math.min(limite(i), alt[i] + q2);
    }
  }

  /* ---------- palle ---------- */
  function disegnaPalla(p) {                              // palla di neve morbida: luce in alto a sinistra, ombra fredda in basso a destra
    var g = ctx.createRadialGradient(p.x - p.r * .38, p.y - p.r * .42, p.r * .08, p.x, p.y, p.r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(.55, "#f2f5f9"); g.addColorStop(.85, "#dbe2ea"); g.addColorStop(1, "#c3ccd7");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  var fiocco = (function () {                             // un fiocco: un puntino tondo con il bordo sfumato
    var c = document.createElement("canvas"); c.width = c.height = 32; var g = c.getContext("2d");
    var gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.45, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c;
  })();
  function nuovaPalla(x, y, r) { var p = { id: ++idPalla, x: x, y: y, vx: 0, vy: 0, r: r, a: Math.PI * r * r, presa: false, giu: null }; palle.push(p);
    if (palle.length > 9) { var vecchia = palle.find(function (b) { return !b.presa; }); if (vecchia) vecchia.sciogli = true; }
    return p; }
  // una palla ferma «si addormenta»: non viene più spinta di qualche decimo di pixel a ogni giro, quindi niente tremolii.
  // Si risveglia se la prendi, se un'altra palla la urta, o se le manca l'appoggio sotto.
  function appoggiata(p) {
    var sotto = false;
    for (var a = Math.PI * .2; a <= Math.PI * .8; a += Math.PI / 10) {
      var px = p.x + Math.cos(a) * p.r, py = p.y + Math.sin(a) * p.r, c = Math.floor(px / B);
      if (c < 0 || c >= cols) continue;
      var d = py - livello(c); if (d > 3) return false;       // il terreno è salito dentro la palla: va sistemata
      if (d > -3) sotto = true;
    }
    if (p.y + p.r >= H - 3) sotto = true;
    if (!sotto) sotto = palle.some(function (o) { return o !== p && o.y > p.y && Math.hypot(o.x - p.x, o.y - p.y) <= o.r + p.r + 3; });
    return sotto;
  }
  function sveglia() { palle.forEach(function (p) { p.dorme = false; p.calmo = 0; p.rif = null; }); }
  function fisica(p) {
    if (p.presa) { p.calmo = 0; p.dorme = false; return; }
    if (p.dorme) { if (++p.controllo % 8 || appoggiata(p)) return; p.dorme = false; p.calmo = 0; p.rif = null; }
    // ferma = in mezzo secondo non si è spostata di più di un pixel (la velocità istantanea non basta: le correzioni la fanno oscillare)
    if (!p.rif || Math.hypot(p.x - p.rif.x, p.y - p.rif.y) > 1.2) { p.rif = { x: p.x, y: p.y }; p.calmo = 0; } else p.calmo++;
    if (p.calmo > 30) { p.dorme = true; p.controllo = 0; p.vx = p.vy = 0; p.x = p.rif.x; p.y = p.rif.y; return; }
    p.vy += .32; p.vx *= .995; p.x += p.vx; p.y += p.vy;
    // contro la neve, il logo e il fondo: punti sul bordo basso e sui fianchi della palla
    var cx = 0, cy = 0, n = 0;
    for (var a = -0.35; a <= Math.PI + 0.35; a += Math.PI / 14) {
      var px = p.x + Math.cos(a) * p.r, py = p.y + Math.sin(a) * p.r, c = Math.floor(px / B);
      if (c < 0 || c >= cols) continue;
      var L = livello(c); if (py > L) { var d = py - L; cx -= Math.cos(a) * d; cy -= Math.sin(a) * d; n++; }
    }
    if (n) {
      cx /= n; cy /= n; var len = Math.hypot(cx, cy) || 1, nx = cx / len, ny = cy / len;
      p.x += cx; p.y += cy;
      var vn = p.vx * nx + p.vy * ny; if (vn < 0) { p.vx -= vn * nx * 1.15; p.vy -= vn * ny * 1.15; }
      p.vx *= .9;                                            // attrito sulla neve
      if (Math.abs(p.vx) < .35 && !p.giu) p.vx = 0;           // ferma, non scivola all'infinito
    }
    if (p.mira && palle.indexOf(p.mira) >= 0 && p.y < p.mira.y - p.mira.r * .5) { p.vx += (p.mira.x - p.x) * .05; p.vx *= .8; }   // cade verso la palla sotto
    if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * .4; } if (p.x > W - p.r) { p.x = W - p.r; p.vx = -Math.abs(p.vx) * .4; }
    if (p.y > H - p.r) { p.y = H - p.r; p.vy = Math.min(0, p.vy) * -.2; }
  }
  function urti() {                                         // palle contro palle; chi sta sopra viene aiutato a centrarsi
    palle.forEach(function (p) { p.giu = null; });
    for (var i = 0; i < palle.length; i++) for (var j = i + 1; j < palle.length; j++) {
      var a = palle[i], b = palle[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d >= m + 2 || d === 0) continue;
      var sopra = a.y < b.y ? a : b, sotto = sopra === a ? b : a;
      if (Math.abs(sopra.x - sotto.x) < sotto.r * .95 && !sopra.presa) sopra.giu = sotto;
      if (d >= m) continue;
      if (a.dorme && b.dorme) continue;                                  // due palle ferme non si spingono più
      var va = a.presa ? a.spinta || 0 : Math.abs(a.vx) + Math.abs(a.vy), vb = b.presa ? b.spinta || 0 : Math.abs(b.vx) + Math.abs(b.vy);
      if (a.dorme && vb > 1.2) a.dorme = false; if (b.dorme && va > 1.2) b.dorme = false;   // un urto vero la risveglia
      var nx = dx / d, ny = dy / d, sov = m - d, ma = a.presa || a.dorme ? 1e9 : a.a, mb = b.presa || b.dorme ? 1e9 : b.a, ta = mb / (ma + mb), tb = ma / (ma + mb);
      a.x -= nx * sov * ta; a.y -= ny * sov * ta; b.x += nx * sov * tb; b.y += ny * sov * tb;
      var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rv < 0) { var imp = -rv * 1.05; a.vx -= nx * imp * ta; a.vy -= ny * imp * ta; b.vx += nx * imp * tb; b.vy += ny * imp * tb; }
      if (sopra.giu === sotto && !sopra.dorme) { sopra.x += (sotto.x - sopra.x) * .08; sopra.vx = sotto.vx; }   // si appoggia al centro, come quando si costruisce davvero
    }
  }

  /* ---------- prendere la neve e le palle ---------- */
  function locale(e) { var r = home.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function pallaSotto(x, y) { for (var i = palle.length - 1; i >= 0; i--) { var p = palle[i]; if (Math.hypot(p.x - x, p.y - y) < p.r + 8) return p; } return null; }
  function neveSotto(x, y) {
    var c = Math.floor(x / B);
    for (var k = -3; k <= 3; k++) { var i = c + k; if (i < 0 || i >= cols || alt[i] < 1.5) continue; if (y >= livello(i) - 16 && y <= superficie(i) + 8) return true; }
    return false;
  }
  var ultimo = null, vel = { x: 0, y: 0 };
  home.addEventListener("pointerdown", function (e) {
    if (!attivo || (e.button && e.button !== 0)) return;
    var p = locale(e), b = pallaSotto(p.x, p.y);
    if (!b && !neveSotto(p.x, p.y)) return;
    if (!b) b = nuovaPalla(p.x, p.y, 5);
    sveglia(); b.presa = true; b.vx = b.vy = 0; presa = { palla: b, id: e.pointerId, dx: b.x - p.x, dy: b.y - p.y };
    ultimo = p; vel = { x: 0, y: 0 };
    document.body.classList.add("neve-presa"); aiuto.classList.remove("su"); aiuto.dataset.fatto = "1";
    e.preventDefault();
  });
  home.addEventListener("touchstart", function (e) { if (presa) e.preventDefault(); }, { passive: false });   // sul telefono: la pagina non scorre mentre si fa la palla
  home.addEventListener("touchmove", function (e) { if (presa) e.preventDefault(); }, { passive: false });
  addEventListener("pointermove", function (e) {
    if (!presa || e.pointerId !== presa.id) return;
    var p = locale(e), b = presa.palla, mx = p.x - ultimo.x, my = p.y - ultimo.y;
    vel.x = vel.x * .5 + mx * .5; vel.y = vel.y * .5 + my * .5; ultimo = p;
    b.x = p.x + presa.dx; b.y = p.y + presa.dy; b.spinta = Math.abs(mx) + Math.abs(my);   // serve solo a capire se urta le altre
    // rotolando sulla neve la palla la raccoglie e cresce
    var strada = Math.hypot(mx, my), max = tel() ? 42 : 66;
    if (strada > 0 && b.r < max) {
      var c0 = Math.floor((b.x - b.r) / B), c1 = Math.floor((b.x + b.r) / B), preso = 0;
      for (var c = Math.max(0, c0); c <= Math.min(cols - 1, c1); c++) {
        if (alt[c] <= 0 || b.y + b.r < livello(c) - 4 || b.y - b.r > superficie(c)) continue;
        var t = Math.min(alt[c], .08 * strada + .03); alt[c] -= t; preso += t * B * 2.6;
      }
      if (preso) { b.a += preso; b.r = Math.min(max, Math.sqrt(b.a / Math.PI)); }
    }
  });
  function lascia(e) {
    if (!presa || (e && e.pointerId !== presa.id)) return;
    var b = presa.palla; b.presa = false; b.vx = Math.max(-18, Math.min(18, vel.x)); b.vy = Math.max(-18, Math.min(18, vel.y));
    // lasciata sopra un'altra palla, ci cade sopra
    b.mira = null; var meglio = 1e9;
    palle.forEach(function (o) { if (o === b || o.y <= b.y) return; var dx = Math.abs(o.x - b.x); if (dx < o.r + b.r * .8 && dx < meglio) { meglio = dx; b.mira = o; } });
    presa = null; document.body.classList.remove("neve-presa");
  }
  addEventListener("pointerup", lascia); addEventListener("pointercancel", lascia);

  /* ---------- pupazzi: due o tre palle impilate, ferme ---------- */
  function trovaPupazzi() {
    var visti = {};
    palle.forEach(function (top) {
      if (top.presa || palle.some(function (o) { return o.giu === top; })) return;        // si parte dalla palla più in alto
      var catena = [top], cur = top;
      while (cur.giu && catena.length < 4) { cur = cur.giu; catena.push(cur); }
      if (catena.length < 2) return;
      var ferma = catena.every(function (p) { return p.dorme || (p.calmo || 0) > 12; });
      if (!ferma) return;
      var chiave = String(catena[catena.length - 1].id);          // il numero va alla palla di base: aggiungendo la testa resta lo stesso pupazzo
      if (!pupazzi[chiave]) pupazzi[chiave] = { n: ++contaPupazzi, nato: performance.now() };
      visti[chiave] = catena;
    });
    return visti;
  }
  function tondo(x, y, r, colore) { ctx.fillStyle = colore; ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2); ctx.fill(); }
  function decora(catena, info) {
    var testa = catena[0], corpo = catena[1], r = testa.r;
    tondo(testa.x - r * .32, testa.y - r * .2, r * .085, "#1a1a1a"); tondo(testa.x + r * .32, testa.y - r * .2, r * .085, "#1a1a1a");   // occhi di carbone
    for (var m = -2; m <= 2; m++) tondo(testa.x + m * r * .15, testa.y + r * .34 + (2 - Math.abs(m)) * r * .05, r * .045, "#2a2a2a"); // sorriso
    ctx.fillStyle = "#ee8a2b"; ctx.beginPath();                                                                                      // naso a carota
    ctx.moveTo(testa.x - r * .02, testa.y - r * .05); ctx.lineTo(testa.x + r * .62, testa.y + r * .06); ctx.lineTo(testa.x - r * .02, testa.y + r * .13); ctx.closePath(); ctx.fill();
    var rc = corpo.r;
    for (var b = 0; b < 3; b++) tondo(corpo.x, corpo.y - rc * .42 + b * rc * .38, rc * .07, "#2a2a2a");                             // bottoni
    ctx.strokeStyle = "#6e4a2c"; ctx.lineCap = "round"; ctx.lineWidth = Math.max(2, rc * .06);                                       // braccia di legno
    [-1, 1].forEach(function (lato) {
      var ax = corpo.x + lato * rc * .82, ay = corpo.y - rc * .2, bx = corpo.x + lato * rc * 1.75, by = corpo.y - rc * .85;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
      var mx = ax + (bx - ax) * .7, my = ay + (by - ay) * .7; ctx.moveTo(mx, my); ctx.lineTo(mx + lato * rc * .28, my + rc * .05);   // un rametto
      ctx.stroke();
    });
    // il numero, come le opere e i vestigi
    var eta = Math.min(1, (performance.now() - info.nato) / 600), txt = T.pupazzo, num = String(info.n).padStart(2, "0");
    ctx.globalAlpha = eta * opacitaLogo; ctx.font = "400 11px " + TESTO; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    var w1 = ctx.measureText(txt).width, w2 = ctx.measureText(num).width, x0 = Math.max(8, Math.min(W - w1 - w2 - 8, testa.x - (w1 + w2) / 2)), y0 = testa.y - r - 10;   // l'etichetta resta dentro lo schermo
    ctx.textAlign = "left"; ctx.fillStyle = "#757575"; ctx.fillText(txt, x0, y0); ctx.fillStyle = "#fff"; ctx.fillText(num, x0 + w1, y0);
    ctx.globalAlpha = opacitaLogo;
  }

  function tratto(a, b, liscia) {                         // un tratto di neve dalla colonna a alla b, morbido come un cuscino
    var n = b - a + 1, su = [], cima = [], alto = 1e9, basso = 0;
    for (var c = a; c <= b; c++) {
      var e = Math.min(c - a, b - c), smussa = e < 4 ? .5 + e * .125 : 1;     // verso le estremità la neve si abbassa
      su.push(superficie(c)); cima.push(superficie(c) - liscia[c] * smussa);
      alto = Math.min(alto, cima[cima.length - 1]); basso = Math.max(basso, su[su.length - 1]);
    }
    var x0 = a * B, x1 = (b + 1) * B;
    var o0 = Math.min((su[0] - cima[0]) * .7, 8), o1 = Math.min((su[n - 1] - cima[n - 1]) * .7, 8);    // quanto sporge oltre il bordo
    ctx.globalAlpha = logoCol[a] ? opacitaLogo : 1;
    var g = ctx.createLinearGradient(0, alto, 0, basso + 1);
    g.addColorStop(0, "#ffffff"); g.addColorStop(.55, "#f2f5f8"); g.addColorStop(1, "#dce3ea");
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(x0 - o0, su[0] + 1);
    var px = x0 + B / 2, py = cima[0];
    ctx.quadraticCurveTo(x0 - o0, cima[0], px, py);
    for (var i = 1; i < n; i++) {
      var nx = x0 + i * B + B / 2, ny = cima[i];
      ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2); px = nx; py = ny;
    }
    ctx.quadraticCurveTo(x1 + o1, py, x1 + o1, su[n - 1] + 1);
    for (var j = n - 1; j >= 0; j--) ctx.lineTo(x0 + j * B + B / 2, su[j] + 1.5);
    ctx.closePath(); ctx.fill();
  }

  /* ---------- il giro ---------- */
  function giro(ora) {
    requestAnimationFrame(giro);
    if (!attivo || !visibile || document.hidden) return;
    seguiLogo();
    // quando si scorre il logo sale (e sfuma): palle e pupazzi salgono con lui, senza svegliarsi né scivolare
    var dyLogo = spostamento - spostamentoPrima; spostamentoPrima = spostamento;
    if (dyLogo) palle.forEach(function (p) { if (p.presa) return; p.y += dyLogo; if (p.rif) p.rif.y += dyLogo; });
    var quanti = Math.round((tel() ? 150 : 340) * Math.min(1, (ora - partenza) / 4000));        // all'inizio comincia piano
    while (fiocchi.length < quanti) fiocchi.push(nuovoFiocco(true));
    if (!coperto || coperto.length !== cols) coperto = new Uint8Array(cols); else coperto.fill(0);
    palle.forEach(function (p) { if (p.presa) return; for (var c = Math.max(0, Math.floor((p.x - p.r) / B)); c <= Math.min(cols - 1, Math.floor((p.x + p.r) / B)); c++) if (livello(c) - (p.y + p.r) < p.r * .6) coperto[c] = 1; });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // fiocchi che cadono e si posano
    for (var i = fiocchi.length - 1; i >= 0; i--) {
      var f = fiocchi[i]; f.f += .02; f.y += f.v; f.x += Math.sin(f.f) * f.w + .15;
      if (f.x < 0) f.x += W; if (f.x >= W) f.x -= W;
      var c = Math.floor(f.x / B), presoDaPalla = false;
      for (var k = 0; k < palle.length; k++) { var p = palle[k]; if (Math.hypot(p.x - f.x, p.y - f.y) < p.r) { presoDaPalla = true; break; } }
      if (presoDaPalla || (c >= 0 && c < cols && f.y >= livello(c))) {
        if (!presoDaPalla && !f.grumo) deposita(c, f.s * 1.5); else if (f.grumo && c >= 0 && c < cols) deposita(c, f.grumo);
        if (f.grumo) fiocchi.splice(i, 1); else fiocchi[i] = nuovoFiocco(true);
        continue;
      }
      var dd = f.s * 2.2; ctx.globalAlpha = f.a; ctx.drawImage(fiocco, f.x - dd / 2, f.y - dd / 2, dd, dd);
    }
    ctx.globalAlpha = 1;
    // la neve scivola dove è troppo ripida e cade dai bordi delle lettere
    for (var c2 = 0; c2 < cols; c2++) {
      if (alt[c2] < 1 || coperto[c2]) continue;
      var me = livello(c2);
      for (var lato = -1; lato <= 1; lato += 2) {
        var v = c2 + lato; if (v < 0 || v >= cols || coperto[v]) continue;
        var lv = livello(v);
        if (lv - me > B * 1.6) {
          var t2 = Math.min(alt[c2], .6); alt[c2] -= t2;
          if (Math.abs(superficie(v) - superficie(c2)) < B * 3 && alt[v] < limite(v)) alt[v] += t2;
          else if (Math.random() < .12) fiocchi.push({ x: v * B + B / 2, y: me, v: 1.6, s: 2.4, a: .9, f: 0, w: 0, grumo: t2 * 1.4 });   // ogni tanto un grumo cade giù dalla lettera
          break;
        }
      }
    }
    var verso = (ora | 0) % 2 ? 1 : -1;
    for (var n6 = 0; n6 < cols - 1; n6++) {
      var c6 = verso > 0 ? n6 : cols - 2 - n6;
      if (coperto[c6] || coperto[c6 + 1] || logoCol[c6] !== logoCol[c6 + 1] || Math.abs(superficie(c6) - superficie(c6 + 1)) > B * 3) continue;
      var d6 = (livello(c6 + 1) - livello(c6)) * .14;
      d6 = d6 > 0 ? Math.min(d6, alt[c6]) : Math.max(d6, -alt[c6 + 1]);
      alt[c6] -= d6; alt[c6 + 1] += d6;
    }
    // la neve accumulata: tratti continui con la cima smussata (sul logo sfuma con lui quando si scorre)
    var liscia = new Float32Array(cols);
    for (var c3 = 0; c3 < cols; c3++) {
      var somma = 0, n3 = 0;
      for (var k3 = -4; k3 <= 4; k3++) { var i3 = c3 + k3; if (i3 < 0 || i3 >= cols || logoCol[i3] !== logoCol[c3] || Math.abs(superficie(i3) - superficie(c3)) > B * 4) continue; var w3 = 5 - Math.abs(k3); somma += alt[i3] * w3; n3 += w3; }
      liscia[c3] = alt[c3] < .4 ? 0 : somma / n3;
    }
    var inizio = -1;
    for (var c5 = 0; c5 <= cols; c5++) {
      var piena = c5 < cols && liscia[c5] >= .6;
      var stacco = piena && inizio >= 0 && (logoCol[c5] !== logoCol[c5 - 1] || Math.abs(superficie(c5) - superficie(c5 - 1)) > B * 4);
      if (piena && inizio < 0) { inizio = c5; continue; }
      if ((!piena || stacco) && inizio >= 0) { tratto(inizio, c5 - 1, liscia); inizio = piena ? c5 : -1; }
    }
    ctx.globalAlpha = 1;
    // palle
    for (var s2 = 0; s2 < 2; s2++) { palle.forEach(fisica); urti(); }
    for (var j = palle.length - 1; j >= 0; j--) {
      var b = palle[j];
      if (b.sciogli) { if (b.r > 3.4) sveglia(); b.r -= .4; b.a = Math.PI * b.r * b.r; if (b.r < 3) { palle.splice(j, 1); continue; } }
      ctx.globalAlpha = opacitaLogo; disegnaPalla(b); ctx.globalAlpha = 1;
    }
    var trovati = trovaPupazzi();
    ctx.globalAlpha = opacitaLogo; Object.keys(trovati).forEach(function (k2) { decora(trovati[k2], pupazzi[k2]); }); ctx.globalAlpha = 1;
    // il suggerimento compare quando sul logo c'è abbastanza neve, e se ne va alla prima palla
    if (!aiuto.dataset.fatto) {
      var somma = 0, n = 0; for (var c4 = 0; c4 < cols; c4++) if (logoCol[c4]) { somma += alt[c4]; n++; }
      aiuto.classList.toggle("su", n > 0 && somma / n > capLogo * .35);
    }
  }

  function parti() {
    misura(); attivo = true; partenza = performance.now();
    for (var i = 0; i < (tel() ? 60 : 140); i++) fiocchi.push(nuovoFiocco(false));
    requestAnimationFrame(giro);
  }
  new IntersectionObserver(function (v) { visibile = v[0].isIntersecting; }).observe(home);
  var attesa;
  addEventListener("resize", function () { clearTimeout(attesa); attesa = setTimeout(function () { if (attivo) misura(); }, 200); });
  // parte quando il caricamento è finito e il logo è al suo posto
  (function aspetta() {
    if (document.getElementById("loader")) return setTimeout(aspetta, 150);
    setTimeout(parti, 1800);
  })();
})();
