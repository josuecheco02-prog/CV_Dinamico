import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { EditProfileCardHeaderComponent } from './edit-profile-card-header.component';
import { EditProfileGroupControlsComponent } from './edit-profile-group-controls.component';
import { ProfileEditorTabBase } from './profile-editor-tab.base';

@Component({
  selector: 'app-edit-profile-achievements-tab',
  standalone: true,
  imports: [FormsModule, TranslatePipe, EditProfileCardHeaderComponent, EditProfileGroupControlsComponent],
  templateUrl: './logros-tab.component.html',
})
export class AchievementsTabComponent extends ProfileEditorTabBase {}
