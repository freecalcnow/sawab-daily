/* Sawab Daily — Dhikr Quest: a running parkour game with LEVELS.
   The traveller runs forward on his own. Every dhikr tap makes him do a
   PARKOUR move — jump, slide, climb or dodge — matched to the obstacle
   ahead. Every dhikr has 5 LEVELS. Level 1: count 0 to 100. Reaching 100
   = WIN, and the next level unlocks. Every level is a NEW world: new
   background, new terrain shape, new obstacles, new moves, new twist.
   Nothing repeats. Levels get only a tiny bit faster with a few more
   obstacles — and the win is ALWAYS 100 taps, so every level is
   beatable by anyone. A missed obstacle only makes him stumble; there
   is no losing, no game over, never frustration. FUN comes first.
   Progress saves in localStorage (highest level unlocked + current
   level per dhikr), so closing and reopening keeps everything. */
(function () {
  "use strict";

  var TARGET = 100;
  var count = 0;
  var current = DHIKR_PRESETS[0]; /* set at once — app.js calls renderDynamic on load */
  var lastMilestone = 0;
  var audioCtx = null;
  var cleared = 0;
  var started = false; /* the game starts ONLY on the first tap — never on load */
  var nextLevelTimer = null; /* auto-advance timer after a win — cleared on any manual move */
  /* Best score per dhikr + level (a record that stays) and points for
     this level's run (count + 5 per obstacle cleared). */
  function loadBest() {
    try { var v = localStorage.getItem("sd-quest-best"); return v ? JSON.parse(v) : {}; } catch (e) { return {}; }
  }
  function saveBest(d) {
    try { localStorage.setItem("sd-quest-best", JSON.stringify(d)); } catch (e) {}
  }
  var bestScores = loadBest();
  function bestKey() { return current.id + "-" + levelState(current.id).current; }
  function bestForLevel() { return bestScores[bestKey()] || 0; }
  function levelPoints() { return count + cleared * 5; }
  /* After a win, the next level opens by itself — the player never has
     to go back and pick it. Level 5 stays on the Dhikr Master screen. */
  function scheduleNextLevel() {
    if (nextLevelTimer) return;
    nextLevelTimer = setTimeout(function () {
      nextLevelTimer = null;
      var st = levelState(current.id);
      /* Only advance if the win still stands: the player may have tapped
         on (count wrapped back to 1) or reset in the meantime. */
      if (count < TARGET || st.current >= 5) return;
      setLevel(st.current + 1);
    }, 3000);
  }

  /* ---------------- obstacle kinds: one look + one parkour move ---------------- */
  var KINDS = {
    boulder:    { move: "jump",  moveEn: "Jumped over a boulder!",      moveUr: "پتھر پر سے چھلانگ لگائی!" },
    ledge:      { move: "climb", moveEn: "Climbed the rock ledge!",     moveUr: "چٹان پر چڑھ گئے!" },
    gap:        { move: "jump",  moveEn: "Jumped the broken path!",     moveUr: "ٹوٹے راستے پر سے چھلانگ لگائی!" },
    vine:       { move: "slide", moveEn: "Slid under the vines!",       moveUr: "بیلوں کے نیچے سے گزر گئے!" },
    lava:       { move: "jump",  moveEn: "Jumped over the lava pool!",  moveUr: "لاوے کے تالاب پر سے چھلانگ لگائی!" },
    stalactite: { move: "slide", moveEn: "Slid under the stalactite!",  moveUr: "چٹان کے نیچے سے گزر گئے!" },
    cloudgap:   { move: "jump",  moveEn: "Jumped to the next cloud!",   moveUr: "اگلے بادل پر چھلانگ لگائی!" },
    storm:      { move: "dodge", moveEn: "Dodged the storm cloud!",     moveUr: "طوفانی بادل سے بچ گئے!" },
    thorns:     { move: "jump",  moveEn: "Jumped over the thorn bush!", moveUr: "کانٹے دار جھاڑی پر سے چھلانگ لگائی!" },
    branch:     { move: "slide", moveEn: "Slid under the low branch!",  moveUr: "نیچی شاخ کے نیچے سے گزر گئے!" },
    dune:       { move: "climb", moveEn: "Climbed the dune!",           moveUr: "ٹیلے پر چڑھ گئے!" },
    rock:       { move: "dodge", moveEn: "Dodged the rock!",            moveUr: "پتھر سے بچ گئے!" },
    barrier:    { move: "jump",  moveEn: "Jumped over the traffic barrier!", moveUr: "ٹریفک رکاوٹ پر سے چھلانگ لگائی!" },
    car:        { move: "dodge", moveEn: "Dodged the parked car!",     moveUr: "کھڑی گاڑی سے بچ گئے!" }
  };

  /* ---------------- 5 levels per dhikr — 30 different worlds ----------------
     Each level: new name, new background (far), new terrain shape (layout),
     new sky + ground colours, two different moves, a tiny bit faster and a
     few more obstacles than the level before — never enough to block anyone. */
  var LEVELS = {
    subhanallah: [
      { nameEn: "Mountain Climb", nameUr: "پہاڑ کی چڑھائی", far: "peaks", layout: "trail", sky: ["#7ec8e3", "#e2f3e4"], ground: "#8a6f4d", dark: "#6b5636", kinds: ["boulder", "ledge"], speed: 46, gap: 250 },
      { nameEn: "Green Valley Run", nameUr: "سبز وادی", far: "valley", layout: "trail", sky: ["#a8d8ea", "#fdf8ef"], ground: "#7ba05b", dark: "#5d7a45", kinds: ["rock", "boulder"], speed: 49, gap: 245 },
      { nameEn: "Snowy Ridge", nameUr: "برفانی چوٹی", far: "snow", layout: "steps", sky: ["#cfe6f5", "#ffffff"], ground: "#e8eef2", dark: "#c3d2dc", kinds: ["ledge", "gap"], speed: 52, gap: 240 },
      { nameEn: "Forest Trail", nameUr: "جنگل کی پگڈنڈی", far: "forest", layout: "waves", sky: ["#9fd3a8", "#eef7e6"], ground: "#5d7a45", dark: "#46603a", kinds: ["thorns", "branch"], speed: 55, gap: 235 },
      { nameEn: "Highway Rush", nameUr: "شاہراہ کی دوڑ", far: "city", layout: "trail", sky: ["#7ec8e3", "#fde8c8"], ground: "#3a3a3f", dark: "#242428", kinds: ["barrier", "car"], doneEn: "You conquered the highway!", doneUr: "آپ شاہراہ فتح کر گئے!", speed: 58, gap: 230 }
    ],
    alhamdulillah: [
      { nameEn: "Cross the Bridge", nameUr: "پل عبور کریں", far: "valley", layout: "bridge", sky: ["#a8d8ea", "#fdf8ef"], ground: "#a67c52", dark: "#7d5c38", kinds: ["gap", "vine"], speed: 46, gap: 250 },
      { nameEn: "River Crossing", nameUr: "دریا عبور کریں", far: "river", layout: "bridge", sky: ["#8ec9e8", "#e8f6fd"], ground: "#a67c52", dark: "#7d5c38", kinds: ["gap", "branch"], speed: 49, gap: 245 },
      { nameEn: "Forest Bridge", nameUr: "جنگل کا پل", far: "forest", layout: "trail", sky: ["#9fd3a8", "#eef7e6"], ground: "#5d7a45", dark: "#46603a", kinds: ["vine", "thorns"], speed: 52, gap: 240 },
      { nameEn: "Sunset Bridge", nameUr: "غروب کا پل", far: "sunset", layout: "bridge", sky: ["#f5a623", "#fde8c8"], ground: "#a67c52", dark: "#7d5c38", kinds: ["gap", "storm"], speed: 55, gap: 235 },
      { nameEn: "Mountain Bridge", nameUr: "پہاڑی پل", far: "peaks", layout: "steps", sky: ["#7ec8e3", "#e2f3e4"], ground: "#8a6f4d", dark: "#6b5636", kinds: ["ledge", "vine"], speed: 58, gap: 230 }
    ],
    astaghfirullah: [
      { nameEn: "Escape the Lava", nameUr: "لاوے سے بچیں", far: "cave", layout: "trail", sky: ["#3a2318", "#1c0f08"], ground: "#4a3527", dark: "#33241a", kinds: ["lava", "stalactite"], speed: 46, gap: 250 },
      { nameEn: "Dark Tunnel", nameUr: "اندھیری سرنگ", far: "cave", layout: "steps", sky: ["#2c1a10", "#140b06"], ground: "#4a3527", dark: "#33241a", kinds: ["stalactite", "rock"], speed: 49, gap: 245 },
      { nameEn: "Ember Caves", nameUr: "انگاروں کا غار", far: "sunset", layout: "trail", sky: ["#e25822", "#fde8c8"], ground: "#6b4a30", dark: "#4a3527", kinds: ["lava", "thorns"], speed: 52, gap: 240 },
      { nameEn: "Volcano Night", nameUr: "آتش فشاں کی رات", far: "desert", layout: "waves", sky: ["#1c0f08", "#3a2318"], ground: "#5a4632", dark: "#3d2f1d", kinds: ["lava", "dune"], speed: 55, gap: 235 },
      { nameEn: "Crystal Cave", nameUr: "قیمتی پتھر کا غار", far: "snow", layout: "steps", sky: ["#bcd6e8", "#eef6fb"], ground: "#7d99ad", dark: "#5d7a8f", kinds: ["stalactite", "ledge"], speed: 58, gap: 230 }
    ],
    allahuakbar: [
      { nameEn: "Fly Through the Clouds", nameUr: "بادلوں سے اوپر اڑیں", far: "sky", layout: "clouds", sky: ["#5aa9e6", "#dff1fb"], ground: "#ffffff", dark: "#cfe6f5", kinds: ["cloudgap", "storm"], speed: 46, gap: 250 },
      { nameEn: "Stormy Sky", nameUr: "طوفانی آسمان", far: "sunset", layout: "clouds", sky: ["#e88a3a", "#fde8c8"], ground: "#ffffff", dark: "#e8d5b0", kinds: ["storm", "gap"], speed: 49, gap: 245 },
      { nameEn: "Starry Flight", nameUr: "ستاروں بھری پرواز", far: "desert", layout: "waves", sky: ["#0b1f33", "#1d4a5e"], ground: "#dfe9f2", dark: "#b9c9d8", kinds: ["cloudgap", "storm"], speed: 52, gap: 240 },
      { nameEn: "Sunrise Flight", nameUr: "طلوع آفتاب کی پرواز", far: "sunset", layout: "clouds", sky: ["#f5a623", "#fdeeda"], ground: "#ffffff", dark: "#e8d5b0", kinds: ["storm", "gap"], speed: 55, gap: 235 },
      { nameEn: "Above the Storm", nameUr: "طوفان سے اوپر", far: "snow", layout: "clouds", sky: ["#cfe6f5", "#ffffff"], ground: "#ffffff", dark: "#d5e5ef", kinds: ["cloudgap", "storm"], speed: 58, gap: 230 }
    ],
    salawat: [
      { nameEn: "Light the Path", nameUr: "راستہ روشن کریں", far: "garden", layout: "trail", sky: ["#0e2a22", "#1d4a34"], ground: "#3d2f1d", dark: "#2c2114", kinds: ["thorns", "branch"], speed: 46, gap: 250 },
      { nameEn: "Night Garden", nameUr: "رات کا باغ", far: "garden", layout: "waves", sky: ["#0b2018", "#1d4a34"], ground: "#3d2f1d", dark: "#2c2114", kinds: ["branch", "rock"], speed: 49, gap: 245 },
      { nameEn: "Lantern Forest", nameUr: "لالٹینوں کا جنگل", far: "forest", layout: "trail", sky: ["#0e2a22", "#2e5b34"], ground: "#3d4a2a", dark: "#2c3a1e", kinds: ["thorns", "vine"], speed: 52, gap: 240 },
      { nameEn: "Moonlit Garden", nameUr: "چاندنی باغ", far: "desert", layout: "steps", sky: ["#0b1f33", "#1d4a5e"], ground: "#4a3d24", dark: "#33291a", kinds: ["branch", "dune"], speed: 55, gap: 235 },
      { nameEn: "Blossom Path", nameUr: "پھولوں کا راستہ", far: "sunset", layout: "waves", sky: ["#f5a623", "#fdeeda"], ground: "#7a5a3a", dark: "#5d4326", kinds: ["thorns", "gap"], speed: 58, gap: 230 }
    ],
    lailaha: [
      { nameEn: "Follow the Stars", nameUr: "ستاروں کی پیروی کریں", far: "desert", layout: "waves", sky: ["#0b1f33", "#123f2e"], ground: "#c2a05e", dark: "#a5823f", kinds: ["dune", "rock"], speed: 46, gap: 250 },
      { nameEn: "Moonlit Dunes", nameUr: "چاندنی ٹیلے", far: "desert", layout: "steps", sky: ["#0b1f33", "#1d4a5e"], ground: "#c2a05e", dark: "#a5823f", kinds: ["dune", "thorns"], speed: 49, gap: 245 },
      { nameEn: "Oasis Run", nameUr: "نخلستان کی دوڑ", far: "river", layout: "trail", sky: ["#8ec9e8", "#e8f6fd"], ground: "#c2a05e", dark: "#a5823f", kinds: ["dune", "gap"], speed: 52, gap: 240 },
      { nameEn: "Starry Desert", nameUr: "ستاروں بھرا صحرا", far: "snow", layout: "waves", sky: ["#dfe9f2", "#ffffff"], ground: "#c2a05e", dark: "#a5823f", kinds: ["rock", "branch"], speed: 55, gap: 235 },
      { nameEn: "Desert Dawn", nameUr: "صحرا کی صبح", far: "sunset", layout: "steps", sky: ["#f5a623", "#fdeeda"], ground: "#b98d4e", dark: "#966f36", kinds: ["dune", "boulder"], speed: 58, gap: 230 }
    ]
  };

  var DONE_EN = {
    subhanallah: "You reached the peak!", alhamdulillah: "You crossed the bridge!",
    astaghfirullah: "You escaped the lava!", allahuakbar: "You flew above the clouds!",
    salawat: "The whole path is lit!", lailaha: "The whole sky is shining!"
  };
  var DONE_UR = {
    subhanallah: "آپ چوٹی پر پہنچ گئے!", alhamdulillah: "آپ پل عبور کر گئے!",
    astaghfirullah: "آپ لاوے سے بچ نکلے!", allahuakbar: "آپ بادلوں سے اوپر اڑ گئے!",
    salawat: "پورا راستہ روشن ہو گیا!", lailaha: "پورا آسمان چمک رہا ہے!"
  };
  var TWIST_EN = {
    subhanallah: "He runs up the mountain trail. Tap to jump boulders and climb rock ledges. The final level is a highway rush through the city — jump the traffic barriers and dodge the parked cars.",
    alhamdulillah: "He runs across a rope bridge over a valley. Tap to jump the gaps and slide under the vines.",
    astaghfirullah: "He runs through a dark cave. Tap to jump the lava pools and slide under the stalactites.",
    allahuakbar: "He runs on clouds in the open sky. Tap to jump the gaps and dodge the storm clouds.",
    salawat: "He runs down a night garden path. Tap to jump the thorn bushes and slide under the low branches.",
    lailaha: "He runs across desert dunes at night. Tap to climb the dunes and dodge the rocks."
  };
  var TWIST_UR = {
    subhanallah: "وہ پہاڑ کی پگڈنڈی پر دوڑ رہا ہے۔ پتھروں پر سے چھلانگ لگائیں اور چٹانوں پر چڑھیں۔ آخری لیول شہر کی شاہراہ کی دوڑ ہے — ٹریفک رکاوٹوں پر سے چھلانگ لگائیں اور کھڑی گاڑیوں سے بچیں۔",
    alhamdulillah: "وہ وادی کے اوپر رسی کے پل پر دوڑ رہا ہے۔ خالی جگہوں پر سے چھلانگ لگائیں اور بیلوں کے نیچے سے گزریں۔",
    astaghfirullah: "وہ اندھیرے غار میں دوڑ رہا ہے۔ لاوے کے تالابوں پر سے چھلانگ لگائیں اور چٹانوں کے نیچے سے گزریں۔",
    allahuakbar: "وہ کھلے آسمان میں بادلوں پر دوڑ رہا ہے۔ خالی جگہوں پر سے چھلانگ لگائیں اور طوفانی بادلوں سے بچیں۔",
    salawat: "وہ رات کے باغ کے راستے پر دوڑ رہا ہے۔ کانٹے دار جھاڑیوں پر سے چھلانگ لگائیں اور نیچی شاخوں کے نیچے سے گزریں۔",
    lailaha: "وہ رات کو صحرا کے ٹیلوں پر دوڑ رہا ہے۔ ٹیلوں پر چڑھیں اور پتھروں سے بچیں۔"
  };

  /* ---------------- level progress (localStorage) ---------------- */
  function loadLevels() {
    try {
      var v = localStorage.getItem("sd-quest-levels");
      return v ? JSON.parse(v) : {};
    } catch (e) { return {}; }
  }
  function saveLevels(d) {
    try { localStorage.setItem("sd-quest-levels", JSON.stringify(d)); } catch (e) {}
  }
  var levels = loadLevels();
  function levelState(id) {
    if (!levels[id]) levels[id] = { unlocked: 1, current: 1 };
    return levels[id];
  }
  function levelDef() {
    var st = levelState(current.id);
    return LEVELS[current.id][st.current - 1];
  }

  function lang() { return window.SawabDaily ? window.SawabDaily.lang() : "en"; }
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
  var daily = load("sd-daily", { date: todayKey(), total: 0 });
  if (daily.date !== todayKey()) daily = { date: todayKey(), total: 0 };

  /* ---------------- runner engine ---------------- */
  var CHAR_X = 90;
  var BASE_Y = 198;
  var scroll = 0;
  var runPhase = 0;
  var obstacles = [];
  var nextSpawn = 320;
  var spawnIdx = 0;
  var move = null;
  var stumbleUntil = 0;
  var sparkles = [];
  var lastT = 0;

  function groundYAt(sx) {
    var L = levelDef().layout;
    if (L === "steps") return BASE_Y - 12 * Math.floor((((sx + scroll) % 270) + 270) % 270 / 90);
    if (L === "waves") return BASE_Y + Math.sin((sx + scroll) / 55) * 6;
    return BASE_Y;
  }

  function spawnObstacles() {
    var gap = levelDef().gap;
    while (nextSpawn < scroll + 480) {
      obstacles.push({ wx: nextSpawn, kind: spawnIdx % 2, cleared: false, passed: false });
      nextSpawn += gap + (spawnIdx % 3) * 15;
      spawnIdx++;
    }
    obstacles = obstacles.filter(function (o) { return o.wx - scroll > -80; });
  }

  /* ---------------- drawing ---------------- */
  function sky(c, W, H, top, bottom) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function cloud(c, x, y, s, alpha) {
    c.fillStyle = "rgba(255,255,255," + (alpha || 0.9) + ")";
    c.beginPath();
    c.ellipse(x, y, 26 * s, 12 * s, 0, 0, Math.PI * 2);
    c.ellipse(x - 18 * s, y + 4 * s, 16 * s, 9 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 18 * s, y + 4 * s, 16 * s, 9 * s, 0, 0, Math.PI * 2);
    c.fill();
  }
  function sun(c, x, y, r, color) {
    c.fillStyle = color || "#e8c766";
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  function label(c, text, x, y, color) {
    c.fillStyle = color || "#0b3d2e";
    c.font = "bold 14px sans-serif";
    c.textAlign = "left";
    c.fillText(text, x, y);
  }

  function drawFar(c, W, H, far) {
    var off = (scroll * 0.3) % 360;
    var i, x;
    if (far === "peaks") {
      sun(c, 310, 34, 18);
      c.fillStyle = "#5d8a6e";
      for (i = -1; i < 3; i++) {
        x = i * 180 - off;
        c.beginPath(); c.moveTo(x, 200); c.lineTo(x + 90, 80); c.lineTo(x + 180, 200); c.closePath(); c.fill();
      }
      c.fillStyle = "#ffffff";
      for (i = -1; i < 3; i++) {
        x = i * 180 - off + 90;
        c.beginPath(); c.moveTo(x - 14, 106); c.lineTo(x, 80); c.lineTo(x + 14, 106); c.closePath(); c.fill();
      }
    } else if (far === "valley") {
      sun(c, 44, 34, 17);
      c.fillStyle = "#7ba05b";
      for (i = -1; i < 3; i++) {
        x = i * 200 - off;
        c.beginPath(); c.moveTo(x, 200); c.quadraticCurveTo(x + 100, 120, x + 200, 200); c.closePath(); c.fill();
      }
      c.fillStyle = "#5b8db8";
      c.fillRect(0, 214, W, 26);
    } else if (far === "cave") {
      c.fillStyle = "#241610";
      for (i = 0; i < 5; i++) {
        x = ((i * 90 - off) % 360 + 360) % 360;
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 14, 34); c.lineTo(x + 28, 0); c.closePath(); c.fill();
      }
      c.fillStyle = "rgba(226,88,34,0.25)";
      c.fillRect(0, 210, W, 30);
    } else if (far === "sky") {
      sun(c, 316, 32, 20);
      cloud(c, ((60 - off * 0.5) % 360 + 360) % 360, 46, 1, 0.85);
      cloud(c, ((220 - off * 0.5) % 360 + 360) % 360, 84, 0.7, 0.7);
    } else if (far === "garden") {
      for (i = 0; i < 7; i++) {
        x = ((i * 55 - off * 0.6) % 360 + 360) % 360;
        c.fillStyle = "rgba(232,199,102," + (0.5 + (i % 3) * 0.15) + ")";
        c.beginPath(); c.arc(x, 60 + (i % 3) * 30, 2.5, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = "#0e2a22";
      for (i = -1; i < 3; i++) {
        x = i * 170 - off * 0.5;
        c.beginPath(); c.arc(x, 190, 46, Math.PI, 0); c.fill();
      }
    } else if (far === "desert") {
      c.fillStyle = "rgba(240,230,200,0.9)";
      c.beginPath(); c.arc(318, 44, 20, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#e8c766";
      var stars = [[40, 30], [90, 58], [150, 26], [200, 52], [250, 30], [300, 60], [60, 92], [180, 88], [270, 94]];
      for (i = 0; i < stars.length; i++) {
        c.beginPath(); c.arc(stars[i][0], stars[i][1], 2.5, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = "#a5823f";
      c.beginPath(); c.moveTo(0, 200); c.quadraticCurveTo(120, 168, 240, 200);
      c.quadraticCurveTo(300, 214, 360, 198); c.lineTo(360, 240); c.lineTo(0, 240); c.closePath(); c.fill();
    } else if (far === "snow") {
      c.fillStyle = "#ffffff";
      for (i = -1; i < 3; i++) {
        x = i * 180 - off;
        c.beginPath(); c.moveTo(x, 200); c.lineTo(x + 90, 70); c.lineTo(x + 180, 200); c.closePath(); c.fill();
      }
      c.fillStyle = "rgba(255,255,255,0.95)";
      for (i = 0; i < 12; i++) {
        var fx = ((i * 37 - off * 0.8) % 360 + 360) % 360;
        var fy = ((i * 53 + scroll * 0.4) % 200);
        c.beginPath(); c.arc(fx, fy, 2, 0, Math.PI * 2); c.fill();
      }
    } else if (far === "forest") {
      c.fillStyle = "#2e5b34";
      for (i = -1; i < 4; i++) {
        x = i * 120 - off * 0.6;
        c.beginPath(); c.moveTo(x, 200); c.lineTo(x + 26, 110); c.lineTo(x + 52, 200); c.closePath(); c.fill();
        c.fillStyle = "#3a6b40";
        c.beginPath(); c.moveTo(x + 52, 200); c.lineTo(x + 78, 130); c.lineTo(x + 104, 200); c.closePath(); c.fill();
        c.fillStyle = "#2e5b34";
      }
    } else if (far === "sunset") {
      sun(c, 180, 150, 26, "#f5d76e");
      c.fillStyle = "#7d4a26";
      for (i = -1; i < 3; i++) {
        x = i * 200 - off;
        c.beginPath(); c.moveTo(x, 200); c.quadraticCurveTo(x + 100, 150, x + 200, 200); c.closePath(); c.fill();
      }
    } else if (far === "river") {
      sun(c, 44, 34, 17);
      c.fillStyle = "#7ba05b";
      c.fillRect(0, 170, W, 30);
      c.fillStyle = "#5b8db8";
      c.fillRect(0, 196, W, 44);
      c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(20, 210); c.quadraticCurveTo(90, 204, 160, 210);
      c.moveTo(200, 224); c.quadraticCurveTo(270, 218, 340, 224); c.stroke();
    } else if (far === "city") {
      /* Highway Rush: buildings with lit windows and street lights. */
      sun(c, 310, 34, 18);
      for (i = -1; i < 4; i++) {
        x = i * 130 - off;
        var bh = 70 + ((i * 37) % 50);
        c.fillStyle = i % 2 ? "#3d4a5c" : "#5a6b7d";
        c.fillRect(x, 200 - bh, 84, bh);
        c.fillStyle = "#ffd166";
        for (var wy = 0; wy < 4; wy++) {
          for (var wx = 0; wx < 4; wx++) {
            if ((i + wy + wx) % 2) c.fillRect(x + 8 + wx * 18, 200 - bh + 10 + wy * 16, 8, 9);
          }
        }
        c.fillStyle = "#55504a";
        c.fillRect(x + 96, 120, 3, 80);
        c.fillStyle = "#e8c766";
        c.beginPath(); c.arc(x + 97, 116, 5, 0, Math.PI * 2); c.fill();
      }
    }
  }

  function drawGround(c, W, H, L) {
    var x, i;
    if (L.layout === "bridge") {
      for (i = 0; i < 13; i++) {
        x = ((i * 30 - scroll) % 390 + 390) % 390 - 15;
        c.fillStyle = "#a67c52";
        c.fillRect(x, BASE_Y, 26, 9);
      }
      c.strokeStyle = "#6b4f2a"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, BASE_Y - 16); c.lineTo(W, BASE_Y - 16); c.stroke();
      c.fillStyle = "#5b8db8";
      c.fillRect(0, 222, W, 18);
    } else if (L.layout === "clouds") {
      for (i = 0; i < 4; i++) {
        x = ((i * 110 - scroll) % 440 + 440) % 440 - 40;
        cloud(c, x, BASE_Y + 12, 1.1, 0.95);
      }
    } else if (L.layout === "steps" || L.layout === "waves") {
      c.fillStyle = L.ground;
      c.beginPath(); c.moveTo(0, groundYAt(0));
      for (x = 0; x <= W; x += 10) c.lineTo(x, groundYAt(x));
      c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
      c.fillStyle = L.dark;
      c.beginPath(); c.moveTo(0, groundYAt(0));
      for (x = 0; x <= W; x += 10) c.lineTo(x, groundYAt(x));
      c.lineTo(W, groundYAt(W) + 5);
      for (x = W; x >= 0; x -= 10) c.lineTo(x, groundYAt(x) + 5);
      c.closePath(); c.fill();
    } else if (L.far === "city") {
      /* Highway Rush road: dark asphalt, gold edge lines and a scrolling
         white dashed centre line — a city street, not a blank slab. */
      c.fillStyle = "#3a3a3f";
      c.fillRect(0, BASE_Y, W, H - BASE_Y);
      c.fillStyle = "#e8c766";
      c.fillRect(0, BASE_Y + 2, W, 3);
      c.fillRect(0, H - 4, W, 3);
      c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 3;
      c.setLineDash([14, 12]); c.lineDashOffset = -(scroll % 26);
      c.beginPath(); c.moveTo(0, BASE_Y + 21); c.lineTo(W, BASE_Y + 21); c.stroke();
      c.setLineDash([]);
      /* Soft pools of street light on the road so it feels lit. */
      c.fillStyle = "rgba(232,199,102,0.10)";
      for (i = 0; i < 3; i++) {
        x = ((i * 150 - scroll) % 450 + 450) % 450 - 45;
        c.beginPath(); c.ellipse(x, BASE_Y + 21, 42, 12, 0, 0, Math.PI * 2); c.fill();
      }
    } else {
      c.fillStyle = L.ground;
      c.fillRect(0, BASE_Y, W, H - BASE_Y);
      c.fillStyle = L.dark;
      c.fillRect(0, BASE_Y, W, 5);
      /* Track lane markings: two scrolling dashed lines + pebbles, so
         the flat ground reads as a path, not a blank slab. */
      c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 2;
      c.setLineDash([10, 12]); c.lineDashOffset = -(scroll % 22);
      c.beginPath(); c.moveTo(0, BASE_Y + 20); c.lineTo(W, BASE_Y + 20); c.stroke();
      c.beginPath(); c.moveTo(0, BASE_Y + 31); c.lineTo(W, BASE_Y + 31); c.stroke();
      c.setLineDash([]);
      c.fillStyle = "rgba(0,0,0,0.18)";
      for (i = 0; i < 6; i++) {
        x = ((i * 67 - scroll) % 402 + 402) % 402 - 21;
        c.beginPath(); c.arc(x, BASE_Y + 14 + (i % 2) * 16, 2, 0, Math.PI * 2); c.fill();
      }
      if (current.id === "astaghfirullah") {
        c.fillStyle = "#e25822";
        c.beginPath(); c.moveTo(0, 228);
        for (x = 0; x <= W; x += 30) c.lineTo(x, 228 + Math.sin((x + scroll) / 40) * 3);
        c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
      }
      if (current.id === "salawat") {
        c.fillStyle = "rgba(232,199,102,0.8)";
        for (i = 0; i < 4; i++) {
          x = ((i * 100 - scroll) % 400 + 400) % 400;
          c.beginPath(); c.arc(x, BASE_Y - 26, 4, 0, Math.PI * 2); c.fill();
        }
      }
    }
  }

  function drawObstacle(c, o, sx, L) {
    var kind = L.kinds[o.kind];
    var gy = groundYAt(sx);
    c.save();
    if (o.cleared) c.globalAlpha = 0.25;
    if (kind === "boulder") {
      /* Shaded rock: ground shadow, one radial gradient for the body,
         a light top-left highlight and a dark outline — no flat blob. */
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.beginPath(); c.ellipse(sx, gy + 2, 21, 5, 0, 0, Math.PI * 2); c.fill();
      var gb = c.createRadialGradient(sx - 5, gy - 19, 2, sx, gy - 10, 18);
      gb.addColorStop(0, "#a8a197"); gb.addColorStop(0.55, "#6f6a63"); gb.addColorStop(1, "#4a4640");
      c.fillStyle = gb;
      c.beginPath(); c.arc(sx, gy - 12, 15, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#3a3630"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#8d867a";
      c.beginPath(); c.arc(sx - 10, gy - 6, 9, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#3a3630"; c.stroke();
      c.fillStyle = "#7d766c";
      c.beginPath(); c.arc(sx + 11, gy - 5, 8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#3a3630"; c.stroke();
      c.fillStyle = "rgba(255,255,255,0.4)";
      c.beginPath(); c.ellipse(sx - 6, gy - 19, 5, 3, -0.5, 0, Math.PI * 2); c.fill();
    } else if (kind === "ledge") {
      c.fillStyle = "#7a6a55";
      c.fillRect(sx - 14, gy - 34, 28, 34);
      c.fillStyle = "#5d8a6e";
      c.fillRect(sx - 14, gy - 34, 28, 8);
    } else if (kind === "gap") {
      c.fillStyle = "#1c0f08";
      c.fillRect(sx - 16, gy, 32, 12);
    } else if (kind === "vine") {
      c.strokeStyle = "#2e6b34"; c.lineWidth = 4;
      for (var v = -1; v <= 1; v++) {
        c.beginPath(); c.moveTo(sx + v * 8, 0);
        c.quadraticCurveTo(sx + v * 8 + 6, 70, sx + v * 8, 132); c.stroke();
      }
      c.fillStyle = "#3a7d3a";
      c.beginPath(); c.arc(sx, 132, 6, 0, Math.PI * 2); c.fill();
    } else if (kind === "lava") {
      c.fillStyle = "#e25822";
      c.beginPath(); c.ellipse(sx, gy + 4, 22, 8, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#f5a623";
      c.beginPath(); c.arc(sx - 6, gy + 2, 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(sx + 8, gy + 5, 2.5, 0, Math.PI * 2); c.fill();
    } else if (kind === "stalactite") {
      c.fillStyle = "#5a4632";
      c.beginPath(); c.moveTo(sx - 12, 0); c.lineTo(sx + 12, 0); c.lineTo(sx, 74); c.closePath(); c.fill();
    } else if (kind === "cloudgap") {
      c.fillStyle = "#5aa9e6";
      c.fillRect(sx - 18, gy - 4, 36, 12);
    } else if (kind === "storm") {
      c.fillStyle = "#5a5a6e";
      c.beginPath();
      c.ellipse(sx, 108, 24, 13, 0, 0, Math.PI * 2);
      c.ellipse(sx - 16, 112, 14, 9, 0, 0, Math.PI * 2);
      c.ellipse(sx + 16, 112, 14, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#e8c766"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(sx - 4, 122); c.lineTo(sx + 2, 134); c.lineTo(sx - 2, 134); c.lineTo(sx + 4, 146); c.stroke();
    } else if (kind === "thorns") {
      c.strokeStyle = "#1e3d24"; c.lineWidth = 3;
      for (var t2 = -2; t2 <= 2; t2++) {
        c.beginPath(); c.moveTo(sx + t2 * 6, gy);
        c.lineTo(sx + t2 * 9, gy - 26 - Math.abs(t2) * -4); c.stroke();
      }
      c.fillStyle = "#2e5b34";
      c.beginPath(); c.arc(sx, gy - 8, 12, Math.PI, 0); c.fill();
    } else if (kind === "branch") {
      c.strokeStyle = "#4a3527"; c.lineWidth = 6;
      c.beginPath(); c.moveTo(sx - 22, 128); c.quadraticCurveTo(sx, 118, sx + 22, 128); c.stroke();
      c.fillStyle = "#2e5b34";
      c.beginPath(); c.ellipse(sx - 8, 122, 9, 5, -0.4, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(sx + 10, 124, 9, 5, 0.4, 0, Math.PI * 2); c.fill();
    } else if (kind === "dune") {
      c.fillStyle = "#a5823f";
      c.beginPath(); c.moveTo(sx - 26, gy);
      c.quadraticCurveTo(sx, gy - 44, sx + 26, gy);
      c.closePath(); c.fill();
    } else if (kind === "rock") {
      /* Shaded desert rock: ground shadow, radial gradient body,
         light top-left highlight and a dark outline. */
      c.fillStyle = "rgba(0,0,0,0.25)";
      c.beginPath(); c.ellipse(sx, gy + 2, 17, 4, 0, 0, Math.PI * 2); c.fill();
      var gr = c.createRadialGradient(sx - 4, gy - 16, 2, sx, gy - 9, 15);
      gr.addColorStop(0, "#b3aa9c"); gr.addColorStop(0.55, "#8a8378"); gr.addColorStop(1, "#5d574e");
      c.fillStyle = gr;
      c.beginPath(); c.arc(sx, gy - 10, 13, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#4a453d"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = "#7a7268";
      c.beginPath(); c.arc(sx - 9, gy - 4, 7, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#4a453d"; c.stroke();
      c.fillStyle = "rgba(255,255,255,0.4)";
      c.beginPath(); c.ellipse(sx - 4, gy - 16, 4, 2.5, -0.5, 0, Math.PI * 2); c.fill();
    } else if (kind === "barrier") {
      c.fillStyle = "#e85d04";
      c.fillRect(sx - 18, gy - 26, 36, 10);
      c.fillStyle = "#f5f5f5";
      for (var b = 0; b < 4; b++) c.fillRect(sx - 18 + b * 9, gy - 26, 5, 10);
      c.fillStyle = "#55504a";
      c.fillRect(sx - 16, gy - 16, 4, 16);
      c.fillRect(sx + 12, gy - 16, 4, 16);
    } else if (kind === "car") {
      c.fillStyle = "#d62828";
      c.fillRect(sx - 20, gy - 20, 40, 14);
      c.fillStyle = "#1d3557";
      c.fillRect(sx - 12, gy - 30, 22, 12);
      c.fillStyle = "#14100c";
      c.beginPath(); c.arc(sx - 11, gy - 6, 5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(sx + 11, gy - 6, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#e8c766";
      c.fillRect(sx + 18, gy - 18, 3, 4);
    }
    c.restore();
  }

  function drawTraveller(c, now) {
    var x = CHAR_X, y = groundYAt(CHAR_X);
    var scaleY = 1, xOff = 0, yOff = 0;
    if (move) {
      var p = (now - move.t0) / 550;
      if (p >= 1) { move = null; }
      else if (move.type === "jump") { yOff = -58 * 4 * p * (1 - p); }
      else if (move.type === "slide") { scaleY = p < 0.7 ? 0.55 : 0.55 + (p - 0.7) / 0.3 * 0.45; }
      else if (move.type === "climb") { yOff = -38 * Math.sin(p * Math.PI); }
      else if (move.type === "dodge") { xOff = 46 * (move.dir || 1) * Math.sin(p * Math.PI); }
    }
    var bob = Math.sin(runPhase * 2) * 1.6;
    if (now < stumbleUntil) x += Math.sin(now / 18) * 3;
    var swing = Math.sin(runPhase) * 8;
    c.save();
    c.translate(x + xOff, y + yOff + bob);
    c.scale(1, scaleY);
    c.strokeStyle = "#0b3d2e"; c.lineWidth = 3; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, -12); c.lineTo(-swing * 0.6, 0); c.stroke();
    c.beginPath(); c.moveTo(0, -12); c.lineTo(swing * 0.6, 0); c.stroke();
    c.fillStyle = "#0b3d2e";
    c.beginPath();
    c.moveTo(-6, 2); c.quadraticCurveTo(-7, -12, 0, -13);
    c.quadraticCurveTo(7, -12, 6, 2); c.closePath(); c.fill();
    c.beginPath(); c.arc(0, -20, 6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#0b3d2e";
    c.beginPath(); c.moveTo(0, -10); c.lineTo(swing * 0.5 + 4, -4); c.stroke();
    c.restore();
  }

  function drawSparkles(c, now) {
    sparkles = sparkles.filter(function (s) { return now - s.t0 < 500; });
    sparkles.forEach(function (s) {
      var p = (now - s.t0) / 500;
      c.fillStyle = "rgba(232,199,102," + (1 - p) + ")";
      c.beginPath(); c.arc(s.x, s.y, 4 + p * 12, 0, Math.PI * 2); c.fill();
    });
  }

  function worldLabel() {
    var st = levelState(current.id);
    var n = count;
    if (current.id === "subhanallah" && st.current === 5) return "Level 5 — Distance: " + n * 10 + " m";
    if (current.id === "subhanallah") return "Level " + st.current + " — Height: " + n * 30 + " m";
    if (current.id === "allahuakbar") return "Level " + st.current + " — Height: " + n * 100 + " m";
    if (current.id === "alhamdulillah") return "Level " + st.current + " — Bridge: " + n + " m crossed";
    if (current.id === "astaghfirullah") return "Level " + st.current + " — " + n * 10 + " m from the lava";
    if (current.id === "salawat") return "Level " + st.current + " — Lanterns lit: " + Math.min(10, Math.floor(n / 10) + (n > 0 ? 1 : 0)) + " / 10";
    return "Level " + st.current + " — Distance: " + n * 10 + " m";
  }

  function drawScene(now) {
    var canvas = document.getElementById("quest-canvas");
    if (!canvas) return;
    var c = canvas.getContext("2d");
    var W = 360, H = 240, L = levelDef();
    sky(c, W, H, L.sky[0], L.sky[1]);
    drawFar(c, W, H, L.far);
    drawGround(c, W, H, L);
    obstacles.forEach(function (o) {
      var sx = o.wx - scroll;
      if (sx > -40 && sx < W + 40) drawObstacle(c, o, sx, L);
    });
    drawTraveller(c, now);
    drawSparkles(c, now);
    var darkBg = (current.id === "astaghfirullah" || current.id === "salawat" || current.id === "lailaha");
    label(c, worldLabel(), 12, 22, darkBg ? "#e8c766" : "#0b3d2e");
  }

  function loop(now) {
    var dt = lastT ? Math.min(50, now - lastT) : 16;
    lastT = now;
    if (!started) { drawScene(now); requestAnimationFrame(loop); return; }
    scroll += levelDef().speed * dt / 1000;
    runPhase += dt / 100;
    spawnObstacles();
    obstacles.forEach(function (o) {
      var sx = o.wx - scroll;
      if (!o.passed && sx < CHAR_X - 30) {
        o.passed = true;
        if (!o.cleared) stumbleUntil = now + 220;
      }
    });
    drawScene(now);
    requestAnimationFrame(loop);
  }

  /* ---------------- celebration ---------------- */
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
    } catch (e) {}
  }
  function lightDots() {
    try {
      var btn = document.getElementById("quest-tap");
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
    var msg = document.getElementById("quest-milestone");
    var text = n === 33
      ? (L === "ur" ? "ماشاء اللہ! 33 مکمل — ایک تہائی راستہ طے۔" : "MashaAllah — 33 done. One third of the way.")
      : n === 99
      ? (L === "ur" ? "ماشاء اللہ! 99 مکمل — ایک اور باقی۔" : "MashaAllah — 99 done. One more to go.")
      : (L === "ur" ? "ماشاء اللہ! 100 مکمل — " + (levelDef().doneUr || DONE_UR[current.id]) : "MashaAllah — 100 done. " + (levelDef().doneEn || DONE_EN[current.id]));
    msg.textContent = text;
    msg.classList.remove("show");
    void msg.offsetWidth;
    msg.classList.add("show");
    lightDots();
    playChime();
  }

  /* ---------------- level UI ---------------- */
  function renderLevelRow() {
    var row = document.getElementById("level-row");
    if (!row) return;
    var st = levelState(current.id);
    row.innerHTML = "";
    for (var n = 1; n <= 5; n++) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = "Level " + n + (n > st.unlocked ? " — Locked" : "");
      b.setAttribute("data-level", String(n));
      if (n === st.current) b.classList.add("active");
      if (n > st.unlocked) {
        b.disabled = true;
        b.style.opacity = "0.45";
      }
      (function (lv) {
        b.addEventListener("click", function () { setLevel(lv); });
      })(n);
      row.appendChild(b);
    }
  }

  function resetWorld() {
    if (nextLevelTimer) { clearTimeout(nextLevelTimer); nextLevelTimer = null; }
    count = 0;
    lastMilestone = 0;
    cleared = 0;
    scroll = 0;
    obstacles = [];
    nextSpawn = 320;
    spawnIdx = 0;
    move = null;
    started = false;
    var sn = document.getElementById("quest-start");
    if (sn) sn.classList.remove("hidden");
    var ms = document.getElementById("quest-milestone");
    if (ms) ms.classList.remove("show");
    var win = document.getElementById("quest-win");
    if (win) win.classList.add("hidden");
    var st = document.getElementById("quest-status");
    if (st) st.textContent = "";
  }

  function setLevel(n) {
    var st = levelState(current.id);
    if (n < 1 || n > 5 || n > st.unlocked) return;
    st.current = n;
    saveLevels(levels);
    resetWorld();
    renderLevelRow();
    updateUI();
  }

  function showWin() {
    var st = levelState(current.id);
    var L = lang();
    var win = document.getElementById("quest-win");
    var txt = document.getElementById("quest-win-text");
    var btn = document.getElementById("quest-next-btn");
    if (st.current < 5) {
      txt.textContent = L === "ur"
        ? "لیول مکمل — آپ جیت گئے! اگلا لیول کھل گیا: " + LEVELS[current.id][st.current].nameUr
        : "Level Complete — You Win! Next level unlocked: " + LEVELS[current.id][st.current].nameEn;
      btn.textContent = L === "ur" ? "اگلا لیول شروع کریں" : "Start Next Level";
      btn.style.display = "";
    } else {
      txt.textContent = L === "ur"
        ? "ماشاء اللہ! آپ نے اس ذکر کے تمام 5 لیول مکمل کر لیے — آپ ذکر ماسٹر ہیں!"
        : "MashaAllah! You finished all 5 levels of this dhikr — you are a Dhikr Master!";
      btn.textContent = L === "ur" ? "دوبارہ کھیلیں" : "Play Again";
      btn.style.display = "";
    }
    win.classList.remove("hidden");
  }

  function updateUI() {
    var L = lang();
    var st = levelState(current.id);
    var lv = LEVELS[current.id][st.current - 1];
    document.getElementById("quest-title").textContent =
      (L === "ur" ? "لیول " + st.current + " — " + lv.nameUr : "Level " + st.current + " — " + lv.nameEn);
    document.getElementById("quest-twist").textContent = L === "ur" ? TWIST_UR[current.id] : TWIST_EN[current.id];
    document.getElementById("quest-count").textContent = count;
    var bestEl = document.getElementById("quest-best");
    if (bestEl) bestEl.textContent = bestForLevel();
    var ptsEl = document.getElementById("quest-points");
    if (ptsEl) ptsEl.textContent = levelPoints();
    document.getElementById("quest-fill").style.width = Math.min(100, count / TARGET * 100) + "%";
    document.getElementById("quest-arabic").textContent = current.btnAr || current.ar;
    document.getElementById("quest-name").textContent = L === "ur" ? current.nameUr : current.name;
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
    document.getElementById("quest-total").textContent = daily.total;
    document.getElementById("quest-streak").textContent = window.SDProgress.getStreak();
    var done = document.getElementById("quest-complete");
    if (count >= TARGET) {
      done.classList.remove("hidden");
      done.textContent = L === "ur"
        ? "ماشاء اللہ! لیول مکمل — " + (levelDef().doneUr || DONE_UR[current.id]) + " اگلا ذکر منتخب کریں۔"
        : "MashaAllah! Level complete — " + (levelDef().doneEn || DONE_EN[current.id]) + " Pick the next dhikr.";
    } else {
      done.classList.add("hidden");
    }
    var presets = document.querySelectorAll("#quest-presets .preset");
    for (var i = 0; i < presets.length; i++) {
      presets[i].classList.toggle("active", presets[i].getAttribute("data-id") === current.id);
    }
    renderLevelRow();
  }

  function pickPreset(id) {
    for (var i = 0; i < DHIKR_PRESETS.length; i++) {
      if (DHIKR_PRESETS[i].id === id) { current = DHIKR_PRESETS[i]; break; }
    }
    resetWorld();
    updateUI();
  }

  /* Every tap = one dhikr + one parkour move, matched to the next obstacle.
     The first tap also starts the game — before it, the traveller waits.
     A control button may ask for one exact move (forceMove: "jump",
     "slide" or "dodge", with dir -1 left / +1 right for a dodge): it
     still counts one dhikr, and clears the obstacle only if it really
     needs that move. */
  function tap(forceMove, dir) {
    if (!started) {
      started = true;
      var sn = document.getElementById("quest-start");
      if (sn) sn.classList.add("hidden");
    }
    count += 1;
    daily.total += 1;
    save("sd-daily", daily);
    if (count > bestForLevel()) { bestScores[bestKey()] = count; saveBest(bestScores); }
    if (count === TARGET) {
      window.SDProgress.markDayDone();
      var st = levelState(current.id);
      if (st.current < 5 && st.unlocked < st.current + 1) {
        st.unlocked = st.current + 1;
        saveLevels(levels);
      }
      showWin();
      scheduleNextLevel();
    }
    if (count === 33 || count === 99 || count === TARGET) showMilestone(count);
    if (count > TARGET) { count = 1; lastMilestone = 0; }

    var L = levelDef();
    var now = performance.now();
    var target = null;
    for (var i = 0; i < obstacles.length; i++) {
      var sx = obstacles[i].wx - scroll;
      if (!obstacles[i].cleared && sx > 30 && sx < 340) { target = obstacles[i]; break; }
    }
    var kindName;
    var kind;
    if (forceMove) {
      /* A button asked for one exact move: clear the obstacle only if
         it needs that move (jump also clears a climb), otherwise just
         do the move — the dhikr still counts. */
      var FORCE = {
        jump:  { move: "jump",  moveEn: "Jumped!",     moveUr: "چھلانگ لگائی!" },
        slide: { move: "slide", moveEn: "Slid down!",  moveUr: "نیچے جھک گئے!" },
        dodge: { move: "dodge", moveEn: "Dodged!",     moveUr: "بچ گئے!" }
      };
      var targetMove = target ? KINDS[L.kinds[target.kind]].move : null;
      if (target && (targetMove === forceMove || (forceMove === "jump" && targetMove === "climb"))) {
        kindName = L.kinds[target.kind];
        kind = KINDS[kindName];
        target.cleared = true;
        cleared++;
        sparkles.push({ x: target.wx - scroll, y: groundYAt(target.wx - scroll) - 20, t0: now });
      } else {
        kind = FORCE[forceMove] || FORCE.jump;
      }
    } else if (target) {
      kindName = L.kinds[target.kind];
      kind = KINDS[kindName];
      target.cleared = true;
      cleared++;
      sparkles.push({ x: target.wx - scroll, y: groundYAt(target.wx - scroll) - 20, t0: now });
    } else {
      kindName = L.kinds[(count - 1) % 2];
      kind = KINDS[kindName];
    }
    move = { type: kind.move, t0: now, dir: (kind.move === "dodge" && dir) ? dir : 1 };
    var st2 = document.getElementById("quest-status");
    if (st2) {
      st2.textContent = (lang() === "ur" ? kind.moveUr : kind.moveEn) +
        "  (" + cleared + " " + (lang() === "ur" ? "رکاوٹیں عبور" : "obstacles cleared") + ")";
    }
    updateUI();
  }

  window.renderDynamic = updateUI;

  document.addEventListener("DOMContentLoaded", function () {
    /* If the 3D game failed first, the stage may hold a half-mounted
       3D canvas and this 2D canvas may be hidden — clean up so the
       2D game is actually visible, and drop the "Loading" note. */
    var ld = document.getElementById("quest-loading");
    if (ld && ld.parentNode) ld.parentNode.removeChild(ld);
    var stageEl = document.getElementById("quest-stage");
    if (stageEl) {
      var kids = stageEl.children;
      for (var i = kids.length - 1; i >= 0; i--) {
        if (kids[i].id !== "quest-canvas" && kids[i].parentNode) kids[i].parentNode.removeChild(kids[i]);
      }
    }
    var cv = document.getElementById("quest-canvas");
    if (cv) cv.style.display = "block";
    var grid = document.getElementById("quest-presets");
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
    document.getElementById("quest-tap").addEventListener("click", tap);
    /* Four on-screen buttons with the words written on them — LEFT, RIGHT,
       JUMP, DOWN. Every press counts one dhikr exactly like a tap. The 2D
       game has one lane, so LEFT/RIGHT are a dodge sidestep instead of a
       lane switch. */
    (function wireControlButtons() {
      function on(id, fn) { var b = document.getElementById(id); if (b) b.addEventListener("click", fn); }
      on("ctl-left", function () { tap("dodge", -1); });
      on("ctl-right", function () { tap("dodge", 1); });
      on("ctl-jump", function () { tap("jump"); });
      on("ctl-down", function () { tap("slide"); });
    })();
    document.getElementById("quest-reset").addEventListener("click", function () {
      resetWorld();
      updateUI();
    });
    document.getElementById("quest-next-btn").addEventListener("click", function () {
      var st = levelState(current.id);
      if (st.current < 5) setLevel(st.current + 1);
      else { resetWorld(); updateUI(); }
    });
    updateUI();
    requestAnimationFrame(loop);
  });
})();
