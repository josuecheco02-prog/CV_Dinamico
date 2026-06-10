import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ProfileStore } from '../../core/services/profile.store';
import { TooltipDirective } from '../../shared/directives';

@Component({
  selector: 'app-hero',
  imports: [TooltipDirective],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
})
export class HeroComponent {
  readonly store = inject(ProfileStore);
  readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);

  readonly uploading = signal(false);
  readonly uploadError = signal('');

  constructor() {
    this.store.load();
  }

  scrollTo(fragment: string): void {
    document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth' });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploading.set(true);
    this.uploadError.set('');

    const form = new FormData();
    form.append('avatar', file);

    this.http
      .post<{ avatar: string }>(`${environment.api}/profile/avatar`, form, {
        headers: { 'x-admin-token': this.auth.getToken() },
      })
      .subscribe({
        next: ({ avatar }) => {
          const p = this.store.profile();
          if (p) {
            this.store.profile.set({ ...p, personal: { ...p.personal, avatar } });
          }
          this.uploading.set(false);
        },
        error: () => {
          this.uploadError.set('Error al subir la imagen. Máx 2 MB.');
          this.uploading.set(false);
        },
      });

    input.value = '';
  }
}
