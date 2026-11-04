import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-edit-profile-card-header',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div class="ep-card__meta">
      <span class="ep-section-row__handle" [title]="'arrastrar' | translate">⠿</span>
      <button
        class="ep-card__collapse"
        [attr.aria-expanded]="!collapsed()"
        [attr.aria-label]="(collapsed() ? 'expandirElemento' : 'contraerElemento') | translate"
        (click)="collapseToggle.emit()"
      >
        <span>{{ title() }}</span>
        <span>{{ collapsed() ? '+' : '−' }}</span>
      </button>
      <button
        class="ep-section-row__toggle"
        [class.ep-section-row__toggle--on]="visible()"
        (click)="visibilityToggle.emit()"
        [title]="(visible() ? 'Ocultar elemento' : 'Mostrar elemento') | translate"
      >
        {{ (visible() ? 'visible' : 'oculta') | translate }}
      </button>
    </div>
  `,
})
export class EditProfileCardHeaderComponent {
  readonly title = input.required<string>();
  readonly collapsed = input.required<boolean>();
  readonly visible = input.required<boolean>();
  readonly collapseToggle = output<void>();
  readonly visibilityToggle = output<void>();
}
