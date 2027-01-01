(function () {
  const GENERATION_CONNECTED = false;
  const STORAGE_KEY = "jobwalkPrompt";
  const EXAMPLES = [
    "HVAC rooftop unit replacement",
    "Electrical panel inspection",
    "Equipment repair walk",
    "Building inspection",
  ];

  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const menuPanel = document.querySelector("#menu-panel");
  const stickyCta = document.querySelector(".sticky-cta");
  const hero = document.querySelector("#hero");
  const finalCta = document.querySelector("#final-cta");

  function track(name, detail) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, detail || {}));
    window.dispatchEvent(
      new CustomEvent("jobwalk:" + name, { detail: detail || {} })
    );
  }

  function closeMenu() {
    if (!menuToggle || !menuPanel) return;
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    menuPanel.classList.remove("is-open");
  }

  if (menuToggle && menuPanel) {
    menuToggle.addEventListener("click", function () {
      const open = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!open));
      menuToggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      menuPanel.classList.toggle("is-open", !open);
    });

    menuPanel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
  }

  function fillPrompt(value, source) {
    const heroInput = document.querySelector("#hero-prompt");
    if (!heroInput) return;
    heroInput.value = value;
    heroInput.focus();
    track("example_clicked", { example: value, source: source || "example" });
    document.querySelector("#hero").scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }

  document.querySelectorAll("[data-fill-prompt]").forEach(function (el) {
    el.addEventListener("click", function () {
      fillPrompt(el.getAttribute("data-fill-prompt"), el.getAttribute("data-source"));
    });
  });

  function showError(form, message) {
    const error = form.querySelector(".field-error");
    const input = form.querySelector("textarea, input");
    error.hidden = false;
    error.textContent = message;
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }

  function clearError(form) {
    const error = form.querySelector(".field-error");
    const input = form.querySelector("textarea, input");
    error.hidden = true;
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  }

  function renderStatus(form, text) {
    const status = form.querySelector(".flow-status");
    status.hidden = false;
    status.innerHTML =
      "<strong>Your description is saved.</strong>" +
      "No template was created. The next step is starting the 30-day trial. " +
      "A new signup is treated as the Single Person Plan. No card is needed to start.";
    const kept = form.querySelector("[data-kept-text]");
    if (kept) {
      kept.hidden = false;
      kept.textContent = text;
    }
  }

  function handlePromptSubmit(form) {
    const input = form.querySelector("textarea, input");
    const text = (input.value || "").trim();
    clearError(form);

    if (!text) {
      showError(
        form,
        "Add what the job walk is for. For example: " + EXAMPLES[0] + "."
      );
      return;
    }

    input.value = text;
    sessionStorage.setItem(STORAGE_KEY, text);
    track("prompt_started", { length: text.length, source: form.id });

    if (!GENERATION_CONNECTED) {
      renderStatus(form, text);
      return;
    }

    track("template_previewed", { source: form.id });
  }

  document.querySelectorAll(".prompt-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      handlePromptSubmit(form);
    });
  });

  function startTrialFlow() {
    closeMenu();
    const heroForm = document.querySelector("#hero-prompt-form");
    const input = document.querySelector("#hero-prompt");
    const text = (input.value || "").trim();
    hero.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
    if (!text) {
      showError(
        heroForm,
        "Add what the job walk is for. For example: " + EXAMPLES[0] + "."
      );
      return;
    }
    handlePromptSubmit(heroForm);
  }

  document.querySelectorAll("[data-start-trial]").forEach(function (el) {
    el.addEventListener("click", function (event) {
      event.preventDefault();
      startTrialFlow();
    });
  });

  const saved = sessionStorage.getItem(STORAGE_KEY);
  if (saved) {
    const heroInput = document.querySelector("#hero-prompt");
    const finalInput = document.querySelector("#final-prompt");
    if (heroInput && !heroInput.value) heroInput.value = saved;
    if (finalInput && !finalInput.value) finalInput.value = saved;
  }

  const tabs = Array.from(document.querySelectorAll("[role='tab']"));
  const panels = Array.from(document.querySelectorAll("[role='tabpanel']"));

  function selectTab(tab) {
    tabs.forEach(function (item) {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute("aria-labelledby") !== tab.id;
    });
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectTab(tab);
    });
    tab.addEventListener("keydown", function (event) {
      let next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next !== index) {
        event.preventDefault();
        tabs[next].focus();
        selectTab(tabs[next]);
      }
    });
  });

  document.querySelectorAll(".faq-item button").forEach(function (button) {
    button.addEventListener("click", function () {
      const expanded = button.getAttribute("aria-expanded") === "true";
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      button.setAttribute("aria-expanded", String(!expanded));
      panel.hidden = expanded;
      const icon = button.querySelector("span");
      if (icon) icon.textContent = expanded ? "+" : "–";
    });
  });

  const shareUsed = { value: false };
  const shareInputs = document.querySelectorAll("[data-share-step]");
  const vendorList = document.querySelector("#vendor-lines");

  function renderVendorView() {
    if (!vendorList) return;
    vendorList.innerHTML = "";
    shareInputs.forEach(function (input) {
      if (!input.checked) return;
      const item = document.createElement("li");
      item.textContent = input.getAttribute("data-share-step");
      vendorList.appendChild(item);
    });
    if (!vendorList.children.length) {
      const empty = document.createElement("li");
      empty.textContent = "No steps selected.";
      vendorList.appendChild(empty);
    }
  }

  shareInputs.forEach(function (input) {
    input.addEventListener("change", function () {
      renderVendorView();
      if (!shareUsed.value) {
        shareUsed.value = true;
        track("share_demonstration_used");
      }
    });
  });
  renderVendorView();

  function updateStickyCta() {
    if (!stickyCta || !hero || !finalCta) return;
    const heroGone = hero.getBoundingClientRect().bottom < 0;
    const finalVisible =
      finalCta.getBoundingClientRect().top < window.innerHeight &&
      finalCta.getBoundingClientRect().bottom > 0;
    const show = window.innerWidth < 768 && heroGone && !finalVisible;
    stickyCta.classList.toggle("is-visible", show);
    document.body.classList.toggle("has-sticky-cta", show);
  }

  window.addEventListener("scroll", updateStickyCta, { passive: true });
  window.addEventListener("resize", updateStickyCta);
  updateStickyCta();

  if (header) {
    header.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });
  }
})();
