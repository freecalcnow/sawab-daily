/* Sawab Daily — Qibla Compass.
   The bearing is computed offline from the city's coordinates with the
   standard great-circle formula. The live compass arrow uses the device
   orientation sensor only when the visitor taps "Enable compass" — never
   on load. If the device shares no direction, the bearing number and a
   plain instruction are shown instead. Nothing is ever guessed. */
(function () {
  "use strict";

  var KAABA_LAT = 21.4225, KAABA_LON = 39.8262;
  var bearing = 0;
  var heading = null;
  var headingSource = null; /* "true" (compass heading) or "fallback" (plain deviceorientation alpha) */
  var compassOn = false;
  var eventsSeen = 0; /* any orientation event at all, even a useless one */
  var listenersAdded = false;

  function lang() { return window.SawabDaily ? window.SawabDaily.lang() : "en"; }
  function t(en, ur) { return lang() === "ur" ? ur : en; }

  function toRad(d) { return d * Math.PI / 180; }
  function toDeg(r) { return r * 180 / Math.PI; }

  function qiblaBearing(lat, lon) {
    var phi = toRad(lat), lam = toRad(lon);
    var dLon = toRad(KAABA_LON) - lam;
    var y = Math.sin(dLon);
    var x = Math.cos(phi) * Math.tan(toRad(KAABA_LAT)) - Math.sin(phi) * Math.cos(dLon);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }
  function distanceKm(lat, lon) {
    var R = 6371;
    var dLat = toRad(KAABA_LAT - lat), dLon = toRad(KAABA_LON - lon);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) * Math.cos(toRad(KAABA_LAT)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function getCity() {
    var id = window.SDProgress.getCity();
    for (var i = 0; i < PRAYER_CITIES.length; i++) {
      if (PRAYER_CITIES[i].id === id) return PRAYER_CITIES[i];
    }
    return PRAYER_CITIES[0];
  }

  function noSensorText() {
    /* The honest answer when the browser shares no direction: the
       bearing number itself, so the visitor is never left with a
       dead needle and no number. */
    var b = Math.round(bearing);
    return t("Live compass does not work in this browser — face " + b + "° from North. Use any compass app.",
      "اس براؤزر میں لائیو کمپاس نہیں چلتا — شمال سے " + b + " ڈگری کی طرف منہ کریں۔ کوئی بھی کمپاس ایپ استعمال کریں۔");
  }

  function renderAll() {
    var city = getCity();
    document.getElementById("city-select").value = city.id;
    var dist = distanceKm(city.lat, city.lon);
    var near = dist < 25;
    bearing = near ? 0 : qiblaBearing(city.lat, city.lon);
    var big = document.getElementById("bearing-big");
    var sub = document.getElementById("bearing-sub");
    var distEl = document.getElementById("distance-line");
    var live = document.getElementById("compass-live");
    if (near) {
      /* In Makkah there is no direction to show: never render a bare
         dash, and never show a dead needle pointing North. The dial,
         the "North is up" note and the enable button all hide — the
         message IS the answer. */
      big.textContent = t("Kaaba", "کعبہ");
      sub.textContent = t("You are in Makkah — the Kaaba is right here, no direction needed.",
        "آپ مکہ میں ہیں — کعبہ یہیں ہے، سمت کی ضرورت نہیں۔");
      distEl.textContent = t("Distance to Makkah: about " + Math.round(dist) + " km.",
        "مکہ سے فاصلہ: تقریباً " + Math.round(dist) + " کلومیٹر۔");
      if (live) live.style.display = "none";
    } else {
      big.textContent = Math.round(bearing) + "°";
      sub.textContent = t("Face " + Math.round(bearing) + "° from North — that is the Qibla from " + city.en + ".",
        city.ur + " سے قبلہ شمال سے " + Math.round(bearing) + " ڈگری ہے — اسی طرف منہ کریں۔");
      distEl.textContent = t("Distance to Makkah: about " + Math.round(dist).toLocaleString("en-US") + " km.",
        "مکہ سے فاصلہ: تقریباً " + Math.round(dist).toLocaleString("en-US") + " کلومیٹر۔");
      if (live) live.style.display = "";
    }
    updateArrow();
    updateHeadingLine();
  }

  function updateHeadingLine() {
    var el = document.getElementById("compass-heading");
    if (!el) return;
    if (heading === null) {
      el.textContent = compassOn
        ? t("Your heading: waiting for your phone…", "آپ کی سمت: آپ کے فون کا انتظار…")
        : t("Your heading: —", "آپ کی سمت: —");
    } else {
      el.textContent = t("Your heading: " + Math.round(heading) + "°", "آپ کی سمت: " + Math.round(heading) + " ڈگری");
    }
  }

  function updateArrow() {
    var needle = document.getElementById("compass-needle");
    if (!needle) return;
    if (heading === null) {
      /* North-up dial: the gold needle points at the bearing from North. */
      needle.style.transform = "rotate(" + bearing + "deg)";
    } else {
      var rel = (bearing - heading + 360) % 360;
      needle.style.transform = "rotate(" + rel + "deg)";
    }
  }

  function onOrientation(e) {
    /* Heading sources, in order of trust:
       1. iOS webkitCompassHeading (a real compass heading, in degrees).
       2. deviceorientationabsolute events (Android, absolute = true).
       3. deviceorientation events with e.absolute === true.
       4. FALLBACK: plain deviceorientation alpha. On Android this is
       normally the real compass heading too — but many phones and
       in-app browsers never set e.absolute, so insisting on it left
       the needle dead on the owner's phone. The alpha is still the
       device's own sensor reading, never invented; the status line
       says plainly when the fallback is in use, so the bearing number
       above stays the trusted answer if the arrow looks wrong. */
    var h = null;
    var src = null;
    if (typeof e.webkitCompassHeading === "number") {
      h = e.webkitCompassHeading; src = "true";
    } else if (e.type === "deviceorientationabsolute") {
      if (typeof e.alpha === "number") { h = (360 - e.alpha) % 360; src = "true"; }
    } else if (e.absolute === true) {
      if (typeof e.alpha === "number") { h = (360 - e.alpha) % 360; src = "true"; }
    } else if (typeof e.alpha === "number") {
      h = (360 - e.alpha) % 360; src = "fallback";
    }
    if (h === null || isNaN(h)) { eventsSeen++; return; }
    eventsSeen++;
    heading = h;
    headingSource = src;
    updateArrow();
    updateHeadingLine();
    var st = document.getElementById("compass-status");
    if (st) st.textContent = src === "fallback"
      ? t("Compass on — turn your phone until the gold arrow points up. (Approximate heading: if the arrow looks wrong, use the bearing number above.)",
          "کمپاس آن ہے — فون گھمائیں یہاں تک کہ سنہری تیر اوپر کی طرف ہو۔ (تقریبی سمت: اگر تیر غلط لگے تو اوپر دیا گیا ڈگری نمبر استعمال کریں۔)")
      : t("Compass on — turn your phone until the gold arrow points up.",
          "کمپاس آن ہے — فون گھمائیں یہاں تک کہ سنہری تیر اوپر کی طرف ہو۔");
  }

  window.renderDynamic = renderAll;

  document.addEventListener("DOMContentLoaded", function () {
    /* Dial ticks: 12 small marks around the ring (the North one is gold). */
    var ticks = document.getElementById("compass-ticks");
    if (ticks) {
      for (var i = 0; i < 12; i++) {
        var tk = document.createElement("span");
        tk.className = "tick" + (i === 0 ? " major" : "");
        tk.style.transform = "rotate(" + (i * 30) + "deg) translateY(-106px)";
        ticks.appendChild(tk);
      }
    }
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
    document.getElementById("enable-compass-btn").addEventListener("click", function () {
      var st = document.getElementById("compass-status");
      /* Some browsers (many in-app browsers) never deliver the sensor at
         all — say so plainly instead of leaving a dead needle. */
      if (typeof DeviceOrientationEvent === "undefined") {
        if (st) st.textContent = noSensorText();
        return;
      }
      function startListening() {
        compassOn = true;
        updateHeadingLine(); /* heading line now reads "waiting…" instead of "—" */
        if (!listenersAdded) {
          listenersAdded = true;
          window.addEventListener("deviceorientationabsolute", onOrientation, true);
          window.addEventListener("deviceorientation", onOrientation, true);
          window.addEventListener("compassneedscalibration", function () {
            var st2 = document.getElementById("compass-status");
            if (st2) st2.textContent = t("The compass needs calibration — move your phone in a small figure-8.",
              "کمپاس کو کیلیبریشن چاہیے — فون کو چھوٹے 8 کی شکل میں گھمائیں۔");
          }, true);
        }
        if (st) st.textContent = t("Waiting for your device direction… turn your phone slowly. If the needle stays still, move the phone in a small figure-8.",
          "آپ کے فون کی سمت کا انتظار ہے… فون آہستہ گھمائیں۔ اگر سوئی نہ ہلے تو فون کو چھوٹے 8 کی شکل میں گھمائیں۔");
        setTimeout(function () {
          if (heading === null && st) {
            /* Say exactly what happened: no events at all, or events
               that were not a true compass heading. Either way, the
               big bearing number above stays the honest answer. */
            st.textContent = eventsSeen > 0
              ? t("Your browser shared movement, but not a true compass heading — face " + Math.round(bearing) + "° from North. Use any compass app.",
                "آپ کے براؤزر نے حرکت بتائی لیکن درست سمت نہیں — شمال سے " + Math.round(bearing) + " ڈگری کی طرف منہ کریں۔ کوئی بھی کمپاس ایپ استعمال کریں۔")
              : noSensorText();
          }
        }, 3000);
      }
      try {
        if (typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function") {
          DeviceOrientationEvent.requestPermission().then(function (res) {
            if (res === "granted") startListening();
            else if (st) st.textContent = noSensorText();
          }).catch(function () {
            if (st) st.textContent = noSensorText();
          });
        } else {
          startListening();
        }
      } catch (e) {
        if (st) st.textContent = noSensorText();
      }
    });
    renderAll();
  });
})();
