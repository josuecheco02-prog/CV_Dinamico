import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { ProfileStore } from '../../core/services/profile.store';
import { CvExportService, CvSelection } from '../../core/services/cv-export.service';
import { CvSelectorComponent } from './cv-selector.component';
import { LanguageService } from '../../core/services/language.service';
import { TooltipDirective } from '../../shared/directives';

@Component({
  selector: 'app-hero',
  imports: [TooltipDirective, TranslatePipe, CvSelectorComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
})
export class HeroComponent {
  private static readonly MAX_AVATAR_SIZE = 15 * 1024 * 1024;
  private static readonly MAX_AVATAR_PIXELS = 40_000_000;
  private static readonly AVATAR_OUTPUT_SIZE = 480;

  readonly store = inject(ProfileStore);
  readonly auth = inject(AuthService);
  readonly cvExport = inject(CvExportService);
  private readonly language = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cropDialog = viewChild<ElementRef<HTMLDialogElement>>('cropDialog');

  readonly uploading = signal(false);
  readonly uploadError = signal('');
  readonly cropFile = signal<File | null>(null);
  readonly cropPreview = signal('');
  readonly cropImageWidth = signal(0);
  readonly cropImageHeight = signal(0);
  readonly cropZoom = signal(1);
  readonly cropOffsetX = signal(0.5);
  readonly cropOffsetY = signal(0.5);
  readonly exportError = signal('');
  readonly selectorOpen = signal(false);

  private cropImage?: HTMLImageElement;
  private cropObjectUrl?: string;
  private pendingCropObjectUrl?: string;
  private dragStart?: {
    pointerX: number;
    pointerY: number;
    offsetX: number;
    offsetY: number;
  };

  constructor() {
    this.store.load();
    effect(() => {
      if (this.cropFile()) {
        const dialog = this.cropDialog()?.nativeElement;
        if (dialog && !dialog.open) dialog.showModal();
      }
    });
    this.destroyRef.onDestroy(() => this.releaseCropImage());
  }

  scrollTo(fragment: string): void {
    document.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth' });
  }

  exportCv(): void {
    if (!this.store.profile()) return;
    this.exportError.set('');
    this.selectorOpen.set(true);
  }

  generateCv(selection: CvSelection): void {
    const profile = this.store.profile();
    this.selectorOpen.set(false);
    if (!profile) return;

    const opened = this.cvExport.open(
      profile,
      {
        title: this.language.translate('cvExportTitle'),
        profile: this.language.translate('cvProfile'),
        highlights: this.language.translate('cvHighlights'),
        experience: this.language.translate('experiencia'),
        education: this.language.translate('formacionAcademica'),
        skills: this.language.translate('skills'),
        projects: this.language.translate('proyectos'),
        certifications: this.language.translate('certificaciones'),
        achievements: this.language.translate('logros'),
        present: this.language.translate('presente'),
        verify: this.language.translate('cvVerify'),
        categories: {
          frontend: 'Frontend',
          backend: 'Backend',
          devops: 'DevOps',
          tools: this.language.translate('herramientas'),
          soft: this.language.translate('softSkills'),
        },
        levels: {
          basic: this.language.translate('basico'),
          intermediate: this.language.translate('intermedio'),
          advanced: this.language.translate('avanzado'),
          expert: this.language.translate('experto'),
        },
      },
      this.language.language(),
      selection,
    );
    if (!opened) this.exportError.set('cvExportBlocked');
  }

  previewWidthPercent(): number {
    const width = this.cropImageWidth();
    const height = this.cropImageHeight();
    if (!width || !height) return 100;
    return (Math.max(1, width / Math.min(width, height)) * 100 * this.cropZoom());
  }

  previewHeightPercent(): number {
    const width = this.cropImageWidth();
    const height = this.cropImageHeight();
    if (!width || !height) return 100;
    return (Math.max(1, height / Math.min(width, height)) * 100 * this.cropZoom());
  }

  startCropDrag(event: PointerEvent): void {
    if (this.uploading()) return;
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) return;
    target.setPointerCapture(event.pointerId);
    this.dragStart = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: this.cropOffsetX(),
      offsetY: this.cropOffsetY(),
    };
  }

  moveCrop(event: PointerEvent): void {
    if (!this.dragStart || !(event.currentTarget instanceof HTMLElement)) return;
    const start = this.dragStart;
    const viewport = event.currentTarget;
    const overflowX = Math.max(0, viewport.clientWidth * (this.previewWidthPercent() / 100 - 1));
    const overflowY = Math.max(0, viewport.clientHeight * (this.previewHeightPercent() / 100 - 1));

    if (overflowX) {
      this.cropOffsetX.set(
        this.clamp(start.offsetX - (event.clientX - start.pointerX) / overflowX),
      );
    }
    if (overflowY) {
      this.cropOffsetY.set(
        this.clamp(start.offsetY - (event.clientY - start.pointerY) / overflowY),
      );
    }
  }

  endCropDrag(): void {
    this.dragStart = undefined;
  }

  setCropZoom(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) this.cropZoom.set(Number(input.value));
  }

  setCropOffsetX(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) this.cropOffsetX.set(Number(input.value));
  }

  setCropOffsetY(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) this.cropOffsetY.set(Number(input.value));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.closeCropDialog();
    this.uploadError.set('');

    if (!file.type.startsWith('image/')) {
      this.uploadError.set('seleccionaArchivo2');
      return;
    }
    if (file.size > HeroComponent.MAX_AVATAR_SIZE) {
      this.uploadError.set('imagenDebe');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    this.pendingCropObjectUrl = objectUrl;
    const image = new Image();
    image.onload = () => {
      if (this.pendingCropObjectUrl !== objectUrl) return;
      if (image.naturalWidth * image.naturalHeight > HeroComponent.MAX_AVATAR_PIXELS) {
        this.pendingCropObjectUrl = undefined;
        URL.revokeObjectURL(objectUrl);
        this.uploadError.set('imagenSupera');
        return;
      }

      this.pendingCropObjectUrl = undefined;
      this.releaseCropImage();
      this.cropObjectUrl = objectUrl;
      this.cropImage = image;
      this.cropPreview.set(objectUrl);
      this.cropImageWidth.set(image.naturalWidth);
      this.cropImageHeight.set(image.naturalHeight);
      this.cropZoom.set(1);
      this.cropOffsetX.set(0.5);
      this.cropOffsetY.set(0.5);
      this.cropFile.set(file);
    };
    image.onerror = () => {
      if (this.pendingCropObjectUrl !== objectUrl) return;
      this.pendingCropObjectUrl = undefined;
      URL.revokeObjectURL(objectUrl);
      this.uploadError.set('noPudo7');
    };
    image.src = objectUrl;
  }

  async uploadCroppedAvatar(): Promise<void> {
    const file = this.cropFile();
    if (!file || this.uploading()) return;

    this.uploading.set(true);
    this.uploadError.set('');

    try {
      const croppedImage = await this.createCroppedImage();
      const form = new FormData();
      form.append('avatar', croppedImage, 'avatar.jpg');

      this.http
        .post<{ avatar: string }>(`${environment.api}/profile/avatar`, form, {
          headers: { 'x-admin-token': this.auth.getToken() },
        })
        .subscribe({
          next: ({ avatar }) => {
            this.store.updateAvatar(avatar);
            this.uploading.set(false);
            this.closeCropDialog();
          },
          error: () => {
            this.uploadError.set('errorSubir');
            this.uploading.set(false);
          },
        });
    } catch {
      this.uploadError.set('noPudo8');
      this.uploading.set(false);
    }
  }

  closeCropDialog(): void {
    const dialog = this.cropDialog()?.nativeElement;
    if (dialog?.open) dialog.close();
    this.releaseCropImage();
    this.cropFile.set(null);
  }

  cancelCrop(event: Event): void {
    event.preventDefault();
    if (!this.uploading()) this.closeCropDialog();
  }

  private async createCroppedImage(): Promise<Blob> {
    const image = this.cropImage;
    if (!image) throw new Error('La imagen del avatar no está disponible.');

    const sourceSize = Math.min(image.naturalWidth, image.naturalHeight) / this.cropZoom();
    const sourceX = (image.naturalWidth - sourceSize) * this.cropOffsetX();
    const sourceY = (image.naturalHeight - sourceSize) * this.cropOffsetY();
    const canvas = document.createElement('canvas');
    canvas.width = HeroComponent.AVATAR_OUTPUT_SIZE;
    canvas.height = HeroComponent.AVATAR_OUTPUT_SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar el recorte del avatar.');

    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceSize,
      sourceSize,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo codificar el recorte.'))),
        'image/jpeg',
        0.9,
      );
    });
  }

  private releaseCropImage(): void {
    if (this.pendingCropObjectUrl) URL.revokeObjectURL(this.pendingCropObjectUrl);
    this.pendingCropObjectUrl = undefined;
    if (this.cropObjectUrl) URL.revokeObjectURL(this.cropObjectUrl);
    this.cropObjectUrl = undefined;
    this.cropImage = undefined;
    this.cropPreview.set('');
    this.cropImageWidth.set(0);
    this.cropImageHeight.set(0);
  }

  private clamp(value: number): number {
    return Math.max(0, Math.min(1, value));
  }
}
