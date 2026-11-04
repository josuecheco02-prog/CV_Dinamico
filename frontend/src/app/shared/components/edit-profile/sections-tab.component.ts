import { Component } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ProfileEditorTabBase } from './profile-editor-tab.base';

@Component({
  selector: 'app-edit-profile-sections-tab',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './sections-tab.component.html',
})
export class SectionsTabComponent extends ProfileEditorTabBase {}
