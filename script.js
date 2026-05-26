/* ==========================================================================
   Pelephone+ Landing — Vanilla JS
   - UTM / gclid auto-capture
   - Israeli phone validation
   - Multi-form submission with loading/success/error states
   - Exit-intent modal (desktop) + scroll fallback (mobile)
   - Cookie consent
   - FAQ accordion (native <details>)
   - Reveal-on-scroll animations
   - Sticky header on scroll
   ========================================================================== */

(function () {
  'use strict';

  // ---------- Config ----------
  const CONFIG = {
    WEBHOOK_URL: 'https://example.com/webhook',
    THANK_YOU_URL: 'thank-you.html',
    TRACKING_KEY: 'pp_tracking_v1',
    COOKIE_KEY: 'pp_cookie_consent_v1',
    EXIT_SEEN_KEY: 'pp_exit_seen_v1',
    UTM_FIELDS: [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_content',
      'utm_term',
      'gclid',
      'fbclid',
      'campaign_id',
      'click_id'
    ],
    MOBILE_BREAKPOINT: 768
  };

  // ---------- Utilities ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const safeStorage = {
    get(key, fallback = null, store = 'session') {
      try {
        const s = store === 'local' ? localStorage : sessionStorage;
        const raw = s.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) { return fallback; }
    },
    set(key, value, store = 'session') {
      try {
        const s = store === 'local' ? localStorage : sessionStorage;
        s.setItem(key, JSON.stringify(value));
        return true;
      } catch (_) { return false; }
    }
  };

  // ---------- Tracking: capture UTM/gclid/fbclid ----------
  function captureTracking() {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    const cached = safeStorage.get(CONFIG.TRACKING_KEY, {}, 'session') || {};

    const data = { ...cached };

    CONFIG.UTM_FIELDS.forEach((key) => {
      const v = params.get(key);
      if (v) data[key] = v;
    });

    if (!data.referrer && document.referrer) data.referrer = document.referrer;
    data.landing_page = data.landing_page || window.location.href;

    safeStorage.set(CONFIG.TRACKING_KEY, data, 'session');
    return data;
  }

  function applyTrackingToForm(form, trackingData) {
    Object.keys(trackingData).forEach((key) => {
      const input = form.querySelector(`input[name="${key}"]`);
      if (input && !input.value) input.value = trackingData[key] || '';
    });
  }

  // ---------- Validation ----------
  // Israeli mobile phone validator.
  // Accepts formats: 0501234567, 050-1234567, 0521234567, 050 1234567 etc.
  // Allowed mobile prefixes: 050, 051, 052, 053, 054, 055, 056, 058, 059
  // (kept inclusive: any 05X is allowed)
  function normalizePhone(raw) {
    return (raw || '').replace(/[\s\-()_.]/g, '');
  }

  function isValidIsraeliMobile(raw) {
    const v = normalizePhone(raw);
    return /^05\d{8}$/.test(v);
  }

  function isValidName(raw) {
    const v = (raw || '').trim();
    if (v.length < 2) return false;
    // Allow Hebrew, Latin, spaces, apostrophe, hyphen
    return /^[A-Za-z\u0590-\u05FF '\-]{2,40}$/.test(v);
  }

  // ---------- Field error helpers ----------
  function showFieldError(input, message) {
    const wrap = input.closest('.field');
    if (!wrap) return;
    wrap.classList.add('is-invalid');
    wrap.classList.remove('is-valid');
    const msg = wrap.querySelector('.field-error');
    if (msg) msg.textContent = message || '';
    input.setAttribute('aria-invalid', 'true');
  }

  function clearFieldError(input) {
    const wrap = input.closest('.field');
    if (!wrap) return;
    wrap.classList.remove('is-invalid');
    wrap.classList.add('is-valid');
    const msg = wrap.querySelector('.field-error');
    if (msg) msg.textContent = '';
    input.removeAttribute('aria-invalid');
  }

  // ---------- Form submission ----------
  async function submitForm(form, statusEl, button) {
    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    const consentInput = form.querySelector('input[name="consent"]');

    let valid = true;

    if (!nameInput || !isValidName(nameInput.value)) {
      showFieldError(nameInput, 'יש להזין שם מלא תקין (לפחות 2 תווים)');
      valid = false;
    } else {
      clearFieldError(nameInput);
    }

    if (!phoneInput || !isValidIsraeliMobile(phoneInput.value)) {
      showFieldError(phoneInput, 'מספר טלפון נייד לא תקין. דוגמה: 050-0000000');
      valid = false;
    } else {
      clearFieldError(phoneInput);
    }

    if (!consentInput || !consentInput.checked) {
      showFieldError(consentInput, 'יש לאשר את תנאי הפרטיות לפני שליחה');
      valid = false;
    } else {
      clearFieldError(consentInput);
    }

    if (!valid) {
      const firstInvalid = form.querySelector('.is-invalid input, .is-invalid');
      if (firstInvalid && typeof firstInvalid.focus === 'function') {
        firstInvalid.focus({ preventScroll: false });
      }
      return;
    }

    // Loading state
    button.setAttribute('data-loading', 'true');
    button.disabled = true;
    if (statusEl) {
      statusEl.className = 'form-status';
      statusEl.textContent = '';
    }

    // Build payload
    const formData = new FormData(form);
    const payload = {};
    formData.forEach((value, key) => {
      if (key === 'phone') value = normalizePhone(value);
      payload[key] = value;
    });
    payload.timestamp = new Date().toISOString();
    payload.user_agent = navigator.userAgent;
    payload.locale = navigator.language || 'he-IL';

    try {
      // Fire-and-forget pattern: don't block the user on webhook failures.
      // Use AbortController to bound the wait.
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      await fetch(CONFIG.WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
        keepalive: true
      }).catch(() => { /* swallow — placeholder webhook */ });

      clearTimeout(timeout);

      if (statusEl) {
        statusEl.className = 'form-status is-success';
        statusEl.textContent = 'נרשם בהצלחה — מעבירים אתכם...';
      }

      // Small delay so user sees success state
      setTimeout(() => {
        const u = new URL(CONFIG.THANK_YOU_URL, window.location.href);
        // pass tracking forward
        const tracking = safeStorage.get(CONFIG.TRACKING_KEY, {}, 'session') || {};
        Object.entries(tracking).forEach(([k, v]) => {
          if (v) u.searchParams.set(k, v);
        });
        window.location.href = u.toString();
      }, 700);
    } catch (err) {
      if (statusEl) {
        statusEl.className = 'form-status is-error';
        statusEl.textContent = 'שגיאה בשליחה. אנא נסו שוב או חייגו אלינו.';
      }
      button.removeAttribute('data-loading');
      button.disabled = false;
    }
  }

  function attachForm(form, tracking) {
    if (!form) return;

    applyTrackingToForm(form, tracking);

    const button = form.querySelector('[data-submit]');
    const statusEl = form.querySelector('[data-form-status]');

    // Live validation
    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    const consentInput = form.querySelector('input[name="consent"]');

    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        // light auto-format: strip non-digits, keep optional dash after 3rd digit
        let v = phoneInput.value.replace(/[^\d]/g, '').slice(0, 10);
        if (v.length > 3) v = v.slice(0, 3) + '-' + v.slice(3);
        phoneInput.value = v;
      });
      phoneInput.addEventListener('blur', () => {
        if (!phoneInput.value) return;
        if (!isValidIsraeliMobile(phoneInput.value)) {
          showFieldError(phoneInput, 'מספר טלפון נייד לא תקין. דוגמה: 050-0000000');
        } else clearFieldError(phoneInput);
      });
    }

    if (nameInput) {
      nameInput.addEventListener('blur', () => {
        if (!nameInput.value) return;
        if (!isValidName(nameInput.value)) {
          showFieldError(nameInput, 'יש להזין שם מלא תקין');
        } else clearFieldError(nameInput);
      });
    }

    if (consentInput) {
      consentInput.addEventListener('change', () => {
        if (consentInput.checked) clearFieldError(consentInput);
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitForm(form, statusEl, button);
    });
  }

  // ---------- Header scroll state ----------
  function initHeaderScroll() {
    const header = $('#header');
    if (!header) return;
    let ticking = false;
    const update = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  // ---------- Reveal on scroll ----------
  function initReveal() {
    const selectors = [
      '.section-head',
      '.hero-content',
      '.hero-form-wrap',
      '.pkg-card',
      '.benefit',
      '.trust-item',
      '.faq-item',
      '.final-cta-content',
      '.final-cta-grid > form'
    ];
    const items = $$(selectors.join(','));
    if (!('IntersectionObserver' in window) || items.length === 0) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    items.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  // ---------- Exit intent ----------
  function initExitIntent() {
    const modal = $('#exit-modal');
    if (!modal) return;

    const seen = safeStorage.get(CONFIG.EXIT_SEEN_KEY, false, 'session');
    if (seen) return;

    let triggered = false;

    const open = () => {
      if (triggered) return;
      triggered = true;
      safeStorage.set(CONFIG.EXIT_SEEN_KEY, true, 'session');
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      const first = modal.querySelector('input[name="name"]');
      setTimeout(() => first && first.focus(), 80);
    };

    const close = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
    };

    // Desktop: mouseleave from top
    const onMouseLeave = (e) => {
      if (e.clientY <= 0 && (e.relatedTarget === null || e.relatedTarget === undefined)) {
        open();
      }
    };

    // Mobile fallback: scroll-up after meaningful scroll
    let lastY = window.scrollY;
    let maxY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > maxY) maxY = y;
      if (maxY > window.innerHeight * 0.6 && (lastY - y) > 60) {
        open();
      }
      lastY = y;
    };

    if (window.innerWidth > CONFIG.MOBILE_BREAKPOINT) {
      document.addEventListener('mouseleave', onMouseLeave);
    } else {
      // also fire on visibilitychange in mobile (user about to switch tab/leave)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') open();
      });
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Close handlers
    $$('[data-close-modal]', modal).forEach((el) => el.addEventListener('click', close));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) close();
    });
  }

  // ---------- Cookie consent ----------
  function initCookieConsent() {
    const bar = $('#cookie-bar');
    if (!bar) return;
    const saved = safeStorage.get(CONFIG.COOKIE_KEY, null, 'local');
    if (saved) return;

    // Show after a short delay so it doesn't compete with hero
    setTimeout(() => { bar.hidden = false; }, 800);

    $$('[data-cookie]', bar).forEach((btn) => {
      btn.addEventListener('click', () => {
        const decision = btn.getAttribute('data-cookie');
        safeStorage.set(CONFIG.COOKIE_KEY, { decision, ts: Date.now() }, 'local');
        bar.hidden = true;
      });
    });
  }

  // ---------- Smooth anchor scroll with header offset ----------
  function initSmoothAnchors() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const headerH = ($('#header')?.offsetHeight || 0) + 8;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH;
      window.scrollTo({ top, behavior: 'smooth' });
      // Move focus for a11y after scroll
      setTimeout(() => {
        const focusable = target.querySelector('input, button, a, [tabindex]');
        if (focusable) focusable.focus({ preventScroll: true });
      }, 500);
    });
  }

  // ---------- Footer year ----------
  function initFooterYear() {
    const el = $('#year');
    if (el) el.textContent = new Date().getFullYear();
  }

  // ---------- Init ----------
  function init() {
    const tracking = captureTracking();

    $$('form.lead-form').forEach((form) => attachForm(form, tracking));

    initHeaderScroll();
    initReveal();
    initExitIntent();
    initCookieConsent();
    initSmoothAnchors();
    initFooterYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
