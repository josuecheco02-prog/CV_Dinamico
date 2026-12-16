import { Component, computed, inject } from '@angular/core';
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
