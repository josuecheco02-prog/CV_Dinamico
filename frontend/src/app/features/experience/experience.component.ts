import { Component, inject, signal } from '@angular/core';
import { ProfileStore } from '../../core/services/profile.store';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';

@Component({
  selector: 'app-experience',
  imports: [SectionTitleComponent, BadgeComponent],
  templateUrl: './experience.component.html',
  styleUrl: './experience.component.scss',
})
export class ExperienceComponent {
  readonly store = inject(ProfileStore);
  readonly expandedId = signal<string | null>(null);

  toggle(id: string): void {
    this.expandedId.update((current) => (current === id ? null : id));
  }

  toggleOnKeyboard(event: KeyboardEvent, id: string): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.toggle(id);
  }

  formatPeriod(start: string, end: string | null): string {
    const fmt = (d: string) => {
      const [year, month] = d.split('-');
      const months = [
        'Ene',
        'Feb',
        'Mar',
        'Abr',
        'May',
        'Jun',
        'Jul',
        'Ago',
        'Sep',
        'Oct',
        'Nov',
        'Dic',
      ];
      return month ? `${months[+month - 1]} ${year}` : year;
    };
    return `${fmt(start)} – ${end ? fmt(end) : 'Presente'}`;
  }
}
