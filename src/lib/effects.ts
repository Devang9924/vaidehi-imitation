/**
 * Page-wide pointer and scroll effects. One listener each, applied once per frame:
 * - --page-progress on <html> drives the gold line at the top
 * - --rx/--ry/--mx/--my on the hovered .tilt card drive its lean and light
 */
export function initPageEffects(): () => void {
  const root = document.documentElement;
  let scrollFrame = 0;

  const onScroll = () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty('--page-progress', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    });
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const canTilt =
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let card: HTMLElement | null = null;
  let tiltFrame = 0;

  const release = () => {
    card?.style.removeProperty('--rx');
    card?.style.removeProperty('--ry');
    card = null;
  };

  const onMove = (e: PointerEvent) => {
    const next = (e.target as Element | null)?.closest?.<HTMLElement>('.tilt') ?? null;
    if (next !== card) release();
    card = next;
    if (!next || tiltFrame) return;
    tiltFrame = requestAnimationFrame(() => {
      tiltFrame = 0;
      if (!card) return;
      const box = card.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = (e.clientY - box.top) / box.height;
      card.style.setProperty('--ry', `${((x - 0.5) * 9).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
  };

  if (canTilt) window.addEventListener('pointermove', onMove, { passive: true });

  return () => {
    cancelAnimationFrame(scrollFrame);
    cancelAnimationFrame(tiltFrame);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('pointermove', onMove);
    release();
  };
}
