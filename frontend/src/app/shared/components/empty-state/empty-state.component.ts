import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty-state" role="status">
      <h3 class="empty-state__title">{{ title() }}</h3>
      <p class="empty-state__subtitle">{{ subtitle() }}</p>
    </div>
  `,
  styleUrl: './empty-state.component.scss',
})
export class EmptyStateComponent {
  title = input.required<string>();
  subtitle = input.required<string>();
}
