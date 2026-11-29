import { createBannerRenderer } from './banner-renderer';

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function enableBannerMotion(banner: HTMLElement) {
  const canvas = banner.querySelector<HTMLCanvasElement>('[data-banner-canvas]');
  const cloth = banner.querySelector<HTMLElement>('[data-banner-cloth]');
  if (!canvas || !cloth) return;
  const renderer = createBannerRenderer(canvas, cloth);
  if (!renderer) return;

  const listeners = new AbortController();
  const { signal } = listeners;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const frame = { centerX: .5, centerY: .52, pullX: 0, pullY: 0 };
  let grab: { id: number; x: number; y: number } | undefined;
  let targetX = 0;
  let targetY = 0;
  let velocityX = 0;
  let velocityY = 0;
  let scrollY = window.scrollY;
  let previousTime = 0;
  let animation = 0;

  function draw() {
    renderer!.draw(frame);
  }

  function resize() {
    if (!renderer!.resize()) return;
    draw();
    banner.setAttribute('data-banner-rendered', '');
  }

  function animate(now: number) {
    const step = previousTime ? clamp((now - previousTime) / 1000, 0, .032) : 1 / 60;
    previousTime = now;
    const drag = Math.exp(-6.2 * step);
    velocityX = (velocityX + (targetX - frame.pullX) * 124 * step) * drag;
    velocityY = (velocityY + (targetY - frame.pullY) * 124 * step) * drag;
    frame.pullX = clamp(frame.pullX + velocityX * step, -35, 35);
    frame.pullY = clamp(frame.pullY + velocityY * step, -25, 33);
    const moving = Math.hypot(targetX - frame.pullX, targetY - frame.pullY) > .15
      || Math.hypot(velocityX, velocityY) > 1;

    if (!moving) {
      frame.pullX = targetX;
      frame.pullY = targetY;
      animation = previousTime = velocityX = velocityY = 0;
    } else {
      animation = requestAnimationFrame(animate);
    }
    draw();
  }

  function wake() {
    if (!animation) animation = requestAnimationFrame(animate);
  }

  function track(event: PointerEvent) {
    const bounds = cloth!.getBoundingClientRect();
    frame.centerX = clamp((event.clientX - bounds.left) / bounds.width, .06, .94);
    frame.centerY = clamp((event.clientY - bounds.top) / bounds.height, .10, .90);
  }

  function release(event: PointerEvent) {
    if (grab?.id !== event.pointerId) return;
    grab = undefined;
    targetX = targetY = 0;
    banner.removeAttribute('data-banner-dragging');
    wake();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (motionPreference.matches || !event.isPrimary || event.button !== 0 || grab) return;
    grab = { id: event.pointerId, x: event.clientX, y: event.clientY };
    track(event);
    targetY = 6;
    banner.setAttribute('data-banner-dragging', '');
    canvas.setPointerCapture(event.pointerId);
    wake();
  }, { signal });

  canvas.addEventListener('pointermove', (event) => {
    if (grab?.id !== event.pointerId) return;
    track(event);
    targetX = clamp((event.clientX - grab.x) * .42, -28, 28);
    targetY = clamp(6 + (event.clientY - grab.y) * .75, -20, 28);
    wake();
  }, { signal });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(type, release, { signal });
  }

  window.addEventListener('scroll', () => {
    const next = window.scrollY;
    const delta = next - scrollY;
    scrollY = next;
    if (!delta || motionPreference.matches || grab) return;
    const bounds = banner.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;

    frame.centerX = .5;
    frame.centerY = .52;
    velocityY = clamp(velocityY + delta * 3.6, -220, 220);
    wake();
  }, { passive: true, signal });

  function stop() {
    const pointerId = grab?.id;
    grab = undefined;
    if (pointerId !== undefined && canvas!.hasPointerCapture(pointerId)) canvas!.releasePointerCapture(pointerId);
    cancelAnimationFrame(animation);
    animation = previousTime = targetX = targetY = velocityX = velocityY = 0;
    frame.pullX = frame.pullY = 0;
    banner.removeAttribute('data-banner-dragging');
  }

  function updatePreference() {
    banner.toggleAttribute('data-banner-motion', !motionPreference.matches);
    if (motionPreference.matches) {
      stop();
      draw();
    }
  }

  const sizes = new ResizeObserver(resize);
  sizes.observe(banner);
  sizes.observe(cloth);
  resize();
  updatePreference();
  motionPreference.addEventListener('change', updatePreference, { signal });
  canvas.addEventListener('webglcontextlost', () => {
    stop();
    sizes.disconnect();
    banner.removeAttribute('data-banner-rendered');
    banner.removeAttribute('data-banner-motion');
  }, { once: true, signal });

  return () => {
    listeners.abort();
    sizes.disconnect();
    stop();
    renderer.dispose();
    banner.removeAttribute('data-banner-rendered');
    banner.removeAttribute('data-banner-motion');
  };
}
