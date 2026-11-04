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
          <button class="ep-group-btn" (click)="collapseAll.emit(true)">
            {{ 'contraerTodo' | translate }}
          </button>
          <button class="ep-group-btn" (click)="collapseAll.emit(false)">
            {{ 'expandirTodo' | translate }}
          </button>
        }
        <button class="ep-add-btn" (click)="add.emit()">{{ addLabel() | translate }}</button>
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
