import { Component, computed, input, output } from '@angular/core';
import { Skill, SkillLevel } from '../../../core/models/profile.model';
import { TranslatePipe } from '../../pipes/translate.pipe';

const LEVEL_ORDER: Record<SkillLevel, number> = {
  expert: 4,
  advanced: 3,
  intermediate: 2,
  basic: 1,
};

@Component({
  selector: 'app-skill-chips-field',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './skill-chips-field.component.html',
  styleUrl: './skill-chips-field.component.scss',
})
export class SkillChipsFieldComponent {
  readonly skills = input.required<Skill[]>();
  readonly selectedIds = input<string[]>([]);
  readonly selectedIdsChange = output<string[]>();

  // Nivel más alto primero; dentro del mismo nivel se conserva el orden del perfil.
  readonly sortedSkills = computed(() =>
    [...this.skills()].sort((a, b) => LEVEL_ORDER[b.level] - LEVEL_ORDER[a.level]),
  );

  isSelected(skillId: string): boolean {
    return this.selectedIds().includes(skillId);
  }

  toggle(skillId: string): void {
    const selected = this.selectedIds();
    this.selectedIdsChange.emit(
      selected.includes(skillId)
        ? selected.filter((id) => id !== skillId)
        : [...selected, skillId],
    );
  }
}
