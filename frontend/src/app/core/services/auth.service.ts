import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly isAdmin = signal(false);
  private token = '';

  constructor() {
    this.restoreSession();
  }

  getToken(): string {
    return this.token;
  }

  private restoreSession(): void {
    const token = sessionStorage.getItem('admin-session-token');
    if (!token) return;

    this.token = token;
    this.http
      .get<{ ok: boolean }>(`${environment.api}/auth/session`, {
        headers: { 'x-admin-token': token },
      })
      .subscribe({
        next: () => {
          if (this.token === token) this.isAdmin.set(true);
        },
        error: (response: { status?: number }) => {
          if (response.status === 401 && this.token === token) {
            this.clearSession();
          }
        },
      });
  }

  login(password: string) {
    return this.http.post<{ token: string }>(`${environment.api}/auth/login`, { password });
  }

  setSession(token: string): void {
    this.token = token;
    sessionStorage.setItem('admin-session-token', token);
    this.isAdmin.set(true);
  }

  logout(): void {
    this.http
      .post(
        `${environment.api}/auth/logout`,
        {},
        {
          headers: { 'x-admin-token': this.token },
        },
      )
      .subscribe();
    this.clearSession();
  }

  private clearSession(): void {
    this.token = '';
    sessionStorage.removeItem('admin-session-token');
    this.isAdmin.set(false);
  }
}
