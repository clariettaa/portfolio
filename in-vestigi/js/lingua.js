/* ══════════════════════════════════════════════════════════════════
   in/vestigi — lingua (italiano / inglese)
   Va caricato prima dello script principale, così i testi sono già
   tradotti quando partono scramble e lettere che si compongono.
   - elementi con data-en: in inglese il loro contenuto diventa data-en
   - elementi con data-lingua="it" / "en": si mostra solo quello giusto
   - #lingua: qui dentro si crea il selettore IT · EN
   La scelta resta nel browser (localStorage, chiave "investigi-lingua").
   ══════════════════════════════════════════════════════════════════ */
(function () {
  var scelta = null;
  try { scelta = localStorage.getItem("investigi-lingua"); } catch (e) {}
  if (scelta !== "it" && scelta !== "en") {
    scelta = (navigator.language || "").toLowerCase().indexOf("it") === 0 ? "it" : "en";
  }
  window.LINGUA = scelta;
  document.documentElement.lang = scelta;

  if (scelta === "en") {
    var t = document.querySelector("title[data-en]");
    if (t) document.title = t.getAttribute("data-en");
    document.querySelectorAll("body [data-en]").forEach(function (el) { el.innerHTML = el.getAttribute("data-en"); });
    document.querySelectorAll("[data-en-aria]").forEach(function (el) { el.setAttribute("aria-label", el.getAttribute("data-en-aria")); });
  }
  document.querySelectorAll("[data-lingua]").forEach(function (el) { el.hidden = el.getAttribute("data-lingua") !== scelta; });

  var box = document.getElementById("lingua");
  if (box) {
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", scelta === "it" ? "Lingua" : "Language");
    ["it", "en"].forEach(function (l, i) {
      if (i) { var s = document.createElement("span"); s.textContent = "·"; s.setAttribute("aria-hidden", "true"); box.appendChild(s); }
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = l.toUpperCase();
      b.setAttribute("aria-pressed", String(l === scelta));
      b.setAttribute("aria-label", l === "it" ? "Italiano" : "English");
      b.addEventListener("click", function () {
        if (l === scelta) return;
        try { localStorage.setItem("investigi-lingua", l); } catch (e) {}
        location.reload();
      });
      box.appendChild(b);
    });
  }
})();
