(() => {
  'use strict';

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // The initial loader is intentionally brief and never waits for remote services.
  const pageLoader = document.getElementById('site-loader');
  const hidePageLoader = () => pageLoader && pageLoader.classList.add('is-hidden');
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hidePageLoader, { once: true });
  } else {
    hidePageLoader();
  }
  window.addEventListener('load', hidePageLoader, { once: true });
  window.setTimeout(hidePageLoader, 6000);

  // Mobile navigation: click, Escape, outside click, and focus restoration.
  const menuButton = document.getElementById('menu-toggle');
  const nav = document.getElementById('site-navigation');
  const mobileQuery = window.matchMedia('(max-width: 800px)');
  function closeMenu(returnFocus = false) {
    if (!menuButton || !nav) return;
    menuButton.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
    if (returnFocus) menuButton.focus();
  }
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
      if (!open) nav.querySelector('a')?.focus({ preventScroll: true });
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a') && mobileQuery.matches) closeMenu();
    });
    document.addEventListener('click', event => {
      if (mobileQuery.matches && !nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') closeMenu(true);
    });
    const resetMenu = () => { if (!mobileQuery.matches) closeMenu(); };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', resetMenu);
    else mobileQuery.addListener(resetMenu);
  }

  // Shared top progress line and live feedback for every visible action button.
  const progress = document.createElement('div');
  progress.className = 'site-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  const live = document.createElement('div');
  live.className = 'site-action-toast';
  live.id = 'site-action-toast';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  document.body.appendChild(live);

  let progressTimer = 0;
  let toastTimer = 0;
  function toast(message) {
    live.textContent = message;
    live.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => live.classList.remove('is-visible'), 1900);
  }
  function startProgress() {
    progress.classList.remove('is-done');
    progress.classList.add('is-active');
    window.clearTimeout(progressTimer);
    progressTimer = window.setTimeout(() => progress.classList.add('is-done'), 9000);
  }
  function stopProgress() {
    window.clearTimeout(progressTimer);
    progress.classList.add('is-done');
    window.setTimeout(() => progress.classList.remove('is-active', 'is-done'), 250);
  }

  // Button actions receive an immediate spinner. Async handlers that disable a
  // button keep its spinner until they re-enable it; local actions finish quickly.
  function setButtonBusy(button) {
    if (!button || button.disabled || button.dataset.noActionFeedback === 'true' || button.id === 'menu-toggle') return;
    if (button.dataset.actionBusy === 'true') return;
    button.dataset.actionBusy = 'true';
    button.setAttribute('aria-busy', 'true');
    button.classList.add('is-busy');

    let done = false;
    let observer;
    const finish = () => {
      if (done) return;
      done = true;
      observer?.disconnect();
      button.removeAttribute('aria-busy');
      button.classList.remove('is-busy');
      delete button.dataset.actionBusy;
      if (button.__finishActionFeedback === finish) delete button.__finishActionFeedback;
    };
    button.__finishActionFeedback = finish;
    // Let the actual page-specific click handler run before observing state.
    window.setTimeout(() => {
      if (button.disabled) {
        observer = new MutationObserver(() => { if (!button.disabled) finish(); });
        observer.observe(button, { attributes: true, attributeFilter: ['disabled'] });
      } else {
        window.setTimeout(finish, 480);
      }
    }, 0);
    // A missing or broken handler must never leave a spinner forever.
    window.setTimeout(finish, 25000);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button, [role="button"]');
    if (button) {
      setButtonBusy(button);
      return;
    }
    const link = event.target.closest('a[href]');
    if (!link) return;
    const raw = link.getAttribute('href') || '';
    if (!raw || raw.startsWith('#') || link.hasAttribute('download')) return;
    let destination;
    try { destination = new URL(link.href, window.location.href); } catch (_) { return; }
    if (destination.origin === window.location.origin && destination.pathname === window.location.pathname && destination.hash) return;
    if (link.target === '_blank' || destination.origin !== window.location.origin) {
      toast('Opening link…');
      return;
    }
    startProgress();
  }, true);

  document.addEventListener('submit', event => {
    const submitter = event.submitter;
    if (submitter) setButtonBusy(submitter);
    toast('Submitting…');
  }, true);

  // Page-specific asynchronous tools call these methods when their real work
  // completes, including controls that correctly remain disabled afterwards.
  window.APOCUI = {
    start(message) { startProgress(); if (message) toast(message); },
    finish() { stopProgress(); },
    finishButton(button) { if (button && typeof button.__finishActionFeedback === 'function') button.__finishActionFeedback(); }
  };

  window.addEventListener('pageshow', stopProgress);
  window.addEventListener('pagehide', () => progress.classList.add('is-active'));

  // Native controls should always give visual feedback when focused.
  document.querySelectorAll('button, input, select, textarea, a').forEach(element => {
    element.addEventListener('pointerdown', () => element.classList.add('was-pointer-activated'), { passive: true });
    element.addEventListener('blur', () => element.classList.remove('was-pointer-activated'));
  });
})();
