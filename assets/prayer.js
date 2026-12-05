/* Sawab Daily — Prayer Tracker.
   Times are calculated offline from the sun (standard solar method) and are
   labelled APPROXIMATE — always check your local mosque timetable.
   The visitor can also set their own 5 times once; those are used instead.
   All ticks save in the visitor's own browser only (localStorage). */
(function () {
  "use strict";

  function lang() { return window.SawabDaily ? window.SawabDaily.lang() : "en"; }
  function t(en, ur) { return lang() === "ur" ? ur : en; }

  /* Standard simplified solar calculation (PrayTimes method). */
  function calcTimes(date, lat, lon, tz) {
    var D = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0) / 86400000) - 10957.5;
    var g = (357.529 + 0.98560028 * D) % 360;
    var q = (280.459 + 0.98564736 * D) % 360;
    var gr = g * Math.PI / 180;
    var L = (q + 1.915 * Math.sin(gr) + 0.020 * Math.sin(2 * gr)) % 360;
    var e = (23.439 - 0.00000036 * D) * Math.PI / 180;
    var Lr = L * Math.PI / 180;
    var RA = Math.atan2(Math.cos(e) * Math.sin(Lr), Math.cos(Lr)) * 180 / Math.PI / 15;
    var decl = Math.asin(Math.sin(e) * Math.sin(Lr)) * 180 / Math.PI;
    var EqT = q / 15 - RA; /* hours */
    var dhuhr = 12 + tz - lon / 15 - EqT;
    function angleTime(angle, afterNoon) {
      var a = angle * Math.PI / 180, la = lat * Math.PI / 180, de = decl * Math.PI / 180;
      var cosH = (Math.sin(a) - Math.sin(la) * Math.sin(de)) / (Math.cos(la) * Math.cos(de));
      cosH = Math.max(-1, Math.min(1, cosH));
      var H = Math.acos(cosH) * 180 / Math.PI / 15;
      return dhuhr + (afterNoon ? H : -H);
    }
    function asrTime() {
      var la = lat * Math.PI / 180, de = decl * Math.PI / 180;
      var alt = Math.atan(1 / (1 + Math.tan(Math.abs(la - de)))); /* Shafi'i, shadow factor 1 */
      var cosH = (Math.sin(alt) - Math.sin(la) * Math.sin(de)) / (Math.cos(la) * Math.cos(de));
      cosH = Math.max(-1, Math.min(1, cosH));
      return dhuhr + Math.acos(cosH) * 180 / Math.PI / 15;
    }
    function toMin(h) { var x = ((h % 24) + 24) % 24; return Math.round(x * 60); }
    return {
      fajr: toMin(angleTime(-18, false)),
      sunrise: toMin(angleTime(-0.833, false)),
      dhuhr: toMin(dhuhr),
      asr: toMin(asrTime()),
      maghrib: toMin(angleTime(-0.833, true)),
      isha: toMin(angleTime(-18, true))
    };
  }
  function fmtMin(min) {
    var h24 = Math.floor(min / 60) % 24, m = min % 60;
    var ap = h24 >= 12 ? "pm" : "am";
    var h12 = h24 % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + (m < 10 ? "0" : "") + m + " " + ap;
  }
  function parseHM(s) {
    var p = (s || "").split(":");
    if (p.length !== 2) return null;
    var h = parseInt(p[0], 10), m = parseInt(p[1], 10);
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  function getCity() {
    var id = window.SDProgress.getCity();
    for (var i = 0; i < PRAYER_CITIES.length; i++) {
      if (PRAYER_CITIES[i].id === id) return PRAYER_CITIES[i];
    }
    return PRAYER_CITIES[0];
  }

  function todaysPrayerMinutes() {
    var override = window.SDProgress.getPrayerOverride();
    var city = getCity();
    if (override) {
      var out = {};
      var ok = true;
      PRAYER_NAMES.forEach(function (p) {
        var v = parseHM(override[p.id]);
        if (v === null) ok = false; else out[p.id] = v;
      });
      if (ok) { out._source = "set"; return out; }
    }
    var times = calcTimes(new Date(), city.lat, city.lon, city.tz);
    var res = { _source: "calc" };
    PRAYER_NAMES.forEach(function (p) { res[p.id] = times[p.id]; });
    return res;
  }

  function renderAll() {
    var city = getCity();
    var times = todaysPrayerMinutes();
    var done = window.SDProgress.getPrayersDone();
    var sel = document.getElementById("city-select");
    sel.value = city.id;
    document.getElementById("times-note").textContent = times._source === "set"
      ? t("Using the times you set for " + city.en + ".", "آپ نے " + city.ur + " کے لیے جو اوقات مقرر کیے ہیں وہ استعمال ہو رہے ہیں۔")
      : t("Approximate times for " + city.en + " — check your local mosque timetable.",
          city.ur + " کے لیے تقریبی اوقات — اپنی مقامی مسجد کا ٹائم ٹیبل چیک کریں۔");
    var list = document.getElementById("prayer-list");
    list.innerHTML = "";
    PRAYER_NAMES.forEach(function (p) {
      var isDone = done.indexOf(p.id) >= 0;
      var row = document.createElement("div");
      row.className = "prayer-row" + (isDone ? " done" : "");
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      var nm = document.createElement("div");
      nm.className = "prayer-name";
      nm.textContent = t(p.en, p.ur);
      var tm = document.createElement("div");
      tm.className = "prayer-time";
      tm.textContent = fmtMin(times[p.id]);
      var ck = document.createElement("span");
      ck.className = "prayer-check";
      row.appendChild(nm); row.appendChild(tm); row.appendChild(ck);
      var toggle = function () {
        var doneNow = window.SDProgress.togglePrayer(p.id);
        if (doneNow) window.SDProgress.markDayDone();
        renderAll();
      };
      row.addEventListener("click", toggle);
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
      list.appendChild(row);
    });
    var badge = document.getElementById("victory-badge");
    if (done.length >= 5) {
      badge.classList.remove("hidden");
      var bonus = JSON.parse(localStorage.getItem("sd-prayer-bonus") || "{}");
      var today = window.SDProgress.todayKey();
      if (bonus.date !== today) {
        window.SDProgress.addPoints(50);
        try { localStorage.setItem("sd-prayer-bonus", JSON.stringify({ date: today, awarded: true })); } catch (e) {}
      }
      document.getElementById("victory-points").textContent = t("+50 points — Daily Victory!",
        "+50 پوائنٹس — روزانہ فتح!");
    } else {
      badge.classList.add("hidden");
    }
    renderCountdown(times);
  }

  /* Live countdown: ticks every second and auto-switches to the next
     prayer the moment the current one passes. */
  function renderCountdown(times) {
    var now = new Date();
    var nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    var next = null, nextSec = null;
    PRAYER_NAMES.forEach(function (p) {
      if (next === null && times[p.id] * 60 > nowSec) { next = p; nextSec = times[p.id] * 60; }
    });
    function fmtLeft(totalSec) {
      return {
        h: Math.floor(totalSec / 3600),
        m: Math.floor((totalSec % 3600) / 60),
        s: totalSec % 60
      };
    }
    function fmtEn(d) {
      var mm = (d.m < 10 ? "0" : "") + d.m, ss = (d.s < 10 ? "0" : "") + d.s;
      return (d.h > 0 ? d.h + "h " : "") + mm + "m " + ss + "s";
    }
    function fmtUr(d) {
      return (d.h > 0 ? d.h + " گھنٹے " : "") + d.m + " منٹ " + d.s + " سیکنڈ میں";
    }
    var el = document.getElementById("countdown");
    if (next) {
      var d = fmtLeft(nextSec - nowSec);
      el.textContent = lang() === "ur"
        ? "اگلی نماز: " + next.ur + " — " + fmtUr(d)
        : "Next: " + next.en + " in " + fmtEn(d);
    } else {
      var city = getCity();
      var tm = calcTimes(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
        city.lat, city.lon, city.tz);
      var d2 = fmtLeft((24 * 3600 - nowSec) + tm.fajr * 60);
      el.textContent = lang() === "ur"
        ? "اگلی نماز: فجر (کل) — " + fmtUr(d2)
        : "Next: Fajr (tomorrow) in " + fmtEn(d2);
    }
  }

  window.renderDynamic = renderAll;

  document.addEventListener("DOMContentLoaded", function () {
    var sel = document.getElementById("city-select");
    PRAYER_CITIES.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.id;
      o.textContent = c.en;
      sel.appendChild(o);
    });
    sel.addEventListener("change", function () {
      window.SDProgress.setCity(sel.value);
      renderAll();
    });
    document.getElementById("own-times-btn").addEventListener("click", function () {
      document.getElementById("own-times").classList.toggle("hidden");
    });
    document.getElementById("save-times-btn").addEventListener("click", function () {
      var times = {};
      var ok = true;
      PRAYER_NAMES.forEach(function (p) {
        var v = document.getElementById("time-" + p.id).value;
        if (parseHM(v) === null) ok = false; else times[p.id] = v;
      });
      var msg = document.getElementById("own-times-msg");
      if (!ok) {
        msg.textContent = t("Please fill all 5 times (for example 05:30).",
          "براہ کرم پانچوں اوقات بھریں (مثلاً 05:30)۔");
        return;
      }
      window.SDProgress.setPrayerOverride(times);
      msg.textContent = t("Saved — your times are now used.",
        "محفوظ ہو گئے — اب آپ کے اوقات استعمال ہوں گے۔");
      renderAll();
    });
    document.getElementById("clear-times-btn").addEventListener("click", function () {
      window.SDProgress.clearPrayerOverride();
      document.getElementById("own-times-msg").textContent = t("Using calculated times again.",
        "دوبارہ حسابی اوقات استعمال ہو رہے ہیں۔");
      renderAll();
    });
    renderAll();
    setInterval(function () { renderCountdown(todaysPrayerMinutes()); }, 1000);
  });
})();
