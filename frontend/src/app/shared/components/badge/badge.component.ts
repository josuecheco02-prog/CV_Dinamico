import { Component, input } from '@angular/core';

type BadgeVariant = 'default' | 'accent' | 'success' | 'warning' | 'muted';

@Component({
  selector: 'app-badge',
  template: `<span class="badge badge--{{ variant() }}">{{ text() }}</span>`,
  styleUrl: './badge.component.scss',
})
export class BadgeComponent {
  text = input.required<string>();
  variant = input<BadgeVariant>('default');
}
