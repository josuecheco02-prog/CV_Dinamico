import { Component, input } from '@angular/core';

@Component({
  selector: 'app-section-title',
  template: `
    <div class="section-title">
      <span class="section-title__tag">{{ tag() }}</span>
      <h2 class="section-title__heading">{{ title() }}</h2>
      @if (subtitle()) {
        <p class="section-title__subtitle">{{ subtitle() }}</p>
      }
    </div>
  `,
  styleUrl: './section-title.component.scss',
})
export class SectionTitleComponent {
  tag = input('//');
  title = input.required<string>();
  subtitle = input('');
}
