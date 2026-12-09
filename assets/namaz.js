/* Learn Namaz — renders Surah Al-Fatiha, Surah Al-Ikhlas and the complete
   Durood-e-Ibrahimi from assets/data.js, the single source of truth.
   No Arabic is re-typed here, so the text on this page can never drift
   from the Quran Learn and Dhikr Counter pages. Both meanings (English
   + Urdu) are shown together, so nothing hides behind the language switch. */
(function () {
  "use strict";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null && text !== "") e.textContent = text;
    return e;
  }

  function meaningLine(label, text) {
    var p = el("p", "meaning");
    var b = document.createElement("b");
    b.textContent = label + " ";
    p.appendChild(b);
    p.appendChild(document.createTextNode(text));
    return p;
  }

  function verseCard(v) {
    var card = el("section", "card");
    card.appendChild(el("div", "arabic", v.ar));
    var L = window.SawabDaily.lang();
    var ti = el("p", null, (L === "ur" ? v.titleUr : v.title));
    ti.style.cssText = "font-weight:800; color:var(--green); font-size:18px;";
    card.appendChild(ti);
    card.appendChild(meaningLine("English:", v.en));
    card.appendChild(meaningLine("اردو:", v.ur));
    card.appendChild(el("p", "ref", v.ref));
    return card;
  }

  function findVerse(start) {
    for (var i = 0; i < VERSES.length; i++) {
      if (VERSES[i].ref.indexOf(start) === 0) return VERSES[i];
    }
    return null;
  }

  function findSalawat() {
    for (var i = 0; i < DHIKR_PRESETS.length; i++) {
      if (DHIKR_PRESETS[i].id === "salawat") return DHIKR_PRESETS[i];
    }
    return null;
  }

  window.renderDynamic = function () {
    var L = window.SawabDaily.lang();

    /* 1. Surah Al-Fatiha — from data.js. */
    var fh = document.getElementById("namaz-fatiha");
    if (fh) {
      fh.innerHTML = "";
      var fatiha = findVerse("Surah Al-Fatiha");
      if (fatiha) fh.appendChild(verseCard(fatiha));
    }

    /* 2. Surah Al-Ikhlas — from data.js. */
    var ik = document.getElementById("namaz-ikhlas");
    if (ik) {
      ik.innerHTML = "";
      var ikhlas = findVerse("Surah Al-Ikhlas");
      if (ikhlas) ik.appendChild(verseCard(ikhlas));
    }

    /* 3. Durood-e-Ibrahimi, complete — from data.js. */
    var dr = document.getElementById("namaz-durood");
    if (dr) {
      dr.innerHTML = "";
      var d = findSalawat();
      if (d) {
        var card = el("section", "card");
        card.appendChild(el("div", "arabic", d.ar));
        card.appendChild(el("p", "translit", d.translit));
        var ti = el("p", null, d.name + " — " + d.nameUr);
        ti.style.cssText = "font-weight:800; color:var(--green); font-size:18px;";
        card.appendChild(ti);
        card.appendChild(meaningLine("English:", d.en));
        card.appendChild(meaningLine("اردو:", d.ur));
        if (d.ref) card.appendChild(el("p", "ref", d.ref));
        dr.appendChild(card);
      }
    }
  };
})();
