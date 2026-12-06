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

  /* Milestone celebration at 33, 99 and 100 — a gentle gold glow, a warm
     message, and small lights rising. No emoji. The soft chime is a short
     WebAudio tone created inside the tap itself (a user gesture), so no
     sound ever plays without the visitor tapping. */
  var lastMilestone = 0;
  var audioCtx = null;
  function playChime() {
    try {
      if (!window.AudioContext && !window.webkitAudioContext) return;
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.setValueAtTime(1318.5, audioCtx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.5);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) { /* sound is optional */ }
  }
  function lightDots() {
    try {
      var btn = document.getElementById("tap-btn");
      var r = btn ? btn.getBoundingClientRect() : { left: 100, top: 300, width: 200 };
      for (var i = 0; i < 14; i++) {
        var dot = document.createElement("span");
        dot.className = "light-dot";
        dot.style.left = (r.left + Math.random() * r.width) + "px";
        dot.style.top = (r.top + Math.random() * 60) + "px";
        document.body.appendChild(dot);
        (function (d) { setTimeout(function () { d.remove(); }, 1500); })(dot);
      }
    } catch (e) {}
  }
  function showMilestone(n) {
    if (lastMilestone === n) return;
    lastMilestone = n;
    var L = lang();
    var msg = document.getElementById("milestone-msg");
    var text = n === 33
      ? (L === "ur" ? "ماشاء اللہ! 33 مکمل — ایک تہائی راستہ طے۔" : "MashaAllah — 33 done. One third of the way.")
      : n === 99
      ? (L === "ur" ? "ماشاء اللہ! 99 مکمل — ایک اور باقی۔" : "MashaAllah — 99 done. One more to go.")
      : (L === "ur" ? "ماشاء اللہ! 100 مکمل۔" : "MashaAllah — 100 done.");
    msg.textContent = text;
    msg.classList.remove("show");
    void msg.offsetWidth; /* restart the glow animation */
    msg.classList.add("show");
    lightDots();
    playChime();
  }

  function updateUI() {
    var L = lang();
    document.getElementById("count-num").textContent = count;
    document.getElementById("count-of").textContent = "/ " + TARGET;
    document.getElementById("progress-fill").style.width = Math.min(100, count / TARGET * 100) + "%";
    document.getElementById("tap-arabic").textContent = current.btnAr || current.ar;
    document.getElementById("tap-name").textContent = L === "ur" ? current.nameUr : current.name;
    /* Recite card: the COMPLETE text, transliteration and meaning — for
       Salawat this is the full Durood-e-Ibrahimi (Bukhari 3370), never
       the short first line on its own. */
    var ra = document.getElementById("recite-ar");
    if (ra) {
      ra.textContent = current.ar;
      document.getElementById("recite-translit").textContent = current.translit || "";
      document.getElementById("recite-en").textContent = current.en || "";
      document.getElementById("recite-ref").textContent = current.ref || "";
    }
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
    lastMilestone = 0;
    var ms = document.getElementById("milestone-msg");
    if (ms) ms.classList.remove("show");
    updateUI();
  }

  function tap() {
    count += 1;
    daily.total += 1;
    save("sd-daily", daily);
    if (count === TARGET) markDayDone();
    if (count === 33 || count === 99 || count === TARGET) showMilestone(count);
    if (count > TARGET) { count = 1; }
    updateUI();
  }

  function resetCount() {
    count = 0;
    lastMilestone = 0;
    document.getElementById("milestone-msg").classList.remove("show");
    updateUI();
  }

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
      ar.textContent = p.btnAr || p.ar;
      var nm = document.createElement("span");
      nm.textContent = p.name;
      b.appendChild(ar);
      b.appendChild(nm);
      b.addEventListener("click", function () { pickPreset(p.id); });
      grid.appendChild(b);
    });
    document.getElementById("tap-btn").addEventListener("click", tap);
    /* A mission can link straight here: dhikr.html#alhamdulillah opens
       the counter on that dhikr instead of the default first one. */
    var h = (location.hash || "").replace("#", "");
    if (h) {
      for (var i = 0; i < DHIKR_PRESETS.length; i++) {
        if (DHIKR_PRESETS[i].id === h) { current = DHIKR_PRESETS[i]; count = 0; lastMilestone = 0; break; }
      }
    }
    document.getElementById("reset-btn").addEventListener("click", resetCount);
    updateUI();
  });
})();
