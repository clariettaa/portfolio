/* ══════════════════════════════════════════════════════════════════
   in/vestigi — modalità nera / grigia (il grigio di in/vestigi, #757575)
   Il pulsante si crea dentro #tema (se c'è). La scelta resta nel browser
   (localStorage, chiave "investigi-tema") e vale per tutte le pagine;
   la classe "grigio" su <html> la mette già lo script nel <head>.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  var box = document.getElementById("tema");
  if (!box) return;
  var en = window.LINGUA === "en";
  var grigio = document.documentElement.classList.contains("grigio");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", en ? "Colour mode" : "Modalità colore");
  [["nero", en ? "Black" : "Nero"], ["grigio", en ? "Grey" : "Grigio"]].forEach(function (m, i) {
    if (i) { var s = document.createElement("span"); s.textContent = "·"; s.setAttribute("aria-hidden", "true"); box.appendChild(s); }
    var b = document.createElement("button");
    b.type = "button"; b.textContent = m[1];
    b.setAttribute("aria-pressed", String((m[0] === "grigio") === grigio));
    b.addEventListener("click", function () {
      var vuoleGrigio = m[0] === "grigio";
      document.documentElement.classList.toggle("grigio", vuoleGrigio);
      try { localStorage.setItem("investigi-tema", m[0]); } catch (e) {}
      if (window.applicaTema) window.applicaTema(vuoleGrigio);   // ridisegna i caratteri sul nuovo fondo
      box.querySelectorAll("button").forEach(function (x, k) { x.setAttribute("aria-pressed", String((k === 1) === vuoleGrigio)); });
    });
    box.appendChild(b);
  });
})();
