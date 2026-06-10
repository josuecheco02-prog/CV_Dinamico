import { Component, inject } from '@angular/core';
import { ProfileStore } from '../../core/services/profile.store';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';

@Component({
  selector: 'app-about',
  imports: [SectionTitleComponent],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent {
  readonly store = inject(ProfileStore);
}
