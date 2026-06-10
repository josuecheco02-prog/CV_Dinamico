import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { TooltipDirective } from '../../directives';

@Component({
  selector: 'visit-counter',
  standalone: true,
  imports: [CommonModule, TooltipDirective],
  template: `
    @if (visits() !== null) {
      <div pcTooltip="Número de visitas únicas" class="visit-counter">
        <span>Visitas: {{ visits() }}</span>
      </div>
    }
  `,
  styleUrl: './visit-counter.component.scss',
})
export class VisitCounterComponent implements OnInit, OnDestroy {
  visits = signal<number | null>(null);
  private handler = () => this.updateVisits();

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
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.visits === 'number') this.visits.set(data.visits);
      })
      .catch(() => this.visits.set(null));
  }
}
