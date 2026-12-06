/* Sawab Daily — Watch & Recite.
   Two original interactive experiences:
   (1) Desert to Garden — say La ilaha illallah 7 times and watch a dry
       desert turn green, one recitation at a time. The number 7 is only
       the practice count for this garden — no special reward is promised
       for any number. The dhikr itself is the best remembrance
       (Jami' at-Tirmidhi 3383, Hasan).
   (2) 99 Names of Allah — reveal one name at a time, learn it, and the
       next one comes. Progress saves on the visitor's own phone.
   No video, no audio, no server — everything runs offline. */

(function () {
  "use strict";

  /* ---------- small helpers ---------- */
  function todayKey(d) {
    var x = d || new Date();
    return x.getFullYear() + "-" + (x.getMonth() + 1) + "-" + x.getDate();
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
  function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
  function hexRgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function lerpColor(c1, c2, t) {
    var a = hexRgb(c1), b = hexRgb(c2);
    return "rgb(" + lerp(a[0], b[0], t) + "," + lerp(a[1], b[1], t) + "," + lerp(a[2], b[2], t) + ")";
  }

  /* ---------- Desert to Garden ---------- */
  var DESERT_LINES_EN = [
    "The desert is dry and empty. Say La ilaha illallah and watch it change.",
    "1 of 7 — the first green sprout breaks through the sand.",
    "2 of 7 — grass is spreading across the sand.",
    "3 of 7 — small bushes are growing.",
    "4 of 7 — the ground is turning green.",
    "5 of 7 — a palm tree is growing.",
    "6 of 7 — flowers are opening.",
    "7 of 7 — the desert has turned green. Alhamdulillah!"
  ];
  var DESERT_LINES_UR = [
    "صحرا خشک اور خالی ہے۔ لا الہ الا اللہ کہیں اور دیکھیں کیسے بدلتا ہے۔",
    "1 از 7 — پہلی سبز کونپل ریت سے نکلتی ہے۔",
    "2 از 7 — گھاس ریت پر پھیل رہی ہے۔",
    "3 از 7 — چھوٹی جھاڑیاں اگ رہی ہیں۔",
    "4 از 7 — زمین سبز ہو رہی ہے۔",
    "5 از 7 — کھجور کا درخت اگ رہا ہے۔",
    "6 از 7 — پھول کھل رہے ہیں۔",
    "7 از 7 — صحرا سبز ہو گیا۔ الحمد للہ!"
  ];
  /* Fixed plant spots on the front dune (canvas is 600 x 300). */
  var PLANTS = [
    [40, 262], [80, 278], [120, 252], [160, 282], [200, 258], [240, 276],
    [280, 250], [320, 280], [360, 256], [400, 278], [440, 252], [470, 282],
    [510, 260], [550, 278], [580, 254], [60, 288], [180, 290], [300, 292],
    [420, 290], [530, 292], [100, 268], [220, 288], [340, 268], [460, 268],
    [30, 276], [570, 286], [150, 266], [490, 246]
  ];
  var FLOWER_COLORS = ["#e8a2b4", "#f2d06b", "#ffffff", "#d98cb3"];

  function drawDesert(canvas, stage) {
    if (!canvas) return;
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    var W = canvas.width, H = canvas.height;
    var t = stage / 7;
    /* Sky: dusty pale -> clear blue. */
    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    sky.addColorStop(0, lerpColor("#e8d9ae", "#6fb7e8", t));
    sky.addColorStop(1, lerpColor("#f4e7c4", "#cfeefb", t));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.62);
    /* Sun: pale disc -> bright gold with rays. */
    ctx.fillStyle = lerpColor("#f0dc9a", "#ffd94d", t);
    ctx.beginPath(); ctx.arc(480, 58, 26, 0, Math.PI * 2); ctx.fill();
    if (t >= 0.5) {
      ctx.strokeStyle = lerpColor("#f0dc9a", "#ffd94d", t);
      ctx.lineWidth = 3;
      for (var r = 0; r < 8; r++) {
        var a = r * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(480 + Math.cos(a) * 34, 58 + Math.sin(a) * 34);
        ctx.lineTo(480 + Math.cos(a) * 44, 58 + Math.sin(a) * 44);
        ctx.stroke();
      }
    }
    /* Back dune. */
    ctx.fillStyle = lerpColor("#d9b380", "#7fb069", t);
    ctx.beginPath();
    ctx.moveTo(0, 190);
    ctx.quadraticCurveTo(150, 150, 300, 185);
    ctx.quadraticCurveTo(450, 215, 600, 175);
    ctx.lineTo(600, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
    /* Front dune. */
    ctx.fillStyle = lerpColor("#c9a06a", "#5a9e4b", t);
    ctx.beginPath();
    ctx.moveTo(0, 232);
    ctx.quadraticCurveTo(200, 196, 400, 226);
    ctx.quadraticCurveTo(500, 242, 600, 216);
    ctx.lineTo(600, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
    /* Palm tree from stage 5. */
    if (stage >= 5) {
      ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(120, 282);
      ctx.quadraticCurveTo(116, 240, 122, 202); ctx.stroke();
      ctx.strokeStyle = "#2f7d32"; ctx.lineWidth = 4;
      var fronds = [[-34, -6], [-24, -20], [0, -26], [24, -18], [34, -4]];
      for (var f = 0; f < fronds.length; f++) {
        ctx.beginPath(); ctx.moveTo(122, 202);
        ctx.quadraticCurveTo(122 + fronds[f][0] * 0.6, 202 + fronds[f][1] * 0.6,
          122 + fronds[f][0], 202 + fronds[f][1] + 12);
        ctx.stroke();
      }
      /* Dates on the palm. */
      ctx.fillStyle = "#c98a2b";
      ctx.beginPath(); ctx.arc(114, 210, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(130, 212, 4, 0, Math.PI * 2); ctx.fill();
    }
    /* Plants: 4 more per recitation. */
    var count = Math.min(stage * 4, PLANTS.length);
    for (var p = 0; p < count; p++) {
      var x = PLANTS[p][0], y = PLANTS[p][1];
      ctx.strokeStyle = "#3f7d3a"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 13); ctx.stroke();
      ctx.fillStyle = "#4c9a45";
      ctx.beginPath(); ctx.ellipse(x - 5, y - 9, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 5, y - 11, 6, 3, 0.5, 0, Math.PI * 2); ctx.fill();
      if (stage >= 6 && p % 3 === 0) {
        ctx.fillStyle = FLOWER_COLORS[p % FLOWER_COLORS.length];
        ctx.beginPath(); ctx.arc(x, y - 16, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    /* Birds when the garden is complete. */
    if (stage >= 7) {
      ctx.strokeStyle = "#2f4a3a"; ctx.lineWidth = 2;
      [[120, 60], [170, 44]].forEach(function (b) {
        ctx.beginPath();
        ctx.moveTo(b[0] - 8, b[1]); ctx.quadraticCurveTo(b[0] - 3, b[1] - 6, b[0], b[1]);
        ctx.quadraticCurveTo(b[0] + 3, b[1] - 6, b[0] + 8, b[1]);
        ctx.stroke();
      });
    }
  }

  var desertCount = 0;
  function desertLine(stage) {
    var L = (window.SawabDaily ? window.SawabDaily.lang() : "en");
    return (L === "ur" ? DESERT_LINES_UR[stage] : DESERT_LINES_EN[stage]);
  }
  function renderDesert() {
    var canvas = document.getElementById("desert-canvas");
    drawDesert(canvas, desertCount);
    var num = document.getElementById("desert-count");
    if (num) num.textContent = desertCount;
    var fill = document.getElementById("desert-fill");
    if (fill) fill.style.width = (desertCount / 7 * 100) + "%";
    var line = document.getElementById("desert-line");
    if (line) line.textContent = desertLine(desertCount);
    var mile = document.getElementById("desert-done");
    if (mile) mile.classList.toggle("show", desertCount >= 7);
    var again = document.getElementById("desert-again");
    if (again) again.classList.toggle("hidden", desertCount < 7);
  }
  function desertTap() {
    if (desertCount >= 7) return;
    desertCount++;
    if (desertCount === 7) {
      /* +10 points, once per day — points are app progress only. */
      var key = "sd-desert-date";
      var done = load(key, "");
      if (done !== todayKey() && window.SDProgress) {
        save(key, todayKey());
        window.SDProgress.addPoints(10);
        window.SDProgress.markDayDone();
      }
    }
    renderDesert();
  }

  /* ---------- Hearts Find Rest — 45 seconds of dhikr ---------- */
  /* Inspired by the idea of a short dhikr video: 45 seconds, one dhikr,
     and a calm scene that grows brighter as you recite. The verse is
     Surah Ar-Ra'd 13:28, already on this site in Daily Verse. Each tap
     says SubhanAllah and lights one more star. */
  var HEARTS_SECONDS = 45;
  var HEARTS_STARS = [
    [60, 50], [120, 34], [180, 60], [240, 30], [300, 52], [360, 36],
    [420, 58], [480, 40], [540, 62], [90, 90], [150, 100], [210, 82],
    [270, 104], [330, 86], [390, 102], [450, 88], [510, 100], [70, 130],
    [140, 140], [200, 128], [260, 142], [330, 130], [400, 140], [470, 128],
    [530, 142], [110, 170], [250, 168], [380, 172], [500, 168], [320, 60]
  ];
  var heartsLeft = HEARTS_SECONDS;
  var heartsCount = 0;
  var heartsRunning = false;
  var heartsDone = false;
  var heartsTimer = null;

  function heartsLine() {
    var L = (window.SawabDaily ? window.SawabDaily.lang() : "en");
    if (heartsDone) {
      return L === "ur"
        ? "45 سیکنڈ ختم — آپ نے " + heartsCount + " بار ذکر کہا۔"
        : "45 seconds are over — you said " + heartsCount + " dhikr.";
    }
    if (!heartsRunning) {
      return L === "ur"
        ? "شروع کرنے کے لیے دبائیں — 45 سیکنڈ کا ذکر۔"
        : "Tap to begin — 45 seconds of dhikr.";
    }
    return L === "ur"
      ? heartsCount + " بار ذکر کہا — آسمان ستاروں سے بھر رہا ہے۔"
      : heartsCount + " dhikr said — the sky is filling with stars.";
  }
  function drawHearts(canvas) {
    if (!canvas) return;
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    var W = canvas.width, H = canvas.height;
    /* Night sky. */
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0b1f33");
    sky.addColorStop(1, "#0b3d2e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    /* Moon. */
    ctx.fillStyle = "#f4ead0";
    ctx.beginPath(); ctx.arc(510, 52, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0b1f33";
    ctx.beginPath(); ctx.arc(502, 46, 18, 0, Math.PI * 2); ctx.fill();
    /* Stars: one per tap, up to 30. */
    var shown = Math.min(heartsCount, HEARTS_STARS.length);
    for (var i = 0; i < shown; i++) {
      var x = HEARTS_STARS[i][0], y = HEARTS_STARS[i][1];
      ctx.strokeStyle = "#ffe9a8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    }
    /* Ground dune. */
    ctx.fillStyle = "#123f2a";
    ctx.beginPath();
    ctx.moveTo(0, 252);
    ctx.quadraticCurveTo(200, 228, 400, 252);
    ctx.quadraticCurveTo(500, 264, 600, 246);
    ctx.lineTo(600, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
    /* Heart in the sky — glows brighter with every recitation. */
    var glow = Math.min(1, heartsCount / 20);
    ctx.fillStyle = "rgba(232, 199, 102, " + (0.25 + 0.75 * glow) + ")";
    ctx.beginPath();
    ctx.moveTo(300, 205);
    ctx.bezierCurveTo(300, 190, 268, 168, 268, 146);
    ctx.bezierCurveTo(268, 128, 288, 120, 300, 134);
    ctx.bezierCurveTo(312, 120, 332, 128, 332, 146);
    ctx.bezierCurveTo(332, 168, 300, 190, 300, 205);
    ctx.fill();
  }
  function renderHearts() {
    var canvas = document.getElementById("hearts-canvas");
    drawHearts(canvas);
    var time = document.getElementById("hearts-time");
    if (time) time.textContent = heartsLeft;
    var fill = document.getElementById("hearts-fill");
    if (fill) fill.style.width = ((HEARTS_SECONDS - heartsLeft) / HEARTS_SECONDS * 100) + "%";
    var line = document.getElementById("hearts-line");
    if (line) line.textContent = heartsLine();
    var mile = document.getElementById("hearts-done");
    if (mile) mile.classList.toggle("show", heartsDone);
    var again = document.getElementById("hearts-again");
    if (again) again.classList.toggle("hidden", !heartsDone);
  }
  function heartsTick() {
    if (!heartsRunning || heartsDone) return;
    heartsLeft--;
    if (heartsLeft <= 0) {
      heartsLeft = 0;
      heartsDone = true;
      heartsRunning = false;
      if (heartsTimer !== null && typeof clearInterval === "function") {
        clearInterval(heartsTimer);
        heartsTimer = null;
      }
      /* +10 points, once per day — points are app progress only. */
      var key = "sd-hearts-date";
      var done = load(key, "");
      if (done !== todayKey() && window.SDProgress) {
        save(key, todayKey());
        window.SDProgress.addPoints(10);
        window.SDProgress.markDayDone();
      }
    }
    renderHearts();
  }
  function heartsTap() {
    if (heartsDone) return;
    if (!heartsRunning) {
      heartsRunning = true;
      if (typeof setInterval === "function") {
        heartsTimer = setInterval(heartsTick, 1000);
      }
    }
    heartsCount++;
    renderHearts();
  }
  function heartsReset() {
    if (heartsTimer !== null && typeof clearInterval === "function") {
      clearInterval(heartsTimer);
      heartsTimer = null;
    }
    heartsLeft = HEARTS_SECONDS;
    heartsCount = 0;
    heartsRunning = false;
    heartsDone = false;
    renderHearts();
  }

  /* ---------- 99 Names ---------- */
  var LEARNED_KEY = "sd-names-learned";
  function getLearned() {
    var arr = load(LEARNED_KEY, []);
    if (!Array.isArray(arr)) return [];
    return arr.filter(function (i) { return i >= 0 && i < NAMES_99.length; });
  }
  function nextUnlearned(learned) {
    for (var i = 0; i < NAMES_99.length; i++) {
      if (learned.indexOf(i) < 0) return i;
    }
    return -1;
  }
  var currentName = 0;
  var revealed = false;

  function renderNames() {
    var learned = getLearned();
    var countEl = document.getElementById("names-count");
    if (countEl) countEl.textContent = learned.length;
    var fill = document.getElementById("names-fill");
    if (fill) fill.style.width = (learned.length / NAMES_99.length * 100) + "%";
    var label = document.getElementById("names-label");
    if (label) {
      label.textContent = learned.length >= NAMES_99.length
        ? (window.SawabDaily && window.SawabDaily.lang() === "ur"
          ? "مبارک ہو — آپ نے 99 نام سیکھ لیے!"
          : "Mubarak — you have learned all 99 Names!")
        : learned.length + " / 99 learned";
    }
    var grid = document.getElementById("names-grid");
    if (grid) {
      grid.innerHTML = "";
      NAMES_99.forEach(function (nm, i) {
        var tile = document.createElement("button");
        tile.type = "button";
        tile.className = "name-tile" + (learned.indexOf(i) >= 0 ? " learned" : "")
          + (i === currentName ? " current" : "");
        var num = document.createElement("span");
        num.className = "num";
        num.textContent = (i + 1);
        var ar = document.createElement("span");
        ar.className = "arabic";
        ar.textContent = nm.ar;
        var tick = document.createElement("span");
        tick.className = "tick";
        tile.appendChild(num); tile.appendChild(ar); tile.appendChild(tick);
        tile.addEventListener("click", function () { showName(i); });
        grid.appendChild(tile);
      });
    }
  }
  function showName(i) {
    if (i < 0) i = 0;
    if (i >= NAMES_99.length) i = NAMES_99.length - 1;
    currentName = i;
    revealed = false;
    var nm = NAMES_99[i];
    var num = document.getElementById("name-num");
    if (num) num.textContent = (i + 1) + " / 99";
    var ar = document.getElementById("name-ar");
    if (ar) ar.textContent = nm.ar;
    var tr = document.getElementById("name-tr");
    if (tr) tr.textContent = "";
    var en = document.getElementById("name-en");
    if (en) en.textContent = "";
    var reveal = document.getElementById("name-reveal");
    if (reveal) reveal.classList.remove("hidden");
    var learnedBtn = document.getElementById("name-learned");
    if (learnedBtn) learnedBtn.classList.add("hidden");
    renderNames();
    var card = document.getElementById("name-card");
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function revealName() {
    var nm = NAMES_99[currentName];
    revealed = true;
    var tr = document.getElementById("name-tr");
    if (tr) tr.textContent = nm.tr;
    var en = document.getElementById("name-en");
    if (en) en.textContent = nm.en;
    var reveal = document.getElementById("name-reveal");
    if (reveal) reveal.classList.add("hidden");
    var learnedBtn = document.getElementById("name-learned");
    if (learnedBtn) learnedBtn.classList.remove("hidden");
  }
  function learnName() {
    if (!revealed) return;
    var learned = getLearned();
    if (learned.indexOf(currentName) < 0) {
      learned.push(currentName);
      save(LEARNED_KEY, learned);
      if (window.SDProgress) window.SDProgress.addPoints(1);
    }
    var next = nextUnlearned(getLearned());
    if (next < 0) {
      /* All 99 learned — show the first name again, complete state. */
      showName(0);
    } else {
      showName(next);
    }
  }
  function skipName() {
    var next = currentName + 1;
    if (next >= NAMES_99.length) next = 0;
    showName(next);
  }

  /* ---------- page init ---------- */
  function init() {
    var tap = document.getElementById("desert-tap");
    if (tap) tap.addEventListener("click", desertTap);
    var again = document.getElementById("desert-again");
    if (again) again.addEventListener("click", function () {
      desertCount = 0;
      renderDesert();
    });
    var heartsBtn = document.getElementById("hearts-tap");
    if (heartsBtn) heartsBtn.addEventListener("click", heartsTap);
    var heartsAgain = document.getElementById("hearts-again");
    if (heartsAgain) heartsAgain.addEventListener("click", heartsReset);
    var reveal = document.getElementById("name-reveal");
    if (reveal) reveal.addEventListener("click", revealName);
    var learnedBtn = document.getElementById("name-learned");
    if (learnedBtn) learnedBtn.addEventListener("click", learnName);
    var skip = document.getElementById("name-skip");
    if (skip) skip.addEventListener("click", skipName);
    var reset = document.getElementById("names-reset");
    if (reset) {
      reset.addEventListener("click", function () {
        if (reset.getAttribute("data-arm") === "1") {
          save(LEARNED_KEY, []);
          reset.removeAttribute("data-arm");
          reset.textContent = reset.getAttribute("data-label") || "Start over";
          showName(0);
        } else {
          reset.setAttribute("data-arm", "1");
          reset.setAttribute("data-label", reset.textContent);
          reset.textContent = (window.SawabDaily && window.SawabDaily.lang() === "ur")
            ? "پکا؟ دوبارہ دبائیں"
            : "Sure? Tap again to reset";
        }
      });
    }
    renderDesert();
    renderHearts();
    var first = nextUnlearned(getLearned());
    showName(first < 0 ? 0 : first);
  }

  /* Test hook: pure helpers for the mock harness. */
  window.SDRecite = {
    lerpColor: lerpColor,
    desertLine: desertLine,
    nextUnlearned: nextUnlearned,
    namesCount: function () { return NAMES_99.length; },
    heartsTick: heartsTick,
    heartsReset: heartsReset,
    heartsState: function () {
      return { left: heartsLeft, count: heartsCount, running: heartsRunning, done: heartsDone };
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
