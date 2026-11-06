import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-edit-profile-group-controls',
  standalone: true,
  imports: [TranslatePipe, ButtonComponent],
  styleUrl: './edit-profile-group-controls.component.scss',
  template: `
    <div class="ep-list-header">
      <span class="ep-list-count">{{ count() }} {{ label() | translate }}</span>
      <div class="ep-list-header__actions">
        @if (count() > 2) {
          <app-button variant="secondary" [compact]="true" (clicked)="collapseAll.emit(true)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15" aria-hidden="true">
              <path d="m6 15 6-6 6 6" />
            </svg>
            {{ 'contraerTodo' | translate }}
          </app-button>
          <app-button variant="secondary" [compact]="true" (clicked)="collapseAll.emit(false)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
            {{ 'expandirTodo' | translate }}
          </app-button>
        }
        <app-button variant="secondary" [compact]="true" (clicked)="add.emit()">
          {{ addLabel() | translate }}
        </app-button>
      </div>
    </div>
  `,
})
export class EditProfileGroupControlsComponent {
  readonly count = input.required<number>();
  readonly label = input('');
  readonly addLabel = input('agregar');
  readonly collapseAll = output<boolean>();
  readonly add = output<void>();
}
