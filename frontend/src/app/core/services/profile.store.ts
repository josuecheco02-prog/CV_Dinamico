import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  Academic,
  Achievement,
  AiResponse,
  Certification,
  Experience,
  Profile,
  Project,
  ProjectCategory,
  Section,
  Skill,
  SkillCategory,
  SkillLevel,
  SkillReference,
  normalizeSections,
} from '../models/profile.model';
import { LanguageService } from './language.service';

@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageService);
  private readonly profileData = signal<Profile | null>(null);

  readonly hasProfile = computed(() => this.profileData() !== null);

  private normalizeItems<T extends { id: string }>(
    items: T[] | undefined,
  ): Array<T & { order: number; visible: boolean }> {
    return (items ?? []).map((item, index) => {
      const entity = item as T & { order?: number; visible?: boolean };
      return {
        ...item,
        order: typeof entity.order === 'number' ? entity.order : index,
        visible: typeof entity.visible === 'boolean' ? entity.visible : true,
      };
    });
  }

  private orderedVisible<T extends { order: number; visible: boolean }>(items: T[]): T[] {
    return [...items].filter((item) => item.visible).sort((a, b) => a.order - b.order);
  }

  // ── Estado ────────────────────────────────────────────────────────────────
  readonly profile = computed(() => {
    const profile = this.profileData();
    if (!profile) return profile;

    // Inversión de los enlaces skillIds: cada skill recibe sus referencias
    // derivadas de experiencia y proyectos. El label se resuelve en la vista
    // desde company/name, así que aquí solo viaja el identificador del origen.
    const referencesBySkillId = new Map<string, SkillReference[]>();
    const addReference = (skillId: string, reference: SkillReference) => {
      const references = referencesBySkillId.get(skillId) ?? [];
      references.push(reference);
      referencesBySkillId.set(skillId, references);
    };
    for (const experience of profile.experience) {
      if (experience.visible === false) continue;
      for (const skillId of experience.skillIds ?? []) {
        addReference(skillId, { target: 'experience', refId: experience.id });
      }
    }
    for (const project of profile.projects) {
      if (project.visible === false) continue;
      for (const skillId of project.skillIds ?? []) {
        addReference(skillId, { target: 'projects', refId: project.id });
      }
    }
    const profileWithReferences: Profile = {
      ...profile,
      skills: profile.skills.map((skill) => ({
        ...skill,
        references: referencesBySkillId.get(skill.id) ?? [],
      })),
    };

    if (this.language.language() !== 'en') return profileWithReferences;

    const translate = <
      T extends { translations?: { en?: Record<string, string | string[]> } },
    >(
      item: T,
      fields: string[],
    ): T => {
      const content = item.translations?.en;
      if (!content) return item;
      const translatedFields: Record<string, string | string[]> = {};
      for (const field of fields) {
        const value = content[field];
        if (
          (typeof value === 'string' && value.trim().length > 0) ||
          (Array.isArray(value) && value.length > 0)
        ) {
          translatedFields[field] = value;
        }
      }
      return { ...item, ...translatedFields };
    };

    return {
      ...profileWithReferences,
      personal: translate(profileWithReferences.personal, ['role', 'location']),
      bio: translate(profileWithReferences.bio, ['summary']),
      academic: profileWithReferences.academic.map((item) =>
        translate(item, ['description']),
      ),
      skills: profileWithReferences.skills.map((item) => translate(item, ['evidence'])),
      experience: profileWithReferences.experience.map((item) =>
        translate(item, ['description']),
      ),
      projects: profileWithReferences.projects.map((item) =>
        translate(item, ['description']),
      ),
      certifications: profileWithReferences.certifications,
      achievements: profileWithReferences.achievements.map((item) =>
        translate(item, ['title', 'description']),
      ),
      sections: profileWithReferences.sections.map((item) => translate(item, ['label'])),
    };
  });
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  // ── Filtros ───────────────────────────────────────────────────────────────
  readonly activeSkillCategory = signal<SkillCategory | 'all'>('all');
  readonly activeSkillLevel = signal<SkillLevel | 'all'>('all');
  readonly activeProjectCategory = signal<ProjectCategory | 'all'>('all');

  // ── Derivados ─────────────────────────────────────────────────────────────
  readonly skills = computed(() => {
    const cat = this.activeSkillCategory();
    const level = this.activeSkillLevel();
    const all = this.orderedVisible(this.normalizeItems<Skill>(this.profile()?.skills));
    return all.filter(
      (skill) =>
        (cat === 'all' || skill.category === cat) &&
        (level === 'all' || skill.level === level),
    );
  });

  readonly projects = computed(() => {
    const cat = this.activeProjectCategory();
    const all = this.orderedVisible(this.normalizeItems<Project>(this.profile()?.projects));
    return cat === 'all' ? all : all.filter((p) => p.category === cat);
  });

  readonly experience = computed(() =>
    this.orderedVisible(this.normalizeItems<Experience>(this.profile()?.experience)),
  );

  readonly academic = computed(() =>
    this.orderedVisible(this.normalizeItems<Academic>(this.profile()?.academic)),
  );

  readonly certifications = computed(() =>
    this.orderedVisible(this.normalizeItems<Certification>(this.profile()?.certifications)),
  );

  readonly achievements = computed(() =>
    this.orderedVisible(this.normalizeItems<Achievement>(this.profile()?.achievements)),
  );

  readonly sections = computed((): Section[] => {
    return normalizeSections(this.profile()?.sections);
  });

  readonly sectionIndexById = computed(() => {
    const orderedVisible = this.sections().filter(
      (section) => section.visible && section.id !== 'hero',
    );
    return orderedVisible.reduce(
      (acc, section, index) => {
        acc[section.id] = index + 1;
        return acc;
      },
      {} as Record<string, number>,
    );
  });

  sectionTag(sectionId: string): string {
    const index = this.sectionIndexById()[sectionId];
    if (!index) return '//';
    return `// ${String(index).padStart(2, '0')}`;
  }

  // ── Acciones ──────────────────────────────────────────────────────────────
  load(): void {
    if (this.profile() || this.loading()) return;
    this.loading.set(true);
    this.http.get<Profile>(`${environment.api}/profile`).subscribe({
      next: (data) => {
        // Normaliza la URL del avatar para que siempre use el origen actual.
        // Esto resuelve tres casos:
        // 1. Ruta relativa (/uploads/...) → prefija con el origen del API actual
        // 2. URL de localhost:3000 (legado dev) → reemplaza con el origen actual
        // 3. URL con cualquier otro host que apunte a /uploads/ (ej. URL de Tailscale
        //    guardada como http:// cuando la página se sirve por https://) →
        //    extrae solo la ruta y la prefija con el origen actual para evitar Mixed Content
        const avatarUrl = data.personal?.avatar;
        const apiOrigin = environment.api.replace(/\/api\/?$/, '');
        const uploadsPath = avatarUrl?.match(/\/uploads\/.+/)?.[0];
        if (uploadsPath) {
          data.personal.avatar = `${apiOrigin}${uploadsPath}`;
        }
        data.skills = this.normalizeItems<Skill>(data.skills);
        data.experience = this.normalizeItems<Experience>(data.experience);
        data.projects = this.normalizeItems<Project>(data.projects);
        data.certifications = this.normalizeItems<Certification>(data.certifications);
        data.achievements = this.normalizeItems<Achievement>(data.achievements);
        data.academic = this.normalizeItems<Academic>(data.academic);
        this.setProfile(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('noPudo');
        this.loading.set(false);
        console.error(err);
      },
    });
  }

  sourceProfile(): Profile | null {
    return this.profileData();
  }

  setProfile(profile: Profile): void {
    this.profileData.set(profile);
  }

  updateAvatar(avatar: string): void {
    this.profileData.update((profile) =>
      profile ? { ...profile, personal: { ...profile.personal, avatar } } : profile,
    );
  }

  askAI(query: string) {
    const params = { query };
    return this.http.get<AiResponse>(`${environment.api}/ai/ask`, { params });
  }

  setSkillCategory(cat: SkillCategory | 'all'): void {
    this.activeSkillCategory.set(cat);
  }

  setSkillLevel(level: SkillLevel | 'all'): void {
    this.activeSkillLevel.set(level);
  }

  setProjectCategory(cat: ProjectCategory | 'all'): void {
    this.activeProjectCategory.set(cat);
  }
}
