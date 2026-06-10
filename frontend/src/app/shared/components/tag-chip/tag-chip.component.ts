import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-tag-chip',
  template: `
    <button
      class="tag-chip"
      [class.tag-chip--active]="active()"
      (click)="selected.emit(value())"
      type="button"
    >
      {{ label() }}
    </button>
  `,
  styleUrl: './tag-chip.component.scss',
})
export class TagChipComponent {
  label = input.required<string>();
  value = input.required<string>();
  active = input(false);
  selected = output<string>();
}
