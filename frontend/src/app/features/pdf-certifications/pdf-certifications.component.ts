import {
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { PdfCertification } from '../../core/models/profile.model';
import { PdfCertificationStore } from '../../core/services/pdf-certification.store';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-pdf-certifications',
  imports: [SectionTitleComponent, EmptyStateComponent, TranslatePipe],
  templateUrl: './pdf-certifications.component.html',
  styleUrl: './pdf-certifications.component.scss',
})
export class PdfCertificationsComponent implements OnInit, OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  readonly store = inject(PdfCertificationStore);
  readonly selectedCertificate = signal<PdfCertification | null>(null);
  private readonly viewerDialog = viewChild<ElementRef<HTMLDialogElement>>('viewerDialog');

  private scrollLock?: {
    scrollY: number;
    bodyPosition: string;
    bodyTop: string;
    bodyWidth: string;
    bodyOverflow: string;
    htmlOverflow: string;
  };

  ngOnInit(): void {
    if (!('IntersectionObserver' in globalThis)) {
      this.store.load();
      return;
    }

    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          this.store.load();
          this.observer?.disconnect();
        }
      },
      { rootMargin: '200px 0px' },
    );
    this.observer.observe(this.elementRef.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.unlockPageScroll();
  }

  openViewer(certificate: PdfCertification): void {
    if (window.matchMedia('(max-width: 520px)').matches) {
      window.location.assign(this.store.pdfUrl(certificate.id));
      return;
    }

    this.selectedCertificate.set(certificate);
    // Espera un microtask para que Angular renderice el @if interior
    // antes de llamar showModal(), garantizando que el iframe ya existe.
    Promise.resolve().then(() => {
      const dialog = this.viewerDialog()?.nativeElement;
      if (dialog && !dialog.open) {
        this.lockPageScroll();
        dialog.showModal();
      }
    });
  }

  closeViewer(): void {
    const dialog = this.viewerDialog()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
    // Limpia el signal después de cerrar el dialog nativo para que
    // el MutationObserver no procese el iframe mientras el dialog sigue abierto.
    this.selectedCertificate.set(null);
    this.unlockPageScroll();
  }

  closeViewerOnBackdrop(event: MouseEvent): void {
    if (event.target === this.viewerDialog()?.nativeElement) this.closeViewer();
  }

  private lockPageScroll(): void {
    if (this.scrollLock) return;
    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;
    this.scrollLock = {
      scrollY,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      bodyOverflow: body.style.overflow,
      htmlOverflow: html.style.overflow,
    };
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    html.style.overflow = 'hidden';
  }

  private unlockPageScroll(): void {
    const lockedStyles = this.scrollLock;
    if (!lockedStyles) return;
    document.body.style.position = lockedStyles.bodyPosition;
    document.body.style.top = lockedStyles.bodyTop;
    document.body.style.width = lockedStyles.bodyWidth;
    document.body.style.overflow = lockedStyles.bodyOverflow;
    document.documentElement.style.overflow = lockedStyles.htmlOverflow;
    this.scrollLock = undefined;
    window.scrollTo(0, lockedStyles.scrollY);
  }
}
