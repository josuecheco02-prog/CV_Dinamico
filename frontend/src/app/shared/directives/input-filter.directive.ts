import { Directive, HostListener, Input } from '@angular/core';

export type InputFilter = 'digits' | 'alphanumeric' | 'text';

const isAllowedInput = (value: string, filter: InputFilter): boolean => {
  if (filter === 'digits') return /^\d*$/.test(value);
  if (filter === 'alphanumeric') return /^[\p{L}\p{N}]*$/u.test(value);
  return true;
};

@Directive({
  selector: '[appInputFilter]',
  standalone: true,
})
export class InputFilterDirective {
  @Input({ required: true }) appInputFilter!: InputFilter;

  @HostListener('beforeinput', ['$event'])
  onBeforeInput(event: InputEvent): void {
    if (
      event.inputType.startsWith('insert') &&
      event.data !== null &&
      !isAllowedInput(event.data, this.appInputFilter)
    ) {
      event.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    const pastedText = event.clipboardData?.getData('text') ?? '';
    if (!isAllowedInput(pastedText, this.appInputFilter)) event.preventDefault();
  }
}
