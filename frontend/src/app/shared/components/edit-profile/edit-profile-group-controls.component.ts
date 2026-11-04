import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-edit-profile-group-controls',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div class="ep-list-header">
      <span class="ep-list-count">{{ count() }} {{ label() | translate }}</span>
      <div class="ep-list-header__actions">
        @if (count() > 2) {
          <button class="btn btn--outline ep-group-action" type="button" (click)="collapseAll.emit(true)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15" aria-hidden="true">
              <path d="m6 15 6-6 6 6" />
            </svg>
            {{ 'contraerTodo' | translate }}
          </button>
          <button class="btn btn--outline ep-group-action" type="button" (click)="collapseAll.emit(false)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
            {{ 'expandirTodo' | translate }}
          </button>
        }
        <button class="ep-add-btn" type="button" (click)="add.emit()">{{ addLabel() | translate }}</button>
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
