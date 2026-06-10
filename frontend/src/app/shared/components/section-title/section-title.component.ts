import { Component, computed, inject, input } from '@angular/core';
import { ProfileStore } from '../../../core/services/profile.store';

@Component({
  selector: 'app-section-title',
  template: `
    <div class="section-title">
      <span class="section-title__tag">{{ displayTag() }}</span>
      <h2 class="section-title__heading">{{ title() }}</h2>
      @if (subtitle()) {
        <p class="section-title__subtitle">{{ subtitle() }}</p>
      }
    </div>
  `,
  styleUrl: './section-title.component.scss',
})
export class SectionTitleComponent {
  private readonly store = inject(ProfileStore);

  tag = input('');
  sectionId = input('');
  title = input.required<string>();
  subtitle = input('');

  readonly displayTag = computed(() => {
    if (this.tag()) {
      return this.tag();
    }
    if (this.sectionId()) {
      return this.store.sectionTag(this.sectionId());
    }
    return '//';
  });
}
