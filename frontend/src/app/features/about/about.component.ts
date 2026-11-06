import { Component, inject } from '@angular/core';
import { Bio } from '../../core/models/profile.model';
import { ProfileStore } from '../../core/services/profile.store';
import { LanguageService } from '../../core/services/language.service';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-about',
  imports: [SectionTitleComponent, TranslatePipe],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
})
export class AboutComponent {
  readonly store = inject(ProfileStore);
  readonly language = inject(LanguageService);

  englishHighlights(bio: Bio): string {
    const highlights = bio.translations?.en?.['highlightsHtml'];
    return typeof highlights === 'string' ? highlights.trim() : '';
  }
}
