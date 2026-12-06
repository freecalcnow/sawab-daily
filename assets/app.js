/* Sawab Daily — shared app logic.
   English is the primary/default language. Urdu is a secondary option.
   Language choice saves in the visitor's own browser only. */
(function () {
  "use strict";

  var LANG_KEY = "sawabdaily-lang";
  var lang = "en";
  try {
    var saved = localStorage.getItem(LANG_KEY);
    if (saved === "ur" || saved === "en") lang = saved;
  } catch (e) { /* storage unavailable — stay on English */ }

  function t(el) {
    var v = el.getAttribute(lang === "ur" ? "data-ur" : "data-en");
    if (v !== null && v !== undefined) el.textContent = v;
  }

  function applyLang() {
    document.documentElement.lang = lang === "ur" ? "ur" : "en";
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    var els = document.querySelectorAll("[data-en]");
    for (var i = 0; i < els.length; i++) t(els[i]);
    var btns = document.querySelectorAll(".lang-switch button");
    for (var j = 0; j < btns.length; j++) {
      btns[j].classList.toggle("active", btns[j].getAttribute("data-lang") === lang);
    }
    if (typeof window.renderDynamic === "function") window.renderDynamic();
  }

  function setLang(next) {
    lang = next === "ur" ? "ur" : "en";
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    applyLang();
  }

  window.SawabDaily = {
    lang: function () { return lang; },
    setLang: setLang,
    applyLang: applyLang
  };

  document.addEventListener("DOMContentLoaded", function () {
    var btns = document.querySelectorAll(".lang-switch button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        setLang(this.getAttribute("data-lang"));
      });
    }
    /* Today's theme colours the whole site (header gradient + accents),
       so the day's theme is visible at a glance, not just a line of text. */
    try {
      if (typeof todaysTheme === "function") {
        document.body.classList.add("theme-" + todaysTheme().id);
      }
    } catch (e) { /* theme is cosmetic — never block the page */ }
    applyLang();
    /* Offline support (service worker) is registered only AFTER the user
       first taps or presses a key on the page — never on load. Some phone
       browsers show their own notification-permission prompt when a service
       worker registers, so registering on load made a "Permission Prompt"
       dialog pop up before the user did anything. There is no notification
       feature on this site, so notification permission is never requested. */
    if ("serviceWorker" in navigator) {
      var swRegistered = false;
      var registerSW = function () {
        if (swRegistered) return;
        swRegistered = true;
        document.removeEventListener("pointerdown", registerSW);
        document.removeEventListener("keydown", registerSW);
        navigator.serviceWorker.register("sw.js").catch(function () { /* offline support optional */ });
      };
      document.addEventListener("pointerdown", registerSW);
      document.addEventListener("keydown", registerSW);
    }
  });
})();
