/**
 * CampusConnect — Shared Auth & Landing UI Behavior
 * Connects login and forgot-password forms to the backend session API.
 */
(() => {
  'use strict';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function getApiBase() {
    if (window.CampusAPI && window.CampusAPI.API_BASE) {
      return window.CampusAPI.API_BASE;
    }
    if (window.location.port === '5000') return '/api';
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const host = window.location.hostname || 'localhost';
    return `${protocol}//${host}:5000/api`;
  }

  async function apiPost(path, body) {
    if (window.CampusAPI) {
      return window.CampusAPI.request(path, { method: 'POST', body });
    }
    const res = await fetch(`${getApiBase()}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || data.success === false) {
      const err = new Error(data.message || 'Request failed.');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  /**
   * Toggle input type between 'password' and 'text' for password fields.
   */
  function initVisibilityToggles() {
    const toggleButtons = document.querySelectorAll('.toggle-visibility-btn[data-toggle-target]');

    toggleButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-target');
        const input = document.getElementById(targetId);
        if (!input) return;

        const isVisible = input.type === 'text';
        input.type = isVisible ? 'password' : 'text';
        btn.setAttribute('aria-pressed', String(!isVisible));
        btn.setAttribute('aria-label', `${isVisible ? 'Show' : 'Hide'} password`);
      });
    });
  }

  /**
   * Validate a single form control and return its error message (empty string if valid).
   */
  function getFieldError(control) {
    const value = control.value.trim();
    const requiredMsg = control.getAttribute('data-required-msg') || 'This field is required.';

    if (control.hasAttribute('required') && value === '') {
      return requiredMsg;
    }

    if (control.name === 'officialEmail' && value !== '' && !EMAIL_REGEX.test(value)) {
      return 'Please enter a valid official email address.';
    }

    if (control.name === 'password' && value.length > 0 && value.length < 8) {
      return 'Password must be at least 8 characters long.';
    }

    return '';
  }

  /**
   * Apply error or valid visual state to a field group.
   */
  function renderFieldState(control, errorMessage) {
    const group = control.closest('.field-group');
    if (!group) return;

    const errorEl = group.querySelector('.field-error');
    if (errorMessage) {
      group.classList.add('has-error');
      group.classList.remove('is-valid');
      control.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        control.setAttribute('aria-describedby', errorEl.id);
        errorEl.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="flex-shrink:0">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"></circle>
            <path d="M12 7V13M12 16.5V17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path>
          </svg>
          <span>${errorMessage}</span>
        `;
      }
    } else {
      group.classList.remove('has-error');
      group.classList.add('is-valid');
      control.removeAttribute('aria-invalid');
      if (errorEl) {
        errorEl.textContent = '';
      }
    }
  }

  function showBanner(type, title, message, ids = {}) {
    const banner = document.getElementById(ids.banner || 'form-status-banner');
    const titleEl = document.getElementById(ids.title || 'status-banner-title');
    const textEl = document.getElementById(ids.text || 'status-banner-text');
    if (!banner || !titleEl || !textEl) return;

    banner.className = `status-banner is-visible is-${type}`;
    titleEl.textContent = title;
    textEl.textContent = message;
  }

  function hideBanner(bannerId = 'form-status-banner') {
    const banner = document.getElementById(bannerId);
    if (banner) {
      banner.className = 'status-banner';
    }
  }

  /**
   * Shared live + submit validation wiring for login and reset forms.
   */
  function wireFormValidation(form, onValidSubmit) {
    const controls = Array.from(form.querySelectorAll('.form-control'));
    const touched = new Set();

    controls.forEach((control) => {
      control.addEventListener('blur', () => {
        touched.add(control.id);
        renderFieldState(control, getFieldError(control));
      });

      control.addEventListener('input', () => {
        if (touched.has(control.id)) {
          renderFieldState(control, getFieldError(control));
        }
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      hideBanner();

      let firstInvalidControl = null;
      controls.forEach((control) => {
        touched.add(control.id);
        const errorMsg = getFieldError(control);
        renderFieldState(control, errorMsg);
        if (errorMsg && !firstInvalidControl) {
          firstInvalidControl = control;
        }
      });

      if (firstInvalidControl) {
        firstInvalidControl.focus();
        return;
      }

      onValidSubmit(form);
    });
  }

  /**
   * Real authentication login form submit handler.
   */
  function initLoginForms() {
    const loginForms = document.querySelectorAll('.login-form[data-auth-role]');
    loginForms.forEach((form) => {
      const role = form.getAttribute('data-auth-role');
      const redirectUrl = form.getAttribute('data-redirect');
      const submitBtn = form.querySelector('button[type="submit"]');

      wireFormValidation(form, async () => {
        const email = form.querySelector('input[name="officialEmail"]').value.trim();
        const password = form.querySelector('input[name="password"]').value;

        if (submitBtn) submitBtn.disabled = true;

        try {
          await apiPost('/auth/login', { email, password, role });

          showBanner(
            'success',
            `Signed in as ${role}`,
            `Opening your CampusConnect ${role} Dashboard...`
          );

          if (redirectUrl) {
            window.setTimeout(() => {
              window.location.href = redirectUrl;
            }, 350);
          }
        } catch (err) {
          showBanner('error', 'Sign In Failed', err.message || 'Invalid email or password.');
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    });
  }

  /**
   * Forgot Password modal behavior on login pages.
   */
  function initForgotPasswordModal() {
    const modal = document.getElementById('forgot-password-modal');
    const openBtn = document.querySelector('[data-forgot-password]');
    const forgotForm = document.getElementById('forgot-password-form');
    if (!modal || !openBtn) return;

    const closeModal = () => modal.classList.remove('is-open');

    openBtn.addEventListener('click', () => {
      hideBanner('forgot-status-banner');
      modal.classList.add('is-open');
    });

    modal.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });

    if (forgotForm) {
      wireFormValidation(forgotForm, async () => {
        const email = forgotForm.querySelector('input[name="officialEmail"]').value.trim();
        const bannerIds = {
          banner: 'forgot-status-banner',
          title: 'forgot-status-title',
          text: 'forgot-status-text',
        };
        try {
          const result = await apiPost('/auth/forgot-password', { email });
          const devTokenInfo = result?.data?.resetToken
            ? ` (Dev reset token: ${result.data.resetToken})`
            : '';
          showBanner(
            'success',
            'Reset Request Processed',
            `${result.message || `If an account exists for ${email}, reset instructions have been issued.`}${devTokenInfo}`,
            bannerIds
          );
        } catch (err) {
          showBanner('error', 'Request Failed', err.message || 'Unable to process request.', bannerIds);
        }
      });
    }
  }

  /**
   * Mobile navigation drawer toggle on landing page.
   */
  function initLandingMobileNav() {
    const toggleBtn = document.getElementById('landing-menu-toggle');
    const drawer = document.getElementById('landing-mobile-drawer');
    if (!toggleBtn || !drawer) return;

    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initVisibilityToggles();
    initLoginForms();
    initForgotPasswordModal();
    initLandingMobileNav();
  });
})();
