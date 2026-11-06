import { Component, inject, signal } from '@angular/core';
import { Experience } from '../../core/models/profile.model';
import { LanguageService } from '../../core/services/language.service';
import { ProfileStore } from '../../core/services/profile.store';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-experience',
  imports: [SectionTitleComponent, BadgeComponent, EmptyStateComponent, TranslatePipe],
  templateUrl: './experience.component.html',
  styleUrl: './experience.component.scss',
})
export class ExperienceComponent {
  readonly store = inject(ProfileStore);
  readonly language = inject(LanguageService);
  readonly expandedId = signal<string | null>(null);

  toggle(id: string): void {
    this.expandedId.update((current) => (current === id ? null : id));
  }

  toggleOnKeyboard(event: KeyboardEvent, id: string): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.toggle(id);
  }

  englishAchievements(experience: Experience): string {
    const achievements = experience.translations?.en?.['achievementsHtml'];
    return typeof achievements === 'string' ? achievements.trim() : '';
  }

  formatPeriod(start: string, end: string | null): string {
    const fmt = (d: string) => {
      const [year, month] = d.split('-');
      if (!month) return year;
      const date = new Date(Number(year), Number(month) - 1, 1);
      return new Intl.DateTimeFormat(this.language.language() === 'es' ? 'es-MX' : 'en-US', {
        month: 'short',
        year: 'numeric',
      }).format(date);
    };
    return `${fmt(start)} – ${end ? fmt(end) : this.language.translate('presente')}`;
  }
}
