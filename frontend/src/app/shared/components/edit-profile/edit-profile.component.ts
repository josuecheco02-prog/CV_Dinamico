import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, inject, output, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import {
  Achievement,
  AchievementType,
  Academic,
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
import { PdfCertificationStore } from '../../../core/services/pdf-certification.store';
import { InputFilterDirective } from '../../directives/input-filter.directive';
import { TranslatePipe } from '../../pipes/translate.pipe';

type Tab =
  | 'personal'
  | 'bio'
  | 'academic'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'logros'
  | 'pdf-certifications'
  | 'sections';
type ItemCollectionKey =
  | 'academic'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'certifications'
  | 'achievements';

@Component({
  selector: 'app-edit-profile',
  imports: [FormsModule, InputFilterDirective, TranslatePipe],
  templateUrl: './edit-profile.component.html',
  styleUrl: './edit-profile.component.scss',
})
export class EditProfileComponent {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  readonly store = inject(ProfileStore);
  readonly pdfCertificates = inject(PdfCertificationStore);
  @ViewChild('drawerBody') private drawerBody?: ElementRef<HTMLDivElement>;
  @ViewChild('pdfFileInput') private pdfFileInput?: ElementRef<HTMLInputElement>;

  private focusNewItem(collection: ItemCollectionKey): void {
    requestAnimationFrame(() => {
      const body = this.drawerBody?.nativeElement;
      if (!body) return;
      body.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        const target = body.querySelector<HTMLElement>(`[data-new-focus="${collection}"]`);
        target?.focus();
      }, 0);
    });
  }

  onFieldEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    const target = keyboardEvent.target as HTMLElement | null;
    if (!target) return;

    // Preserve native Enter behavior for multiline fields.
    if (target instanceof HTMLTextAreaElement) {
      return;
    }

    const body = this.drawerBody?.nativeElement;
    if (!body) return;

    const focusables = Array.from(
      body.querySelectorAll<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      ),
    ).filter((el) => el.tabIndex !== -1);

    const currentIndex = focusables.indexOf(target);
    if (currentIndex === -1) {
      return;
    }

    const next = focusables[currentIndex + 1];
    if (next) {
      keyboardEvent.preventDefault();
      next.focus();
    }
  }

  private normalizeItems<T extends { id: string }>(
    items: T[],
  ): Array<T & { order: number; visible: boolean }> {
    return items.map((item, index) => {
      const entity = item as T & { order?: number; visible?: boolean };
      return {
        ...item,
        order: typeof entity.order === 'number' ? entity.order : index,
        visible: typeof entity.visible === 'boolean' ? entity.visible : true,
      };
    });
  }

  private normalizeDraft(draft: Profile): Profile {
    return {
      ...draft,
      skills: this.normalizeItems<Skill>(draft.skills),
      experience: this.normalizeItems<Experience>(draft.experience),
      projects: this.normalizeItems<Project>(draft.projects),
      certifications: this.normalizeItems<Certification>(draft.certifications),
      achievements: this.normalizeItems<Achievement>(draft.achievements),
      academic: this.normalizeItems(draft.academic),
      sections: this.normalizeItems<Section>(draft.sections),
    };
  }

  private sortAndReindex<T extends { order: number }>(items: T[]): T[] {
    return [...items]
      .sort((a, b) => a.order - b.order)
      .map((item, index) => ({ ...item, order: index }));
  }

  private buildSaveDraft(draft: Profile): Profile {
    const normalized = this.normalizeDraft(draft);
    return {
      ...normalized,
      skills: this.sortAndReindex(normalized.skills),
      experience: this.sortAndReindex(normalized.experience),
      projects: this.sortAndReindex(normalized.projects),
      certifications: this.sortAndReindex(normalized.certifications),
      achievements: this.sortAndReindex(normalized.achievements),
      academic: this.sortAndReindex(normalized.academic),
      sections: this.sortAndReindex(normalized.sections),
    };
  }

  readonly open = signal(false);
  readonly openChange = output<boolean>();
  readonly activeTab = signal<Tab>('personal');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly saveSuccess = signal(false);
  readonly selectedPdf = signal<File | null>(null);
  readonly pdfName = signal('');
  readonly pdfIssuer = signal('');
  readonly pdfDate = signal('');
  readonly pdfSaving = signal(false);
  readonly pdfRemovingId = signal('');
  readonly pdfError = signal('');
  readonly pdfSuccess = signal('');

  draft = signal<Profile | null>(null);

  // ── Listas de opciones ──────────────────────────────────────────────────
  readonly skillLevels: SkillLevel[] = ['basic', 'intermediate', 'advanced', 'expert'];
  readonly skillCategories: SkillCategory[] = ['frontend', 'backend', 'devops', 'tools', 'soft'];
  readonly projectCategories: ProjectCategory[] = ['web', 'mobile', 'api', 'oss'];
  readonly projectStatuses: ProjectStatus[] = ['active', 'completed', 'archived'];
  readonly achievementTypes: AchievementType[] = ['award', 'recognition', 'publication', 'talk'];

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'personal', label: 'personal' },
    { id: 'bio', label: 'bio' },
    { id: 'academic', label: 'formacionAcademica' },
    { id: 'skills', label: 'skills' },
    { id: 'experience', label: 'experiencia' },
    { id: 'projects', label: 'proyectos' },
    { id: 'logros', label: 'logros' },
    { id: 'pdf-certifications', label: 'certificadosPdf' },
    { id: 'sections', label: 'secciones' },
  ];

  selectTab(tab: Tab): void {
    this.activeTab.set(tab);
    if (tab === 'pdf-certifications') this.pdfCertificates.load();
  }

  openDrawer(): void {
    const p = this.store.profile();
    if (!p) return;
    this.draft.set(this.normalizeDraft(structuredClone(p)));
    this.saveError.set('');
    this.saveSuccess.set(false);
    this.activeTab.set('personal');
    this.open.set(true);
  }

  close(): void {
    this.open.set(false);
    this.openChange.emit(false);
  }

  toggleDrawer(): void {
    if (this.open()) this.close();
    else this.openDrawer();
  }

  selectPdf(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.pdfError.set('');
    this.pdfSuccess.set('');
    if (
      file &&
      ((file.type && file.type !== 'application/pdf') || !file.name.toLowerCase().endsWith('.pdf'))
    ) {
      this.pdfError.set('seleccionaArchivo');
      this.clearPdfSelection();
      return;
    }
    if (file && file.size > 7_500_000) {
      this.pdfError.set('archivoNo');
      this.clearPdfSelection();
      return;
    }
    this.selectedPdf.set(file);
  }

  clearPdfSelection(): void {
    if (this.pdfFileInput) this.pdfFileInput.nativeElement.value = '';
    this.selectedPdf.set(null);
  }

  isPhoneValid(phone: string): boolean {
    return /^\d{10}$/.test(phone);
  }

  uploadPdf(): void {
    const file = this.selectedPdf();
    const name = this.pdfName().trim();
    if (!file || !name || this.pdfSaving()) return;

    this.pdfSaving.set(true);
    this.pdfError.set('');
    this.pdfSuccess.set('');
    this.pdfCertificates.upload(file, name, this.pdfIssuer().trim(), this.pdfDate().trim()).subscribe({
      next: () => {
        this.clearPdfSelection();
        this.pdfName.set('');
        this.pdfIssuer.set('');
        this.pdfDate.set('');
        this.pdfSaving.set(false);
        this.pdfSuccess.set('certificadoAgregado');
        this.pdfCertificates.load(true);
      },
      error: (response: { error?: { error?: string } }) => {
        this.pdfError.set(response.error?.error ?? 'noPudo4');
        this.pdfSaving.set(false);
      },
    });
  }

  removePdf(id: string): void {
    this.pdfRemovingId.set(id);
    this.pdfError.set('');
    this.pdfSuccess.set('');
    this.pdfCertificates.remove(id).subscribe({
      next: () => {
        this.pdfRemovingId.set('');
        this.pdfSuccess.set('certificadoEliminado');
        this.pdfCertificates.load(true);
      },
      error: (response: { error?: { error?: string } }) => {
        this.pdfError.set(response.error?.error ?? 'noPudo5');
        this.pdfRemovingId.set('');
      },
    });
  }

  save(): void {
    const d = this.draft();
    if (!d) return;
    if (!this.isPhoneValid(d.personal.phone)) {
      this.activeTab.set('personal');
      this.saveError.set('telefonoDebe');
      return;
    }
    const normalizedDraft = this.buildSaveDraft(d);
    this.draft.set(normalizedDraft);
    this.saving.set(true);
    this.saveError.set('');
    this.saveSuccess.set(false);

    this.http
      .put<Profile>(`${environment.api}/profile`, normalizedDraft, {
        headers: { 'x-admin-token': this.auth.getToken() },
      })
      .subscribe({
        next: (updated) => {
          const mergedProfile = {
            ...normalizedDraft,
            personal: {
              ...normalizedDraft.personal,
              avatar: updated.personal?.avatar ?? normalizedDraft.personal.avatar,
            },
          };
          this.store.profile.set(this.normalizeDraft(mergedProfile));
          this.saving.set(false);
          this.saveSuccess.set(true);
          setTimeout(() => this.saveSuccess.set(false), 2500);
        },
        error: (response: HttpErrorResponse) => {
          this.saveError.set(
            response.status === 401
              ? 'sesionAdministrador'
              : (response.error?.error ?? 'errorGuardar'),
          );
          this.saving.set(false);
        },
      });
  }

  addAcademic(): void {
    const d = this.draft();
    if (!d) return;
    const newAcademic: Academic = {
      id: `academic-${Date.now()}`,
      degree: '',
      institution: '',
      period: { start: '', end: null },
      description: '',
      order: d.academic.length,
      visible: true,
    };
    this.draft.set({ ...d, academic: this.normalizeItems([newAcademic, ...d.academic]) });
    this.focusNewItem('academic');
  }

  removeAcademic(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      academic: this.normalizeItems(d.academic.filter((_, i) => i !== index)),
    });
  }

  updateAcademic(
    index: number,
    field: 'degree' | 'institution' | 'description',
    value: string,
  ): void {
    const d = this.draft();
    if (!d) return;
    const academic = d.academic.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    this.draft.set({ ...d, academic: this.normalizeItems(academic) });
  }

  updateAcademicPeriod(index: number, key: 'start' | 'end', value: string): void {
    const d = this.draft();
    if (!d) return;
    const academic = d.academic.map((item, i) =>
      i === index
        ? {
            ...item,
            period: { ...item.period, [key]: key === 'end' ? value || null : value },
          }
        : item,
    );
    this.draft.set({ ...d, academic });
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
      order: d.skills.length,
      visible: true,
    };
    this.draft.set({ ...d, skills: this.normalizeItems([newSkill, ...d.skills]) });
    this.focusNewItem('skills');
  }

  removeSkill(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, skills: this.normalizeItems(d.skills.filter((_, i) => i !== index)) });
  }

  updateSkill(index: number, field: keyof Skill, value: string): void {
    const d = this.draft();
    if (!d) return;
    const skills = d.skills.map((s, i) => (i === index ? { ...s, [field]: value } : s));
    this.draft.set({ ...d, skills: this.normalizeItems(skills) });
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
      order: d.experience.length,
      visible: true,
    };
    this.draft.set({ ...d, experience: this.normalizeItems([newExp, ...d.experience]) });
    this.focusNewItem('experience');
  }

  removeExperience(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      experience: this.normalizeItems(d.experience.filter((_, i) => i !== index)),
    });
  }

  updateExp(index: number, field: string, value: unknown): void {
    const d = this.draft();
    if (!d) return;
    const experience = d.experience.map((e, i) => (i === index ? { ...e, [field]: value } : e));
    this.draft.set({ ...d, experience: this.normalizeItems(experience) });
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
      order: d.projects.length,
      visible: true,
    };
    this.draft.set({ ...d, projects: this.normalizeItems([newProj, ...d.projects]) });
    this.focusNewItem('projects');
  }

  removeProject(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      projects: this.normalizeItems(d.projects.filter((_, i) => i !== index)),
    });
  }

  updateProject(index: number, field: string, value: unknown): void {
    const d = this.draft();
    if (!d) return;
    const projects = d.projects.map((p, i) => (i === index ? { ...p, [field]: value } : p));
    this.draft.set({ ...d, projects: this.normalizeItems(projects) });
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
      order: d.certifications.length,
      visible: true,
    };
    this.draft.set({ ...d, certifications: this.normalizeItems([newCert, ...d.certifications]) });
    this.focusNewItem('certifications');
  }

  removeCert(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      certifications: this.normalizeItems(d.certifications.filter((_, i) => i !== index)),
    });
  }

  updateCert(index: number, field: keyof Certification, value: string): void {
    const d = this.draft();
    if (!d) return;
    const certifications = d.certifications.map((c, i) =>
      i === index ? { ...c, [field]: value } : c,
    );
    this.draft.set({ ...d, certifications: this.normalizeItems(certifications) });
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
      order: d.achievements.length,
      visible: true,
    };
    this.draft.set({ ...d, achievements: this.normalizeItems([newA, ...d.achievements]) });
    this.focusNewItem('achievements');
  }

  removeAchievement(index: number): void {
    const d = this.draft();
    if (!d) return;
    this.draft.set({
      ...d,
      achievements: this.normalizeItems(d.achievements.filter((_, i) => i !== index)),
    });
  }

  updateAchievement(index: number, field: keyof Achievement, value: string): void {
    const d = this.draft();
    if (!d) return;
    const achievements = d.achievements.map((a, i) => (i === index ? { ...a, [field]: value } : a));
    this.draft.set({ ...d, achievements: this.normalizeItems(achievements) });
  }

  readonly itemDragFrom = signal<number | null>(null);
  readonly itemDragOver = signal<number | null>(null);
  readonly itemDragCollection = signal<ItemCollectionKey | null>(null);
  readonly collapsedItems = signal<ReadonlySet<string>>(new Set());

  isItemCollapsed(collection: string, id: string): boolean {
    return this.collapsedItems().has(`${collection}:${id}`);
  }

  toggleItemCollapsed(collection: string, id: string): void {
    const key = `${collection}:${id}`;
    this.collapsedItems.update((items) => {
      const updated = new Set(items);
      if (updated.has(key)) updated.delete(key);
      else updated.add(key);
      return updated;
    });
  }

  setItemsCollapsed(collection: string, items: Array<{ id: string }>, collapsed: boolean): void {
    this.collapsedItems.update((current) => {
      const updated = new Set(current);
      for (const item of items) {
        const key = `${collection}:${item.id}`;
        if (collapsed) updated.add(key);
        else updated.delete(key);
      }
      return updated;
    });
  }

  private setCollectionItems(collection: ItemCollectionKey, items: unknown[]): void {
    const d = this.draft();
    if (!d) return;
    const normalized = (items as Array<{ id: string; order?: number; visible?: boolean }>).map(
      (item, index) => ({
        ...item,
        order: index,
        visible: typeof item.visible === 'boolean' ? item.visible : true,
      }),
    );
    switch (collection) {
      case 'academic':
        this.draft.set({ ...d, academic: normalized as Academic[] });
        break;
      case 'skills':
        this.draft.set({ ...d, skills: normalized as Skill[] });
        break;
      case 'experience':
        this.draft.set({ ...d, experience: normalized as Experience[] });
        break;
      case 'projects':
        this.draft.set({ ...d, projects: normalized as Project[] });
        break;
      case 'certifications':
        this.draft.set({ ...d, certifications: normalized as Certification[] });
        break;
      case 'achievements':
        this.draft.set({ ...d, achievements: normalized as Achievement[] });
        break;
    }
  }

  private getCollectionItems(
    collection: ItemCollectionKey,
  ): Array<{ id: string; order: number; visible: boolean }> {
    const d = this.draft();
    if (!d) return [];
    switch (collection) {
      case 'academic':
        return d.academic;
      case 'skills':
        return d.skills;
      case 'experience':
        return d.experience;
      case 'projects':
        return d.projects;
      case 'certifications':
        return d.certifications;
      case 'achievements':
        return d.achievements;
    }
  }

  onItemDragStart(collection: ItemCollectionKey, index: number): void {
    this.itemDragCollection.set(collection);
    this.itemDragFrom.set(index);
  }

  onItemDragOver(event: DragEvent, collection: ItemCollectionKey, index: number): void {
    event.preventDefault();
    this.itemDragCollection.set(collection);
    this.itemDragOver.set(index);
  }

  onItemDrop(event: DragEvent, collection: ItemCollectionKey, toIndex: number): void {
    event.preventDefault();
    const fromIndex = this.itemDragFrom();
    if (fromIndex === null || fromIndex === toIndex || this.itemDragCollection() !== collection) {
      this.onItemDragEnd();
      return;
    }

    const items = [...this.getCollectionItems(collection)];
    const [moved] = items.splice(fromIndex, 1);
    items.splice(toIndex, 0, moved);
    this.setCollectionItems(collection, items);
    this.onItemDragEnd();
  }

  onItemDragEnd(): void {
    this.itemDragFrom.set(null);
    this.itemDragOver.set(null);
    this.itemDragCollection.set(null);
  }

  toggleItemVisible(collection: ItemCollectionKey, index: number): void {
    const items = [...this.getCollectionItems(collection)];
    const updated = items.map((item, i) =>
      i === index ? { ...item, visible: !item.visible } : item,
    );
    this.setCollectionItems(collection, updated);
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
