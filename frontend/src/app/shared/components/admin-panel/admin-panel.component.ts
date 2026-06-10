import { Component, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { EditProfileComponent } from '../edit-profile/edit-profile.component';

@Component({
  selector: 'app-admin-panel',
  imports: [FormsModule, EditProfileComponent],
  templateUrl: './admin-panel.component.html',
  styleUrl: './admin-panel.component.scss',
})
export class AdminPanelComponent {
  readonly auth = inject(AuthService);

  @ViewChild(EditProfileComponent) private editProfile!: EditProfileComponent;

  readonly showModal = signal(false);
  readonly password = signal('');
  readonly loading = signal(false);
  readonly error = signal('');

  openModal(): void {
    this.password.set('');
    this.error.set('');
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(): void {
    if (!this.password()) return;
    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.password()).subscribe({
      next: ({ token }) => {
        this.auth.setSession(token);
        this.loading.set(false);
        this.showModal.set(false);
      },
      error: () => {
        this.error.set('Credenciales incorrectas.');
        this.loading.set(false);
      },
    });
  }

  logout(): void {
    this.auth.logout();
  }

  openEdit(): void {
    this.editProfile.openDrawer();
  }
}
