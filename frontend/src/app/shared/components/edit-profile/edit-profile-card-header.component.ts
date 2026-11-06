import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-edit-profile-card-header',
  standalone: true,
  imports: [TranslatePipe, ButtonComponent],
  styleUrl: './edit-profile-card-header.component.scss',
  template: `
    <div class="ep-card__meta">
      <span class="ep-section-row__handle" [title]="'arrastrar' | translate">⠿</span>
      <app-button
        class="ep-card__collapse"
        variant="secondary"
        [compact]="true"
        [flat]="true"
        [fullWidth]="true"
        [ariaLabel]="(collapsed() ? 'expandirElemento' : 'contraerElemento') | translate"
        [expanded]="!collapsed()"
        (clicked)="collapseToggle.emit()"
      >
        <span>{{ title() }}</span>
        <svg
          class="ep-card__collapse-arrow"
          [class.ep-card__collapse-arrow--collapsed]="collapsed()"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          width="16"
          height="16"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </app-button>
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
