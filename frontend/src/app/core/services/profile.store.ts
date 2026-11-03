import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  Academic,
  Achievement,
  AiResponse,
  Certification,
  DEFAULT_SECTIONS,
  Experience,
  Profile,
  Project,
  ProjectCategory,
  Section,
  Skill,
  SkillCategory,
} from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly http = inject(HttpClient);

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
  readonly profile = signal<Profile | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  // ── Filtros ───────────────────────────────────────────────────────────────
  readonly activeSkillCategory = signal<SkillCategory | 'all'>('all');
  readonly activeProjectCategory = signal<ProjectCategory | 'all'>('all');

  // ── Derivados ─────────────────────────────────────────────────────────────
  readonly skills = computed(() => {
    const cat = this.activeSkillCategory();
    const all = this.orderedVisible(this.normalizeItems<Skill>(this.profile()?.skills));
    return cat === 'all' ? all : all.filter((s) => s.category === cat);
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
    const s = this.profile()?.sections;
    if (!s?.length) return DEFAULT_SECTIONS;
    return [...s].sort((a, b) => a.order - b.order);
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
        // Normaliza rutas relativas y la URL local anterior al origen de la API.
        const avatarUrl = data.personal?.avatar;
        const apiOrigin = environment.api.replace(/\/api\/?$/, '');
        const legacyApiOrigin = 'http://localhost:3000';
        if (avatarUrl?.startsWith('/uploads/')) {
          data.personal.avatar = `${apiOrigin}${avatarUrl}`;
        } else if (avatarUrl?.startsWith(`${legacyApiOrigin}/uploads/`)) {
          data.personal.avatar = `${apiOrigin}${avatarUrl.slice(legacyApiOrigin.length)}`;
        }
        data.skills = this.normalizeItems<Skill>(data.skills);
        data.experience = this.normalizeItems<Experience>(data.experience);
        data.projects = this.normalizeItems<Project>(data.projects);
        data.certifications = this.normalizeItems<Certification>(data.certifications);
        data.achievements = this.normalizeItems<Achievement>(data.achievements);
        data.academic = this.normalizeItems<Academic>(data.academic);
        this.profile.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('noPudo');
        this.loading.set(false);
        console.error(err);
      },
    });
  }

  askAI(query: string) {
    const params = { query };
    return this.http.get<AiResponse>(`${environment.api}/ai/ask`, { params });
  }

  setSkillCategory(cat: SkillCategory | 'all'): void {
    this.activeSkillCategory.set(cat);
  }

  setProjectCategory(cat: ProjectCategory | 'all'): void {
    this.activeProjectCategory.set(cat);
  }
}
