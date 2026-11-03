import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  ElementRef,
  HostListener,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileStore } from '../../../core/services/profile.store';
import { TooltipDirective } from '../../directives';
import { EditProfileComponent } from '../edit-profile/edit-profile.component';
import { ThemePickerComponent } from '../theme-picker/theme-picker.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

interface LoginErrorPayload {
  error?: string;
  remainingAttempts?: number;
  retryAfterSeconds?: number;
}

@Component({
  selector: 'app-admin-panel',
  imports: [FormsModule, EditProfileComponent, ThemePickerComponent, TooltipDirective, TranslatePipe],
  templateUrl: './admin-panel.component.html',
  styleUrl: './admin-panel.component.scss',
})
export class AdminPanelComponent {
  readonly auth = inject(AuthService);
  private readonly profileStore = inject(ProfileStore);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  readonly settingsOpen = signal(false);
  readonly themeOpen = signal(false);

  private readonly editProfile = viewChild(EditProfileComponent);
  private readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');
  readonly adminSidebarOpen = signal(false);
  private readonly openSidebarOnAdminSession = effect(() => {
    if (this.auth.isAdmin() && this.profileStore.profile()) {
      untracked(() => this.openAdminSidebar());
    }
  });

  readonly showModal = signal(false);
  readonly password = signal('');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly remainingAttempts = signal<number | null>(null);
  readonly retryAfterSeconds = signal(0);
  readonly retryCountdown = computed(() => this.formatDuration(this.retryAfterSeconds()));
  private countdownTimer?: ReturnType<typeof setInterval>;

  @HostListener('document:click', ['$event'])
  closeSettingsOnOutsideClick(event: MouseEvent): void {
    if (this.settingsOpen() && !this.elementRef.nativeElement.contains(event.target as Node)) {
      this.closeSettings();
    }
  }

  @HostListener('document:keydown.escape')
  closeSettingsOnEscape(): void {
    this.closeSettings();
  }

  toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
    if (!this.settingsOpen()) this.themeOpen.set(false);
  }

  toggleTheme(): void {
    this.themeOpen.update((open) => !open);
  }

  closeSettings(): void {
    this.settingsOpen.set(false);
    this.themeOpen.set(false);
  }

  openModal(): void {
    this.closeSettings();
    this.password.set('');
    this.clearLoginFeedback();
    this.showModal.set(true);
    requestAnimationFrame(() => {
      this.passwordInput()?.nativeElement.focus();
      setTimeout(() => this.passwordInput()?.nativeElement.focus(), 0);
    });
  }

  closeModal(): void {
    this.showModal.set(false);
    this.stopCountdown();
  }

  updatePassword(password: string): void {
    this.password.set(password);
    this.clearLoginFeedback();
  }

  submit(): void {
    if (
      !this.password() ||
      this.loading() ||
      (this.remainingAttempts() === 0 && this.retryAfterSeconds() > 0)
    ) {
      return;
    }
    this.loading.set(true);
    this.clearLoginFeedback();

    this.auth.login(this.password()).subscribe({
      next: ({ token }) => {
        this.auth.setSession(token);
        this.loading.set(false);
        this.showModal.set(false);
        this.closeSettings();
      },
      error: (response: HttpErrorResponse) => {
        const payload =
          response.error && typeof response.error === 'object'
            ? (response.error as LoginErrorPayload)
            : {};
        this.error.set(
          payload.error ??
            (response.status === 0
              ? 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
              : 'No se pudo verificar la contraseña. Inténtalo de nuevo.'),
        );
        if (
          Number.isInteger(payload.remainingAttempts) &&
          payload.remainingAttempts! >= 0 &&
          Number.isFinite(payload.retryAfterSeconds) &&
          payload.retryAfterSeconds! >= 0
        ) {
          this.remainingAttempts.set(payload.remainingAttempts!);
          this.startCountdown(payload.retryAfterSeconds!);
        }
        this.loading.set(false);
      },
    });
  }

  logout(): void {
    this.closeSettings();
    this.editProfile()?.close();
    this.adminSidebarOpen.set(false);
    this.auth.logout();
  }

  toggleAdminSidebar(): void {
    if (this.adminSidebarOpen()) {
      this.editProfile()?.close();
      this.adminSidebarOpen.set(false);
      return;
    }
    this.openAdminSidebar();
  }

  private openAdminSidebar(): void {
    const editor = this.editProfile();
    if (!editor) return;
    if (editor.open()) {
      this.adminSidebarOpen.set(true);
      return;
    }
    editor.openDrawer();
    this.adminSidebarOpen.set(editor.open());
  }

  private startCountdown(seconds: number): void {
    this.stopCountdown();
    this.retryAfterSeconds.set(Math.ceil(seconds));
    if (this.retryAfterSeconds() === 0) return;

    this.countdownTimer = setInterval(() => {
      const remaining = this.retryAfterSeconds() - 1;
      this.retryAfterSeconds.set(Math.max(remaining, 0));
      if (remaining <= 0) this.stopCountdown();
    }, 1000);
  }

  private stopCountdown(): void {
    if (this.countdownTimer) clearInterval(this.countdownTimer);
    this.countdownTimer = undefined;
  }

  private clearLoginFeedback(): void {
    this.stopCountdown();
    this.error.set('');
    this.remainingAttempts.set(null);
    this.retryAfterSeconds.set(0);
  }

  private formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return minutes > 0
      ? `${minutes} min ${remainingSeconds.toString().padStart(2, '0')} s`
      : `${remainingSeconds} s`;
  }
}
