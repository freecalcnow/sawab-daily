/* Quran Learn — renders every dhikr, verse and dua from assets/data.js,
   the single source of truth. No Arabic is re-typed here, so the text on
   this page can never drift from the counter, verse and dua pages.
   Both meanings (English + Urdu) are shown together, so nothing hides
   behind the language switch. */
(function () {
  "use strict";

  var query = "";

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

  function applyFilter() {
    var q = query.trim().toLowerCase();
    var cards = document.querySelectorAll("#learn-dhikr .card, #learn-verses .card, #learn-duas .card");
    var shown = 0;
    for (var i = 0; i < cards.length; i++) {
      var hit = !q || cards[i].textContent.toLowerCase().indexOf(q) >= 0;
      cards[i].style.display = hit ? "" : "none";
      if (hit) shown++;
    }
    [["h-dhikr", "learn-dhikr"], ["h-verses", "learn-verses"], ["h-duas", "learn-duas"]].forEach(function (pair) {
      var list = document.getElementById(pair[1]);
      var anyVisible = false;
      for (var j = 0; j < list.children.length; j++) {
        if (list.children[j].style.display !== "none") { anyVisible = true; break; }
      }
      document.getElementById(pair[0]).style.display = anyVisible ? "" : "none";
    });
    document.getElementById("learn-empty").style.display = shown === 0 ? "" : "none";
    var L = window.SawabDaily.lang();
    document.getElementById("learn-count").textContent = L === "ur"
      ? shown + " / 21 اسباق دکھائے جا رہے ہیں"
      : "Showing " + shown + " of 21 lessons";
  }

  window.renderDynamic = function () {
    var L = window.SawabDaily.lang();
    var search = document.getElementById("learn-search");
    search.placeholder = L === "ur"
      ? "تلاش کریں: مثلاً “معافی”…"
      : "Search: try \"forgiveness\" or \"معافی\"…";

    /* 1. Dhikr — Arabic + how to say it + both meanings + reference. */
    var dh = document.getElementById("learn-dhikr");
    dh.innerHTML = "";
    DHIKR_PRESETS.forEach(function (d) {
      var card = el("section", "card");
      card.appendChild(el("div", "arabic", d.ar));
      card.appendChild(el("p", "translit", d.translit));
      var ti = el("p", null, d.name + " — " + d.nameUr);
      ti.style.cssText = "font-weight:800; color:var(--green); font-size:18px;";
      card.appendChild(ti);
      card.appendChild(meaningLine("English:", d.en));
      card.appendChild(meaningLine("اردو:", d.ur));
      if (d.ref) card.appendChild(el("p", "ref", d.ref));
      var go = el("a", "btn block", L === "ur" ? "ابھی گنیں" : "Count it now");
      go.href = "dhikr.html#" + d.id;
      var row = el("div", "btn-row");
      row.appendChild(go);
      card.appendChild(row);
      dh.appendChild(card);
    });

    /* 2. Verses — Arabic + title + both meanings + reference. */
    var vs = document.getElementById("learn-verses");
    vs.innerHTML = "";
    VERSES.forEach(function (v) {
      var card = el("section", "card");
      card.appendChild(el("div", "arabic", v.ar));
      var ti = el("p", null, (L === "ur" ? v.titleUr : v.title));
      ti.style.cssText = "font-weight:800; color:var(--green); font-size:18px;";
      card.appendChild(ti);
      card.appendChild(meaningLine("English:", v.en));
      card.appendChild(meaningLine("اردو:", v.ur));
      card.appendChild(el("p", "ref", v.ref));
      vs.appendChild(card);
    });

    /* 3. Duas — Arabic + how to say it + when + both meanings + reference. */
    var du = document.getElementById("learn-duas");
    du.innerHTML = "";
    DUAS.forEach(function (d) {
      var card = el("section", "card");
      card.appendChild(el("div", "arabic", d.ar));
      card.appendChild(el("p", "translit", d.translit));
      var ti = el("p", null, (L === "ur" ? d.titleUr : d.title));
      ti.style.cssText = "font-weight:800; color:var(--green); font-size:18px;";
      card.appendChild(ti);
      card.appendChild(meaningLine("English:", d.en));
      card.appendChild(meaningLine("اردو:", d.ur));
      card.appendChild(el("p", "ref", (L === "ur" ? d.whenUr : d.when) + " — " + d.ref));
      du.appendChild(card);
    });

    applyFilter();
  };

  document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("learn-search").addEventListener("input", function () {
      query = this.value;
      applyFilter();
    });
  });
})();
