import { Directive, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';

@Directive({ selector: '[countUp]', standalone: true })
export class CountUpDirective implements OnChanges, OnDestroy {
  @Input() countUp = 0;
  @Input() countUpDecimals = 0;
  @Input() countUpPrefix = '';
  @Input() countUpSuffix = '';
  @Input() countUpDuration = 1500;

  private frameId = 0;

  constructor(private readonly element: ElementRef<HTMLElement>) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['countUp'] || changes['countUpDecimals'] || changes['countUpPrefix'] || changes['countUpSuffix']) {
      this.animateTo(this.countUp);
    }
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frameId);
  }

  private animateTo(target: number): void {
    cancelAnimationFrame(this.frameId);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !Number.isFinite(target)) {
      this.render(target);
      return;
    }

    const start = performance.now();
    const duration = Math.max(300, this.countUpDuration);
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 2);
      this.render(target * eased);
      if (progress < 1) this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private render(value: number): void {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: this.countUpDecimals,
      maximumFractionDigits: this.countUpDecimals,
    }).format(value);
    this.element.nativeElement.textContent = `${this.countUpPrefix}${formatted}${this.countUpSuffix}`;
  }
}
