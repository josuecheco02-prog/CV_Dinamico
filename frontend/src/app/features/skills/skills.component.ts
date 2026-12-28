import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  Skill,
  SkillCategory,
  SkillLevel,
  SkillReferenceTarget,
} from '../../core/models/profile.model';
import { ProfileStore } from '../../core/services/profile.store';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TagChipComponent } from '../../shared/components/tag-chip/tag-chip.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const LEVEL_ORDER: Record<SkillLevel, number> = {
  expert: 4,
  advanced: 3,
  intermediate: 2,
  basic: 1,
};
const LEVEL_LABEL: Record<SkillLevel, string> = {
  expert: 'experto',
  advanced: 'avanzado',
  intermediate: 'intermedio',
  basic: 'basico',
};
const LEVEL_VARIANT = {
  expert: 'accent',
  advanced: 'success',
  intermediate: 'warning',
  basic: 'muted',
} as const;

interface CategoryOption {
  value: SkillCategory | 'all';
  label: string;
}

interface LevelOption {
  value: SkillLevel | 'all';
  label: string;
}

@Component({
  selector: 'app-skills',
  imports: [SectionTitleComponent, TagChipComponent, BadgeComponent, EmptyStateComponent, TranslatePipe],
  templateUrl: './skills.component.html',
  styleUrl: './skills.component.scss',
})
export class SkillsComponent {
  readonly store = inject(ProfileStore);

  // Nivel más alto primero; dentro del mismo nivel se conserva el orden del perfil.
  readonly sortedSkills = computed(() =>
    [...this.store.skills()].sort((a, b) => LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level]),
  );

  // Modal de evidencia: solo para skills con evidencia y sin referencias.
  readonly evidenceSkill = signal<Skill | null>(null);
  private readonly evidenceClose = viewChild<ElementRef<HTMLButtonElement>>('evidenceClose');

  openEvidence(skill: Skill): void {
    this.evidenceSkill.set(skill);
    queueMicrotask(() => this.evidenceClose()?.nativeElement.focus());
  }

  closeEvidence(): void {
    this.evidenceSkill.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.evidenceSkill()) {
      this.closeEvidence();
    }
  }

  scrollToSection(target: SkillReferenceTarget): void {
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth' });
  }

  // Las referencias llegan derivadas por id desde el store; el label visible
  // se resuelve aquí con el nombre real de la empresa o del proyecto.
  skillReferences(skill: Skill): Array<{ label: string; target: SkillReferenceTarget }> {
    return (skill.references ?? [])
      .map((reference) => ({
        label:
          reference.target === 'experience'
            ? this.store.experience().find((item) => item.id === reference.refId)?.company ?? ''
            : this.store.projects().find((item) => item.id === reference.refId)?.name ?? '',
        target: reference.target,
      }))
      .filter((reference) => reference.label.length > 0);
  }

  // Bloque de referencias/evidencia con alto fijo: "Ver más" habilita el
  // scroll interno solo cuando el contenido desborda ese alto.
  private readonly detailBlocks = viewChildren<ElementRef<HTMLElement>>('detailBlock');
  readonly expandedIds = signal<ReadonlySet<string>>(new Set());
  readonly overflowingIds = signal<ReadonlySet<string>>(new Set());

  constructor() {
    // Remedir cuando cambian las skills visibles (filtros, idioma, carga).
    effect(() => {
      this.sortedSkills();
      queueMicrotask(() => this.measureOverflow());
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.measureOverflow();
  }

  private measureOverflow(): void {
    const overflowing = new Set<string>();
    for (const block of this.detailBlocks()) {
      const el = block.nativeElement;
      const id = el.dataset['skillId'];
      if (id && el.scrollHeight > el.clientHeight + 1) {
        overflowing.add(id);
      }
    }
    this.overflowingIds.set(overflowing);
  }

  toggleExpanded(skillId: string): void {
    const next = new Set(this.expandedIds());
    if (next.has(skillId)) {
      next.delete(skillId);
    } else {
      next.add(skillId);
    }
    this.expandedIds.set(next);
  }

  readonly categories: CategoryOption[] = [
    { value: 'all', label: 'todasSkills' },
    { value: 'frontend', label: 'Frontend' },
    { value: 'backend', label: 'Backend' },
    { value: 'devops', label: 'DevOps' },
    { value: 'tools', label: 'herramientas' },
    { value: 'soft', label: 'softSkills' },
  ];

  readonly levels: LevelOption[] = [
    { value: 'all', label: 'todosNiveles' },
    { value: 'basic', label: 'basico' },
    { value: 'intermediate', label: 'intermedio' },
    { value: 'advanced', label: 'avanzado' },
    { value: 'expert', label: 'experto' },
  ];

  levelLabel(level: SkillLevel): string {
    return LEVEL_LABEL[level];
  }
  levelVariant(level: SkillLevel) {
    return LEVEL_VARIANT[level];
  }
  levelDots(level: SkillLevel): number[] {
    return Array.from({ length: 4 }, (_, i) => (i < LEVEL_ORDER[level] ? 1 : 0));
  }

  selectCategory(value: string): void {
    this.store.setSkillCategory(value as SkillCategory | 'all');
  }

  selectLevel(value: string): void {
    this.store.setSkillLevel(value as SkillLevel | 'all');
  }
}
