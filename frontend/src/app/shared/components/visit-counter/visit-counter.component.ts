import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, effect, inject, signal } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';
import { TooltipDirective } from '../../directives';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'visit-counter',
  standalone: true,
  imports: [CommonModule, TooltipDirective, TranslatePipe],
  template: `
    @if (auth.isAdmin() && visits() !== null) {
      <div [pcTooltip]="'Número de visitas únicas' | translate" class="visit-counter">
        <span>{{ 'Visitas:' | translate }} {{ visits() }}</span>
      </div>
    }
  `,
  styleUrl: './visit-counter.component.scss',
})
export class VisitCounterComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  visits = signal<number | null>(null);
  private handler = () => this.updateVisits();

  constructor() {
    effect(() => {
      if (this.auth.isAdmin()) {
        this.loadVisitCount();
      } else {
        this.visits.set(null);
      }
    });
  }

  ngOnInit(): void {
    this.updateVisits();
    window.addEventListener('cookie-accepted', this.handler);
  }

  ngOnDestroy(): void {
    window.removeEventListener('cookie-accepted', this.handler);
  }

  private updateVisits() {
    const accepted = localStorage.getItem('cookieAccepted');
    if (!accepted) return;
    let userId = localStorage.getItem('userId');
    if (!userId) {
      userId = crypto.randomUUID();
      localStorage.setItem('userId', userId);
    }
    fetch(`${environment.api}/profile/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
      })
      .catch((error: unknown) => {
        console.error('No se pudo registrar la visita:', error);
      });
  }

  private loadVisitCount(): void {
    fetch(`${environment.api}/profile/visits`, {
      headers: { 'x-admin-token': this.auth.getToken() },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { visits?: unknown }) => {
        if (typeof data.visits === 'number') this.visits.set(data.visits);
      })
      .catch((error: unknown) => {
        console.error('No se pudo cargar el contador de visitas:', error);
      });
  }
}
