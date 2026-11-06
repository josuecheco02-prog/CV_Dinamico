import { Component, inject } from '@angular/core';
import { ProfileStore } from '../../core/services/profile.store';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-education',
  imports: [SectionTitleComponent, TranslatePipe],
  templateUrl: './education.component.html',
  styleUrl: './education.component.scss',
})
export class EducationComponent {
  readonly store = inject(ProfileStore);
}
