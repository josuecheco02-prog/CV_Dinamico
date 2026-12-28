import {
  Achievement,
  AchievementType,
  Academic,
  Certification,
  ProfileTranslations,
  Experience,
  Personal,
  Profile,
  Project,
  ProjectCategory,
  ProjectStatus,
  Skill,
  SkillCategory,
  SkillLevel,
  Social,
} from '../../../core/models/profile.model';
import { ProfileEditorListState } from './profile-editor-list-state';

export type ItemCollection =
  | 'academic'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'certifications'
  | 'achievements';
type CollectionItem = Academic | Skill | Experience | Project | Certification | Achievement;

export class ProfileEditorState {
  readonly skillLevels: SkillLevel[] = ['basic', 'intermediate', 'advanced', 'expert'];
  readonly skillCategories: SkillCategory[] = ['frontend', 'backend', 'devops', 'tools', 'soft'];
  readonly projectCategories: ProjectCategory[] = ['web', 'mobile', 'api', 'oss'];
  readonly projectStatuses: ProjectStatus[] = ['active', 'completed', 'archived'];
  readonly achievementTypes: AchievementType[] = ['award', 'recognition', 'publication', 'talk'];

  get itemDragFrom() {
    return this.listState.itemDragFrom;
  }

  get itemDragOver() {
    return this.listState.itemDragOver;
  }

  get itemDragCollection() {
    return this.listState.itemDragCollection;
  }

  get collapsedItems() {
    return this.listState.collapsedItems;
  }

  get dragFrom() {
    return this.listState.dragFrom;
  }

  get dragOver() {
    return this.listState.dragOver;
  }

  constructor(
    private readonly readDraft: () => Profile,
    private readonly writeDraft: (draft: Profile) => void,
    private readonly listState: ProfileEditorListState,
    private readonly focusNewItem: (collection: ItemCollection) => void,
  ) {}

  private updateDraft(update: (draft: Profile) => Profile): void {
    this.writeDraft(update(this.readDraft()));
  }

  translationValue(
    item: { translations?: ProfileTranslations },
    field: string,
  ): string {
    const value = item.translations?.en?.[field];
    return typeof value === 'string' ? value : '';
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

  updatePersonal(field: keyof Personal, value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      personal: { ...draft.personal, [field]: value },
    }));
  }

  updatePersonalTranslation(field: 'role' | 'location', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      personal: this.setTranslation(draft.personal, field, value),
    }));
  }

  updateSocial(key: keyof Social, value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      personal: {
        ...draft.personal,
        socials: { ...draft.personal.socials, [key]: value },
      },
    }));
  }

  updateBioSummary(value: string): void {
    this.updateDraft((draft) => ({ ...draft, bio: { ...draft.bio, summary: value } }));
  }

  updateBioTranslation(field: 'summary' | 'highlightsHtml', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      bio: this.setTranslation(draft.bio, field, value),
    }));
  }

  addHighlight(): void {
    this.updateDraft((draft) => ({
      ...draft,
      bio: { ...draft.bio, highlights: [...draft.bio.highlights, ''] },
    }));
  }

  removeHighlight(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      bio: { ...draft.bio, highlights: draft.bio.highlights.filter((_, i) => i !== index) },
    }));
  }

  updateHighlight(index: number, value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      bio: { ...draft.bio, highlights: draft.bio.highlights.map((item, i) => (i === index ? value : item)) },
    }));
  }

  addAcademic(): void {
    this.updateDraft((draft) => {
      const item: Academic = {
        id: `academic-${Date.now()}`,
        degree: '',
        institution: '',
        period: { start: '', end: null },
        description: '',
        order: draft.academic.length,
        visible: true,
      };
      return { ...draft, academic: this.normalizeItems([item, ...draft.academic]) };
    });
    this.focusNewItem('academic');
  }

  removeAcademic(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      academic: this.normalizeItems(draft.academic.filter((_, i) => i !== index)),
    }));
  }

  updateAcademic(index: number, field: 'degree' | 'institution' | 'description', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      academic: this.normalizeItems(
        draft.academic.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
      ),
    }));
  }

  updateAcademicTranslation(
    index: number,
    field: 'description',
    value: string,
  ): void {
    this.updateDraft((draft) => ({
      ...draft,
      academic: draft.academic.map((item, current) =>
        current === index ? this.setTranslation(item, field, value) : item,
      ),
    }));
  }

  updateAcademicPeriod(index: number, key: 'start' | 'end', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      academic: draft.academic.map((item, i) =>
        i === index
          ? { ...item, period: { ...item.period, [key]: key === 'end' ? value || null : value } }
          : item,
      ),
    }));
  }

  addSkill(): void {
    this.updateDraft((draft) => {
      const item: Skill = {
        id: `skill-${Date.now()}`,
        name: '',
        category: 'frontend',
        level: 'intermediate',
        icon: '',
        order: draft.skills.length,
        visible: true,
      };
      return { ...draft, skills: this.normalizeItems([item, ...draft.skills]) };
    });
    this.focusNewItem('skills');
  }

  removeSkill(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      skills: this.normalizeItems(draft.skills.filter((_, i) => i !== index)),
    }));
  }

  updateSkill(index: number, field: keyof Skill, value: Skill[keyof Skill]): void {
    this.updateDraft((draft) => ({
      ...draft,
      skills: this.normalizeItems(
        draft.skills.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
      ),
    }));
  }

  // ── Enlaces skill ↔ experiencia/proyecto ────────────────────────────────────
  // Los enlaces se editan desde el elemento que aporta la prueba (experiencia o
  // proyecto) mediante chips; las referencias de cada skill se derivan en el store.

  visibleSkills(): Skill[] {
    return this.readDraft().skills.filter((skill) => skill.visible !== false);
  }

  private normalizeName(value: string): string {
    return value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  }

  // Semilla de preselección: tecnologías del elemento que coinciden por nombre
  // con una skill existente. Solo sugiere; el administrador confirma y guarda.
  private seededSkillIds(technologies: string[]): string[] {
    return this.visibleSkills()
      .filter((skill) =>
        (technologies ?? []).some((technology) => {
          const normalizedTechnology = this.normalizeName(technology);
          if (!normalizedTechnology) return false;
          const normalizedSkill = this.normalizeName(skill.name);
          return (
            normalizedSkill === normalizedTechnology ||
            (normalizedTechnology.length >= 4 &&
              normalizedSkill.includes(normalizedTechnology))
          );
        }),
      )
      .map((skill) => skill.id);
  }

  experienceSkillIds(experience: Experience): string[] {
    return experience.skillIds ?? this.seededSkillIds(experience.technologies ?? []);
  }

  projectSkillIds(project: Project): string[] {
    return project.skillIds ?? this.seededSkillIds(project.technologies ?? []);
  }

  updateExperienceSkillIds(index: number, ids: string[]): void {
    this.updateExp(index, 'skillIds', ids.length ? ids : undefined);
  }

  updateProjectSkillIds(index: number, ids: string[]): void {
    this.updateProject(index, 'skillIds', ids.length ? ids : undefined);
  }

  updateSkillTranslation(index: number, field: 'evidence', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      skills: draft.skills.map((item, i) =>
        i === index ? this.setTranslation(item, field, value) : item,
      ),
    }));
  }

  addExperience(): void {
    this.updateDraft((draft) => {
      const item: Experience = {
        id: `exp-${Date.now()}`,
        company: '',
        role: '',
        period: { start: '', end: null },
        current: false,
        description: '',
        technologies: [],
        achievements: [],
        order: draft.experience.length,
        visible: true,
      };
      return { ...draft, experience: this.normalizeItems([item, ...draft.experience]) };
    });
    this.focusNewItem('experience');
  }

  removeExperience(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      experience: this.normalizeItems(draft.experience.filter((_, i) => i !== index)),
    }));
  }

  updateExp(index: number, field: keyof Experience, value: Experience[keyof Experience]): void {
    this.updateDraft((draft) => ({
      ...draft,
      experience: this.normalizeItems(
        draft.experience.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
      ),
    }));
  }

  updateExperienceTranslation(
    index: number,
    field: 'description' | 'achievementsHtml',
    value: string,
  ): void {
    this.updateDraft((draft) => ({
      ...draft,
      experience: draft.experience.map((item, current) =>
        current === index ? this.setTranslation(item, field, value) : item,
      ),
    }));
  }

  updateExpPeriod(index: number, key: 'start' | 'end', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      experience: draft.experience.map((item, i) =>
        i === index
          ? { ...item, period: { ...item.period, [key]: key === 'end' ? value || null : value } }
          : item,
      ),
    }));
  }

  updateExpList(index: number, field: 'technologies' | 'achievements', raw: string): void {
    this.updateExp(
      index,
      field,
      raw.split(',').map((value) => value.trim()).filter(Boolean),
    );
  }

  addProject(): void {
    this.updateDraft((draft) => {
      const item: Project = {
        id: `proj-${Date.now()}`,
        name: '',
        description: '',
        technologies: [],
        category: 'web',
        status: 'active',
        featured: false,
        links: { repo: '', demo: '' },
        order: draft.projects.length,
        visible: true,
      };
      return { ...draft, projects: this.normalizeItems([item, ...draft.projects]) };
    });
    this.focusNewItem('projects');
  }

  removeProject(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      projects: this.normalizeItems(draft.projects.filter((_, i) => i !== index)),
    }));
  }

  updateProject(index: number, field: keyof Project, value: Project[keyof Project]): void {
    this.updateDraft((draft) => ({
      ...draft,
      projects: this.normalizeItems(
        draft.projects.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
      ),
    }));
  }

  updateProjectTranslation(index: number, field: 'description', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      projects: draft.projects.map((item, current) =>
        current === index ? this.setTranslation(item, field, value) : item,
      ),
    }));
  }

  updateProjectLink(index: number, key: 'repo' | 'demo', value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      projects: draft.projects.map((item, i) =>
        i === index ? { ...item, links: { ...item.links, [key]: value } } : item,
      ),
    }));
  }

  updateProjectTechs(index: number, raw: string): void {
    this.updateProject(
      index,
      'technologies',
      raw.split(',').map((value) => value.trim()).filter(Boolean),
    );
  }

  addCert(): void {
    this.updateDraft((draft) => {
      const item: Certification = {
        id: `cert-${Date.now()}`,
        name: '',
        issuer: '',
        date: '',
        credentialUrl: '',
        badge: '',
        order: draft.certifications.length,
        visible: true,
      };
      return { ...draft, certifications: this.normalizeItems([item, ...draft.certifications]) };
    });
    this.focusNewItem('certifications');
  }

  removeCert(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      certifications: this.normalizeItems(draft.certifications.filter((_, i) => i !== index)),
    }));
  }

  updateCert(index: number, field: keyof Certification, value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      certifications: this.normalizeItems(
        draft.certifications.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
      ),
    }));
  }

  addAchievement(): void {
    this.updateDraft((draft) => {
      const item: Achievement = {
        id: `ach-${Date.now()}`,
        title: '',
        description: '',
        date: '',
        type: 'recognition',
        order: draft.achievements.length,
        visible: true,
      };
      return { ...draft, achievements: this.normalizeItems([item, ...draft.achievements]) };
    });
    this.focusNewItem('achievements');
  }

  removeAchievement(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      achievements: this.normalizeItems(draft.achievements.filter((_, i) => i !== index)),
    }));
  }

  updateAchievement(index: number, field: keyof Achievement, value: string): void {
    this.updateDraft((draft) => ({
      ...draft,
      achievements: this.normalizeItems(
        draft.achievements.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
      ),
    }));
  }

  updateAchievementTranslation(
    index: number,
    field: 'title' | 'description',
    value: string,
  ): void {
    this.updateDraft((draft) => ({
      ...draft,
      achievements: draft.achievements.map((item, current) =>
        current === index ? this.setTranslation(item, field, value) : item,
      ),
    }));
  }

  private setTranslation<T extends { translations?: ProfileTranslations }>(
    item: T,
    field: string,
    value: string,
  ): T {
    return {
      ...item,
      translations: {
        ...item.translations,
        en: {
          ...item.translations?.en,
          [field]: value,
        },
      },
    };
  }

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

  private getCollectionItems(collection: ItemCollection): CollectionItem[] {
    return this.readDraft()[collection];
  }

  private setCollectionItems(collection: ItemCollection, items: CollectionItem[]): void {
    const normalized = items.map((item, index) => ({
      ...item,
      order: index,
      visible: typeof item.visible === 'boolean' ? item.visible : true,
    }));
    this.updateDraft((draft) => ({ ...draft, [collection]: normalized }));
  }

  onItemDragStart(collection: ItemCollection, index: number): void {
    this.itemDragCollection.set(collection);
    this.itemDragFrom.set(index);
  }

  onItemDragOver(event: DragEvent, collection: ItemCollection, index: number): void {
    event.preventDefault();
    this.itemDragCollection.set(collection);
    this.itemDragOver.set(index);
  }

  onItemDrop(event: DragEvent, collection: ItemCollection, toIndex: number): void {
    event.preventDefault();
    const fromIndex = this.itemDragFrom();
    if (fromIndex === null || fromIndex === toIndex || this.itemDragCollection() !== collection) {
      this.onItemDragEnd();
      return;
    }
    const items = [...this.getCollectionItems(collection)];
    const [moved] = items.splice(fromIndex, 1);
    if (moved) items.splice(toIndex, 0, moved);
    this.setCollectionItems(collection, items);
    this.onItemDragEnd();
  }

  onItemDragEnd(): void {
    this.itemDragFrom.set(null);
    this.itemDragOver.set(null);
    this.itemDragCollection.set(null);
  }

  toggleItemVisible(collection: ItemCollection, index: number): void {
    const items = this.getCollectionItems(collection).map((item, i) =>
      i === index ? { ...item, visible: !item.visible } : item,
    );
    this.setCollectionItems(collection, items);
  }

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
    if (fromIndex !== null && fromIndex !== toIndex) {
      this.updateDraft((draft) => {
        const sections = [...draft.sections];
        const [moved] = sections.splice(fromIndex, 1);
        if (moved) sections.splice(toIndex, 0, moved);
        return { ...draft, sections: sections.map((section, order) => ({ ...section, order })) };
      });
    }
    this.onDragEnd();
  }

  onDragEnd(): void {
    this.dragFrom.set(null);
    this.dragOver.set(null);
  }

  toggleSectionVisible(index: number): void {
    this.updateDraft((draft) => ({
      ...draft,
      sections: draft.sections.map((section, i) =>
        i === index ? { ...section, visible: !section.visible } : section,
      ),
    }));
  }

  isPhoneValid(phone: string): boolean {
    return /^\d{10}$/.test(phone);
  }
}
