'use strict';

const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');

if (motionAllowed.matches && 'IntersectionObserver' in window) {
  const covers = document.querySelectorAll('.project .cover, .contact-panel');
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace('is-waiting', 'is-revealing');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .12 });

  for (const cover of covers) {
    if (cover.getBoundingClientRect().top < window.innerHeight) continue;
    cover.classList.add('is-waiting');
    reveal.observe(cover);
  }

  motionAllowed.addEventListener('change', () => {
    if (motionAllowed.matches) return;
    reveal.disconnect();
    covers.forEach((cover) => cover.classList.remove('is-waiting', 'is-revealing'));
  });
}
