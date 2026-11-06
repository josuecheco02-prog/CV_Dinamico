import { Directive, ElementRef, inject, input, OnDestroy, OnInit, Renderer2 } from '@angular/core';

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

@Directive({
  selector: '[pcTooltip]',
  standalone: true,
})
export class TooltipDirective implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  text = input.required<string>({ alias: 'pcTooltip' });
  position = input<TooltipPosition>('top');
  delay = input<number>(200);

  private tooltipElement: HTMLElement | null = null;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private unlistenMouseEnter: (() => void) | null = null;
  private unlistenMouseLeave: (() => void) | null = null;
  private unlistenClick: (() => void) | null = null;

  ngOnInit(): void {
    this.injectStyles();
    const hostElement = this.el.nativeElement;

    this.unlistenMouseEnter = this.renderer.listen(hostElement, 'mouseenter', () => {
      this.showTooltip();
    });

    this.unlistenMouseLeave = this.renderer.listen(hostElement, 'mouseleave', () => {
      this.hideTooltip();
    });

    this.unlistenClick = this.renderer.listen(hostElement, 'click', () => {
      this.hideTooltip();
    });
  }

  private injectStyles(): void {
    if (document.getElementById('pc-tooltip-styles')) {
      return;
    }

    const styleElement = this.renderer.createElement('style');
    this.renderer.setProperty(styleElement, 'id', 'pc-tooltip-styles');
    this.renderer.setProperty(
      styleElement,
      'textContent',
      `
      .pc-tooltip {
        position: fixed;
        background-color: var(--color-secondary);
        color: #ffffff;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
        pointer-events: none;
        z-index: 9999;
        opacity: 0;
        transition: opacity 150ms ease-in-out;
        box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
      }
      
      .pc-tooltip--visible {
        opacity: 0.6;
      }
      
      .pc-tooltip--top::after,
      .pc-tooltip--bottom::after,
      .pc-tooltip--left::after,
      .pc-tooltip--right::after {
        content: '';
        position: absolute;
        width: 0;
        height: 0;
        border-style: solid;
      }
      
      .pc-tooltip--top::after {
        bottom: -4px;
        left: 50%;
        transform: translateX(-50%);
        border-width: 4px 4px 0;
        border-color: var(--color-secondary) transparent transparent;
      }
      
      .pc-tooltip--bottom::after {
        top: -4px;
        left: 50%;
        transform: translateX(-50%);
        border-width: 0 4px 4px;
        border-color: transparent transparent var(--color-secondary);
      }
      
      .pc-tooltip--left::after {
        right: -4px;
        top: 50%;
        transform: translateY(-50%);
        border-width: 4px 0 4px 4px;
        border-color: transparent transparent transparent var(--color-secondary);
      }
      
      .pc-tooltip--right::after {
        left: -4px;
        top: 50%;
        transform: translateY(-50%);
        border-width: 4px 4px 4px 0;
        border-color: transparent var(--color-secondary) transparent transparent;
      }
    `,
    );
    this.renderer.appendChild(document.head, styleElement);
  }

  private showTooltip(): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }

    if (!this.tooltipElement) {
      const tooltipElement = this.renderer.createElement('div');
      this.renderer.addClass(tooltipElement, 'pc-tooltip');
      this.renderer.addClass(tooltipElement, `pc-tooltip--${this.position()}`);
      this.renderer.setProperty(tooltipElement, 'textContent', this.text());

      this.renderer.appendChild(document.body, tooltipElement);
      this.tooltipElement = tooltipElement;

      this.positionTooltip();
    }

    const tooltipElement = this.tooltipElement;
    if (!tooltipElement) return;

    if (tooltipElement.classList.contains('pc-tooltip--visible') || this.showTimeout) {
      return;
    }

    this.showTimeout = setTimeout(() => {
      if (this.tooltipElement === tooltipElement) {
        this.renderer.addClass(tooltipElement, 'pc-tooltip--visible');
      }
      this.showTimeout = null;
    }, this.delay());
  }

  private hideTooltip(): void {
    if (this.showTimeout) {
      clearTimeout(this.showTimeout);
      this.showTimeout = null;
    }

    if (this.tooltipElement) {
      this.renderer.removeClass(this.tooltipElement, 'pc-tooltip--visible');
      this.hideTimeout = setTimeout(() => {
        if (this.tooltipElement) {
          this.renderer.removeChild(document.body, this.tooltipElement);
          this.tooltipElement = null;
        }
        this.hideTimeout = null;
      }, 150);
    }
  }

  private positionTooltip(): void {
    if (!this.tooltipElement) return;

    const hostRect = this.el.nativeElement.getBoundingClientRect();
    const tooltipRect = this.tooltipElement.getBoundingClientRect();
    const offset = 8;

    let top = 0;
    let left = 0;

    switch (this.position()) {
      case 'top':
        top = hostRect.top - tooltipRect.height - offset;
        left = hostRect.left + hostRect.width / 2 - tooltipRect.width / 2;
        break;
      case 'bottom':
        top = hostRect.bottom + offset;
        left = hostRect.left + hostRect.width / 2 - tooltipRect.width / 2;
        break;
      case 'left':
        top = hostRect.top + hostRect.height / 2 - tooltipRect.height / 2;
        left = hostRect.left - tooltipRect.width - offset;
        break;
      case 'right':
        top = hostRect.top + hostRect.height / 2 - tooltipRect.height / 2;
        left = hostRect.right + offset;
        break;
    }

    this.renderer.setStyle(this.tooltipElement, 'top', `${top}px`);
    this.renderer.setStyle(this.tooltipElement, 'left', `${left}px`);
  }

  ngOnDestroy(): void {
    if (this.showTimeout) {
      clearTimeout(this.showTimeout);
    }
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
    }
    if (this.tooltipElement && this.tooltipElement.parentElement) {
      this.renderer.removeChild(document.body, this.tooltipElement);
    }
    if (this.unlistenMouseEnter) {
      this.unlistenMouseEnter();
    }
    if (this.unlistenMouseLeave) {
      this.unlistenMouseLeave();
    }
    if (this.unlistenClick) {
      this.unlistenClick();
    }
  }
}
