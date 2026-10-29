import { Component, inject } from '@angular/core';
import { TooltipDirective } from '../../directives';
import { CookieConsentService } from './cookie-consent.service';

@Component({
  selector: 'cookie-banner',
  imports: [TooltipDirective],
  standalone: true,
  template: `
    @if (!cookie.accepted()) {
      <div class="cookie-banner" role="alertdialog" aria-modal="true" aria-label="Aviso de cookies">
        <span>
          Este sitio utiliza cookies para contar visitas únicas. Al continuar, aceptas el uso de
          cookies.
        </span>
        <button type="button" autofocus (click)="accept()" pcTooltip="Aceptar cookies">
          Aceptar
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
