import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { LanguageService } from '../../../core/services/language.service';
import { ProfileStore } from '../../../core/services/profile.store';
import { TooltipDirective } from '../../directives';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-nav',
  imports: [TooltipDirective, TranslatePipe],
  templateUrl: './nav.component.html',
  styleUrl: './nav.component.scss',
  host: { '[class.nav--scrolled]': 'scrolled()' },
})
export class NavComponent {
  private readonly store = inject(ProfileStore);
  readonly i18n = inject(LanguageService);

  readonly scrolled = signal(false);
  readonly menuOpen = signal(false);
  readonly nextLanguage = computed(() => (this.i18n.language() === 'es' ? 'en' : 'es'));
  readonly languageButtonText = computed(() => this.nextLanguage().toUpperCase());
  readonly languageButtonLabel = computed(() =>
    this.nextLanguage() === 'en' ? 'cambiarEn' : 'cambiarEs',
  );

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

  async toggleLanguage(): Promise<void> {
    await this.i18n.setLanguage(this.nextLanguage());
  }
}
