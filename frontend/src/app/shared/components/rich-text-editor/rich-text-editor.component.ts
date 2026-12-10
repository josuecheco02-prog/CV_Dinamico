import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { Alignment } from '@ckeditor/ckeditor5-alignment';
import { Bold, Italic, Underline } from '@ckeditor/ckeditor5-basic-styles';
import type { EditorConfig } from '@ckeditor/ckeditor5-core';
import { ClassicEditor } from '@ckeditor/ckeditor5-editor-classic';
import { Essentials } from '@ckeditor/ckeditor5-essentials';
import { List } from '@ckeditor/ckeditor5-list';
import { Paragraph } from '@ckeditor/ckeditor5-paragraph';
import spanishTranslations from 'ckeditor5/translations/es.js';
import { Component, EventEmitter, Input, Output, computed, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-rich-text-editor',
  standalone: true,
  imports: [CKEditorModule, FormsModule],
  templateUrl: './rich-text-editor.component.html',
  styleUrl: './rich-text-editor.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class RichTextEditorComponent {
  @Input() value = '';
  @Input() ariaLabel = '';
  @Output() readonly valueChange = new EventEmitter<string>();

  readonly Editor = ClassicEditor;
  private readonly language = inject(LanguageService);
  readonly config = computed<EditorConfig>(() => {
    const language = this.language.language();
    return {
      licenseKey: 'GPL',
      language,
      ...(language === 'es' ? { translations: [spanishTranslations] } : {}),
      plugins: [Essentials, Paragraph, Bold, Italic, Underline, List, Alignment],
      toolbar: [
        'undo',
        'redo',
        '|',
        'bold',
        'italic',
        'underline',
        '|',
        'alignment',
        '|',
        'bulletedList',
        'numberedList',
      ],
      alignment: {
        options: ['left', 'center', 'right', 'justify'],
      },
      root: { label: this.ariaLabel },
    };
  });

  onValueChange(value: string): void {
    this.value = value;
    this.valueChange.emit(value);
  }
}
