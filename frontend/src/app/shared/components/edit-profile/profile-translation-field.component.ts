import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { RichTextEditorComponent } from '../rich-text-editor/rich-text-editor.component';

@Component({
  selector: 'app-profile-translation-field',
  standalone: true,
  imports: [FormsModule, TranslatePipe, RichTextEditorComponent],
  template: `
    <div class="ep-field ep-field--full">
      <span class="ep-label">
        {{ label() | translate }} <span class="ep-translation-language">{{ 'idiomaIngles' | translate }}</span>
      </span>
      @if (rich()) {
        @defer (on immediate) {
          <app-rich-text-editor
            [ariaLabel]="label() | translate"
            [value]="value()"
            (valueChange)="valueChange.emit($event)"
          />
        } @placeholder {
          <div class="ep-input ep-textarea" aria-hidden="true"></div>
        }
      } @else {
        <input
          class="ep-input"
          [ngModel]="value()"
          (ngModelChange)="valueChange.emit($event)"
          [attr.aria-label]="(label() | translate) + ' (' + ('idiomaIngles' | translate) + ')'"
        />
      }
    </div>
  `,
})
export class ProfileTranslationFieldComponent {
  readonly label = input.required<string>();
  readonly value = input('');
  readonly rich = input(false);
  readonly valueChange = output<string>();
}
