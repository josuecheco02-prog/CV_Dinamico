import { Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '../button/button.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { PdfCertificationStore } from '../../../core/services/pdf-certification.store';
import { ProfileEditorTabBase } from './profile-editor-tab.base';

@Component({
  selector: 'app-edit-profile-pdf-tab',
  standalone: true,
  imports: [FormsModule, TranslatePipe, ButtonComponent],
  templateUrl: './pdf-certifications-tab.component.html',
})
export class PdfTabComponent extends ProfileEditorTabBase {
  readonly pdfCertificates = inject(PdfCertificationStore);
  @ViewChild('pdfFileInput') private pdfFileInput?: ElementRef<HTMLInputElement>;

  readonly selectedPdf = signal<File | null>(null);
  readonly pdfName = signal('');
  readonly pdfIssuer = signal('');
  readonly pdfDate = signal('');
  readonly pdfSaving = signal(false);
  readonly pdfRemovingId = signal('');
  readonly pdfError = signal('');
  readonly pdfSuccess = signal('');

  selectPdf(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.pdfError.set('');
    this.pdfSuccess.set('');
    if (
      file &&
      ((file.type && file.type !== 'application/pdf') || !file.name.toLowerCase().endsWith('.pdf'))
    ) {
      this.pdfError.set('seleccionaArchivo');
      this.clearPdfSelection();
      return;
    }
    if (file && file.size > 7_500_000) {
      this.pdfError.set('archivoNo');
      this.clearPdfSelection();
      return;
    }
    this.selectedPdf.set(file);
  }

  clearPdfSelection(): void {
    if (this.pdfFileInput) this.pdfFileInput.nativeElement.value = '';
    this.selectedPdf.set(null);
  }

  uploadPdf(): void {
    const file = this.selectedPdf();
    const name = this.pdfName().trim();
    if (!file || !name || this.pdfSaving()) return;

    this.pdfSaving.set(true);
    this.pdfError.set('');
    this.pdfSuccess.set('');
    this.pdfCertificates.upload(file, name, this.pdfIssuer().trim(), this.pdfDate().trim()).subscribe({
      next: () => {
        this.clearPdfSelection();
        this.pdfName.set('');
        this.pdfIssuer.set('');
        this.pdfDate.set('');
        this.pdfSaving.set(false);
        this.pdfSuccess.set('certificadoAgregado');
        this.pdfCertificates.load(true);
      },
      error: (response: { error?: { error?: string } }) => {
        this.pdfError.set(response.error?.error ?? 'noPudo4');
        this.pdfSaving.set(false);
      },
    });
  }

  removePdf(id: string): void {
    this.pdfRemovingId.set(id);
    this.pdfError.set('');
    this.pdfSuccess.set('');
    this.pdfCertificates.remove(id).subscribe({
      next: () => {
        this.pdfRemovingId.set('');
        this.pdfSuccess.set('certificadoEliminado');
        this.pdfCertificates.load(true);
      },
      error: (response: { error?: { error?: string } }) => {
        this.pdfError.set(response.error?.error ?? 'noPudo5');
        this.pdfRemovingId.set('');
      },
    });
  }
}
