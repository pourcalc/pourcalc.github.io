/* =====================================================================
   Gravel, stone and sand calculator. Vanilla, no dependencies.

   Volume is the easy part. Weight is what suppliers sell, so every
   material carries its own bulk density and the result is shown in
   tons, tonnes and bags at once.
   ===================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("gr-calc");
  if (!form) return;

  var FT3_TO_M3 = 0.0283168;
  var FT3_PER_CUYD = 27;
  var LB_PER_TON = 2000;
  var BAG_FT3 = 0.5;

  /* bulk density in kg per cubic metre, dry loose */
  var MATERIALS = {
    pea: { kg: 1680, name: "pea gravel" },
    crushed: { kg: 1720, name: "crushed stone" },
    dg: { kg: 1570, name: "decomposed granite" },
    river: { kg: 1600, name: "river rock" },
    sand: { kg: 1600, name: "sand" },
    topsoil: { kg: 1300, name: "topsoil" }
  };

  var el = {
    shape: form.querySelectorAll('input[name="gr-shape"]'),
    units: form.querySelectorAll('input[name="gr-units"]'),
    groups: {
      rect: document.getElementById("gr-grp-rect"),
      circle: document.getElementById("gr-grp-circle")
    },
    len: document.getElementById("gr-len"),
    wid: document.getElementById("gr-wid"),
    dia: document.getElementById("gr-dia"),
    depth: document.getElementById("gr-depth"),
    depthCirc: document.getElementById("gr-depth-circ"),
    material: document.getElementById("gr-material"),
    waste: document.getElementById("gr-waste"),
    price: document.getElementById("gr-price"),
    outMain: document.getElementById("gr-out-main"),
    outMainUnit: document.getElementById("gr-out-main-unit"),
    outCuft: document.getElementById("gr-out-cuft"),
    outM3: document.getElementById("gr-out-m3"),
    outTons: document.getElementById("gr-out-tons"),
    outTonnes: document.getElementById("gr-out-tonnes"),
    outBags: document.getElementById("gr-out-bags"),
    outCost: document.getElementById("gr-out-cost"),
    note: document.getElementById("gr-note"),
    labels: document.querySelectorAll("[data-i]"),
    priceLabel: document.getElementById("gr-price-label")
  };

  function num(input, fallback) {
    var v = parseFloat(String(input.value).replace(",", "."));
    if (!isFinite(v) || v < 0) return fallback;
    return v;
  }

  function checked(nodes, fallback) {
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].checked) return nodes[i].value;
    }
    return fallback;
  }

  function isMetric() {
    return checked(el.units, "imperial") === "metric";
  }

  function fmt(value, decimals) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function money(value) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
      }).format(value);
    } catch (e) {
      return fmt(value, 0);
    }
  }

  function applyUnits() {
    var metric = isMetric();
    for (var i = 0; i < el.labels.length; i++) {
      el.labels[i].textContent = el.labels[i].getAttribute(metric ? "data-m" : "data-i");
    }
    if (metric) {
      el.len.value = "10";
      el.wid.value = "4";
      el.dia.value = "4";
      el.depth.value = "10";
      if (el.depthCirc) el.depthCirc.value = "10";
      el.priceLabel.textContent = "Price per tonne (optional)";
    } else {
      el.len.value = "40";
      el.wid.value = "12";
      el.dia.value = "12";
      el.depth.value = "4";
      if (el.depthCirc) el.depthCirc.value = "4";
      el.priceLabel.textContent = "Price per ton (optional)";
    }
  }

  function applyShape() {
    var shape = checked(el.shape, "rect");
    Object.keys(el.groups).forEach(function (key) {
      if (el.groups[key]) el.groups[key].hidden = key !== shape;
    });
  }

  function compute() {
    var metric = isMetric();
    var shape = checked(el.shape, "rect");
    var wastePct = num(el.waste, 10);
    var multiplier = 1 + wastePct / 100;

    /* canonical volume in cubic metres */
    var volumeM3 = 0;

    if (shape === "circle") {
      var dia = num(el.dia, 0);
      var depthRaw = num(el.depthCirc || el.depth, 0);
      if (metric) {
        /* diameter in metres, depth in centimetres */
        var rM = dia / 2;
        volumeM3 = Math.PI * rM * rM * (depthRaw / 100);
      } else {
        /* diameter in feet, depth in inches */
        var rFt = dia / 2;
        volumeM3 = Math.PI * rFt * rFt * (depthRaw / 12) * FT3_TO_M3;
      }
    } else {
      var len = num(el.len, 0);
      var wid = num(el.wid, 0);
      var depth = num(el.depth, 0);
      if (metric) {
        volumeM3 = len * wid * (depth / 100);
      } else {
        volumeM3 = len * wid * (depth / 12) * FT3_TO_M3;
      }
    }

    var baseM3 = volumeM3;
    volumeM3 *= multiplier;

    var cuft = volumeM3 / FT3_TO_M3;
    var cuyd = cuft / FT3_PER_CUYD;

    var mat = MATERIALS[el.material.value] || MATERIALS.crushed;
    var kg = volumeM3 * mat.kg;
    var lb = kg / 0.45359237;
    var tons = lb / LB_PER_TON;
    var tonnes = kg / 1000;
    var bags = Math.ceil(cuft / BAG_FT3 - 1e-9);

    if (metric) {
      el.outMain.textContent = fmt(volumeM3, 2);
      el.outMainUnit.textContent = "m³";
    } else {
      el.outMain.textContent = fmt(cuyd, 2);
      el.outMainUnit.textContent = "cu yd";
    }

    el.outCuft.textContent = fmt(cuft, 1);
    el.outM3.textContent = fmt(volumeM3, 2);
    el.outTons.textContent = fmt(tons, 2);
    el.outTonnes.textContent = fmt(tonnes, 2);
    el.outBags.textContent = fmt(bags, 0);

    var price = num(el.price, 0);
    var basis = metric ? tonnes : tons;
    el.outCost.textContent = price > 0 ? money(basis * price) : "n/a";

    if (el.note) {
      var baseText = metric ? fmt(baseM3, 2) + " m³" : fmt(baseM3 / FT3_TO_M3 / FT3_PER_CUYD, 2) + " cu yd";
      el.note.textContent =
        "Base volume " +
        baseText +
        " of " +
        mat.name +
        ", plus " +
        fmt(wastePct, 0) +
        "% waste = " +
        fmt(volumeM3, 2) +
        " m³, which weighs about " +
        fmt(tons, 2) +
        " US tons. Bag count is rounded up.";
    }
  }

  function update() {
    applyShape();
    compute();
  }

  for (var i = 0; i < el.shape.length; i++) {
    el.shape[i].addEventListener("change", update);
  }
  for (var u = 0; u < el.units.length; u++) {
    el.units[u].addEventListener("change", function () {
      applyUnits();
      update();
    });
  }

  form.addEventListener("input", function (event) {
    if (event.target && event.target.type === "radio") return;
    compute();
  });
  form.addEventListener("change", function (event) {
    if (event.target && event.target.tagName === "SELECT") compute();
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
  });

  /* presets ---------------------------------------------------- */
  var presets = document.querySelectorAll("[data-gr-preset]");
  for (var p = 0; p < presets.length; p++) {
    presets[p].addEventListener("click", function () {
      var parts = this.getAttribute("data-gr-preset").split(",");
      document.getElementById("gr-sh-rect").checked = true;
      document.getElementById("gr-unit-imperial").checked = true;
      applyUnits();
      el.len.value = parts[0];
      el.wid.value = parts[1];
      el.depth.value = parts[2];
      update();
      el.len.focus();
    });
  }

  /* copy result ------------------------------------------------ */
  var copyBtn = document.getElementById("gr-copy");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text =
        "Gravel needed: " +
        el.outMain.textContent +
        " " +
        el.outMainUnit.textContent +
        " (" +
        el.outTons.textContent +
        " US tons, " +
        el.outBags.textContent +
        " bags of 0.5 cu ft).";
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

  /* deep link: ?l=40&w=12&d=4&shape=rect&units=imperial&material=pea */
  function applyQuery() {
    var q = new URLSearchParams(window.location.search);
    var shape = q.get("shape");
    var units = q.get("units");
    if (units === "metric" || units === "imperial") {
      document.getElementById(units === "metric" ? "gr-unit-metric" : "gr-unit-imperial").checked = true;
      applyUnits();
    }
    if (shape && document.getElementById("gr-sh-" + shape)) {
      document.getElementById("gr-sh-" + shape).checked = true;
    }
    if (q.get("l")) el.len.value = q.get("l");
    if (q.get("w")) el.wid.value = q.get("w");
    if (q.get("dia")) el.dia.value = q.get("dia");
    if (q.get("d")) el.depth.value = q.get("d");
    if (q.get("material") && MATERIALS[q.get("material")]) el.material.value = q.get("material");
  }

  applyUnits();
  applyQuery();
  update();
})();
