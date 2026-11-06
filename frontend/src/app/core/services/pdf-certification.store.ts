import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { PdfCertification } from '../models/profile.model';

const CERTIFICATE_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable({ providedIn: 'root' })
export class PdfCertificationStore {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly auth = inject(AuthService);
  private readonly endpoint = `${environment.api}/profile/pdf-certifications`;
  private loaded = false;
  private readonly certificateData = signal<PdfCertification[]>([]);

  readonly certificates = computed(() => this.certificateData());
  readonly loading = signal(false);
  readonly error = signal('');

  load(force = false): void {
    if (this.loading() || (this.loaded && !force)) return;
    this.loading.set(true);
    this.error.set('');
    this.http.get<PdfCertification[]>(this.endpoint).subscribe({
      next: (certificates) => {
        this.certificateData.set(certificates);
        this.loaded = true;
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No se pudieron cargar las certificaciones PDF.');
        this.loading.set(false);
      },
    });
  }

  upload(file: File, name: string, issuer: string, date: string): Observable<PdfCertification> {
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('name', name);
    formData.append('issuer', issuer);
    formData.append('date', date);
    return this.http.post<PdfCertification>(this.endpoint, formData, {
      headers: { 'x-admin-token': this.getToken() },
    });
  }

  remove(id: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${this.endpoint}/${encodeURIComponent(id)}`, {
      headers: { 'x-admin-token': this.getToken() },
    });
  }

  pdfUrl(id: string): string {
    const origin = environment.api.replace(/\/api\/?$/, '');
    return `${origin}/uploads/certifications/${encodeURIComponent(id)}.pdf`;
  }

  pdfResourceUrl(id: string): SafeResourceUrl {
    if (!CERTIFICATE_ID_PATTERN.test(id)) {
      throw new Error('Identificador de certificado PDF inválido.');
    }
    // eslint-disable-next-line sonarjs/no-angular-bypass-sanitization -- UUID check limits this to a fixed same-origin PDF path.
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.pdfUrl(id));
  }

  private getToken(): string {
    return this.auth.getToken();
  }
}
