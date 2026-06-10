import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CookieConsentService {
  readonly accepted = signal<boolean>(!!localStorage.getItem('cookieAccepted'));

  accept() {
    localStorage.setItem('cookieAccepted', '1');
    this.accepted.set(true);
  }
}
