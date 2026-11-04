import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { EditProfileCardHeaderComponent } from './edit-profile-card-header.component';
import { EditProfileGroupControlsComponent } from './edit-profile-group-controls.component';
import { ProfileEditorTabBase } from './profile-editor-tab.base';

@Component({
  selector: 'app-edit-profile-academic-tab',
  standalone: true,
  imports: [FormsModule, TranslatePipe, EditProfileCardHeaderComponent, EditProfileGroupControlsComponent],
  templateUrl: './academic-tab.component.html',
})
export class AcademicTabComponent extends ProfileEditorTabBase {}
