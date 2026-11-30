/** Scrub the embedded sketch with horizontal pointer movement without autoplay or runtime dependencies. */
export const sketchScrollScript = `
(() => {
  const cover = document.querySelector('.henry-cover');
  const video = document.querySelector('.sketch-art video');
  if (!cover || !video) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 1024px)');
  let frame = 0;
  let seeking = false;
  let target = 0;
  let progress = 0.5;

  let initialized = false;
  let lastTime = 0;
  let displayed = 0.5;
  function update(now) {
    frame = 0;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    video.pause();
    const end = Math.max(0, video.duration - 1 / 60);
    const stationary = reduceMotion.matches || !desktop.matches;
    const goal = stationary ? 0.5 : progress;
    const elapsed = lastTime ? Math.min(50, Math.max(1, now - lastTime)) : 16.67;
    lastTime = now;
    // Ease the desired pose independently of the decoder, rather than jumping
    // from the last decoded frame whenever a seek finishes.
    displayed += (goal - displayed) * (1 - Math.exp(-elapsed / 180));
    if (stationary || Math.abs(goal - displayed) < 0.001) displayed = goal;
    target = displayed * end;
    if (!seeking && (!initialized || Math.abs(video.currentTime - target) >= 1 / 120)) {
      seeking = true;
      initialized = true;
      video.currentTime = target;
    }
    if (Math.abs(goal - displayed) >= 0.001) schedule();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  video.addEventListener('seeked', () => { seeking = false; schedule(); });
  video.addEventListener('loadedmetadata', schedule);
  video.addEventListener('error', () => { seeking = false; });
  cover.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = cover.getBoundingClientRect();
    progress = Math.min(1, Math.max(0, (event.clientX - bounds.left) / Math.max(1, bounds.width)));
    schedule();
  }, { passive: true });
  cover.addEventListener('pointerleave', () => { progress = 0.5; schedule(); });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('blur', () => { progress = 0.5; schedule(); });
  reduceMotion.addEventListener('change', schedule);
  desktop.addEventListener('change', schedule);
  schedule();
})();

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
  const observer = new window.IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  document.querySelectorAll('.organization, .section-heading').forEach(element => {
    element.classList.add('scroll-reveal');
    observer.observe(element);
  });
  reduceMotion.addEventListener('change', () => {
    if (!reduceMotion.matches) return;
    observer.disconnect();
    document.querySelectorAll('.scroll-reveal').forEach(element => element.classList.add('is-visible'));
  });
})();
`;
