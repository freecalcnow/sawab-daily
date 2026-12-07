/* Sawab Daily — Dhikr Quest 3D: a FIRST-PERSON 3D runner.
   The camera sits behind the traveller, looking forward down a 3D track —
   the same view as the viral dhikr videos. Obstacles come towards you.
   Every dhikr tap makes him jump, slide, climb or dodge, matched to the
   obstacle ahead. Every dhikr has 5 LEVELS. Level 1: count 0 to 100.
   Reaching 100 = WIN, and the next level unlocks. Every level is a NEW
   world: new sky, new ground, new scenery, new obstacles, a tiny bit
   faster — never enough to block anyone. A missed obstacle only makes
   him stumble; there is no losing, no game over, never frustration.
   FUN comes first. Progress saves in localStorage (highest level
   unlocked + current level per dhikr), same keys as the 2D game, so
   closing and reopening keeps everything.
   Light on purpose: simple flat-coloured geometry, no shadows,
   procedural canvas textures drawn once per level (no external images,
   so the game stays fully offline), pixel ratio capped — built to run
   smoothly on a low-end phone. The game NEVER starts by itself: the
   runner waits for the first tap. Tap the left or right third of the
   screen, or swipe, to switch between three lanes — dodge obstacles
   sit in one lane only, so moving out of the way clears them. If
   Three.js or WebGL is missing, quest.html falls back to the 2D game
   (quest.js) instead — never a blank page. */
(function () {
  "use strict";

  /* Fallback to the 2D game (quest.js). The 2D game's init lives in a
     DOMContentLoaded listener, so after loading it we fire that event
     ourselves — but only if the real one already passed. (If the page
     is still parsing, the real event will fire on its own.)
     Two paths, because the 3D code attaches listeners once it boots:
     - loadFallback2D(): in-page switch, used when 3D never booted
       (Three.js missing, or the renderer could not be created). The
       3D code attached nothing yet, so this is clean.
     - fallbackWithReload(): used when 3D DID boot and then failed
       (a render error, or the visitor taps "Play the 2D game"). A
       clean switch needs a fresh page: remember the choice in
       localStorage and reload. After that, every visit opens the 2D
       game straight away — no more blank stage, ever. */
  var fallbackStarted = false;
  function showQuestNote(msg) {
    var el = document.getElementById("quest-loading");
    if (el) el.textContent = msg;
  }
  function hideQuestLoading() {
    var el = document.getElementById("quest-loading");
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function cleanStageFor2D() {
    var stageEl = document.getElementById("quest-stage");
    if (stageEl) {
      var kids = stageEl.children;
      for (var i = kids.length - 1; i >= 0; i--) {
        var k = kids[i];
        if (k.id !== "quest-canvas" && k.id !== "quest-loading" && k.parentNode) {
          k.parentNode.removeChild(k);
        }
      }
    }
    var c2 = document.getElementById("quest-canvas");
    if (c2) c2.style.display = "block";
  }
  function loadFallback2D() {
    if (fallbackStarted) return;
    fallbackStarted = true;
    cleanStageFor2D();
    showQuestNote("Loading the 2D game…");
    var s = document.createElement("script");
    s.src = "assets/quest.js";
    s.onload = function () {
      if (document.readyState !== "loading") {
        document.dispatchEvent(new Event("DOMContentLoaded"));
      }
    };
    s.onerror = function () {
      showQuestNote("Game could not load — check your connection and reload the page.");
    };
    document.head.appendChild(s);
  }
  function fallbackWithReload() {
    try { localStorage.setItem("sd-quest-2d", "1"); } catch (e) {}
    location.reload();
  }
  function force2D() {
    try { return localStorage.getItem("sd-quest-2d") === "1"; } catch (e) { return false; }
  }
  /* Manual switch: "Play the 2D game" / "Try the 3D game". Wired here
     so it works whatever happens to 3D below. */
  (function wire2DBtn() {
    var btn = document.getElementById("quest-2d-btn");
    if (!btn) return;
    if (force2D()) {
      btn.textContent = "Try the 3D game";
      btn.addEventListener("click", function () {
        try { localStorage.removeItem("sd-quest-2d"); } catch (e) {}
        location.reload();
      });
    } else {
      btn.addEventListener("click", function () { fallbackWithReload(); });
    }
  })();
  if (force2D()) {
    loadFallback2D();
    return;
  }
  if (typeof THREE === "undefined" || typeof window.WebGLRenderingContext === "undefined") {
    loadFallback2D();
    return;
  }

  var TARGET = 100;
  var count = 0;
  var current = DHIKR_PRESETS[0]; /* set at once — app.js calls renderDynamic on load */
  var lastMilestone = 0;
  var audioCtx = null;
  var cleared = 0;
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
     Same worlds as the 2D game: new name, new sky + ground colours, new
     scenery (far), two different moves, a tiny bit faster each level. */
  var LEVELS = {
    subhanallah: [
      { nameEn: "Mountain Climb", nameUr: "پہاڑ کی چڑھائی", far: "peaks", sky: ["#7ec8e3", "#e2f3e4"], ground: "#8a6f4d", dark: "#6b5636", kinds: ["boulder", "ledge"], speed: 46 },
      { nameEn: "Green Valley Run", nameUr: "سبز وادی", far: "valley", sky: ["#a8d8ea", "#fdf8ef"], ground: "#7ba05b", dark: "#5d7a45", kinds: ["rock", "boulder"], speed: 49 },
      { nameEn: "Snowy Ridge", nameUr: "برفانی چوٹی", far: "snow", sky: ["#cfe6f5", "#ffffff"], ground: "#e8eef2", dark: "#c3d2dc", kinds: ["ledge", "gap"], speed: 52 },
      { nameEn: "Forest Trail", nameUr: "جنگل کی پگڈنڈی", far: "forest", sky: ["#9fd3a8", "#eef7e6"], ground: "#5d7a45", dark: "#46603a", kinds: ["thorns", "branch"], speed: 55 },
      { nameEn: "Highway Rush", nameUr: "شاہراہ کی دوڑ", far: "city", sky: ["#7ec8e3", "#fde8c8"], ground: "#3a3a3f", dark: "#242428", kinds: ["barrier", "car"], doneEn: "You conquered the highway!", doneUr: "آپ شاہراہ فتح کر گئے!", speed: 58 }
    ],
    alhamdulillah: [
      { nameEn: "Cross the Bridge", nameUr: "پل عبور کریں", far: "valley", sky: ["#a8d8ea", "#fdf8ef"], ground: "#a67c52", dark: "#7d5c38", kinds: ["gap", "vine"], speed: 46 },
      { nameEn: "River Crossing", nameUr: "دریا عبور کریں", far: "river", sky: ["#8ec9e8", "#e8f6fd"], ground: "#a67c52", dark: "#7d5c38", kinds: ["gap", "branch"], speed: 49 },
      { nameEn: "Forest Bridge", nameUr: "جنگل کا پل", far: "forest", sky: ["#9fd3a8", "#eef7e6"], ground: "#5d7a45", dark: "#46603a", kinds: ["vine", "thorns"], speed: 52 },
      { nameEn: "Sunset Bridge", nameUr: "غروب کا پل", far: "sunset", sky: ["#f5a623", "#fde8c8"], ground: "#a67c52", dark: "#7d5c38", kinds: ["gap", "storm"], speed: 55 },
      { nameEn: "Mountain Bridge", nameUr: "پہاڑی پل", far: "peaks", sky: ["#7ec8e3", "#e2f3e4"], ground: "#8a6f4d", dark: "#6b5636", kinds: ["ledge", "vine"], speed: 58 }
    ],
    astaghfirullah: [
      { nameEn: "Escape the Lava", nameUr: "لاوے سے بچیں", far: "cave", sky: ["#3a2318", "#1c0f08"], ground: "#4a3527", dark: "#33241a", kinds: ["lava", "stalactite"], speed: 46 },
      { nameEn: "Dark Tunnel", nameUr: "اندھیری سرنگ", far: "cave", sky: ["#2c1a10", "#140b06"], ground: "#4a3527", dark: "#33241a", kinds: ["stalactite", "rock"], speed: 49 },
      { nameEn: "Ember Caves", nameUr: "انگاروں کا غار", far: "sunset", sky: ["#e25822", "#fde8c8"], ground: "#6b4a30", dark: "#4a3527", kinds: ["lava", "thorns"], speed: 52 },
      { nameEn: "Volcano Night", nameUr: "آتش فشاں کی رات", far: "desert", sky: ["#1c0f08", "#3a2318"], ground: "#5a4632", dark: "#3d2f1d", kinds: ["lava", "dune"], speed: 55 },
      { nameEn: "Crystal Cave", nameUr: "قیمتی پتھر کا غار", far: "snow", sky: ["#bcd6e8", "#eef6fb"], ground: "#7d99ad", dark: "#5d7a8f", kinds: ["stalactite", "ledge"], speed: 58 }
    ],
    allahuakbar: [
      { nameEn: "Fly Through the Clouds", nameUr: "بادلوں سے اوپر اڑیں", far: "sky", sky: ["#5aa9e6", "#dff1fb"], ground: "#ffffff", dark: "#cfe6f5", kinds: ["cloudgap", "storm"], speed: 46 },
      { nameEn: "Stormy Sky", nameUr: "طوفانی آسمان", far: "sunset", sky: ["#e88a3a", "#fde8c8"], ground: "#ffffff", dark: "#e8d5b0", kinds: ["storm", "gap"], speed: 49 },
      { nameEn: "Starry Flight", nameUr: "ستاروں بھری پرواز", far: "desert", sky: ["#0b1f33", "#1d4a5e"], ground: "#dfe9f2", dark: "#b9c9d8", kinds: ["cloudgap", "storm"], speed: 52 },
      { nameEn: "Sunrise Flight", nameUr: "طلوع آفتاب کی پرواز", far: "sunset", sky: ["#f5a623", "#fdeeda"], ground: "#ffffff", dark: "#e8d5b0", kinds: ["storm", "gap"], speed: 55 },
      { nameEn: "Above the Storm", nameUr: "طوفان سے اوپر", far: "snow", sky: ["#cfe6f5", "#ffffff"], ground: "#ffffff", dark: "#d5e5ef", kinds: ["cloudgap", "storm"], speed: 58 }
    ],
    salawat: [
      { nameEn: "Light the Path", nameUr: "راستہ روشن کریں", far: "garden", sky: ["#0e2a22", "#1d4a34"], ground: "#3d2f1d", dark: "#2c2114", kinds: ["thorns", "branch"], speed: 46 },
      { nameEn: "Night Garden", nameUr: "رات کا باغ", far: "garden", sky: ["#0b2018", "#1d4a34"], ground: "#3d2f1d", dark: "#2c2114", kinds: ["branch", "rock"], speed: 49 },
      { nameEn: "Lantern Forest", nameUr: "لالٹینوں کا جنگل", far: "forest", sky: ["#0e2a22", "#2e5b34"], ground: "#3d4a2a", dark: "#2c3a1e", kinds: ["thorns", "vine"], speed: 52 },
      { nameEn: "Moonlit Garden", nameUr: "چاندنی باغ", far: "desert", sky: ["#0b1f33", "#1d4a5e"], ground: "#4a3d24", dark: "#33291a", kinds: ["branch", "dune"], speed: 55 },
      { nameEn: "Blossom Path", nameUr: "پھولوں کا راستہ", far: "sunset", sky: ["#f5a623", "#fdeeda"], ground: "#7a5a3a", dark: "#5d4326", kinds: ["thorns", "gap"], speed: 58 }
    ],
    lailaha: [
      { nameEn: "Follow the Stars", nameUr: "ستاروں کی پیروی کریں", far: "desert", sky: ["#0b1f33", "#123f2e"], ground: "#c2a05e", dark: "#a5823f", kinds: ["dune", "rock"], speed: 46 },
      { nameEn: "Moonlit Dunes", nameUr: "چاندنی ٹیلے", far: "desert", sky: ["#0b1f33", "#1d4a5e"], ground: "#c2a05e", dark: "#a5823f", kinds: ["dune", "thorns"], speed: 49 },
      { nameEn: "Oasis Run", nameUr: "نخلستان کی دوڑ", far: "river", sky: ["#8ec9e8", "#e8f6fd"], ground: "#c2a05e", dark: "#a5823f", kinds: ["dune", "gap"], speed: 52 },
      { nameEn: "Starry Desert", nameUr: "ستاروں بھرا صحرا", far: "snow", sky: ["#dfe9f2", "#ffffff"], ground: "#c2a05e", dark: "#a5823f", kinds: ["rock", "branch"], speed: 55 },
      { nameEn: "Desert Dawn", nameUr: "صحرا کی صبح", far: "sunset", sky: ["#f5a623", "#fdeeda"], ground: "#b98d4e", dark: "#966f36", kinds: ["dune", "boulder"], speed: 58 }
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
    subhanallah: "He runs up a 3D mountain trail. Tap to jump boulders and climb rock ledges. The final level is a highway rush through the city — jump the traffic barriers and dodge the parked cars.",
    alhamdulillah: "He runs across a 3D rope bridge over a valley. Tap to jump the gaps and slide under the vines.",
    astaghfirullah: "He runs through a dark 3D cave. Tap to jump the lava pools and slide under the stalactites.",
    allahuakbar: "He runs on clouds in the open 3D sky. Tap to jump the gaps and dodge the storm clouds.",
    salawat: "He runs down a 3D night garden path. Tap to jump the thorn bushes and slide under the low branches.",
    lailaha: "He runs across 3D desert dunes at night. Tap to climb the dunes and dodge the rocks."
  };
  var TWIST_UR = {
    subhanallah: "وہ تھری ڈی پہاڑ کی پگڈنڈی پر دوڑ رہا ہے۔ پتھروں پر سے چھلانگ لگائیں اور چٹانوں پر چڑھیں۔ آخری لیول شہر کی شاہراہ کی دوڑ ہے — ٹریفک رکاوٹوں پر سے چھلانگ لگائیں اور کھڑی گاڑیوں سے بچیں۔",
    alhamdulillah: "وہ تھری ڈی وادی کے اوپر رسی کے پل پر دوڑ رہا ہے۔ خالی جگہوں پر سے چھلانگ لگائیں اور بیلوں کے نیچے سے گزریں۔",
    astaghfirullah: "وہ تھری ڈی اندھیرے غار میں دوڑ رہا ہے۔ لاوے کے تالابوں پر سے چھلانگ لگائیں اور چٹانوں کے نیچے سے گزریں۔",
    allahuakbar: "وہ تھری ڈی کھلے آسمان میں بادلوں پر دوڑ رہا ہے۔ خالی جگہوں پر سے چھلانگ لگائیں اور طوفانی بادلوں سے بچیں۔",
    salawat: "وہ تھری ڈی رات کے باغ کے راستے پر دوڑ رہا ہے۔ کانٹے دار جھاڑیوں پر سے چھلانگ لگائیں اور نیچی شاخوں کے نیچے سے گزریں۔",
    lailaha: "وہ تھری ڈی رات کو صحرا کے ٹیلوں پر دوڑ رہا ہے۔ ٹیلوں پر چڑھیں اور پتھروں سے بچیں۔"
  };

  /* ---------------- level progress (localStorage — same keys as 2D) ---------------- */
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

  /* ---------------- 3D world ---------------- */
  var LANES = [-1.7, 0, 1.7];
  var SPEED_BASE = 9.0; /* units per second at level 1; +0.4 per level — tiny rise only */
  function levelSpeed() {
    return SPEED_BASE + (levelState(current.id).current - 1) * 0.4;
  }

  /* Shared geometry + materials — created once, reused by every obstacle,
     so the game never allocates during play (smooth on a weak phone). */
  var GEO = {
    box: new THREE.BoxGeometry(1, 1, 1),
    rock: new THREE.DodecahedronGeometry(0.55, 0),
    rockBig: new THREE.DodecahedronGeometry(0.7, 0),
    cone: new THREE.ConeGeometry(0.55, 1.1, 6),
    coneTall: new THREE.ConeGeometry(0.8, 1.6, 6),
    sphere: new THREE.SphereGeometry(0.42, 10, 8),
    sphereSmall: new THREE.SphereGeometry(0.3, 8, 6),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16),
    bar: new THREE.BoxGeometry(4.6, 0.26, 0.26),
    ledge: new THREE.BoxGeometry(4.6, 1.0, 0.7),
    hole: new THREE.BoxGeometry(4.6, 0.12, 1.4),
    tetra: new THREE.TetrahedronGeometry(0.12)
  };
  function lam(color) { return new THREE.MeshLambertMaterial({ color: color }); }

  /* Procedural canvas textures — drawn once per level, no external
     images, so the game stays fully offline (the service worker caches
     only what the page itself loads). The ground texture carries the
     three lanes: its dashed lines sit at x = ±1.7, exactly where the
     runner moves. */
  var groundTex = null, skyTex = null;
  /* edge: optional edge-line colour for the road (yellow on the highway,
     otherwise the dark ground shade). */
  function makeGroundTexture(ground, dark, edge) {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    var x = c.getContext("2d");
    x.fillStyle = ground; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 420; i++) {
      x.fillStyle = Math.random() < 0.5 ? dark : "rgba(255,255,255,0.10)";
      x.globalAlpha = 0.12 + Math.random() * 0.2;
      x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 0, Math.PI * 2); x.fill();
    }
    x.globalAlpha = 1;
    x.strokeStyle = "rgba(255,255,255,0.55)"; x.lineWidth = 3;
    x.setLineDash([18, 14]);
    x.beginPath(); x.moveTo(85, 0); x.lineTo(85, 256); x.moveTo(171, 0); x.lineTo(171, 256); x.stroke();
    x.setLineDash([]);
    x.strokeStyle = edge || dark; x.lineWidth = 6;
    x.beginPath(); x.moveTo(4, 0); x.lineTo(4, 256); x.moveTo(252, 0); x.lineTo(252, 256); x.stroke();
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 10);
    return t;
  }
  function makeSkyTexture(top, bottom) {
    var c = document.createElement("canvas");
    c.width = 4; c.height = 256;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    return new THREE.CanvasTexture(c);
  }
  /* Orange/white diagonal stripes for the traffic barrier. */
  function makeBarrierTexture() {
    var c = document.createElement("canvas");
    c.width = 128; c.height = 16;
    var x = c.getContext("2d");
    x.fillStyle = "#f5f5f5"; x.fillRect(0, 0, 128, 16);
    x.fillStyle = "#e85d04";
    for (var i = 0; i < 8; i++) {
      x.beginPath();
      x.moveTo(i * 16, 16); x.lineTo(i * 16 + 8, 0);
      x.lineTo(i * 16 + 16, 0); x.lineTo(i * 16 + 8, 16);
      x.closePath(); x.fill();
    }
    return new THREE.CanvasTexture(c);
  }
  /* City building facade: dark wall with a grid of lit windows. */
  function makeBuildingTexture(base) {
    var c = document.createElement("canvas");
    c.width = 64; c.height = 128;
    var x = c.getContext("2d");
    x.fillStyle = base || "#3d4a5c"; x.fillRect(0, 0, 64, 128);
    for (var r = 0; r < 8; r++) {
      for (var col = 0; col < 4; col++) {
        x.fillStyle = Math.random() < 0.55 ? "#ffd166" : "#20262e";
        x.fillRect(6 + col * 14, 8 + r * 15, 9, 10);
      }
    }
    return new THREE.CanvasTexture(c);
  }
  var MAT = {
    grey: lam(0x6f6a63), greyDark: lam(0x55504a), brown: lam(0x7a6a55),
    brownDark: lam(0x4a3527), green: lam(0x2e5b34), greenLight: lam(0x3a7d3a),
    tan: lam(0xa5823f), tanLight: lam(0xc2a05e), white: lam(0xffffff),
    cloudGrey: lam(0x5a5a6e), black: new THREE.MeshBasicMaterial({ color: 0x14100c }),
    lava: new THREE.MeshBasicMaterial({ color: 0xe25822 }),
    lavaHot: new THREE.MeshBasicMaterial({ color: 0xf5a623 }),
    gold: new THREE.MeshBasicMaterial({ color: 0xe8c766 }),
    goldLam: lam(0xc9a227),
    barrier: new THREE.MeshLambertMaterial({ map: makeBarrierTexture() })
  };

  var stage = document.getElementById("quest-stage");
  var canvas2d = document.getElementById("quest-canvas");
  var renderer, scene, camera;
  var runner, legL, legR, armL, armR;
  var groundMat, railMat, dashMat, stripMat;
  var scenery = [];
  var sunDisc = null;
  var obstacles = [];
  var sparkles = [];
  var dashes = [];
  var strips = [];

  var runPhase = 0;
  var distance = 0;
  var spawnAcc = 0;
  var nextGap = 16;
  var spawnIdx = 0;
  var lane = 1; /* 0 left, 1 centre, 2 right */
  var laneX = 0;
  var moveAnim = null; /* {type, t0, height} */
  var stumbleUntil = 0;
  var lastT = 0;
  var rafId = 0;
  var lastHint = "";
  var won = false;
  var started = false; /* the game starts ONLY on the first tap — never on load */

  function makeRunner() {
    var g = new THREE.Group();
    var bodyMat = lam(0x0b3d2e);
    var skinMat = lam(0xe8c39e);
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.72, 10), bodyMat);
    body.position.y = 0.62;
    g.add(body);
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 10), MAT.goldLam);
    belt.position.y = 0.32;
    g.add(belt);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
    head.position.y = 1.18;
    g.add(head);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 12), MAT.goldLam);
    band.position.y = 1.3;
    g.add(band);
    function limb(w, h, x, y, mat) {
      var geo = new THREE.BoxGeometry(w, h, w);
      geo.translate(0, -h / 2, 0); /* pivot at the top so it swings */
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, 0);
      g.add(m);
      return m;
    }
    legL = limb(0.16, 0.52, -0.13, 0.28, bodyMat);
    legR = limb(0.16, 0.52, 0.13, 0.28, bodyMat);
    armL = limb(0.12, 0.46, -0.34, 0.92, skinMat);
    armR = limb(0.12, 0.46, 0.34, 0.92, skinMat);
    return g;
  }

  /* One obstacle group. Jump/slide kinds span the whole track (only the
     matching move clears them); dodge kinds sit in one lane only. */
  function makeObstacle(kindName, laneIdx) {
    var g = new THREE.Group();
    var i, m;
    function add(mesh, x, y, z) {
      mesh.position.set(x, y, z || 0);
      g.add(mesh);
      return mesh;
    }
    if (kindName === "boulder") {
      [-1.5, 0, 1.5].forEach(function (x) { add(new THREE.Mesh(GEO.rock, MAT.grey), x, 0.5, 0); });
    } else if (kindName === "ledge") {
      add(new THREE.Mesh(GEO.ledge, MAT.brown), 0, 0.5, 0);
      var top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 0.7), MAT.greenLight);
      add(top, 0, 1.02, 0);
    } else if (kindName === "gap") {
      add(new THREE.Mesh(GEO.hole, MAT.black), 0, 0.03, 0);
    } else if (kindName === "lava") {
      add(new THREE.Mesh(GEO.cyl, MAT.lava), 0, 0.07, 0);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.lavaHot), -0.7, 0.16, 0);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.lavaHot), 0.8, 0.16, 0);
    } else if (kindName === "cloudgap") {
      add(new THREE.Mesh(GEO.hole, MAT.white), 0, 0.04, 0);
    } else if (kindName === "thorns") {
      for (i = -2; i <= 2; i++) add(new THREE.Mesh(GEO.cone, MAT.green), i * 0.9, 0.55, 0);
    } else if (kindName === "dune") {
      [-1.6, 0, 1.6].forEach(function (x) { add(new THREE.Mesh(GEO.coneTall, MAT.tan), x, 0.8, 0); });
    } else if (kindName === "vine") {
      add(new THREE.Mesh(GEO.bar, MAT.green), 0, 1.45, 0);
      add(new THREE.Mesh(GEO.bar, MAT.greenLight), 0, 1.2, 0);
    } else if (kindName === "stalactite") {
      for (i = -1; i <= 1; i++) {
        var c = new THREE.Mesh(GEO.coneTall, MAT.brownDark);
        c.rotation.x = Math.PI; /* point down */
        add(c, i * 1.5, 1.5, 0);
      }
    } else if (kindName === "branch") {
      add(new THREE.Mesh(GEO.bar, MAT.brownDark), 0, 1.45, 0);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.greenLight), -1.2, 1.6, 0);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.greenLight), 1.2, 1.6, 0);
    } else if (kindName === "storm") {
      add(new THREE.Mesh(GEO.sphere, MAT.cloudGrey), 0, 1.25, 0);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.cloudGrey), -0.45, 1.1, 0);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.cloudGrey), 0.45, 1.1, 0);
      add(new THREE.Mesh(GEO.tetra, MAT.gold), 0, 0.7, 0);
    } else if (kindName === "rock") {
      add(new THREE.Mesh(GEO.rockBig, MAT.greyDark), 0, 0.65, 0);
    } else if (kindName === "barrier") {
      add(new THREE.Mesh(GEO.bar, MAT.barrier), 0, 0.85, 0);
      [-2.0, 2.0].forEach(function (x) {
        var leg = new THREE.Mesh(GEO.box, MAT.greyDark);
        leg.scale.set(0.14, 0.7, 0.14);
        add(leg, x, 0.35, 0);
      });
    } else if (kindName === "car") {
      add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 2.6), lam(0xd62828)), 0, 0.42, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.5, 1.3), lam(0x1d3557)), 0, 0.9, -0.15);
      [-0.75, 0.75].forEach(function (x) {
        [-0.85, 0.85].forEach(function (z) {
          var wheel = new THREE.Mesh(GEO.box, MAT.black);
          wheel.scale.set(0.18, 0.34, 0.34);
          add(wheel, x, 0.17, z);
        });
      });
      add(new THREE.Mesh(GEO.sphereSmall, MAT.gold), -0.55, 0.45, 1.31);
      add(new THREE.Mesh(GEO.sphereSmall, MAT.gold), 0.55, 0.45, 1.31);
    }
    g.position.set(LANES[laneIdx], 0, -48);
    g.userData = { kind: kindName, lane: laneIdx, cleared: false, passed: false };
    return g;
  }

  function spawnObstacle() {
    var L = levelDef();
    var kindName = L.kinds[spawnIdx % L.kinds.length];
    var move = KINDS[kindName].move;
    /* dodge obstacles take one lane; jump/slide span the whole track */
    var laneIdx = move === "dodge" ? (spawnIdx % 3) : 1;
    var o = makeObstacle(kindName, laneIdx);
    scene.add(o);
    obstacles.push(o);
    spawnIdx++;
  }

  /* Scenery for the current world's "far" look — recycled as it passes. */
  function buildScenery() {
    var L = levelDef();
    scenery.forEach(function (m) { scene.remove(m); });
    scenery = [];
    if (sunDisc) { scene.remove(sunDisc); sunDisc = null; }
    var far = L.far;
    var i, m, x, z;
    /* Later levels are visibly richer: more scenery, and from level 3
       gold sparkles float in the sky of every world. */
    var rich = 1 + (levelState(current.id).current - 1) * 0.3;
    function n(base) { return Math.round(base * rich); }
    function place(mesh, minX, maxX) {
      x = (Math.random() < 0.5 ? -1 : 1) * (minX + Math.random() * (maxX - minX));
      z = -12 - Math.random() * 70;
      mesh.position.set(x, mesh.position.y, z);
      scene.add(mesh);
      scenery.push(mesh);
    }
    if (far === "peaks" || far === "snow") {
      var peakMat = far === "snow" ? MAT.white : lam(0x5d8a6e);
      for (i = 0; i < n(7); i++) {
        m = new THREE.Mesh(GEO.coneTall, peakMat);
        m.scale.set(2.2 + Math.random() * 2, 2.5 + Math.random() * 2.5, 1);
        m.position.y = 2.2;
        place(m, 9, 22);
      }
    } else if (far === "valley" || far === "river") {
      for (i = 0; i < n(7); i++) {
        m = new THREE.Mesh(GEO.sphere, lam(0x7ba05b));
        m.scale.set(2.5 + Math.random() * 2, 1.2 + Math.random(), 1);
        m.position.y = 0.4;
        place(m, 9, 22);
      }
    } else if (far === "forest") {
      for (i = 0; i < n(9); i++) {
        m = new THREE.Mesh(GEO.coneTall, lam(0x2e5b34));
        m.scale.set(1.1, 1.6 + Math.random(), 1);
        m.position.y = 1.3;
        place(m, 6, 16);
      }
    } else if (far === "desert") {
      for (i = 0; i < n(6); i++) {
        m = new THREE.Mesh(GEO.cone, MAT.tan);
        m.scale.set(3 + Math.random() * 2, 1, 1);
        m.position.y = 0.3;
        place(m, 9, 22);
      }
      if (L.sky[0] === "#0b1f33" || L.sky[0] === "#1c0f08") {
        for (i = 0; i < n(14); i++) {
          m = new THREE.Mesh(GEO.sphereSmall, MAT.gold);
          m.scale.set(0.4, 0.4, 0.4);
          m.position.set((Math.random() - 0.5) * 60, 6 + Math.random() * 10, -30 - Math.random() * 40);
          scene.add(m);
          scenery.push(m);
        }
      }
    } else if (far === "cave") {
      for (i = 0; i < n(6); i++) {
        m = new THREE.Mesh(GEO.sphereSmall, MAT.lava);
        m.scale.set(1.4, 1.4, 1.4);
        m.position.y = 0.4;
        place(m, 7, 18);
      }
    } else if (far === "sky") {
      for (i = 0; i < n(7); i++) {
        m = new THREE.Mesh(GEO.sphere, MAT.white);
        m.scale.set(1.6 + Math.random(), 0.7, 1);
        m.position.y = 2 + Math.random() * 4;
        place(m, 6, 20);
      }
    } else if (far === "garden") {
      for (i = 0; i < n(8); i++) {
        m = new THREE.Mesh(GEO.sphereSmall, MAT.gold);
        m.scale.set(1.1, 1.1, 1.1);
        m.position.y = 1.5 + Math.random() * 2;
        place(m, 6, 16);
      }
    } else if (far === "sunset") {
      for (i = 0; i < n(6); i++) {
        m = new THREE.Mesh(GEO.sphere, lam(0x7d4a26));
        m.scale.set(2.5 + Math.random() * 2, 1.1, 1);
        m.position.y = 0.3;
        place(m, 9, 22);
      }
    } else if (far === "city") {
      /* Highway Rush: buildings with lit windows on both sides of the
         road, plus a row of street lights down each side — the Subway
         Surfers / Temple Run look. */
      var bMat1 = new THREE.MeshLambertMaterial({ map: makeBuildingTexture() });
      var bMat2 = new THREE.MeshLambertMaterial({ map: makeBuildingTexture("#5a6b7d") });
      for (i = 0; i < n(8); i++) {
        var h = 3 + Math.random() * 6;
        m = new THREE.Mesh(GEO.box, Math.random() < 0.5 ? bMat1 : bMat2);
        m.scale.set(2.2 + Math.random() * 1.6, h, 2.2 + Math.random() * 1.6);
        m.position.y = h / 2;
        place(m, 7, 20);
      }
      for (var lz = -8; lz > -80; lz -= 12) {
        [-3.6, 3.6].forEach(function (lx) {
          var pole = new THREE.Mesh(GEO.box, MAT.greyDark);
          pole.scale.set(0.12, 3.4, 0.12);
          pole.position.set(lx, 1.7, lz);
          pole.userData.keepX = true;
          scene.add(pole);
          scenery.push(pole);
          var lamp = new THREE.Mesh(GEO.sphereSmall, MAT.gold);
          lamp.scale.set(1.1, 1.1, 1.1);
          lamp.position.set(lx * 0.92, 3.45, lz);
          lamp.userData.keepX = true;
          scene.add(lamp);
          scenery.push(lamp);
        });
      }
    }
    /* From level 3, gold sparkles float in the sky of every world —
       each next level looks richer than the last. */
    if (levelState(current.id).current >= 3) {
      for (i = 0; i < 10; i++) {
        m = new THREE.Mesh(GEO.sphereSmall, MAT.gold);
        m.scale.set(0.5, 0.5, 0.5);
        m.position.set((Math.random() - 0.5) * 50, 5 + Math.random() * 8, -25 - Math.random() * 40);
        scene.add(m);
        scenery.push(m);
      }
    }
    /* A big sun / moon disc far ahead, so every world has a sky anchor. */
    var discMat = new THREE.MeshBasicMaterial({ color: (L.sky[0] === "#0b1f33" || L.sky[0] === "#1c0f08" || L.sky[0] === "#0e2a22" || L.sky[0] === "#0b2018") ? 0xf5ead0 : 0xe8c766 });
    sunDisc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), discMat);
    sunDisc.position.set(-13, 11, -62);
    scene.add(sunDisc);
  }

  function applyLevel() {
    var L = levelDef();
    /* Sky gradient (top colour to horizon colour) + textured ground.
       Fog fades the far ground into the horizon colour, not the sky top. */
    if (skyTex) skyTex.dispose();
    skyTex = makeSkyTexture(L.sky[0], L.sky[1]);
    scene.background = skyTex;
    scene.fog = new THREE.Fog(L.sky[1], 20, 68);
    if (groundTex) groundTex.dispose();
    groundTex = makeGroundTexture(L.ground, L.dark, L.far === "city" ? "#f5c542" : null);
    groundMat.map = groundTex;
    groundMat.color.set("#ffffff");
    groundMat.needsUpdate = true;
    railMat.color.set(L.dark);
    buildScenery();
  }

  function init3D() {
    /* The whole init is inside the try: the old code only guarded the
       renderer constructor, so a failure one line later (a null WebGL
       context, a bad size, scenery building) killed the page with no
       fallback and a blank stage. Any failure here falls back to 2D. */
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
      if (!renderer || typeof renderer.getContext !== "function" || !renderer.getContext()) {
        throw new Error("no WebGL context");
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(stage.clientWidth || 360, 260, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "260px";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "manipulation";
    stage.appendChild(renderer.domElement);
    if (canvas2d) canvas2d.style.display = "none";

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(68, (stage.clientWidth || 360) / 260, 0.1, 120);
    camera.position.set(0, 2.5, 6.4);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.05));
    scene.add(new THREE.AmbientLight(0xffffff, 0.15));
    var dir = new THREE.DirectionalLight(0xffffff, 0.7);
    dir.position.set(4, 9, 5);
    scene.add(dir);

    groundMat = lam(levelDef().ground);
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(10, 110), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -40);
    scene.add(ground);

    railMat = lam(levelDef().dark);
    [-4.4, 4.4].forEach(function (x) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 110), railMat);
      rail.position.set(x, 0.25, -40);
      scene.add(rail);
    });

    /* Moving lane dashes + ground strips — these carry the feeling of speed. */
    dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    stripMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.07 });
    var i;
    for (i = 0; i < 8; i++) {
      [-0.85, 0.85].forEach(function (x) {
        var d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 1.4), dashMat);
        d.position.set(x, 0.02, -6 - i * 6);
        scene.add(d);
        dashes.push(d);
      });
    }
    for (i = 0; i < 10; i++) {
      var s = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.02, 1.1), stripMat);
      s.position.set(0, 0.015, -4 - i * 9);
      scene.add(s);
      strips.push(s);
    }

    runner = makeRunner();
    scene.add(runner);

    applyLevel();
    return true;
    } catch (e) {
      loadFallback2D();
      return false;
    }
  }

  /* ---------------- animation loop ---------------- */
  function updateRunner(now, dt) {
    var y = 0, sy = 1;
    if (moveAnim) {
      var p = (now - moveAnim.t0) / 550;
      if (p >= 1) { moveAnim = null; }
      else if (moveAnim.type === "jump" || moveAnim.type === "climb") {
        y = moveAnim.height * 4 * p * (1 - p);
      } else if (moveAnim.type === "slide") {
        sy = p < 0.7 ? 0.55 : 0.55 + (p - 0.7) / 0.3 * 0.45;
      }
    }
    var bob = Math.abs(Math.sin(runPhase)) * 0.06;
    runner.position.y = y + bob;
    runner.scale.y = sy;
    runner.rotation.x = (moveAnim && (moveAnim.type === "jump" || moveAnim.type === "climb")) ? -0.15 : 0;
    var targetX = LANES[lane];
    laneX += (targetX - laneX) * Math.min(1, dt * 0.012);
    runner.position.x = laneX;
    /* Lean into a lane change, so switching lanes feels like running. */
    var lean = (LANES[lane] - laneX) * 0.10;
    if (now < stumbleUntil) {
      runner.rotation.z = lean + Math.sin(now / 30) * 0.16;
    } else {
      runner.rotation.z = lean;
    }
    var swing = Math.sin(runPhase) * 0.65;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armL.rotation.x = -swing * 0.8;
    armR.rotation.x = swing * 0.8;
    /* Camera follows the runner a little and bobs gently with the run. */
    camera.position.set(laneX * 0.35, 2.5 + Math.sin(runPhase * 2) * 0.05, 6.4);
    camera.lookAt(laneX * 0.5, 1.05, -8);
  }

  function updateHint() {
    var hint = "Tap to run";
    var best = null, bestZ = 1e9;
    obstacles.forEach(function (o) {
      if (!o.userData.cleared && o.position.z > -30 && o.position.z < -1 && o.position.z < bestZ) {
        bestZ = o.position.z; best = o;
      }
    });
    if (best) {
      var mv = KINDS[best.userData.kind].move;
      hint = mv === "jump" ? "Next: JUMP" : mv === "climb" ? "Next: CLIMB" : mv === "slide" ? "Next: SLIDE" : "Next: DODGE — move left or right";
    }
    if (hint !== lastHint) {
      lastHint = hint;
      var el = document.getElementById("quest-next");
      if (el) el.textContent = hint;
    }
  }

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    /* The whole frame is guarded: if the first render throws (shader
       compile fails on some old phone GPUs), the callback would die
       silently every frame and leave a frozen black stage. Fall back
       to the 2D game instead — a working game beats a frozen one. */
    try {
    var dt = lastT ? Math.min(50, now - lastT) : 16;
    lastT = now;
    if (!started) {
      /* The runner waits for the first tap — the game never starts by
         itself. He only breathes gently until then. */
      runPhase += dt * 0.002;
      updateRunner(now, dt);
      renderer.render(scene, camera);
      return;
    }
    var speed = levelSpeed();
    if (now < stumbleUntil) speed *= 0.55; /* a stumble only slows him briefly */
    var step = speed * dt / 1000;
    distance += step;
    runPhase += dt * 0.011;

    spawnAcc += step;
    if (spawnAcc > nextGap) {
      spawnAcc = 0;
      nextGap = 15 + Math.random() * 5;
      spawnObstacle();
    }

    var i, o;
    for (i = obstacles.length - 1; i >= 0; i--) {
      o = obstacles[i];
      o.position.z += step;
      if (!o.userData.passed && o.position.z > 2.2) {
        o.userData.passed = true;
        if (!o.userData.cleared) {
          /* A dodge obstacle in another lane is cleared by moving out
             of the way — no tap needed, no stumble. Only an obstacle
             still in the runner's own lane can make him stumble. */
          var kindMove = KINDS[o.userData.kind] ? KINDS[o.userData.kind].move : "";
          if (kindMove === "dodge" && o.userData.lane !== lane) {
            o.userData.cleared = true;
            cleared++;
          } else {
            stumbleUntil = now + 320;
            var st = document.getElementById("quest-status");
            if (st) st.textContent = lang() === "ur"
              ? "لڑکھڑا گئے — کوئی بات نہیں، ہر دبانا شمار ہوتا ہے!"
              : "Stumbled — no problem, every tap still counts!";
          }
        }
      }
      if (o.position.z > 9) {
        scene.remove(o);
        obstacles.splice(i, 1);
      }
    }
    dashes.forEach(function (d) {
      d.position.z += step;
      if (d.position.z > 8) d.position.z -= 48;
    });
    strips.forEach(function (s) {
      s.position.z += step;
      if (s.position.z > 8) s.position.z -= 90;
    });
    scenery.forEach(function (m) {
      m.position.z += step;
      if (m.position.z > 10) {
        m.position.z -= 85;
        /* Street lights keep their roadside x; everything else
           re-scatters to a new random side. */
        if (!m.userData.keepX) m.position.x = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 16);
      }
    });
    for (i = sparkles.length - 1; i >= 0; i--) {
      var sp = sparkles[i];
      var age = now - sp.t0;
      if (age > sp.life) {
        scene.remove(sp.mesh);
        sparkles.splice(i, 1);
      } else {
        sp.mesh.position.x += sp.vx * dt / 1000;
        sp.mesh.position.y += sp.vy * dt / 1000;
        sp.mesh.position.z += sp.vz * dt / 1000;
        sp.vy -= 6 * dt / 1000;
        sp.mesh.rotation.x += dt / 100;
        sp.mesh.rotation.y += dt / 120;
      }
    }

    updateRunner(now, dt);
    updateHint();
    renderer.render(scene, camera);
    } catch (e) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      fallbackWithReload();
    }
  }

  function sparkleAt(x, y, z, n, life) {
    for (var i = 0; i < n; i++) {
      var m = new THREE.Mesh(GEO.tetra, MAT.gold);
      m.position.set(x + (Math.random() - 0.5) * 0.8, y + Math.random() * 0.6, z + (Math.random() - 0.5) * 0.5);
      scene.add(m);
      sparkles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 2.5, vz: (Math.random() - 0.5) * 2,
        t0: performance.now(), life: life || 600
      });
    }
  }

  function celebrate3D() {
    sparkleAt(runner.position.x, 1.2, 0, 26, 1400);
    moveAnim = { type: "jump", t0: performance.now(), height: 2.2 };
  }

  /* ---------------- celebration (DOM) ---------------- */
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

  /* ---------------- start gate + lanes ---------------- */
  function showStartNote() {
    var el = document.getElementById("quest-start");
    if (el) el.classList.remove("hidden");
  }
  function hideStartNote() {
    var el = document.getElementById("quest-start");
    if (el) el.classList.add("hidden");
  }
  /* Move one lane left (-1) or right (+1). Never leaves lanes 0–2. */
  function switchLane(dir) {
    lane = Math.max(0, Math.min(2, lane + dir));
  }

  /* ---------------- level UI ---------------- */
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
    won = false;
    distance = 0;
    spawnAcc = 0;
    nextGap = 16;
    spawnIdx = 0;
    lane = 1;
    laneX = 0;
    moveAnim = null;
    stumbleUntil = 0;
    lastHint = "";
    if (scene) {
      obstacles.forEach(function (o) { scene.remove(o); });
      obstacles = [];
      sparkles.forEach(function (sp) { scene.remove(sp.mesh); });
      sparkles = [];
      if (runner) { runner.position.set(0, 0, 0); runner.rotation.z = 0; runner.scale.y = 1; }
    }
    var ms = document.getElementById("quest-milestone");
    if (ms) ms.classList.remove("show");
    var win = document.getElementById("quest-win");
    if (win) win.classList.add("hidden");
    var st = document.getElementById("quest-status");
    if (st) st.textContent = "";
    var nx = document.getElementById("quest-next");
    if (nx) nx.textContent = "";
    /* A fresh level waits for the first tap again. */
    started = false;
    showStartNote();
  }

  function setLevel(n) {
    var st = levelState(current.id);
    if (n < 1 || n > 5 || n > st.unlocked) return;
    st.current = n;
    saveLevels(levels);
    resetWorld();
    if (scene) applyLevel();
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
    var label = document.getElementById("quest-3d-label");
    if (label) label.textContent = worldLabel();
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
    if (scene) applyLevel();
    updateUI();
  }

  /* Every tap = one dhikr + one parkour move, matched to the next obstacle.
     The first tap also starts the game — before it, the runner waits.
     A control button may ask for one exact move (forceMove: "jump" or
     "slide"): it still counts one dhikr, and clears the obstacle only
     if it really needs that move. */
  function tap(forceMove) {
    if (!started) { started = true; hideStartNote(); }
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
      won = true;
      celebrate3D();
      showWin();
      scheduleNextLevel();
    }
    if (count === 33 || count === 99 || count === TARGET) showMilestone(count);
    if (count > TARGET) { count = 1; lastMilestone = 0; won = false; }

    var now = performance.now();
    var target = null, bestZ = 1e9;
    obstacles.forEach(function (o) {
      if (!o.userData.cleared && o.position.z > -16 && o.position.z < -1 && o.position.z < bestZ) {
        bestZ = o.position.z; target = o;
      }
    });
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
      if (target && KINDS[target.userData.kind] && (
            KINDS[target.userData.kind].move === forceMove ||
            (forceMove === "jump" && KINDS[target.userData.kind].move === "climb"))) {
        kindName = target.userData.kind;
        kind = KINDS[kindName];
        target.userData.cleared = true;
        cleared++;
        sparkleAt(target.position.x, 1.1, target.position.z, 6, 600);
      } else {
        kind = FORCE[forceMove] || FORCE.jump;
      }
    } else if (target) {
      kindName = target.userData.kind;
      kind = KINDS[kindName];
      target.userData.cleared = true;
      cleared++;
      sparkleAt(target.position.x, 1.1, target.position.z, 6, 600);
    } else {
      kindName = levelDef().kinds[(count - 1) % 2];
      kind = KINDS[kindName];
    }
    if (kind.move === "dodge" && target) {
      /* Move to a lane with no uncleared dodge obstacle near the runner. */
      var blocked = [false, false, false];
      obstacles.forEach(function (o) {
        if (!o.userData.cleared && KINDS[o.userData.kind] && KINDS[o.userData.kind].move === "dodge" && o.position.z > -24 && o.position.z < -2) {
          blocked[o.userData.lane] = true;
        }
      });
      var free = [0, 1, 2].filter(function (l) { return !blocked[l]; });
      if (free.length) lane = free.indexOf(1) >= 0 ? 1 : free[0];
    }
    moveAnim = {
      type: kind.move,
      t0: now,
      height: kind.move === "climb" ? 1.9 : 1.5
    };
    var st2 = document.getElementById("quest-status");
    if (st2) {
      st2.textContent = (lang() === "ur" ? kind.moveUr : kind.moveEn) +
        "  (" + cleared + " " + (lang() === "ur" ? "رکاوٹیں عبور" : "obstacles cleared") + ")";
    }
    updateUI();
  }

  window.renderDynamic = updateUI;

  /* ---------------- boot (script sits at the end of the body: DOM is ready) ---------------- */
  try {
  if (!init3D()) return;

  var labelDiv = document.createElement("div");
  labelDiv.id = "quest-3d-label";
  stage.appendChild(labelDiv);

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
     JUMP, DOWN. Every press counts one dhikr exactly like a tap, and does
     the named move. */
  (function wireControlButtons() {
    function on(id, fn) { var b = document.getElementById(id); if (b) b.addEventListener("click", fn); }
    on("ctl-left", function () { switchLane(-1); tap(); });
    on("ctl-right", function () { switchLane(1); tap(); });
    on("ctl-jump", function () { tap("jump"); });
    on("ctl-down", function () { tap("slide"); });
  })();
  /* Tap anywhere on the game = one dhikr. Tap the left or right third
     also moves a lane first; a swipe left/right moves a lane without
     counting a dhikr. */
  (function wireStageGestures() {
    var ptrStart = null;
    renderer.domElement.addEventListener("pointerdown", function (e) {
      ptrStart = { x: e.clientX, y: e.clientY };
    });
    renderer.domElement.addEventListener("pointerup", function (e) {
      if (!ptrStart) return;
      var dx = e.clientX - ptrStart.x;
      var rect = renderer.domElement.getBoundingClientRect();
      var w = rect.width || 360;
      var x = e.clientX - rect.left;
      if (Math.abs(dx) > 30) {
        switchLane(dx > 0 ? 1 : -1);
      } else {
        if (x < w / 3) switchLane(-1);
        else if (x > w * 2 / 3) switchLane(1);
        tap();
      }
      ptrStart = null;
    });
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
  window.addEventListener("resize", function () {
    var w = stage.clientWidth || 360;
    camera.aspect = w / 260;
    camera.updateProjectionMatrix();
    renderer.setSize(w, 260, false);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      lastT = 0;
    } else if (!rafId) {
      lastT = 0;
      rafId = requestAnimationFrame(loop);
    }
  });
  updateUI();
  hideQuestLoading();
  rafId = requestAnimationFrame(loop);
  } catch (e) {
    /* Anything that fails while wiring up the 3D game (a missing
       element, a bad level) falls back to the 2D game. Reload, not
       an in-page switch: 3D may already have attached its listeners,
       and a reload is the only clean switch. */
    fallbackWithReload();
  }
})();
