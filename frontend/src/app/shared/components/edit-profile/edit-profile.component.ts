import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import {
  Achievement,
  AchievementType,
  Certification,
  Experience,
  Profile,
  Project,
  ProjectCategory,
  ProjectStatus,
  Section,
  Skill,
  SkillCategory,
  SkillLevel,
} from '../../../core/models/profile.model';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileStore } from '../../../core/services/profile.store';

type Tab = 'personal' | 'bio' | 'skills' | 'experience' | 'projects' | 'logros' | 'sections';

@Component({
  selector: 'app-edit-profile',
  imports: [FormsModule],
  templateUrl: './edit-profile.component.html',
  styleUrl: './edit-profile.component.scss',
})
export class EditProfileComponent {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  readonly store = inject(ProfileStore);

  readonly open = signal(false);
  readonly activeTab = signal<Tab>('personal');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly saveSuccess = signal(false);

  draft = signal<Profile | null>(null);

  // ── Listas de opciones ──────────────────────────────────────────────────
  readonly skillLevels: SkillLevel[] = ['basic', 'intermediate', 'advanced', 'expert'];
  readonly skillCategories: SkillCategory[] = ['frontend', 'backend', 'devops', 'tools', 'soft'];
  readonly projectCategories: ProjectCategory[] = ['web', 'mobile', 'api', 'oss'];
  readonly projectStatuses: ProjectStatus[] = ['active', 'completed', 'archived'];
  readonly achievementTypes: AchievementType[] = ['award', 'recognition', 'publication', 'talk'];

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'personal', label: 'Personal' },
    { id: 'bio', label: 'Bio' },
    { id: 'skills', label: 'Skills' },
    { id: 'experience', label: 'Experiencia' },
    { id: 'projects', label: 'Proyectos' },
    { id: 'logros', label: 'Logros' },
    { id: 'sections', label: 'Secciones' },
  ];

  openDrawer(): void {
    const p = this.store.profile();
    if (!p) return;
    this.draft.set(structuredClone(p));
    this.saveError.set('');
    this.saveSuccess.set(false);
    this.activeTab.set('personal');
    this.open.set(true);
  }

  close(): void {
    this.open.set(false);
  }

  save(): void {
    const d = this.draft();
    if (!d) return;
    this.saving.set(true);
    this.saveError.set('');
    this.saveSuccess.set(false);

    this.http
      .put<Profile>(`${environment.api}/profile`, d, {
        headers: { 'x-admin-token': this.auth.getToken() },
      })
      .subscribe({
        next: (updated) => {
          this.store.profile.set(updated);
          this.saving.set(false);
          this.saveSuccess.set(true);
          setTimeout(() => this.saveSuccess.set(false), 2500);
        },
        error: () => {
          this.saveError.set('Error al guardar. Inténtalo de nuevo.');
          this.saving.set(false);
        },
      });
  }

  // ── Skills ───────────────────────────────────────────────────────────────
  addSkill(): void {
    const d = this.draft();
    if (!d) return;
    const newSkill: Skill = {
      id: `skill-${Date.now()}`,
      name: '',
      category: 'frontend',
      level: 'intermediate',
      icon: '',
    };
    this.draft.set({ ...d, skills: [...d.skills, newSkill] });
  }

  removeSkill(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, skills: d.skills.filter((_, i) => i !== index) });
  }

  updateSkill(index: number, field: keyof Skill, value: string): void {
    const d = this.draft();
    if (!d) return;
    const skills = d.skills.map((s, i) => (i === index ? { ...s, [field]: value } : s));
    this.draft.set({ ...d, skills });
  }

  // ── Experience ───────────────────────────────────────────────────────────
  addExperience(): void {
    const d = this.draft();
    if (!d) return;
    const newExp: Experience = {
      id: `exp-${Date.now()}`,
      company: '',
      role: '',
      period: { start: '', end: null },
      current: false,
      description: '',
      technologies: [],
      achievements: [],
    };
    this.draft.set({ ...d, experience: [newExp, ...d.experience] });
  }

  removeExperience(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, experience: d.experience.filter((_, i) => i !== index) });
  }

  updateExp(index: number, field: string, value: unknown): void {
    const d = this.draft();
    if (!d) return;
    const experience = d.experience.map((e, i) => (i === index ? { ...e, [field]: value } : e));
    this.draft.set({ ...d, experience });
  }

  updateExpPeriod(index: number, key: 'start' | 'end', value: string): void {
    const d = this.draft();
    if (!d) return;
    const experience = d.experience.map((e, i) =>
      i === index ? { ...e, period: { ...e.period, [key]: value || null } } : e,
    );
    this.draft.set({ ...d, experience });
  }

  updateExpList(index: number, field: 'technologies' | 'achievements', raw: string): void {
    const value = raw
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    this.updateExp(index, field, value);
  }

  // ── Projects ─────────────────────────────────────────────────────────────
  addProject(): void {
    const d = this.draft();
    if (!d) return;
    const newProj: Project = {
      id: `proj-${Date.now()}`,
      name: '',
      description: '',
      technologies: [],
      category: 'web',
      status: 'active',
      featured: false,
      links: { repo: '', demo: '' },
    };
    this.draft.set({ ...d, projects: [newProj, ...d.projects] });
  }

  removeProject(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, projects: d.projects.filter((_, i) => i !== index) });
  }

  updateProject(index: number, field: string, value: unknown): void {
    const d = this.draft();
    if (!d) return;
    const projects = d.projects.map((p, i) => (i === index ? { ...p, [field]: value } : p));
    this.draft.set({ ...d, projects });
  }

  updateProjectLink(index: number, key: 'repo' | 'demo', value: string): void {
    const d = this.draft();
    if (!d) return;
    const projects = d.projects.map((p, i) =>
      i === index ? { ...p, links: { ...p.links, [key]: value } } : p,
    );
    this.draft.set({ ...d, projects });
  }

  updateProjectTechs(index: number, raw: string): void {
    this.updateProject(
      index,
      'technologies',
      raw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
    );
  }

  // ── Certifications / Achievements ────────────────────────────────────────
  addCert(): void {
    const d = this.draft();
    if (!d) return;
    const newCert: Certification = {
      id: `cert-${Date.now()}`,
      name: '',
      issuer: '',
      date: '',
      credentialUrl: '',
      badge: '',
    };
    this.draft.set({ ...d, certifications: [...d.certifications, newCert] });
  }

  removeCert(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, certifications: d.certifications.filter((_, i) => i !== index) });
  }

  updateCert(index: number, field: keyof Certification, value: string): void {
    const d = this.draft();
    if (!d) return;
    const certifications = d.certifications.map((c, i) =>
      i === index ? { ...c, [field]: value } : c,
    );
    this.draft.set({ ...d, certifications });
  }

  addAchievement(): void {
    const d = this.draft();
    if (!d) return;
    const newA: Achievement = {
      id: `ach-${Date.now()}`,
      title: '',
      description: '',
      date: '',
      type: 'recognition',
    };
    this.draft.set({ ...d, achievements: [...d.achievements, newA] });
  }

  removeAchievement(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, achievements: d.achievements.filter((_, i) => i !== index) });
  }

  updateAchievement(index: number, field: keyof Achievement, value: string): void {
    const d = this.draft();
    if (!d) return;
    const achievements = d.achievements.map((a, i) => (i === index ? { ...a, [field]: value } : a));
    this.draft.set({ ...d, achievements });
  }

  // ── Personal ─────────────────────────────────────────────────────────────
  updatePersonal(field: string, value: string): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, personal: { ...d.personal, [field]: value } });
  }

  updateBioSummary(value: string): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, bio: { ...d.bio, summary: value } });
  }

  // ── Bio highlights ───────────────────────────────────────────────────────
  addHighlight(): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, bio: { ...d.bio, highlights: [...d.bio.highlights, ''] } });
  }

  removeHighlight(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      bio: { ...d.bio, highlights: d.bio.highlights.filter((_, i) => i !== index) },
    });
  }

  updateHighlight(index: number, value: string): void {
    const d = this.draft();
    if (!d) return;
    const highlights = d.bio.highlights.map((h, i) => (i === index ? value : h));
    this.draft.set({ ...d, bio: { ...d.bio, highlights } });
  }

  // ── Personal socials ─────────────────────────────────────────────────────
  updateSocial(key: 'github' | 'linkedin' | 'portfolio', value: string): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      personal: { ...d.personal, socials: { ...d.personal.socials, [key]: value } },
    });
  }

  // ── Sections drag & drop ──────────────────────────────────────────────────
  readonly dragFrom = signal<number | null>(null);
  readonly dragOver = signal<number | null>(null);

  onDragStart(index: number): void {
    this.dragFrom.set(index);
  }

  onDragOver(event: DragEvent, index: number): void {
    event.preventDefault();
    this.dragOver.set(index);
  }

  onDragLeave(): void {
    this.dragOver.set(null);
  }

  onDrop(event: DragEvent, toIndex: number): void {
    event.preventDefault();
    const fromIndex = this.dragFrom();
    this.dragFrom.set(null);
    this.dragOver.set(null);
    if (fromIndex === null || fromIndex === toIndex) return;
    const d = this.draft();
    if (!d) return;
    const sections = [...d.sections];
    const [moved] = sections.splice(fromIndex, 1);
    sections.splice(toIndex, 0, moved);
    this.draft.set({
      ...d,
      sections: sections.map((s: Section, i: number) => ({ ...s, order: i })),
    });
  }

  onDragEnd(): void {
    this.dragFrom.set(null);
    this.dragOver.set(null);
  }

  toggleSectionVisible(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      sections: d.sections.map((s: Section, i: number) =>
        i === index ? { ...s, visible: !s.visible } : s,
      ),
    });
  }
}
