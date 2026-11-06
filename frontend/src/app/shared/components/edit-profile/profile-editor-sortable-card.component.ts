import { Component, input } from '@angular/core';
import { ItemCollection, ProfileEditorState } from './profile-editor-state';

@Component({
  selector: 'app-profile-editor-sortable-card',
  standalone: true,
  template: `
    <div
      class="ep-card"
      [class.ep-card--dragging]="
        editor().itemDragCollection() === collection() && editor().itemDragFrom() === index()
      "
      [class.ep-card--dragover]="
        editor().itemDragCollection() === collection() && editor().itemDragOver() === index()
      "
      draggable="true"
      (dragstart)="editor().onItemDragStart(collection(), index())"
      (dragover)="editor().onItemDragOver($event, collection(), index())"
      (drop)="editor().onItemDrop($event, collection(), index())"
      (dragend)="editor().onItemDragEnd()"
    >
      <ng-content />
    </div>
  `,
  styleUrl: './profile-editor-sortable-card.component.scss',
})
export class ProfileEditorSortableCardComponent {
  readonly editor = input.required<ProfileEditorState>();
  readonly collection = input.required<ItemCollection>();
  readonly index = input.required<number>();
}
