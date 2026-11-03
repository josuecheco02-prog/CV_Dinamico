import { Injectable, signal } from '@angular/core';

export type Language = 'es' | 'en';

const STORAGE_KEY = 'cv-language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly language = signal<Language>(this.readLanguage());
  readonly languageError = signal('');
  private readonly translations = signal<Record<string, string>>({});

  async initialize(): Promise<void> {
    this.translations.set(await this.loadTranslations(this.language()));
    this.updateDocumentLanguage(this.language());
  }

  async setLanguage(language: Language): Promise<void> {
    if (language === this.language()) return;
    this.languageError.set('');

    try {
      this.translations.set(await this.loadTranslations(language));
    } catch (error) {
      console.error('No se pudo cargar el archivo de idioma seleccionado.', error);
      this.languageError.set('No se pudo cargar el idioma seleccionado. Inténtalo de nuevo.');
      return;
    }

    this.language.set(language);
    this.updateDocumentLanguage(language);
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch (error) {
      console.warn('No se pudo guardar el idioma seleccionado.', error);
    }
  }

  translate(text: string): string {
    return this.translations()[text] ?? text;
  }

  private async loadTranslations(language: Language): Promise<Record<string, string>> {
    const locale = language === 'es'
      ? await import('../../i18n/es.json')
      : await import('../../i18n/en.json');
    return locale.default;
  }

  private readLanguage(): Language {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'es';
    } catch (error) {
      console.warn('No se pudo leer el idioma guardado; se usará español.', error);
      return 'es';
    }
  }

  private updateDocumentLanguage(language: Language): void {
    document.documentElement.lang = language;
    document.title = this.translate('Reynaldo Josué Pacheco Chávez | Portafolio');
  }
}
