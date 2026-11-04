import { Injectable, signal } from '@angular/core';

@Injectable()
export class ProfileEditorListState {
  readonly itemDragFrom = signal<number | null>(null);
  readonly itemDragOver = signal<number | null>(null);
  readonly itemDragCollection = signal<string | null>(null);
  readonly collapsedItems = signal<ReadonlySet<string>>(new Set());
  readonly dragFrom = signal<number | null>(null);
  readonly dragOver = signal<number | null>(null);
}
