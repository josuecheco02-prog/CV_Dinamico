import { Component, inject } from '@angular/core';
import { ProfileStore } from '../../core/services/profile.store';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const TYPE_ICON: Record<string, string> = {
  award: '🏆',
  recognition: '🎖️',
  publication: '✍️',
  talk: '🎤',
};

@Component({
  selector: 'app-achievements',
  imports: [SectionTitleComponent, EmptyStateComponent, TranslatePipe],
  templateUrl: './achievements.component.html',
  styleUrl: './achievements.component.scss',
})
export class AchievementsComponent {
  readonly store = inject(ProfileStore);
  typeIcon(type: string): string {
    return TYPE_ICON[type] ?? '⭐';
  }
}
