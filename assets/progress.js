/* Sawab Daily — shared progress: streak, points, daily missions, city.
   Everything saves in the visitor's own browser only (localStorage).
   No data ever leaves the device. Points and streaks are app progress
   only — they do not measure real sawab. */
(function () {
  "use strict";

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

  /* Streak: { lastDate, streak }. Same key and logic as the dhikr page,
     so a day counts once whether it was a mission or a dhikr session. */
  function getStreak() {
    return load("sd-streak", { lastDate: null, streak: 0 }).streak || 0;
  }
  function markDayDone() {
    var data = load("sd-streak", { lastDate: null, streak: 0 });
    var today = todayKey();
    if (data.lastDate === today) return getStreak();
    var y = new Date(); y.setDate(y.getDate() - 1);
    data.streak = (data.lastDate === todayKey(y)) ? data.streak + 1 : 1;
    data.lastDate = today;
    save("sd-streak", data);
    return data.streak;
  }

  /* Points: { date, points } — resets every day. */
  function getPointsToday() {
    var p = load("sd-points", { date: todayKey(), points: 0 });
    return p.date === todayKey() ? (p.points || 0) : 0;
  }
  function addPoints(n) {
    var p = load("sd-points", { date: todayKey(), points: 0 });
    if (p.date !== todayKey()) p = { date: todayKey(), points: 0 };
    p.points = (p.points || 0) + n;
    save("sd-points", p);
    return p.points;
  }

  /* Daily missions: { date, done: [mission ids] }. */
  function getMissionsDone() {
    var m = load("sd-missions", { date: todayKey(), done: [] });
    return m.date === todayKey() ? (m.done || []) : [];
  }
  function toggleMission(id) {
    var m = load("sd-missions", { date: todayKey(), done: [] });
    if (m.date !== todayKey()) m = { date: todayKey(), done: [] };
    var i = m.done.indexOf(id);
    var doneNow;
    if (i >= 0) { m.done.splice(i, 1); doneNow = false; }
    else { m.done.push(id); doneNow = true; }
    save("sd-missions", m);
    return doneNow;
  }

  /* Prayers done today: { date, done: [prayer ids] }. */
  function getPrayersDone() {
    var p = load("sd-prayers", { date: todayKey(), done: [] });
    return p.date === todayKey() ? (p.done || []) : [];
  }
  function togglePrayer(id) {
    var p = load("sd-prayers", { date: todayKey(), done: [] });
    if (p.date !== todayKey()) p = { date: todayKey(), done: [] };
    var i = p.done.indexOf(id);
    var doneNow;
    if (i >= 0) { p.done.splice(i, 1); doneNow = false; }
    else { p.done.push(id); doneNow = true; }
    save("sd-prayers", p);
    return doneNow;
  }

  /* Chosen city id. */
  function getCity() {
    try {
      var c = localStorage.getItem("sd-city");
      if (c) return c;
    } catch (e) {}
    return "lahore";
  }
  function setCity(id) {
    try { localStorage.setItem("sd-city", id); } catch (e) {}
  }

  /* Visitor-set prayer times (override), or null to use calculated times. */
  function getPrayerOverride() {
    return load("sd-prayer-override", null);
  }
  function setPrayerOverride(times) { save("sd-prayer-override", times); }
  function clearPrayerOverride() {
    try { localStorage.removeItem("sd-prayer-override"); } catch (e) {}
  }

  window.SDProgress = {
    todayKey: todayKey,
    getStreak: getStreak,
    markDayDone: markDayDone,
    getPointsToday: getPointsToday,
    addPoints: addPoints,
    getMissionsDone: getMissionsDone,
    toggleMission: toggleMission,
    getPrayersDone: getPrayersDone,
    togglePrayer: togglePrayer,
    getCity: getCity,
    setCity: setCity,
    getPrayerOverride: getPrayerOverride,
    setPrayerOverride: setPrayerOverride,
    clearPrayerOverride: clearPrayerOverride
  };
})();
