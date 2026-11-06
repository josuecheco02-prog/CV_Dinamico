import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../button/button.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { EditProfileCardHeaderComponent } from './edit-profile-card-header.component';
import { EditProfileGroupControlsComponent } from './edit-profile-group-controls.component';
import { ProfileEditorTabBase } from './profile-editor-tab.base';
import { ProfileEditorSortableCardComponent } from './profile-editor-sortable-card.component';
import { RichTextEditorComponent } from '../rich-text-editor/rich-text-editor.component';
import { ProfileTranslationFieldComponent } from './profile-translation-field.component';

@Component({
  selector: 'app-edit-profile-achievements-tab',
  standalone: true,
  imports: [
    FormsModule,
    TranslatePipe,
    ButtonComponent,
    EditProfileCardHeaderComponent,
    EditProfileGroupControlsComponent,
    ProfileEditorSortableCardComponent,
    RichTextEditorComponent,
    ProfileTranslationFieldComponent,
  ],
  templateUrl: './logros-tab.component.html',
})
export class AchievementsTabComponent extends ProfileEditorTabBase {}
