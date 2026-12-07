/* =====================================================================
   Concrete calculator: vanilla, no dependencies, no network calls.
   All math runs locally so the page works offline and stays fast.
   ===================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("calc");
  if (!form) return;

  /* ---------- constants ----------
     80 lb bag of concrete mix  ≈ 0.60 ft³
     60 lb bag of concrete mix  ≈ 0.45 ft³
     premixed concrete density  ≈ 2130 kg/m³
        25 kg bag ≈ 0.01174 m³
        50 kg bag ≈ 0.02347 m³
  ------------------------------------------------------------ */
  var FT3_PER_CUYD = 27;
  var FT3_TO_M3 = 0.0283168;
  var BAG80_FT3 = 0.6;
  var BAG60_FT3 = 0.45;
  var BAG25_M3 = 0.01174;
  var BAG50_M3 = 0.02347;

  var el = {
    shape: form.querySelectorAll('input[name="shape"]'),
    units: form.querySelectorAll('input[name="units"]'),
    groups: {
      slab: document.getElementById("grp-slab"),
      footing: document.getElementById("grp-footing"),
      column: document.getElementById("grp-column")
    },
    slabLen: document.getElementById("slab-len"),
    slabWid: document.getElementById("slab-wid"),
    slabThk: document.getElementById("slab-thk"),
    footLen: document.getElementById("foot-len"),
    footWid: document.getElementById("foot-wid"),
    footDep: document.getElementById("foot-dep"),
    colDia: document.getElementById("col-dia"),
    colHgt: document.getElementById("col-hgt"),
    waste: document.getElementById("waste"),
    price: document.getElementById("price"),
    currency: document.getElementById("currency"),
    outMain: document.getElementById("out-main"),
    outMainUnit: document.getElementById("out-main-unit"),
    outCuft: document.getElementById("out-cuft"),
    outM3: document.getElementById("out-m3"),
    lblBag1: document.getElementById("lbl-bag1"),
    lblBag2: document.getElementById("lbl-bag2"),
    outBag1: document.getElementById("out-bag1"),
    outBag2: document.getElementById("out-bag2"),
    outCost: document.getElementById("out-cost"),
    note: document.getElementById("result-note"),
    unitsI: document.querySelectorAll("[data-i]"),
    unitsM: document.querySelectorAll("[data-m]")
  };

  function num(input, fallback) {
    var v = parseFloat(String(input.value).replace(",", "."));
    if (!isFinite(v) || v < 0) return fallback;
    return v;
  }

  function selected(name) {
    var nodes = name === "shape" ? el.shape : el.units;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].checked) return nodes[i].value;
    }
    return null;
  }

  function fmt(value, decimals) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function money(value) {
    var code = el.currency ? el.currency.value : "USD";
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: code,
        maximumFractionDigits: 0
      }).format(value);
    } catch (e) {
      return fmt(value, 0);
    }
  }

  function applyUnits() {
    var metric = selected("units") === "metric";
    /* unit suffixes */
    for (var i = 0; i < el.unitsI.length; i++) {
      el.unitsI[i].textContent = el.unitsI[i].getAttribute(metric ? "data-m" : "data-i");
    }
    /* bag labels */
    el.lblBag1.textContent = metric ? "25 kg bags" : "80 lb bags";
    el.lblBag2.textContent = metric ? "50 kg bags" : "60 lb bags";
    /* price suffix */
    var priceLabel = document.getElementById("price-label");
    if (priceLabel) {
      priceLabel.textContent = metric ? "Price per m³" : "Price per cu yd";
    }
    /* defaults follow the unit system so the tool is never empty-looking */
    if (metric) {
      el.slabLen.value = "3";
      el.slabWid.value = "3";
      el.slabThk.value = "10";
      el.footLen.value = "10";
      el.footWid.value = "0.6";
      el.footDep.value = "0.3";
      el.colDia.value = "30";
      el.colHgt.value = "3";
    } else {
      el.slabLen.value = "10";
      el.slabWid.value = "10";
      el.slabThk.value = "4";
      el.footLen.value = "20";
      el.footWid.value = "16";
      el.footDep.value = "8";
      el.colDia.value = "12";
      el.colHgt.value = "8";
    }
  }

  function applyShape() {
    var shape = selected("shape") || "slab";
    Object.keys(el.groups).forEach(function (key) {
      if (el.groups[key]) el.groups[key].hidden = key !== shape;
    });
  }

  function compute() {
    var shape = selected("shape") || "slab";
    var metric = selected("units") === "metric";
    var wastePct = num(el.waste, 10);
    var multiplier = 1 + wastePct / 100;

    var volumeM3 = 0; /* canonical unit internally */

    if (shape === "column") {
      var dia = num(el.colDia, 0);
      var height = num(el.colHgt, 0);
      var radius = metric ? dia / 100 / 2 : dia / 12 / 2;
      volumeM3 = Math.PI * radius * radius * height * (metric ? 1 : FT3_TO_M3);
      /* imperial: height is in feet, radius in feet -> ft³ then to m³ */
      if (!metric) {
        volumeM3 = Math.PI * radius * radius * height * FT3_TO_M3;
      }
    } else {
      var length = num(shape === "slab" ? el.slabLen : el.footLen, 0);
      var width = num(shape === "slab" ? el.slabWid : el.footWid, 0);
      var thick = num(shape === "slab" ? el.slabThk : el.footDep, 0);
      if (metric) {
        volumeM3 = length * width * (thick / 100);
      } else {
        volumeM3 = length * width * (thick / 12) * FT3_TO_M3;
      }
    }

    volumeM3 *= multiplier;
    var baseM3 = volumeM3 / multiplier;

    var cuft = volumeM3 / FT3_TO_M3;
    var cuyd = cuft / FT3_PER_CUYD;

    /* Bags are rounded up, but a value that lands exactly on a whole bag
       (48 ft3 x 1.1 / 0.60 = 88) must not become 89 from float drift. */
    var EPS = 1e-9;
    var bag1 = metric
      ? Math.ceil(volumeM3 / BAG25_M3 - EPS)
      : Math.ceil(cuft / BAG80_FT3 - EPS);
    var bag2 = metric
      ? Math.ceil(volumeM3 / BAG50_M3 - EPS)
      : Math.ceil(cuft / BAG60_FT3 - EPS);

    var price = num(el.price, 0);
    var basis = metric ? volumeM3 : cuyd;

    /* main output */
    if (metric) {
      el.outMain.textContent = fmt(volumeM3, 2);
      el.outMainUnit.textContent = "m³";
      el.outCuft.textContent = fmt(cuft, 1);
      el.outM3.textContent = fmt(volumeM3, 2);
    } else {
      el.outMain.textContent = fmt(cuyd, 2);
      el.outMainUnit.textContent = "cu yd";
      el.outCuft.textContent = fmt(cuft, 1);
      el.outM3.textContent = fmt(volumeM3, 2);
    }

    el.outBag1.textContent = fmt(bag1, 0);
    el.outBag2.textContent = fmt(bag2, 0);

    el.outCost.textContent = price > 0 ? money(basis * price) : "n/a";

    if (el.note) {
      var baseText = metric
        ? fmt(baseM3, 2) + " m³"
        : fmt(baseM3 / FT3_TO_M3 / FT3_PER_CUYD, 2) + " cu yd";
      var totalText = metric
        ? fmt(volumeM3, 2) + " m³"
        : fmt(cuft / FT3_PER_CUYD, 2) + " cu yd";

      if (wastePct > 0) {
        el.note.textContent =
          "Base volume " +
          baseText +
          ", plus " +
          fmt(wastePct, 0) +
          "% waste = " +
          totalText +
          " to order. Bag counts are rounded up.";
      } else {
        el.note.textContent =
          "No waste allowance added. Most pours need 5 to 10%. Adjust the field above before ordering.";
      }
    }
  }

  function update() {
    applyShape();
    compute();
  }

  /* ---------- wiring ---------- */
  el.shape.forEach(function (input) {
    input.addEventListener("change", update);
  });

  el.units.forEach(function (input) {
    input.addEventListener("change", function () {
      applyUnits();
      update();
    });
  });

  form.addEventListener("input", function (event) {
    if (event.target && event.target.type === "radio") return;
    compute();
  });

  form.addEventListener("change", function (event) {
    if (event.target && event.target.name === "currency") compute();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
  });

  /* presets ---------------------------------------------------- */
  var presetButtons = document.querySelectorAll("[data-preset]");
  presetButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var parts = button.getAttribute("data-preset").split("x");
      document.getElementById("sh-slab").checked = true;
      document.getElementById("unit-imperial").checked = true;
      applyUnits();
      el.slabLen.value = parts[0];
      el.slabWid.value = parts[1];
      el.slabThk.value = "4";
      applyShape();
      compute();
      el.slabLen.focus();
    });
  });

  /* copy result ------------------------------------------------ */
  var copyBtn = document.getElementById("copy-result");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text =
        "Concrete needed: " +
        el.outMain.textContent +
        " " +
        el.outMainUnit.textContent +
        " (" +
        el.outCuft.textContent +
        " ft³ / " +
        el.outM3.textContent +
        " m³). Bags: " +
        el.lblBag1.textContent +
        " = " +
        el.outBag1.textContent +
        ", " +
        el.lblBag2.textContent +
        " = " +
        el.outBag2.textContent +
        ".";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.textContent = "Copied";
          setTimeout(function () {
            copyBtn.textContent = "Copy result";
          }, 1600);
        });
      }
    });
  }

  /* deep links --------------------------------------------------
     /concrete-calculator/?l=10&w=10&t=4&shape=slab&units=imperial
     Lets the size-variant pages pre-fill the form instead of
     duplicating the whole calculator.
  ------------------------------------------------------------- */
  function applyQuery() {
    var q = new URLSearchParams(window.location.search);
    var shape = q.get("shape");
    var units = q.get("units");
    var l = q.get("l");
    var w = q.get("w");
    var t = q.get("t");

    if (units === "metric" || units === "imperial") {
      document.getElementById(units === "metric" ? "unit-metric" : "unit-imperial").checked = true;
      applyUnits();
    }
    if (shape && document.getElementById("sh-" + shape)) {
      document.getElementById("sh-" + shape).checked = true;
    }
    if (l) el.slabLen.value = l;
    if (w) el.slabWid.value = w;
    if (t) el.slabThk.value = t;
  }

  /* boot ------------------------------------------------------- */
  applyUnits();
  applyQuery();
  applyShape();
  compute();
})();
