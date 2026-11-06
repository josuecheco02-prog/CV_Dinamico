import { Component, input, output } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonTone = 'default' | 'danger';

@Component({
  selector: 'app-button',
  standalone: true,
  template: `
    <button
      class="btn"
      [class.btn--primary]="variant() === 'primary'"
      [class.btn--outline]="variant() === 'secondary'"
      [class.ui-button--danger]="tone() === 'danger'"
      [class.ui-button--compact]="compact()"
      [class.ui-button--flat]="flat()"
      [class.ui-button--full-width]="fullWidth()"
      [type]="type()"
      [disabled]="disabled()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-expanded]="expanded()"
      (click)="clicked.emit($event)"
    >
      <ng-content />
    </button>
  `,
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('secondary');
  readonly tone = input<ButtonTone>('default');
  readonly compact = input(false);
  readonly flat = input(false);
  readonly fullWidth = input(false);
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly ariaLabel = input('');
  readonly expanded = input<boolean | null>(null);
  readonly clicked = output<MouseEvent>();
}
