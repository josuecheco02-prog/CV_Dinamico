import { Component, inject } from '@angular/core';
import { ProfileStore } from '../../core/services/profile.store';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';

const TYPE_ICON: Record<string, string> = {
  award: '🏆',
  recognition: '🎖️',
  publication: '✍️',
  talk: '🎤',
};

@Component({
  selector: 'app-certifications',
  imports: [SectionTitleComponent],
  templateUrl: './certifications.component.html',
  styleUrl: './certifications.component.scss',
})
export class CertificationsComponent {
  readonly store = inject(ProfileStore);
  typeIcon(type: string): string {
    return TYPE_ICON[type] ?? '⭐';
  }
}
