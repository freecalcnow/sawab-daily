/* Before Sleep — 14-language logic + checklist + night reminder.
   - Language selector: SLEEP_LANGS (sleep-i18n.js), persisted in
     localStorage under "sawabdaily-sleep-lang".
   - Fills [data-i18n] headings/instructions from SLEEP_TEXT[lang]
     (fallback English) and [data-meaning] from SLEEP_MEANINGS.
   - Checklist: 6 items, tap to complete, saved per day in
     localStorage ("sd-sleep"). Finishing all six once a day earns
     +10 points, like one daily mission.
   - Night reminder: on/off + time (default 21:00), saved in
     localStorage ("sd-sleep-reminder"). While this page is open and
     the time arrives, a banner appears and a gentle chime plays
     (Web Audio, no file). A website cannot ring when closed — the
     page says so plainly. Notification permission is NEVER asked.
   - Arabic recitations always stay Arabic in every language.
   - Exposed as window.renderDynamic so app.js's applyLang() hook
     still works. */
(function () {
  "use strict";

  var STORAGE_KEY = "sawabdaily-sleep-lang";
  var LANGS = (typeof SLEEP_LANGS !== "undefined" && SLEEP_LANGS) || [
    { code: "en", name: "English", dir: "ltr" }
  ];
  var TEXT = (typeof SLEEP_TEXT !== "undefined" && SLEEP_TEXT) || {};
  var MEANINGS = (typeof SLEEP_MEANINGS !== "undefined" && SLEEP_MEANINGS) || {};
  var ITEMS = ["kursi", "three", "durood", "istighfar", "fatiha", "kalima", "sleepdua"];
  var CHECK_IDS = ["kursi", "three", "durood", "istighfar", "fatiha-kalima", "sleepdua"];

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

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var text = t(nodes[i].getAttribute("data-i18n"), lang);
      if (text) nodes[i].textContent = text;
    }

    var meanings = document.querySelectorAll("[data-meaning]");
    for (var j = 0; j < meanings.length; j++) {
      var m = meaningText(meanings[j].getAttribute("data-meaning"), lang);
      if (m) {
        meanings[j].innerHTML =
          '<span class="meaning-label">' + escapeHtml(langName(lang)) + "</span> " +
          escapeHtml(m);
      }
    }

    renderCard("sleep-kursi", MEANINGS.kursi, "kursi");
    renderCard("sleep-three", MEANINGS.three, "three");
    renderCard("sleep-durood", MEANINGS.durood, "durood");
    renderCard("sleep-istighfar", MEANINGS.istighfar, "istighfar");
    renderCard("sleep-fatiha", MEANINGS.fatiha, "fatiha");
    renderCard("sleep-kalima", MEANINGS.kalima, "kalima");
    renderCard("sleep-sleepdua", MEANINGS.sleepdua, "sleepdua");

    document.documentElement.setAttribute("lang", langEntry.code);
    document.documentElement.setAttribute("dir", langEntry.dir === "rtl" ? "rtl" : "ltr");
  }

  function applySleepLang(lang) {
    if (!validLang(lang)) lang = "en";
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    try {
      if (typeof window.SawabDaily !== "undefined" && window.SawabDaily.setLang &&
          (lang === "en" || lang === "ur")) {
        window.SawabDaily.setLang(lang);
      }
    } catch (e) { /* ignore */ }
    renderDynamic();
    var select = document.getElementById("sleep-lang");
    if (select) select.value = lang;
  }

  /* Fill Arabic from data.js — the single source of truth — overriding
     the fallback copies in sleep-i18n.js. */
  function fillFromData() {
    try {
      if (typeof VERSES !== "undefined" && VERSES) {
        for (var i = 0; i < VERSES.length; i++) {
          var v = VERSES[i];
          if (!v || !v.ar) continue;
          if (v.ref && v.ref.indexOf("Surah Al-Baqarah 2:255") === 0 && MEANINGS.kursi) {
            MEANINGS.kursi.ar = v.ar;
          }
          if (v.ref && v.ref.indexOf("Surah Al-Ikhlas") === 0 && MEANINGS.three) {
            /* Keep the combined three-surah Arabic in i18n; only the
               Ikhlas part is in data.js. Do not overwrite. */
          }
          if (v.ref && v.ref.indexOf("Surah Al-Fatiha") === 0 && MEANINGS.fatiha) {
            MEANINGS.fatiha.ar = v.ar;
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
      if (typeof DUAS !== "undefined" && DUAS) {
        for (var u = 0; u < DUAS.length; u++) {
          var du = DUAS[u];
          if (du && du.cat === "sleep" && du.ar && MEANINGS.sleepdua) {
            MEANINGS.sleepdua.ar = du.ar;
            if (du.translit) MEANINGS.sleepdua.translit = du.translit;
          }
        }
      }
    } catch (e) { /* data.js not loaded — i18n fallbacks stay */ }
  }

  /* ---------- Checklist ---------- */

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function loadSleep() {
    try {
      var v = localStorage.getItem("sd-sleep");
      if (v) {
        var o = JSON.parse(v);
        if (o && o.date === todayKey()) return o.done || [];
      }
    } catch (e) { /* ignore */ }
    return [];
  }

  function saveSleep(done) {
    try { localStorage.setItem("sd-sleep", JSON.stringify({ date: todayKey(), done: done })); } catch (e) {}
  }

  function renderChecklist() {
    var done = loadSleep();
    var count = 0;
    CHECK_IDS.forEach(function (id) {
      var row = document.querySelector('[data-check="' + id + '"]');
      if (!row) return;
      var isDone = done.indexOf(id) >= 0;
      if (isDone) count++;
      row.classList.toggle("done", isDone);
    });
    var fill = document.getElementById("sleep-fill");
    if (fill) fill.style.width = (count / CHECK_IDS.length * 100) + "%";
    var label = document.getElementById("sleep-label");
    if (label) {
      label.textContent = count + " / " + CHECK_IDS.length;
    }
    var msg = document.getElementById("sleep-done-msg");
    if (msg) msg.classList.toggle("hidden", count < CHECK_IDS.length);
  }

  function toggleCheck(id) {
    var done = loadSleep();
    var i = done.indexOf(id);
    var doneNow;
    if (i >= 0) { done.splice(i, 1); doneNow = false; }
    else { done.push(id); doneNow = true; }
    saveSleep(done);
    renderChecklist();
    /* Finishing all six once a day earns +10 points, like one mission. */
    if (doneNow && done.length === CHECK_IDS.length) {
      try {
        var key = "sd-sleep-bonus";
        var bonus = JSON.parse(localStorage.getItem(key) || "{}");
        if (bonus.date !== todayKey()) {
          if (window.SDProgress) {
            window.SDProgress.addPoints(10);
            window.SDProgress.markDayDone();
          }
          localStorage.setItem(key, JSON.stringify({ date: todayKey(), awarded: true }));
        }
      } catch (e) { /* points are a bonus — never block the page */ }
    }
  }

  /* ---------- Night reminder (in-app only) ---------- */

  var audioCtx = null;
  function ensureAudio() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) { /* audio optional */ }
  }

  /* A gentle two-note chime, soft and slow — no file needed. */
  function playChime() {
    try {
      ensureAudio();
      if (!audioCtx) return;
      var notes = [523.25, 783.99]; /* C5, then G5 */
      notes.forEach(function (freq, idx) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        var start = audioCtx.currentTime + idx * 0.7;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.12, start + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 1.5);
      });
    } catch (e) { /* chime is a bonus — never block the page */ }
  }

  function loadReminder() {
    try {
      var v = localStorage.getItem("sd-sleep-reminder");
      if (v) {
        var o = JSON.parse(v);
        if (o && typeof o.time === "string") return { enabled: !!o.enabled, time: o.time };
      }
    } catch (e) { /* ignore */ }
    return { enabled: false, time: "21:00" };
  }

  function saveReminder(r) {
    try { localStorage.setItem("sd-sleep-reminder", JSON.stringify(r)); } catch (e) {}
  }

  function checkReminder() {
    var r = loadReminder();
    if (!r.enabled) return;
    var parts = (r.time || "21:00").split(":");
    var h = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
    if (isNaN(h) || isNaN(m)) return;
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    if (nowMin < h * 60 + m) return;
    try {
      var shown = localStorage.getItem("sd-sleep-reminder-shown");
      if (shown === todayKey()) return;
      localStorage.setItem("sd-sleep-reminder-shown", todayKey());
    } catch (e) { /* ignore */ }
    var banner = document.getElementById("sleep-reminder-banner");
    if (banner) banner.classList.remove("hidden");
    playChime();
  }

  function initReminderUI() {
    var r = loadReminder();
    var toggle = document.getElementById("sleep-reminder-toggle");
    var time = document.getElementById("sleep-reminder-time");
    var state = document.getElementById("sleep-reminder-state");
    var test = document.getElementById("sleep-chime-test");
    if (!toggle || !time) return;
    toggle.checked = !!r.enabled;
    time.value = r.time || "21:00";
    var showState = function () {
      if (state) state.textContent = toggle.checked ? t("remOn", currentLang()) : t("remOff", currentLang());
    };
    showState();
    toggle.addEventListener("change", function () {
      saveReminder({ enabled: toggle.checked, time: time.value || "21:00" });
      showState();
    });
    time.addEventListener("change", function () {
      if (time.value) saveReminder({ enabled: toggle.checked, time: time.value });
    });
    if (test) test.addEventListener("click", function () { playChime(); });
  }

  function init() {
    var select = document.getElementById("sleep-lang");
    if (select) {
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
        applySleepLang(select.value);
      });
    }
    fillFromData();
    renderDynamic();
    renderChecklist();
    CHECK_IDS.forEach(function (id) {
      var row = document.querySelector('[data-check="' + id + '"]');
      if (!row) return;
      var toggle = function () { toggleCheck(id); };
      row.addEventListener("click", toggle);
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });
    initReminderUI();
    /* Audio can only start after the visitor taps once — unlock it
       on the first tap so the chime can play later. */
    document.addEventListener("pointerdown", ensureAudio);
    setInterval(checkReminder, 30000);
    checkReminder();
  }

  window.renderDynamic = renderDynamic;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
