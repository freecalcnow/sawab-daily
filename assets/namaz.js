/* Learn Namaz — 14-language logic for namaz.html.
   - Language selector: NAMAZ_LANGS (namaz-i18n.js), persisted in localStorage
     under "sawabdaily-namaz-lang".
   - Fills [data-i18n] headings/instructions from NAMAZ_TEXT[lang] (fallback English).
   - Fills [data-meaning] with the language name label + NAMAZ_MEANINGS[id].m[lang].
   - Renders the verse cards (Fatiha, Ikhlas, Durood, Qunoot). Arabic for Fatiha,
     Ikhlas and Durood comes from data.js (VERSES / DHIKR_PRESETS) at runtime,
     so data.js stays the single source of truth — the Arabic copied into
     namaz-i18n.js is only a fallback.
   - Arabic recitations always stay Arabic in every language.
   - Exposed as window.renderDynamic so app.js's applyLang() hook still works. */
(function () {
  "use strict";

  var STORAGE_KEY = "sawabdaily-namaz-lang";
  var LANGS = (typeof NAMAZ_LANGS !== "undefined" && NAMAZ_LANGS) || [
    { code: "en", name: "English", dir: "ltr" }
  ];
  var TEXT = (typeof NAMAZ_TEXT !== "undefined" && NAMAZ_TEXT) || {};
  var MEANINGS = (typeof NAMAZ_MEANINGS !== "undefined" && NAMAZ_MEANINGS) || {};

  function validLang(code) {
    if (!code) return null;
    for (var i = 0; i < LANGS.length; i++) {
      if (LANGS[i].code === code) return LANGS[i];
    }
    return null;
  }

  function currentLang() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (validLang(saved)) return saved;
    } catch (e) { /* storage unavailable */ }
    try {
      if (typeof window.SawabDaily !== "undefined" && window.SawabDaily.lang) {
        var appLang = window.SawabDaily.lang();
        if (validLang(appLang)) return appLang;
      }
    } catch (e) { /* ignore */ }
    return "en";
  }

  function langName(code) {
    var lang = validLang(code);
    return lang ? lang.name : code;
  }

  function t(key, lang) {
    var pack = TEXT[lang] || TEXT.en || {};
    if (pack && Object.prototype.hasOwnProperty.call(pack, key)) return pack[key];
    if (TEXT.en && Object.prototype.hasOwnProperty.call(TEXT.en, key)) return TEXT.en[key];
    return "";
  }

  function meaningText(id, lang) {
    var entry = MEANINGS[id];
    if (!entry || !entry.m) return "";
    if (entry.m[lang]) return entry.m[lang];
    if (entry.m.en) return entry.m.en;
    return "";
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Render one verse card (Arabic + transliteration + meaning + reference). */
  function renderCard(containerId, entry, id) {
    var box = document.getElementById(containerId);
    if (!box || !entry) return;
    var lang = currentLang();
    var ar = entry.ar || "";
    var translit = entry.translit || "";
    var ref = entry.ref || "";
    var meaning = meaningText(id, lang);
    var html = "";
    if (ar) html += '<p class="verse-ar">' + escapeHtml(ar) + "</p>";
    if (translit) html += '<p class="verse-translit">' + escapeHtml(translit) + "</p>";
    if (meaning) {
      html += '<p class="verse-meaning"><span class="meaning-label">' +
        escapeHtml(langName(lang)) + "</span> " + escapeHtml(meaning) + "</p>";
    }
    if (ref) html += '<p class="verse-ref">' + escapeHtml(ref) + "</p>";
    box.innerHTML = html;
  }

  function renderDynamic() {
    var lang = currentLang();
    var langEntry = validLang(lang) || { code: "en", dir: "ltr" };

    /* 1) Page headings and instructions. */
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var text = t(nodes[i].getAttribute("data-i18n"), lang);
      if (text) nodes[i].textContent = text;
    }

    /* 2) Recitation meanings: language-name label + meaning in that language. */
    var meanings = document.querySelectorAll("[data-meaning]");
    for (var j = 0; j < meanings.length; j++) {
      var m = meaningText(meanings[j].getAttribute("data-meaning"), lang);
      if (m) {
        meanings[j].innerHTML =
          '<span class="meaning-label">' + escapeHtml(langName(lang)) + "</span> " +
          escapeHtml(m);
      }
    }

    /* 3) Verse cards rendered from data.js / NAMAZ_MEANINGS. */
    renderCard("namaz-fatiha", MEANINGS.fatiha, "fatiha");
    renderCard("namaz-ikhlas", MEANINGS.ikhlas, "ikhlas");
    renderCard("namaz-durood", MEANINGS.durood, "durood");
    renderCard("namaz-qunoot", MEANINGS.qunoot, "qunoot");

    /* 4) lang/dir on the document element (runs after app.js's own
       applyLang, so the namaz language wins for this page). */
    document.documentElement.setAttribute("lang", langEntry.code);
    document.documentElement.setAttribute("dir", langEntry.dir === "rtl" ? "rtl" : "ltr");
  }

  function applyNamazLang(lang) {
    if (!validLang(lang)) lang = "en";
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    /* Keep nav / header / footer in sync when the language is one app.js knows. */
    try {
      if (typeof window.SawabDaily !== "undefined" && window.SawabDaily.setLang &&
          (lang === "en" || lang === "ur")) {
        window.SawabDaily.setLang(lang);
      }
    } catch (e) { /* ignore */ }
    renderDynamic();
    var select = document.getElementById("namaz-lang");
    if (select) select.value = lang;
  }

  /* Fill Fatiha / Ikhlas / Durood Arabic (+ transliteration) from data.js —
     the single source of truth — overriding the fallback copies in i18n. */
  function fillFromData() {
    try {
      if (typeof VERSES !== "undefined" && VERSES) {
        for (var i = 0; i < VERSES.length; i++) {
          var v = VERSES[i];
          if (!v || !v.ar) continue;
          if (v.ref && v.ref.indexOf("Surah Al-Fatiha") === 0 && MEANINGS.fatiha) {
            MEANINGS.fatiha.ar = v.ar;
            if (v.translit) MEANINGS.fatiha.translit = v.translit;
          }
          if (v.ref && v.ref.indexOf("Surah Al-Ikhlas") === 0 && MEANINGS.ikhlas) {
            MEANINGS.ikhlas.ar = v.ar;
            if (v.translit) MEANINGS.ikhlas.translit = v.translit;
          }
        }
      }
      if (typeof DHIKR_PRESETS !== "undefined" && DHIKR_PRESETS) {
        for (var d = 0; d < DHIKR_PRESETS.length; d++) {
          var dk = DHIKR_PRESETS[d];
          if (dk && dk.id === "salawat" && dk.ar && MEANINGS.durood) {
            MEANINGS.durood.ar = dk.ar;
            if (dk.translit) MEANINGS.durood.translit = dk.translit;
          }
        }
      }
    } catch (e) { /* data.js not loaded — i18n fallbacks stay */ }
  }

  function init() {
    var select = document.getElementById("namaz-lang");
    if (!select) return;
    /* Fill the select with the 14 languages. */
    if (!select.options || select.options.length <= 1) {
      select.innerHTML = "";
      for (var i = 0; i < LANGS.length; i++) {
        var opt = document.createElement("option");
        opt.value = LANGS[i].code;
        opt.textContent = LANGS[i].name;
        select.appendChild(opt);
      }
    }
    var lang = currentLang();
    select.value = lang;
    select.addEventListener("change", function () {
      applyNamazLang(select.value);
    });
    fillFromData();
    renderDynamic();
  }

  /* app.js calls window.renderDynamic() from its applyLang() — hook into it. */
  window.renderDynamic = renderDynamic;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
