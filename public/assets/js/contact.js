/**
 * Contact form → /api/contact.php
 * The same rules are checked here (fast feedback) and on the server (real protection).
 *
 * Expected HTML: <form id="contact-form"> with inputs name, email, message, a hidden
 * honeypot input name="website", a submit button and <p class="form-status">.
 */
import { t } from './i18n.js?v=dev';

const RULES = {
  name: (v) => (v.length >= 2 && v.length <= 80 ? null : 'name_length'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 160 ? null : 'email_invalid'),
  message: (v) => (v.length >= 10 && v.length <= 3000 ? null : 'message_length'),
};

function showErrors(form, errors) {
  Object.keys(RULES).forEach((field) => {
    const input = form.elements[field];
    const box = form.querySelector(`[data-error-for="${field}"]`);
    const code = errors[field];
    input.setAttribute('aria-invalid', code ? 'true' : 'false');
    if (box) box.textContent = code ? t(`contact.errors.${code}`) : '';
  });
  const first = Object.keys(RULES).find((f) => errors[f]);
  if (first) form.elements[first].focus();
}

export function initContact() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const button = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      message: form.elements.message.value.trim(),
      website: form.elements.website.value, // honeypot, normally empty
    };

    const errors = {};
    Object.entries(RULES).forEach(([f, check]) => {
      const err = check(data[f]);
      if (err) errors[f] = err;
    });
    showErrors(form, errors);
    if (Object.keys(errors).length) return;

    button.disabled = true;
    status.className = 'form-status';
    status.textContent = t('contact.sending');
    try {
      const res = await fetch('/api/contact.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        form.reset();
        status.className = 'form-status ok';
        status.textContent = t('contact.sent');
      } else if (res.status === 422 && body.errors) {
        showErrors(form, body.errors);
        status.textContent = '';
      } else {
        status.className = 'form-status err';
        status.textContent = t(res.status === 429 ? 'contact.errors.too_many' : 'contact.errors.generic');
      }
    } catch (err) {
      status.className = 'form-status err';
      status.textContent = t('contact.errors.offline');
    } finally {
      button.disabled = false;
    }
  });
}
