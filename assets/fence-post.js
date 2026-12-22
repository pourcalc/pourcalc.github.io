/* =====================================================================
   Fence post concrete calculator. Vanilla, no dependencies, no network.

   Method: volume of the hole minus the volume of the post below grade.
   That is the concrete actually needed, which is why a 4 x 4 post in a
   10 in x 30 in hole needs about 1.15 ft3 and not the full 1.36 ft3.
   ===================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("fp-calc");
  if (!form) return;

  var FT3_TO_M3 = 0.0283168;

  /* bag yields, canonical unit is m3 */
  var YIELDS = {
    "50lb": 0.375 * FT3_TO_M3,
    "60lb": 0.45 * FT3_TO_M3,
    "80lb": 0.6 * FT3_TO_M3,
    "25kg": 0.01174,
    "20kg": 0.00939
  };
  var YIELD_LABEL = {
    "50lb": "50 lb bags",
    "60lb": "60 lb bags",
    "80lb": "80 lb bags",
    "25kg": "25 kg bags",
    "20kg": "20 kg bags"
  };

  var el = {
    units: form.querySelectorAll('input[name="fp-units"]'),
    posts: document.getElementById("fp-posts"),
    size: document.getElementById("fp-size"),
    dia: document.getElementById("fp-dia"),
    depth: document.getElementById("fp-depth"),
    bag: document.getElementById("fp-bag"),
    waste: document.getElementById("fp-waste"),
    price: document.getElementById("fp-price"),
    outPerHole: document.getElementById("fp-out-perhole"),
    outPerHoleUnit: document.getElementById("fp-out-perhole-unit"),
    outBagPerHole: document.getElementById("fp-out-bagperhole"),
    outTotalVol: document.getElementById("fp-out-totalvol"),
    outTotalBags: document.getElementById("fp-out-totalbags"),
    outTotalBagLabel: document.getElementById("fp-out-totalbaglabel"),
    outCubicFeet: document.getElementById("fp-out-cuft"),
    outCost: document.getElementById("fp-out-cost"),
    note: document.getElementById("fp-note"),
    labels: document.querySelectorAll("[data-i]"),
    priceLabel: document.getElementById("fp-price-label")
  };

  function num(input, fallback) {
    var v = parseFloat(String(input.value).replace(",", "."));
    if (!isFinite(v) || v < 0) return fallback;
    return v;
  }

  function isMetric() {
    for (var i = 0; i < el.units.length; i++) {
      if (el.units[i].checked) return el.units[i].value === "metric";
    }
    return false;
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

  /* ---------- unit switching ---------- */
  function applyUnits() {
    var metric = isMetric();
    for (var i = 0; i < el.labels.length; i++) {
      el.labels[i].textContent = el.labels[i].getAttribute(metric ? "data-m" : "data-i");
    }
    /* post size labels follow the unit system, the physical size does not */
    for (var s = 0; s < el.size.options.length; s++) {
      var o = el.size.options[s];
      var text = o.getAttribute(metric ? "data-m" : "data-i");
      if (text) o.textContent = text;
    }
    if (metric) {
      el.dia.value = "250";
      el.depth.value = "750";
      el.bag.value = "25kg";
    } else {
      el.dia.value = "10";
      el.depth.value = "30";
      el.bag.value = "80lb";
    }
    /* only show bag sizes that exist in the chosen unit system */
    for (var b = 0; b < el.bag.options.length; b++) {
      var bo = el.bag.options[b];
      var bu = bo.getAttribute("data-unit");
      bo.hidden = (bu === "i" && metric) || (bu === "m" && !metric);
    }
  }

  /* ---------- core ---------- */
  function compute() {
    var metric = isMetric();
    var posts = Math.max(1, Math.round(num(el.posts, 1)));
    var diaRaw = num(el.dia, metric ? 250 : 10);
    var depthRaw = num(el.depth, metric ? 750 : 30);

    /* convert everything to metres */
    var holeDia = metric ? diaRaw / 1000 : (diaRaw * 25.4) / 1000;
    var holeDepth = metric ? depthRaw / 1000 : (depthRaw * 25.4) / 1000;

    /* post dimensions from the select, stored in inches */
    var opt = el.size.options[el.size.selectedIndex];
    var postIn = parseFloat(opt.getAttribute("data-in")) || 3.5;
    var postShape = opt.getAttribute("data-shape") || "square";
    var postSide = (postIn * 25.4) / 1000;

    var holeR = holeDia / 2;
    var holeVol = Math.PI * holeR * holeR * holeDepth;
    var postVol = postShape === "round"
      ? Math.PI * (postSide / 2) * (postSide / 2) * holeDepth
      : postSide * postSide * holeDepth;

    var netPerHole = Math.max(0, holeVol - postVol);

    var wastePct = num(el.waste, 10);
    var perHole = netPerHole * (1 + wastePct / 100);
    var totalVol = perHole * posts;

    var bagKey = el.bag.value;
    var yieldM3 = YIELDS[bagKey] || YIELDS["80lb"];

    var EPS = 1e-9;
    var bagsPerHole = Math.ceil(netPerHole / yieldM3 - EPS);
    var totalBags = Math.ceil(totalVol / yieldM3 - EPS);
    /* never show fewer bags than posts if every hole needs at least one */
    if (bagsPerHole > 0 && totalBags < bagsPerHole * posts) {
      totalBags = bagsPerHole * posts;
    }

    /* outputs */
    if (metric) {
      el.outPerHole.textContent = fmt(netPerHole, 3);
      el.outPerHoleUnit.textContent = "m³";
      el.outTotalVol.textContent = fmt(totalVol, 3) + " m³";
      el.outCubicFeet.textContent = fmt(totalVol / FT3_TO_M3, 1);
    } else {
      el.outPerHole.textContent = fmt(netPerHole / FT3_TO_M3, 2);
      el.outPerHoleUnit.textContent = "ft³";
      el.outTotalVol.textContent = fmt(totalVol / FT3_TO_M3, 2) + " ft³";
      el.outCubicFeet.textContent = fmt(totalVol / FT3_TO_M3, 1);
    }

    el.outBagPerHole.textContent = fmt(bagsPerHole, 0);
    el.outTotalBags.textContent = fmt(totalBags, 0);
    el.outTotalBagLabel.textContent = YIELD_LABEL[bagKey] || "80 lb bags";

    var price = num(el.price, 0);
    el.outCost.textContent = price > 0 ? money(price * totalBags) : "n/a";

    if (el.note) {
      var perHoleText = metric
        ? fmt(netPerHole, 3) + " m³"
        : fmt(netPerHole / FT3_TO_M3, 2) + " ft³";
      el.note.textContent =
        "Hole volume minus the post below grade is " +
        perHoleText +
        " per post. With " +
        fmt(wastePct, 0) +
        "% waste and " +
        fmt(posts, 0) +
        (posts === 1 ? " post, buy " : " posts, buy ") +
        fmt(totalBags, 0) +
        " " +
        (YIELD_LABEL[bagKey] || "80 lb bags").toLowerCase() +
        ".";
    }
  }

  /* ---------- wiring ---------- */
  for (var i = 0; i < el.units.length; i++) {
    el.units[i].addEventListener("change", function () {
      applyUnits();
      compute();
    });
  }

  form.addEventListener("input", function (event) {
    if (event.target && event.target.type === "radio") return;
    compute();
  });

  form.addEventListener("change", function (event) {
    if (event.target && (event.target.tagName === "SELECT")) compute();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
  });

  /* presets ---------------------------------------------------- */
  var presets = document.querySelectorAll("[data-fp-preset]");
  for (var p = 0; p < presets.length; p++) {
    presets[p].addEventListener("click", function () {
      var parts = this.getAttribute("data-fp-preset").split(",");
      document.getElementById("fp-unit-imperial").checked = true;
      applyUnits();
      el.size.value = parts[0];
      el.dia.value = parts[1];
      el.depth.value = parts[2];
      compute();
      el.posts.focus();
    });
  }

  /* copy result ------------------------------------------------ */
  var copyBtn = document.getElementById("fp-copy");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text =
        "Fence post concrete: " +
        el.outTotalBags.textContent +
        " " +
        el.outTotalBagLabel.textContent +
        " for " +
        el.posts.value +
        " posts (" +
        el.outPerHole.textContent +
        " " +
        el.outPerHoleUnit.textContent +
        " per post, " +
        el.outTotalVol.textContent +
        " total).";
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

  /* deep link: ?posts=12&size=4x4&dia=10&depth=30&bag=80lb&waste=10 */
  function applyQuery() {
    var q = new URLSearchParams(window.location.search);
    if (q.get("posts")) el.posts.value = q.get("posts");
    if (q.get("size") && el.size.querySelector('option[value="' + q.get("size") + '"]')) {
      el.size.value = q.get("size");
    }
    if (q.get("dia")) el.dia.value = q.get("dia");
    if (q.get("depth")) el.depth.value = q.get("depth");
    if (q.get("bag") && el.bag.querySelector('option[value="' + q.get("bag") + '"]')) {
      el.bag.value = q.get("bag");
    }
    if (q.get("waste")) el.waste.value = q.get("waste");
  }

  /* boot ------------------------------------------------------- */
  applyUnits();
  applyQuery();
  compute();
})();
