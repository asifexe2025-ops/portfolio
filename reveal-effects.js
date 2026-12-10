const reducedMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const revealSelector = '.reveal, .project-details-page .section-heading, .project-details-page .project-detail';
const scrollProgressBar = document.getElementById('scrollProgressBar');
const trackedRevealElements = new Set();
const supportsRevealObserver = 'IntersectionObserver' in window;
let revealObserver = null;
let scheduleScrollProgressUpdate = () => {};

function registerRevealElements(root = document) {
  root.querySelectorAll(revealSelector).forEach(element => {
    if (trackedRevealElements.has(element)) return;
    element.classList.add('reveal');
    trackedRevealElements.add(element);

    if (reducedMotionPreference.matches || !supportsRevealObserver) {
      element.classList.add('visible');
      return;
    }

    element.style.setProperty('--reveal-delay', `${((trackedRevealElements.size - 1) % 4) * 70}ms`);
    revealObserver.observe(element);
  });
}

function removeRevealElements(root) {
  root.querySelectorAll(revealSelector).forEach(element => {
    if (revealObserver) revealObserver.unobserve(element);
    trackedRevealElements.delete(element);
  });
}

if (supportsRevealObserver && !reducedMotionPreference.matches) {
  const isMobileViewport = window.matchMedia('(max-width: 760px)').matches;
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      entry.target.classList.toggle('visible', entry.isIntersecting);
    });
  }, {
    threshold: isMobileViewport ? 0.06 : 0.12,
    rootMargin: '0px 0px -6% 0px'
  });
}

registerRevealElements();

window.addEventListener('portfolio:contentchange', event => {
  registerRevealElements(event.detail || document);
  if (scrollProgressBar) scheduleScrollProgressUpdate();
});

window.addEventListener('portfolio:contentremove', event => {
  if (event.detail) removeRevealElements(event.detail);
  if (scrollProgressBar) scheduleScrollProgressUpdate();
});

window.addEventListener('pageshow', event => {
  if (scrollProgressBar) scheduleScrollProgressUpdate();
  if (!event.persisted || !revealObserver) return;

  trackedRevealElements.forEach(element => {
    revealObserver.unobserve(element);
    element.classList.remove('visible');
    revealObserver.observe(element);
  });
});

if (scrollProgressBar) {
  let scrollFramePending = false;
  const updateScrollProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    scrollProgressBar.style.transform = `scaleX(${progress})`;
    scrollFramePending = false;
  };

  scheduleScrollProgressUpdate = () => {
    if (scrollFramePending) return;
    scrollFramePending = true;
    window.requestAnimationFrame(updateScrollProgress);
  };

  window.addEventListener('scroll', scheduleScrollProgressUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollProgressUpdate, { passive: true });
  window.addEventListener('load', scheduleScrollProgressUpdate, { once: true });
  updateScrollProgress();
}
