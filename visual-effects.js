const ambientEffects = document.querySelector('.ambient-effects');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (ambientEffects && finePointer.matches && !reducedMotion.matches) {
  let pointerFramePending = false;

  window.addEventListener('pointermove', event => {
    if (pointerFramePending) return;
    pointerFramePending = true;

    window.requestAnimationFrame(() => {
      ambientEffects.style.setProperty('--pointer-x', `${(event.clientX / window.innerWidth) * 100}%`);
      ambientEffects.style.setProperty('--pointer-y', `${(event.clientY / window.innerHeight) * 100}%`);
      pointerFramePending = false;
    });
  }, { passive: true });

  document.querySelectorAll('.glass-card:not(.experience-card)').forEach(card => {
    card.classList.add('tilt-enabled');

    card.addEventListener('pointermove', event => {
      const bounds = card.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const horizontalPosition = (event.clientX - bounds.left) / bounds.width;
      const verticalPosition = (event.clientY - bounds.top) / bounds.height;
      const tiltX = (0.5 - verticalPosition) * 6;
      const tiltY = (horizontalPosition - 0.5) * 6;

      card.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
      card.classList.add('is-tilting');
    }, { passive: true });

    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    });
  });
}
