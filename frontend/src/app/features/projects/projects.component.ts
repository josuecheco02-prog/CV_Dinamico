import { Component, inject } from '@angular/core';
import { ProjectCategory, ProjectStatus } from '../../core/models/profile.model';
import { ProfileStore } from '../../core/services/profile.store';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TagChipComponent } from '../../shared/components/tag-chip/tag-chip.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: 'activo',
  completed: 'completado',
  archived: 'archivado',
};
const STATUS_VARIANT = { active: 'success', completed: 'accent', archived: 'muted' } as const;

interface CategoryOption {
  value: ProjectCategory | 'all';
  label: string;
}

@Component({
  selector: 'app-projects',
  imports: [SectionTitleComponent, TagChipComponent, BadgeComponent, EmptyStateComponent, TranslatePipe],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss',
})
export class ProjectsComponent {
  readonly store = inject(ProfileStore);

  readonly categories: CategoryOption[] = [
    { value: 'all', label: 'todosProyectos' },
    { value: 'web', label: 'Web' },
    { value: 'api', label: 'API / CLI' },
    { value: 'mobile', label: 'mobileLabel' },
    { value: 'oss', label: 'openSource' },
  ];

  statusLabel(s: ProjectStatus): string {
    return STATUS_LABEL[s];
  }
  statusVariant(s: ProjectStatus) {
    return STATUS_VARIANT[s];
  }

  selectCategory(value: string): void {
    this.store.setProjectCategory(value as ProjectCategory | 'all');
  }
}
