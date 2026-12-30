/* SmartAnalyticsStudio — purchase guide only. No payment settings are modified. */
(() => {
  'use strict';
  const notice = document.getElementById('journeyNotice');
  const title = document.getElementById('journeyNoticeTitle');
  const description = document.getElementById('journeyNoticeText');
  const paymentLead = document.getElementById('journeyPayLead');
  const track = document.getElementById('journeyTrack');
  const statusButton = document.getElementById('statusBtn');

  // Reuse the original Order Status action and modal.
  track.addEventListener('click', () => statusButton.click());
  function showNotice(heading, copy, lead) {
    title.textContent = heading;
    description.textContent = copy;
    paymentLead.textContent = lead;
    notice.hidden = false;
  }

  const sampleCopy = 'You can still explore ebooks and read available free samples.';
  const liveOrigin = 'https://smartanalyticsstudio.pages.dev';
  const isPreview = location.protocol === 'https:' &&
    /^[a-z0-9-]+\.smartanalyticsstudio\.pages\.dev$/.test(location.hostname);

  if (isPreview) {
    // Preview checkout is already disabled by the existing store script.
    showNotice('Checkout is off in preview.', sampleCopy, 'When checkout is available,');
  } else if (location.origin === liveOrigin) {
    let pending = false;
    let lastCheck = 0;
    async function refreshCheckoutNotice() {
      if (pending) return;
      pending = true;
      lastCheck = Date.now();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      try {
        const response = await fetch('https://smartanalyticsstudio-backend.smartanalyticsstudio.workers.dev/payment-settings', {
          method: 'GET', cache: 'no-store', signal: controller.signal
        });
        if (!response.ok) throw new Error('Checkout status unavailable');
        const settings = await response.json();
        if (settings.checkout_enabled === true) {
          notice.hidden = true;
          paymentLead.textContent = 'At checkout,';
        } else if (settings.checkout_enabled === false) {
          showNotice('Checkout is temporarily closed.', sampleCopy, 'When checkout reopens,');
        } else {
          throw new Error('Invalid checkout status');
        }
      } catch {
        showNotice('Checkout status is unavailable.', 'Please check again later. You can still explore available ebooks and free samples.', 'When checkout is available,');
      } finally {
        clearTimeout(timeout);
        pending = false;
      }
    }
    refreshCheckoutNotice();
    // Refresh after returning to a previously visited page or tab.
    addEventListener('pageshow', event => {
      if (event.persisted) refreshCheckoutNotice();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && Date.now() - lastCheck >= 60000) refreshCheckoutNotice();
    });
  }

  // Brief icon motion as the cards enter the viewport. Respect reduced motion;
  // the animation stops automatically, without changing the hero's controls.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('sas-journey--visible');
          observer.unobserve(entry.target);
        }
      }
    }, {threshold: 0.25});
    document.querySelectorAll('.sas-journey__steps article').forEach(card => observer.observe(card));
  }
})();
