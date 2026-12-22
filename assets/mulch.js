/* =====================================================================
   Mulch calculator. Vanilla, no dependencies.

   Mulch is sold by the cubic yard in bulk and by the 2 cu ft bag at
   the garden centre, so the result shows both plus the cost of each.
   ===================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("mu-calc");
  if (!form) return;

  var FT3_TO_M3 = 0.0283168;
  var FT3_PER_CUYD = 27;

  var el = {
    shape: form.querySelectorAll('input[name="mu-shape"]'),
    units: form.querySelectorAll('input[name="mu-units"]'),
    groups: {
      rect: document.getElementById("mu-grp-rect"),
      circle: document.getElementById("mu-grp-circle")
    },
    len: document.getElementById("mu-len"),
    wid: document.getElementById("mu-wid"),
    dia: document.getElementById("mu-dia"),
    depth: document.getElementById("mu-depth"),
    depthCirc: document.getElementById("mu-depth-circ"),
    waste: document.getElementById("mu-waste"),
    price: document.getElementById("mu-price"),
    outMain: document.getElementById("mu-out-main"),
    outMainUnit: document.getElementById("mu-out-main-unit"),
    outCuft: document.getElementById("mu-out-cuft"),
    outM3: document.getElementById("mu-out-m3"),
    outBags2: document.getElementById("mu-out-bags2"),
    outBags3: document.getElementById("mu-out-bags3"),
    outBulk: document.getElementById("mu-out-bulk"),
    outBagCost: document.getElementById("mu-out-bagcost"),
    note: document.getElementById("mu-note"),
    labels: document.querySelectorAll("[data-i]"),
    priceLabel: document.getElementById("mu-price-label")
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
      el.len.value = "6";
      el.wid.value = "3";
      el.dia.value = "3";
      el.depth.value = "8";
      if (el.depthCirc) el.depthCirc.value = "8";
      el.priceLabel.textContent = "Price per cubic metre (optional)";
    } else {
      el.len.value = "20";
      el.wid.value = "10";
      el.dia.value = "10";
      el.depth.value = "3";
      if (el.depthCirc) el.depthCirc.value = "3";
      el.priceLabel.textContent = "Price per cubic yard (optional)";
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
    var volumeM3 = 0;

    if (shape === "circle") {
      var dia = num(el.dia, 0);
      var depthRaw = num(el.depthCirc || el.depth, 0);
      if (metric) {
        var rM = dia / 2;
        volumeM3 = Math.PI * rM * rM * (depthRaw / 100);
      } else {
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

    var bags2 = Math.ceil(cuft / 2 - 1e-9);
    var bags3 = Math.ceil(cuft / 3 - 1e-9);

    if (metric) {
      el.outMain.textContent = fmt(volumeM3, 2);
      el.outMainUnit.textContent = "m³";
    } else {
      el.outMain.textContent = fmt(cuyd, 2);
      el.outMainUnit.textContent = "cu yd";
    }

    el.outCuft.textContent = fmt(cuft, 1);
    el.outM3.textContent = fmt(volumeM3, 2);
    el.outBags2.textContent = fmt(bags2, 0);
    el.outBags3.textContent = fmt(bags3, 0);

    var price = num(el.price, 0);
    var basis = metric ? volumeM3 : cuyd;
    el.outBulk.textContent = price > 0 ? money(basis * price) : "n/a";
    /* bag cost is shown at a typical $4 per 2 cu ft bag when bulk price is set */
    el.outBagCost.textContent = price > 0 ? money(bags2 * 4) : "n/a";

    if (el.note) {
      var baseText = metric ? fmt(baseM3, 2) + " m³" : fmt(baseM3 / FT3_TO_M3 / FT3_PER_CUYD, 2) + " cu yd";
      el.note.textContent =
        "Base volume " +
        baseText +
        ", plus " +
        fmt(wastePct, 0) +
        "% waste = " +
        fmt(volumeM3, 2) +
        " m³. That is " +
        fmt(bags2, 0) +
        " bags of 2 cu ft or " +
        fmt(bags3, 0) +
        " bags of 3 cu ft. Bag counts are rounded up.";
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
  var presets = document.querySelectorAll("[data-mu-preset]");
  for (var p = 0; p < presets.length; p++) {
    presets[p].addEventListener("click", function () {
      var parts = this.getAttribute("data-mu-preset").split(",");
      document.getElementById("mu-sh-rect").checked = true;
      document.getElementById("mu-unit-imperial").checked = true;
      applyUnits();
      el.len.value = parts[0];
      el.wid.value = parts[1];
      el.depth.value = parts[2];
      update();
      el.len.focus();
    });
  }

  /* copy result ------------------------------------------------ */
  var copyBtn = document.getElementById("mu-copy");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text =
        "Mulch needed: " +
        el.outMain.textContent +
        " " +
        el.outMainUnit.textContent +
        " (" +
        el.outBags2.textContent +
        " bags of 2 cu ft, or " +
        el.outBags3.textContent +
        " bags of 3 cu ft).";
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

  /* deep link: ?l=20&w=10&d=3&shape=rect&units=imperial */
  function applyQuery() {
    var q = new URLSearchParams(window.location.search);
    var shape = q.get("shape");
    var units = q.get("units");
    if (units === "metric" || units === "imperial") {
      document.getElementById(units === "metric" ? "mu-unit-metric" : "mu-unit-imperial").checked = true;
      applyUnits();
    }
    if (shape && document.getElementById("mu-sh-" + shape)) {
      document.getElementById("mu-sh-" + shape).checked = true;
    }
    if (q.get("l")) el.len.value = q.get("l");
    if (q.get("w")) el.wid.value = q.get("w");
    if (q.get("dia")) el.dia.value = q.get("dia");
    if (q.get("d")) {
      el.depth.value = q.get("d");
      if (el.depthCirc) el.depthCirc.value = q.get("d");
    }
  }

  applyUnits();
  applyQuery();
  update();
})();
