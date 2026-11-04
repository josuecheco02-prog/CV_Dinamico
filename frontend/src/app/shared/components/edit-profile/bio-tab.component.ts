import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ProfileEditorTabBase } from './profile-editor-tab.base';

@Component({
  selector: 'app-edit-profile-bio-tab',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  templateUrl: './bio-tab.component.html',
})
export class BioTabComponent extends ProfileEditorTabBase {}
