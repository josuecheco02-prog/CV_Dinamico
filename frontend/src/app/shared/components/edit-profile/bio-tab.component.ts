import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../button/button.component';
import { RichTextEditorComponent } from '../rich-text-editor/rich-text-editor.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ProfileEditorTabBase } from './profile-editor-tab.base';
import { ProfileTranslationFieldComponent } from './profile-translation-field.component';

@Component({
  selector: 'app-edit-profile-bio-tab',
  standalone: true,
  imports: [
    FormsModule,
    TranslatePipe,
    ButtonComponent,
    RichTextEditorComponent,
    ProfileTranslationFieldComponent,
  ],
  templateUrl: './bio-tab.component.html',
})
export class BioTabComponent extends ProfileEditorTabBase {}
