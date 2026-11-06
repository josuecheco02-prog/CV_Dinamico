import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputFilterDirective } from '../../directives/input-filter.directive';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ProfileEditorTabBase } from './profile-editor-tab.base';
import { RichTextEditorComponent } from '../rich-text-editor/rich-text-editor.component';
import { ProfileTranslationFieldComponent } from './profile-translation-field.component';

@Component({
  selector: 'app-edit-profile-personal-tab',
  standalone: true,
  imports: [
    FormsModule,
    InputFilterDirective,
    TranslatePipe,
    RichTextEditorComponent,
    ProfileTranslationFieldComponent,
  ],
  templateUrl: './personal-tab.component.html',
})
export class PersonalTabComponent extends ProfileEditorTabBase {}
