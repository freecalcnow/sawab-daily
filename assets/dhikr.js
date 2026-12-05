/* Sawab Daily — dhikr counter.
   Count, daily total and streak save in the visitor's own browser only (localStorage).
   No data ever leaves the device. */
(function () {
  "use strict";

  var TARGET = 100;
  var current = DHIKR_PRESETS[0];
  var count = 0;

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function load(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  /* Daily total: { date, total } */
  var daily = load("sd-daily", { date: todayKey(), total: 0 });
  if (daily.date !== todayKey()) daily = { date: todayKey(), total: 0 };

  /* Streak: { lastDate, streak } */
  var streakData = load("sd-streak", { lastDate: null, streak: 0 });

  function markDayDone() {
    var today = todayKey();
    if (streakData.lastDate === today) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    var yesterday = y.getFullYear() + "-" + (y.getMonth() + 1) + "-" + y.getDate();
    streakData.streak = (streakData.lastDate === yesterday) ? streakData.streak + 1 : 1;
    streakData.lastDate = today;
    save("sd-streak", streakData);
  }

  function lang() { return window.SawabDaily ? window.SawabDaily.lang() : "en"; }

  function updateUI() {
    var L = lang();
    document.getElementById("count-num").textContent = count;
    document.getElementById("count-of").textContent = "/ " + TARGET;
    document.getElementById("progress-fill").style.width = Math.min(100, count / TARGET * 100) + "%";
    document.getElementById("tap-arabic").textContent = current.ar;
    document.getElementById("tap-name").textContent = L === "ur" ? current.nameUr : current.name;
    document.getElementById("today-total").textContent = daily.total;
    document.getElementById("streak-num").textContent = streakData.streak;
    var done = document.getElementById("complete-msg");
    if (count >= TARGET) {
      done.classList.remove("hidden");
      done.textContent = L === "ur"
        ? "ماشاء اللہ! 100 مکمل — اگلا ذکر منتخب کریں۔"
        : "MashaAllah! 100 done — pick the next dhikr.";
    } else {
      done.classList.add("hidden");
    }
    var presets = document.querySelectorAll(".preset");
    for (var i = 0; i < presets.length; i++) {
      presets[i].classList.toggle("active", presets[i].getAttribute("data-id") === current.id);
    }
  }

  function pickPreset(id) {
    for (var i = 0; i < DHIKR_PRESETS.length; i++) {
      if (DHIKR_PRESETS[i].id === id) { current = DHIKR_PRESETS[i]; break; }
    }
    count = 0;
    updateUI();
  }

  function tap() {
    count += 1;
    daily.total += 1;
    save("sd-daily", daily);
    if (count === TARGET) markDayDone();
    if (count > TARGET) { count = 1; }
    updateUI();
  }

  function resetCount() { count = 0; updateUI(); }

  window.renderDynamic = updateUI;

  document.addEventListener("DOMContentLoaded", function () {
    var grid = document.getElementById("preset-grid");
    DHIKR_PRESETS.forEach(function (p) {
      var b = document.createElement("button");
      b.className = "preset";
      b.setAttribute("data-id", p.id);
      b.type = "button";
      var ar = document.createElement("span");
      ar.className = "arabic";
      ar.textContent = p.ar;
      var nm = document.createElement("span");
      nm.textContent = p.name;
      b.appendChild(ar);
      b.appendChild(nm);
      b.addEventListener("click", function () { pickPreset(p.id); });
      grid.appendChild(b);
    });
    document.getElementById("tap-btn").addEventListener("click", tap);
    document.getElementById("reset-btn").addEventListener("click", resetCount);
    updateUI();
  });
})();
