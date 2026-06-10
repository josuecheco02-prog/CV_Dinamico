import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { ProfileStore } from '../../../core/services/profile.store';

@Component({
  selector: 'app-nav',
  templateUrl: './nav.component.html',
  styleUrl: './nav.component.scss',
  host: { '[class.nav--scrolled]': 'scrolled()' },
})
export class NavComponent {
  private readonly store = inject(ProfileStore);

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
}
