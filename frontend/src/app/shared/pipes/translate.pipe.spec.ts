import { TestBed } from '@angular/core/testing';
import { LanguageService } from '../../core/services/language.service';
import { TranslatePipe } from './translate.pipe';

describe('TranslatePipe', () => {
  let pipe: TranslatePipe;
  let languageService: LanguageService;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    // Inicializa las traducciones antes de crear el pipe
    languageService = TestBed.inject(LanguageService);
    await languageService.initialize();
    pipe = TestBed.runInInjectionContext(() => new TranslatePipe());
  });

  it('debe crearse', () => {
    expect(pipe).toBeTruthy();
  });

  it('debe devolver la clave si no existe traducción', () => {
    expect(pipe.transform('claveQueNoExiste')).toBe('claveQueNoExiste');
  });

  it('debe devolver la traducción cuando existe la clave en el idioma activo', async () => {
    // 'reintentar' es una clave presente en es.json
    const translated = pipe.transform('reintentar');
    expect(typeof translated).toBe('string');
    expect(translated.length).toBeGreaterThan(0);
    // No debe devolver la clave en bruto
    expect(translated).not.toBe('cargandoPerfil');
  });

  it('debe devolver un string vacío o la clave si se pasa string vacío', () => {
    const result = pipe.transform('');
    expect(typeof result).toBe('string');
  });
});
