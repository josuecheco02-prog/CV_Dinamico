import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { LanguageService } from '../../../core/services/language.service';
import { ProfileStore } from '../../../core/services/profile.store';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-nav',
  imports: [TranslatePipe],
  templateUrl: './nav.component.html',
  styleUrl: './nav.component.scss',
  host: { '[class.nav--scrolled]': 'scrolled()' },
})
export class NavComponent {
  private readonly store = inject(ProfileStore);
  readonly i18n = inject(LanguageService);

  readonly scrolled = signal(false);
  readonly menuOpen = signal(false);

  readonly items = computed(() =>
    this.store
      .sections()
      .filter((s) => s.visible && s.id !== 'hero')
      .map((s) => ({ label: s.label, fragment: s.id })),
  );

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 40);
  }

  scrollTo(fragment: string): void {
    this.menuOpen.set(false);
    document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth' });
  }

  setLanguage(event: Event): void {
    const language = (event.target as HTMLSelectElement).value;
    if (language === 'es' || language === 'en') this.i18n.setLanguage(language);
  }
}
