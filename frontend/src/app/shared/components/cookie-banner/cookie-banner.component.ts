import { Component, inject } from '@angular/core';
import { TooltipDirective } from '../../directives';
import { CookieConsentService } from './cookie-consent.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'cookie-banner',
  imports: [TooltipDirective, TranslatePipe],
  standalone: true,
  template: `
    @if (!cookie.accepted()) {
      <div
        class="cookie-banner"
        role="alertdialog"
        aria-modal="true"
        [attr.aria-label]="'Aviso de cookies' | translate"
      >
        <span>
          {{
            'Este sitio utiliza cookies para contar visitas únicas. Al continuar, aceptas el uso de cookies.'
              | translate
          }}
        </span>
        <button type="button" (click)="accept()" [pcTooltip]="'Aceptar cookies' | translate">
          {{ 'Aceptar' | translate }}
        </button>
      </div>
    }
  `,
  styleUrl: './cookie-banner.component.scss',
})
export class CookieBannerComponent {
  readonly cookie = inject(CookieConsentService);

  accept() {
    this.cookie.accept();
    // Emitir evento global personalizado
    window.dispatchEvent(new CustomEvent('cookie-accepted'));
  }
}
