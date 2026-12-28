import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { ProfileStore } from './profile.store';
import { LanguageService } from './language.service';
import { Profile } from '../models/profile.model';
import { environment } from '../../../environments/environment';

const MINIMAL_PROFILE: Profile = {
  personal: {
    name: 'Test User',
    role: 'Dev',
    tagline: 'tagline',
    location: 'Toluca',
    email: 'test@test.com',
    phone: '555',
    avatar: '/uploads/avatar.jpg',
    socials: { github: '', linkedin: '', portfolio: '' },
  },
  bio: { summary: 'Resumen', highlights: ['uno', 'dos'] },
  academic: [
    { id: 'ac-1', degree: 'Ingeniería', institution: 'UNAM', period: { start: '2018', end: '2022' }, description: 'Desc', order: 0, visible: true },
  ],
  skills: [
    { id: 'sk-1', name: 'Angular', category: 'frontend', level: 'expert', icon: 'angular', order: 0, visible: true },
    { id: 'sk-2', name: 'Node.js', category: 'backend', level: 'advanced', icon: 'node', order: 1, visible: false },
  ],
  experience: [],
  projects: [
    { id: 'pr-1', name: 'CV', description: 'Mi CV', technologies: ['Angular'], category: 'web', status: 'active', featured: true, links: { repo: '', demo: '' }, order: 0, visible: true },
    { id: 'pr-2', name: 'API', description: 'API REST', technologies: ['Node'], category: 'api', status: 'completed', featured: false, links: { repo: '', demo: '' }, order: 1, visible: true },
  ],
  certifications: [],
  achievements: [],
  sections: [
    { id: 'hero', label: 'inicio', visible: true, order: 0 },
    { id: 'about', label: 'sobreMi', visible: true, order: 1 },
  ],
};

describe('ProfileStore', () => {
  let store: ProfileStore;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    // Inicializa el servicio de idioma para que el pipe translate funcione
    await TestBed.inject(LanguageService).initialize();
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ProfileStore);
  });

  afterEach(() => http.verify());

  it('debe inicializar sin perfil cargado', () => {
    expect(store.profile()).toBeNull();
    expect(store.loading()).toBeFalse();
    expect(store.error()).toBeNull();
  });

  it('load() debe hacer GET al endpoint de perfil y persistir los datos', () => {
    store.load();
    expect(store.loading()).toBeTrue();

    const req = http.expectOne(`${environment.api}/profile`);
    expect(req.request.method).toBe('GET');
    req.flush(MINIMAL_PROFILE);

    expect(store.loading()).toBeFalse();
    expect(store.profile()).toBeTruthy();
    expect(store.profile()?.personal.name).toBe('Test User');
  });

  it('load() es idempotente — no debe hacer dos peticiones si ya cargó', () => {
    store.load();
    http.expectOne(`${environment.api}/profile`).flush(MINIMAL_PROFILE);
    store.load(); // segunda llamada
    http.expectNone(`${environment.api}/profile`);
    // Si llegamos aquí sin error, la segunda llamada no generó petición
    expect(store.profile()?.personal.name).toBe('Test User');
  });

  it('debe marcar error cuando la petición falla', () => {
    store.load();
    http.expectOne(`${environment.api}/profile`).flush(null, { status: 500, statusText: 'Error' });
    expect(store.error()).toBe('noPudo');
    expect(store.loading()).toBeFalse();
  });

  it('skills computed solo debe devolver skills visibles ordenadas', () => {
    store.load();
    http.expectOne(`${environment.api}/profile`).flush(MINIMAL_PROFILE);
    const skills = store.skills();
    expect(skills).toHaveSize(1);
    expect(skills[0].name).toBe('Angular');
  });

  it('setSkillCategory filtra por categoría correctamente', () => {
    store.load();
    http.expectOne(`${environment.api}/profile`).flush(MINIMAL_PROFILE);
    store.setSkillCategory('backend');
    // sk-2 no es visible, así que el filtro devuelve vacío
    expect(store.skills()).toHaveSize(0);
    store.setSkillCategory('all');
    expect(store.skills()).toHaveSize(1);
  });

  it('filters skills by level and combines the level with category filtering', () => {
    const levels = ['basic', 'intermediate', 'advanced', 'expert'] as const;
    const skills = levels.map((level) => ({
      ...MINIMAL_PROFILE.skills[0],
      id: `${level}-skill`,
      name: level,
      category: level === 'advanced' ? 'backend' as const : 'frontend' as const,
      level,
    }));
    store.setProfile({ ...MINIMAL_PROFILE, skills });

    for (const level of levels) {
      store.setSkillLevel(level);
      expect(store.skills().map((skill) => skill.id)).toEqual([`${level}-skill`]);
    }

    store.setSkillCategory('backend');
    store.setSkillLevel('advanced');
    expect(store.skills().map((skill) => skill.id)).toEqual(['advanced-skill']);
    store.setSkillLevel('intermediate');
    expect(store.skills()).toHaveSize(0);
  });

  it('projects computed filtra por categoría', () => {
    store.load();
    http.expectOne(`${environment.api}/profile`).flush(MINIMAL_PROFILE);
    store.setProjectCategory('api');
    expect(store.projects()).toHaveSize(1);
    expect(store.projects()[0].name).toBe('API');
    store.setProjectCategory('all');
    expect(store.projects()).toHaveSize(2);
  });

  it('setProfile debe actualizar el perfil directamente', () => {
    store.setProfile(MINIMAL_PROFILE);
    expect(store.profile()?.personal.name).toBe('Test User');
  });

  it('deriva las referencias de cada skill desde los skillIds de experiencia y proyectos', () => {
    store.setProfile({
      ...MINIMAL_PROFILE,
      skills: [
        { ...MINIMAL_PROFILE.skills[0] },
        { ...MINIMAL_PROFILE.skills[1], visible: true },
      ],
      experience: [
        {
          id: 'ex-1',
          company: 'Robert Bosch',
          role: 'Dev',
          period: { start: '2024-01', end: null },
          current: false,
          description: '',
          technologies: [],
          achievements: [],
          skillIds: ['sk-1', 'sk-2'],
          order: 0,
          visible: true,
        },
        {
          id: 'ex-2',
          company: 'Oculto',
          role: 'Dev',
          period: { start: '2023-01', end: null },
          current: false,
          description: '',
          technologies: [],
          achievements: [],
          skillIds: ['sk-2'],
          order: 1,
          visible: false,
        },
      ],
      projects: [
        { ...MINIMAL_PROFILE.projects[0], skillIds: ['sk-1'] },
        MINIMAL_PROFILE.projects[1],
      ],
    });

    const skills = store.profile()?.skills ?? [];
    expect(skills.find((skill) => skill.id === 'sk-1')?.references).toEqual([
      { target: 'experience', refId: 'ex-1' },
      { target: 'projects', refId: 'pr-1' },
    ]);
    // La experiencia oculta no aporta referencias visibles.
    expect(skills.find((skill) => skill.id === 'sk-2')?.references).toEqual([
      { target: 'experience', refId: 'ex-1' },
    ]);
  });

  it('updateAvatar debe actualizar solo la URL del avatar', () => {
    store.setProfile(MINIMAL_PROFILE);
    store.updateAvatar('/uploads/new-avatar.jpg?t=123');
    expect(store.profile()?.personal.avatar).toBe('/uploads/new-avatar.jpg?t=123');
    // El resto del perfil no debe cambiar
    expect(store.profile()?.personal.name).toBe('Test User');
  });

  it('sections debe normalizar e incluir education si no está en el perfil', () => {
    store.setProfile({ ...MINIMAL_PROFILE, sections: [] });
    const sections = store.sections();
    expect(sections.some((s) => s.id === 'hero')).toBeTrue();
    expect(sections.some((s) => s.id === 'education')).toBeTrue();
  });

  it('sectionTag debe devolver etiqueta numerada para secciones visibles', () => {
    store.setProfile(MINIMAL_PROFILE);
    // 'about' es la segunda sección visible (después de hero que se excluye del índice)
    expect(store.sectionTag('about')).toBe('// 01');
  });
});
