import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly isAdmin = signal(false);
  private token = '';

  getToken(): string {
    return this.token;
  }

  login(password: string) {
    return this.http.post<{ token: string }>(`${environment.api}/auth/login`, { password });
  }

  setSession(token: string): void {
    this.token = token;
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
    this.token = '';
    this.isAdmin.set(false);
  }
}
