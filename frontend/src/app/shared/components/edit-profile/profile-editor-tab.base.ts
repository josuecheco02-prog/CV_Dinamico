import { Directive, ElementRef, inject, input, output } from '@angular/core';
import { Profile } from '../../../core/models/profile.model';
import { ProfileEditorListState } from './profile-editor-list-state';
import { ProfileEditorState } from './profile-editor-state';

@Directive()
export abstract class ProfileEditorTabBase {
  readonly draft = input.required<Profile>();
  readonly d = this.draft;
  readonly draftChange = output<Profile>();
  private readonly listState = inject(ProfileEditorListState);
  readonly editor = new ProfileEditorState(
    () => this.draft(),
    (draft) => this.draftChange.emit(draft),
    this.listState,
    (collection) => this.focusNewItem(collection),
  );
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private focusNewItem(collection: string): void {
    requestAnimationFrame(() => {
      const body = this.host.nativeElement.closest<HTMLElement>('.ep-drawer__body');
      if (!body) return;
      body.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        const target = this.host.nativeElement.querySelector<HTMLElement>(
          `[data-new-focus="${collection}"]`,
        );
        target?.focus();
      }, 0);
    });
  }
}
