/* Helixmayer Studios – Mock-Funktionen (kein Backend, es werden KEINE Daten gesendet). */
(function () {
  "use strict";

  /* ---------- Speicher (localStorage, fehlertolerant) ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignorieren */ }
    }
  };

  /* ---------- Cookie-Einwilligung ---------- */
  const CONSENT_KEY = "hm-consent";
  const dialog = document.getElementById("cookie-dialog");

  function applyConsent(consent) {
    if (consent && consent.statistik) {
      // MOCK: Hier würde Matomo (selbst gehostet) geladen werden.
      console.info("[Mock] Statistik-Einwilligung erteilt – Matomo würde jetzt geladen. Es werden keine Daten übertragen.");
    }
  }

  function saveConsent(statistik) {
    const consent = { notwendig: true, statistik: !!statistik, datum: new Date().toISOString(), version: 1 };
    store.set(CONSENT_KEY, consent);
    applyConsent(consent);
    if (dialog && dialog.open) dialog.close();
  }

  function openConsent() {
    if (!dialog) return;
    const current = store.get(CONSENT_KEY, null);
    const box = document.getElementById("consent-statistik");
    if (box) box.checked = !!(current && current.statistik);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  if (dialog) {
    document.getElementById("consent-all").addEventListener("click", () => saveConsent(true));
    document.getElementById("consent-necessary").addEventListener("click", () => saveConsent(false));
    const settingsBtn = document.getElementById("consent-settings-toggle");
    const settings = document.getElementById("cookie-settings");
    settingsBtn.addEventListener("click", () => {
      const open = settings.hasAttribute("hidden");
      settings.toggleAttribute("hidden", !open);
      settingsBtn.setAttribute("aria-expanded", String(open));
    });
    document.getElementById("consent-save").addEventListener("click", () => {
      saveConsent(document.getElementById("consent-statistik").checked);
    });
    // Escape = keine Einwilligung (nur notwendige)
    dialog.addEventListener("cancel", () => saveConsent(false));

    const existing = store.get(CONSENT_KEY, null);
    if (!existing) openConsent(); else applyConsent(existing);
  }
  document.querySelectorAll("[data-open-consent]").forEach((b) => b.addEventListener("click", openConsent));

  /* ---------- Warenkorb ---------- */
  const PRODUCTS = {
    game: { name: "Last Light Station – Spiel (Download)", price: 14.99 },
    bundle: { name: "Last Light Station – Spiel + Original Soundtrack", price: 19.99 },
    ost: { name: "Last Light Station – Original Soundtrack (MP3/FLAC)", price: 6.99 }
  };
  const CART_KEY = "hm-cart";
  const euro = (n) => n.toLocaleString("de-AT", { style: "currency", currency: "EUR" });
  const getCart = () => store.get(CART_KEY, []).filter((id) => PRODUCTS[id]);
  const setCart = (c) => { store.set(CART_KEY, c); renderCart(); };

  function announce(msg) {
    const live = document.getElementById("live-status");
    if (!live) return;
    live.textContent = "";
    setTimeout(() => { live.textContent = msg; }, 50);
  }

  function renderCart() {
    const cart = getCart();
    document.querySelectorAll(".cart-count").forEach((el) => {
      el.textContent = cart.length;
    });
    document.querySelectorAll(".cart-label").forEach((el) => {
      el.textContent = cart.length === 1 ? "1 Artikel" : cart.length + " Artikel";
    });
    const list = document.getElementById("cart-list");
    if (!list) return;
    list.innerHTML = "";
    const empty = document.getElementById("cart-empty");
    const checkout = document.getElementById("checkout");
    empty.hidden = cart.length > 0;
    checkout.hidden = cart.length === 0;
    let total = 0;
    cart.forEach((id, idx) => {
      const p = PRODUCTS[id]; total += p.price;
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.textContent = p.name + " – " + euro(p.price);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "link-button";
      btn.textContent = "Entfernen";
      btn.setAttribute("aria-label", p.name + " aus dem Warenkorb entfernen");
      btn.addEventListener("click", () => {
        const c = getCart(); c.splice(idx, 1); setCart(c);
        announce(p.name + " wurde entfernt.");
        document.getElementById("cart-heading").focus();
      });
      li.append(span, btn); list.append(li);
    });
    document.getElementById("cart-total").textContent = euro(total);
  }

  document.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-add");
      const c = getCart(); c.push(id); setCart(c);
      announce(PRODUCTS[id].name + " wurde in den Warenkorb gelegt. Warenkorb: " + c.length + " Artikel.");
    });
  });
  renderCart();

  /* ---------- Formular-Validierung (generisch) ---------- */
  function validate(form) {
    const errors = [];
    form.querySelectorAll(".error-text").forEach((e) => e.remove());
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    form.querySelectorAll("[data-required]").forEach((el) => {
      let ok = true, msg = el.getAttribute("data-required");
      if (el.type === "checkbox") ok = el.checked;
      else if (el.type === "radio") ok = !!form.querySelector('input[name="' + el.name + '"]:checked');
      else if (el.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
      else ok = el.value.trim().length > 0;
      if (el.type === "radio" && errors.some((e) => e.name === el.name)) return;
      if (!ok) {
        const id = el.id + "-error";
        const err = document.createElement("span");
        err.className = "error-text"; err.id = id; err.textContent = "Fehler: " + msg;
        const anchor = el.closest(".field, fieldset, .check") || el;
        anchor.append(err);
        el.setAttribute("aria-invalid", "true");
        const desc = (el.getAttribute("aria-describedby") || "").split(" ").filter((d) => d && !d.endsWith("-error"));
        desc.push(id); el.setAttribute("aria-describedby", desc.join(" "));
        errors.push({ el, msg, name: el.name });
      }
    });
    const summary = form.querySelector(".error-summary");
    if (summary) {
      summary.hidden = errors.length === 0;
      const ul = summary.querySelector("ul"); ul.innerHTML = "";
      errors.forEach((e) => {
        const li = document.createElement("li"); const a = document.createElement("a");
        a.href = "#" + e.el.id; a.textContent = e.msg;
        a.addEventListener("click", (ev) => { ev.preventDefault(); e.el.focus(); });
        li.append(a); ul.append(li);
      });
      if (errors.length) summary.focus();
    }
    return errors.length === 0;
  }

  function mockSubmit(formId, successId, onSuccess) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!validate(form)) return;
      // MOCK: Es wird nichts übertragen oder gespeichert.
      form.reset();
      form.hidden = true;
      const ok = document.getElementById(successId);
      ok.hidden = false; ok.focus();
      if (onSuccess) onSuccess();
    });
  }

  mockSubmit("checkout-form", "checkout-success", () => {
    const sum = document.getElementById("cart-total").textContent;
    const out = document.getElementById("order-sum");
    if (out) out.textContent = sum;
    store.set(CART_KEY, []);
    document.querySelectorAll(".cart-count").forEach((el) => { el.textContent = "0"; });
    document.getElementById("cart-list").innerHTML = "";
  });
  mockSubmit("contact-form", "contact-success");
  mockSubmit("newsletter-form", "newsletter-success");

  /* ---------- Bewegungsmarke ---------- */
  const playBtn = document.getElementById("play-bewegungsmarke");
  if (playBtn) {
    const svg = document.getElementById("bewegungsmarke");
    playBtn.addEventListener("click", () => {
      svg.classList.remove("play"); void svg.getBoundingClientRect(); svg.classList.add("play");
    });
  }
})();
