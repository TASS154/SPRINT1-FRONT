(function () {
  "use strict";

  var CONFIDENCE_MIN = 70;

  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }

  function qsa(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* Mobile nav */
  var navToggle = qs("#nav-toggle");
  var siteNav = qs("#menu-principal");

  if (navToggle && siteNav) {
    navToggle.addEventListener("click", function () {
      var open = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    siteNav.addEventListener("click", function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains("nav-link")) {
        siteNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* Smooth focus for skip link target */
  var main = qs("#conteudo-principal");
  if (main && !main.hasAttribute("tabindex")) {
    main.setAttribute("tabindex", "-1");
  }

  /* Tabs (WAI-ARIA) — use tabPanels only here; do not reuse name "panels" (var is function-scoped). */
  var tabsRoot = qs("[data-tabs]");
  if (tabsRoot) {
    var tabButtons = qsa('[role="tab"]', tabsRoot);
    var tabPanels = qsa("[data-panel]", tabsRoot);

    function activateTab(id) {
      tabButtons.forEach(function (btn) {
        var selected = btn.getAttribute("data-tab") === id;
        btn.setAttribute("aria-selected", selected ? "true" : "false");
        btn.tabIndex = selected ? 0 : -1;
      });
      tabPanels.forEach(function (panel) {
        var match = panel.getAttribute("data-panel") === id;
        panel.hidden = !match;
        panel.classList.toggle("is-hidden", !match);
      });
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activateTab(btn.getAttribute("data-tab"));
        btn.focus();
      });

      btn.addEventListener("keydown", function (e) {
        var keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
        if (keys.indexOf(e.key) === -1) return;
        e.preventDefault();
        var i = tabButtons.indexOf(btn);
        var next = i;
        if (e.key === "ArrowRight") next = (i + 1) % tabButtons.length;
        if (e.key === "ArrowLeft") next = (i - 1 + tabButtons.length) % tabButtons.length;
        if (e.key === "Home") next = 0;
        if (e.key === "End") next = tabButtons.length - 1;
        var target = tabButtons[next];
        activateTab(target.getAttribute("data-tab"));
        target.focus();
      });
    });
  }

  /* MVP stepper */
  var stepper = qs("#stepper");
  var btnPrev = qs("#mvp-prev");
  var btnNext = qs("#mvp-next");
  var mvpPanels = qsa("[data-mvp-panel]");
  var stepItems = stepper ? qsa(".stepper-item", stepper) : [];
  var totalSteps = mvpPanels.length;
  var current = 0;

  function setMvpStep(index) {
    current = Math.max(0, Math.min(index, totalSteps - 1));
    mvpPanels.forEach(function (p) {
      var n = parseInt(p.getAttribute("data-mvp-panel"), 10);
      var on = n === current;
      p.hidden = !on;
      p.classList.toggle("is-hidden", !on);
    });
    stepItems.forEach(function (li, i) {
      li.classList.toggle("is-active", i === current);
      li.classList.toggle("is-done", i < current);
    });
    if (btnPrev) btnPrev.disabled = current === 0;
    if (btnNext) btnNext.textContent = current === totalSteps - 1 ? "Concluir" : "Próximo";
  }

  if (btnNext) {
    btnNext.addEventListener("click", function () {
      if (current < totalSteps - 1) setMvpStep(current + 1);
      else {
        setMvpStep(0);
        if (typeof window.scrollTo === "function") {
          var el = qs("#mvp");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  }

  if (btnPrev) {
    btnPrev.addEventListener("click", function () {
      setMvpStep(current - 1);
    });
  }

  stepItems.forEach(function (li) {
    var b = qs(".stepper-btn", li);
    if (!b) return;
    b.addEventListener("click", function () {
      var step = parseInt(li.getAttribute("data-step"), 10);
      if (!isNaN(step)) setMvpStep(step);
    });
  });

  setMvpStep(0);

  /* Step 2: fake position feedback rotation */
  var feedbackEl = qs("#position-feedback");
  var messages = [
    "Ajuste a inclinação: alinhe a linha laranja ao horizonte.",
    "Aproxime levemente: rosto ocupando ~22% do visor.",
    "Ótimo alinhamento — mantenha o telefone estável.",
  ];
  var msgIndex = 0;
  var feedbackTimer;

  function startFeedbackLoop() {
    stopFeedbackLoop();
    feedbackTimer = window.setInterval(function () {
      msgIndex = (msgIndex + 1) % messages.length;
      if (feedbackEl) feedbackEl.textContent = messages[msgIndex];
    }, 3200);
  }

  function stopFeedbackLoop() {
    if (feedbackTimer) window.clearInterval(feedbackTimer);
    feedbackTimer = null;
  }

  /* Step 3: confidence */
  var range = qs("#confidence-range");
  var fill = qs("#confidence-fill");
  var alertBox = qs("#confidence-alert");
  var btnCapture = qs("#btn-capture");
  var btnBoost = qs("#btn-boost");

  function updateConfidence() {
    if (!range) return;
    var v = parseInt(range.value, 10);
    if (fill) fill.style.width = v + "%";
    if (alertBox) {
      alertBox.classList.remove("alert--ok", "alert--bad");
      if (v >= CONFIDENCE_MIN) {
        alertBox.textContent = "Confiança acima do mínimo: sugestões e captura liberadas.";
        alertBox.classList.add("alert--ok");
        if (btnCapture) btnCapture.disabled = false;
      } else {
        alertBox.textContent =
          "Confiança abaixo do mínimo (" +
          CONFIDENCE_MIN +
          "%): bloqueio de sugestões automáticas e captura, conforme regra de negócio.";
        alertBox.classList.add("alert--bad");
        if (btnCapture) btnCapture.disabled = true;
      }
    }
  }

  if (range) {
    range.addEventListener("input", updateConfidence);
    updateConfidence();
  }

  if (btnBoost) {
    btnBoost.addEventListener("click", function () {
      if (!range) return;
      var target = Math.min(100, Math.max(parseInt(range.value, 10), CONFIDENCE_MIN + 5));
      range.value = String(target);
      updateConfidence();
    });
  }

  if (btnCapture) {
    btnCapture.addEventListener("click", function () {
      if (parseInt(range && range.value, 10) < CONFIDENCE_MIN) return;
      setMvpStep(3);
    });
  }

  /* Observe visible MVP panel for side effects */
  if (mvpPanels.length) {
    var obs = new MutationObserver(function () {
      var visible = null;
      for (var pi = 0; pi < mvpPanels.length; pi++) {
        var p = mvpPanels[pi];
        if (!p.classList.contains("is-hidden") && !p.hidden) {
          visible = p;
          break;
        }
      }
      var step = visible ? parseInt(visible.getAttribute("data-mvp-panel"), 10) : -1;
      if (step === 1) startFeedbackLoop();
      else stopFeedbackLoop();
    });
    mvpPanels.forEach(function (p) {
      obs.observe(p, { attributes: true, attributeFilter: ["class", "hidden"] });
    });
  }

  /* Step 4: edit chips + preview */
  var chips = qsa(".chip");
  var editRange = qs("#edit-range");
  var preview = qs("#preview-photo");
  var editMode = "luz";

  function applyPreview() {
    if (!preview || !editRange) return;
    var amt = parseInt(editRange.value, 10) / 100;
    var brightness = 1;
    var saturate = 1;
    var shadow = 0;

    if (editMode === "luz") brightness = 0.92 + amt * 0.35;
    if (editMode === "sat") saturate = 0.85 + amt * 0.9;
    if (editMode === "shadow") shadow = amt * 28;

    preview.style.filter =
      "brightness(" + brightness + ") saturate(" + saturate + ") drop-shadow(0 " + shadow + "px 24px rgba(0,0,0,0.45))";
    preview.style.backgroundPosition = 20 + amt * 60 + "% " + (30 + amt * 40) + "%";
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) {
        c.classList.remove("is-selected");
        c.setAttribute("aria-pressed", "false");
      });
      chip.classList.add("is-selected");
      chip.setAttribute("aria-pressed", "true");
      editMode = chip.getAttribute("data-edit") || "luz";
      applyPreview();
    });
  });

  if (editRange) editRange.addEventListener("input", applyPreview);
  chips.forEach(function (c) {
    c.setAttribute("aria-pressed", c.classList.contains("is-selected") ? "true" : "false");
  });
  applyPreview();
})();
