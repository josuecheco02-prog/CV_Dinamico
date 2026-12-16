import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../button/button.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { EditProfileCardHeaderComponent } from './edit-profile-card-header.component';
import { EditProfileGroupControlsComponent } from './edit-profile-group-controls.component';
import { ProfileEditorTabBase } from './profile-editor-tab.base';
import { ProfileEditorSortableCardComponent } from './profile-editor-sortable-card.component';
import { ProfileTranslationFieldComponent } from './profile-translation-field.component';

@Component({
  selector: 'app-edit-profile-skills-tab',
  standalone: true,
  imports: [
    FormsModule,
    TranslatePipe,
    ButtonComponent,
    EditProfileCardHeaderComponent,
    EditProfileGroupControlsComponent,
    ProfileEditorSortableCardComponent,
    ProfileTranslationFieldComponent,
  ],
  templateUrl: './skills-tab.component.html',
})
export class SkillsTabComponent extends ProfileEditorTabBase {}
