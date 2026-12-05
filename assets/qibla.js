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
  var compassOn = false;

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

  function renderAll() {
    var city = getCity();
    document.getElementById("city-select").value = city.id;
    var dist = distanceKm(city.lat, city.lon);
    var near = dist < 25;
    bearing = near ? 0 : qiblaBearing(city.lat, city.lon);
    var big = document.getElementById("bearing-big");
    var sub = document.getElementById("bearing-sub");
    var distEl = document.getElementById("distance-line");
    if (near) {
      big.textContent = "—";
      sub.textContent = t("You are in Makkah — the Kaaba is very close to you.",
        "آپ مکہ میں ہیں — کعبہ آپ کے بہت قریب ہے۔");
      distEl.textContent = t("Distance to Makkah: about " + Math.round(dist) + " km.",
        "مکہ سے فاصلہ: تقریباً " + Math.round(dist) + " کلومیٹر۔");
    } else {
      big.textContent = Math.round(bearing) + "°";
      sub.textContent = t("Face " + Math.round(bearing) + "° from North — that is the Qibla from " + city.en + ".",
        city.ur + " سے قبلہ شمال سے " + Math.round(bearing) + " ڈگری ہے — اسی طرف منہ کریں۔");
      distEl.textContent = t("Distance to Makkah: about " + Math.round(dist).toLocaleString("en-US") + " km.",
        "مکہ سے فاصلہ: تقریباً " + Math.round(dist).toLocaleString("en-US") + " کلومیٹر۔");
    }
    updateArrow();
  }

  function updateArrow() {
    var arrow = document.getElementById("compass-arrow");
    if (!arrow) return;
    if (heading === null) {
      arrow.style.transform = "rotate(" + bearing + "deg)";
    } else {
      var rel = (bearing - heading + 360) % 360;
      arrow.style.transform = "rotate(" + rel + "deg)";
    }
  }

  function onOrientation(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
    else if (typeof e.alpha === "number") h = (360 - e.alpha) % 360;
    if (h === null || isNaN(h)) return;
    heading = h;
    updateArrow();
    var st = document.getElementById("compass-status");
    if (st) st.textContent = t("Compass on — turn your phone until the gold arrow points up.",
      "کمپاس آن ہے — فون گھمائیں یہاں تک کہ سنہری تیر اوپر کی طرف ہو۔");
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
    document.getElementById("enable-compass-btn").addEventListener("click", function () {
      var st = document.getElementById("compass-status");
      function startListening() {
        compassOn = true;
        window.addEventListener("deviceorientationabsolute", onOrientation, true);
        window.addEventListener("deviceorientation", onOrientation, true);
        if (st) st.textContent = t("Waiting for your device direction… turn your phone slowly.",
          "آپ کے فون کی سمت کا انتظار ہے… فون آہستہ گھمائیں۔");
        setTimeout(function () {
          if (heading === null && st) {
            st.textContent = t("Your device did not share its direction — use the bearing number above with a compass app.",
              "آپ کے فون نے سمت نہیں بتائی — اوپر دیا گیا ڈگری نمبر کمپاس ایپ کے ساتھ استعمال کریں۔");
          }
        }, 4000);
      }
      try {
        if (typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function") {
          DeviceOrientationEvent.requestPermission().then(function (res) {
            if (res === "granted") startListening();
            else if (st) st.textContent = t("Compass permission was not given — use the bearing number above with a compass app.",
              "کمپاس کی اجازت نہیں ملی — اوپر دیا گیا ڈگری نمبر کمپاس ایپ کے ساتھ استعمال کریں۔");
          }).catch(function () {
            if (st) st.textContent = t("Compass is not available on this device — use the bearing number above with a compass app.",
              "اس فون پر کمپاس دستیاب نہیں — اوپر دیا گیا ڈگری نمبر کمپاس ایپ کے ساتھ استعمال کریں۔");
          });
        } else {
          startListening();
        }
      } catch (e) {
        if (st) st.textContent = t("Compass is not available on this device — use the bearing number above with a compass app.",
          "اس فون پر کمپاس دستیاب نہیں — اوپر دیا گیا ڈگری نمبر کمپاس ایپ کے ساتھ استعمال کریں۔");
      }
    });
    renderAll();
  });
})();
