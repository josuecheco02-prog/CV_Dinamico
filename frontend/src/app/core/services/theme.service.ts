import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';

export type ThemeMode = 'dark' | 'light';

export interface ColorPreset {
  name: string;
  value: string;
}

const PRIMARY_PRESETS: ColorPreset[] = [
  { name: 'naranja', value: '#ea580c' },
  { name: 'purpura', value: '#7c3aed' },
  { name: 'indigo', value: '#4f46e5' },
  { name: 'azul', value: '#2563eb' },
  { name: 'cian', value: '#0891b2' },
  { name: 'verde', value: '#059669' },
  { name: 'rosa', value: '#db2777' },
];

const SECONDARY_PRESETS: ColorPreset[] = [
  { name: 'azul', value: '#3b82f6' },
  { name: 'cian', value: '#06b6d4' },
  { name: 'verde', value: '#10b981' },
  { name: 'ambar', value: '#f59e0b' },
  { name: 'rosa', value: '#ec4899' },
  { name: 'violeta', value: '#8b5cf6' },
];

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);

  readonly mode = signal<ThemeMode>(this.loadValue('mode', 'dark') as ThemeMode);
  readonly primaryColor = signal<string>(this.loadValue('primary', '#7c3aed'));
  readonly secondaryColor = signal<string>(this.loadValue('secondary', '#3b82f6'));

  readonly primaryPresets = PRIMARY_PRESETS;
  readonly secondaryPresets = SECONDARY_PRESETS;

  constructor() {
    // Aplica y persiste cada vez que cambia cualquier señal
    effect(() => {
      this.applyToDOM();
      this.persist();
    });
  }

  toggleMode(): void {
    this.mode.update((m) => (m === 'dark' ? 'light' : 'dark'));
  }

  setPrimary(color: string): void {
    this.primaryColor.set(color);
  }

  setSecondary(color: string): void {
    this.secondaryColor.set(color);
  }

  private applyToDOM(): void {
    const root = this.doc.documentElement;
    const isLight = this.mode() === 'light';

    root.classList.toggle('theme-light', isLight);
    root.classList.toggle('theme-dark', !isLight);

    root.style.setProperty('--color-accent', this.primaryColor());
    root.style.setProperty('--color-secondary', this.secondaryColor());
  }

  private persist(): void {
    try {
      localStorage.setItem('cv-theme-mode', this.mode());
      localStorage.setItem('cv-theme-primary', this.primaryColor());
      localStorage.setItem('cv-theme-secondary', this.secondaryColor());
    } catch {
      // localStorage puede no estar disponible (ej. modo privado muy restringido)
    }
  }

  private loadValue(key: string, fallback: string): string {
    try {
      return localStorage.getItem(`cv-theme-${key}`) ?? fallback;
    } catch {
      return fallback;
    }
  }
}
