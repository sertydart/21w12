(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Scroll reveal */
  const revealEls = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* Sticky horizontal gallery: vertical scroll drives the track, drag adds control */
  const works = document.getElementById('works');
  const track = works && works.querySelector('.works__track');
  const viewport = works && works.querySelector('.works__viewport');
  if (!works || !track || !viewport) return;

  const desktop = matchMedia('(min-width: 900px)');
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  let distance = 0;
  let x = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragStartPos = 0;
  let layoutRaf = 0;

  const setX = (value) => {
    x = value;
    track.style.transform = `translate3d(${-value}px, 0, 0)`;
  };

  const scrollX = () => {
    const total = works.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    const progress = clamp(-works.getBoundingClientRect().top / total, 0, 1);
    return progress * distance;
  };

  const layout = () => {
    if (!desktop.matches || reduceMotion) {
      works.style.height = '';
      track.style.transform = '';
      distance = 0;
      return;
    }
    works.style.height = '';
    distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
    works.style.height = distance > 0 ? `${distance + window.innerHeight}px` : '';
    setX(scrollX());
  };

  const scheduleLayout = () => {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(() => {
      layoutRaf = 0;
      layout();
    });
  };

  window.addEventListener('scroll', () => {
    if (!desktop.matches || reduceMotion || dragging) return;
    setX(scrollX());
  }, { passive: true });

  window.addEventListener('resize', scheduleLayout);
  desktop.addEventListener('change', scheduleLayout);
  layout();

  track.addEventListener('pointerdown', (e) => {
    if (!desktop.matches || reduceMotion || e.button !== 0 || distance <= 0) return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartPos = x;
    track.classList.add('is-dragging');
    track.setPointerCapture(e.pointerId);
  });

  track.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    setX(clamp(dragStartPos + (dragStartX - e.clientX), 0, distance));
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove('is-dragging');
    const total = works.offsetHeight - window.innerHeight;
    if (total <= 0 || distance <= 0) return;
    // Пересчитываем позицию страницы, чтобы галерея не «прыгнула»
    const top = window.scrollY + works.getBoundingClientRect().top;
    window.scrollTo({ top: top + (x / distance) * total });
  };

  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  track.addEventListener('dragstart', (e) => e.preventDefault());
})();
