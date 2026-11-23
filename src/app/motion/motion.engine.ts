import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MotionEngine {
  private readonly media = window.matchMedia('(prefers-reduced-motion: reduce)');
  readonly reduced = signal(this.media.matches);

  constructor() {
    this.media.addEventListener('change', (event) => this.reduced.set(event.matches));
  }

  viewTransition(update: () => void): void {
    if (this.reduced() || typeof document.startViewTransition !== 'function') {
      update();
      return;
    }
    document.startViewTransition(() => update());
  }

  count(to: number, onFrame: (value: number) => void, duration = 700): () => void {
    if (this.reduced()) {
      onFrame(to);
      return () => undefined;
    }

    const start = performance.now();
    let frame = 0;
    const step = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      onFrame(Math.round(to * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }

  ripple(host: HTMLElement, event: PointerEvent): void {
    if (this.reduced()) {
      return;
    }
    const rect = host.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'motion-ripple';
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    host.append(ripple);
    const animation = ripple.animate(
      [
        { transform: 'scale(0)', opacity: 0.28 },
        { transform: 'scale(14)', opacity: 0 },
      ],
      { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    animation.onfinish = () => ripple.remove();
  }
}
