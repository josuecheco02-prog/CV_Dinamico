import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  AiResponse,
  DEFAULT_SECTIONS,
  Profile,
  ProjectCategory,
  Section,
  SkillCategory,
} from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly http = inject(HttpClient);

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
    const all = this.profile()?.skills ?? [];
    return cat === 'all' ? all : all.filter((s) => s.category === cat);
  });

  readonly projects = computed(() => {
    const cat = this.activeProjectCategory();
    const all = this.profile()?.projects ?? [];
    return cat === 'all' ? all : all.filter((p) => p.category === cat);
  });

  readonly experience = computed(() =>
    [...(this.profile()?.experience ?? [])].sort(
      (a, b) => new Date(b.period.start).getTime() - new Date(a.period.start).getTime(),
    ),
  );

  readonly sections = computed((): Section[] => {
    const s = this.profile()?.sections;
    if (!s?.length) return DEFAULT_SECTIONS;
    return [...s].sort((a, b) => a.order - b.order);
  });

  // ── Acciones ──────────────────────────────────────────────────────────────
  load(): void {
    if (this.profile() || this.loading()) return;
    this.loading.set(true);
    this.http.get<Profile>(`${environment.api}/profile`).subscribe({
      next: (data) => {
        // Normaliza URLs de avatar relativas (/uploads/...) a absolutas
        if (data.personal?.avatar?.startsWith('/uploads/')) {
          data.personal.avatar = `http://localhost:3000${data.personal.avatar}`;
        }
        this.profile.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('No se pudo cargar el perfil. Verifica que el backend esté corriendo.');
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
