import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Profile } from '../../core/models/profile.model';
import {
  CvPreset,
  CvSelection,
  presetSelection,
  visibleOrdered,
} from '../../core/services/cv-export.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const STORAGE_KEY = 'cv-download-selection';

type SectionKey = 'profile' | 'highlights' | 'experience' | 'education' | 'achievements';
type ListKey = 'projects' | 'skills' | 'certifications';

@Component({
  selector: 'app-cv-selector',
  imports: [TranslatePipe],
  templateUrl: './cv-selector.component.html',
  styleUrl: './cv-selector.component.scss',
})
export class CvSelectorComponent implements OnInit, OnDestroy {
  readonly profile = input.required<Profile>();
  readonly generate = output<CvSelection>();
  readonly closed = output<void>();

  private readonly generateButton = viewChild<ElementRef<HTMLButtonElement>>('generateButton');

  readonly selection = signal<CvSelection | null>(null);
  readonly activePreset = signal<CvPreset | 'custom'>('custom');

  readonly projects = computed(() => visibleOrdered(this.profile().projects));
  readonly skills = computed(() => visibleOrdered(this.profile().skills));
  readonly certifications = computed(() => visibleOrdered(this.profile().certifications));
  readonly projectIds = computed(() => this.projects().map((item) => item.id));
  readonly skillIds = computed(() => this.skills().map((item) => item.id));
  readonly certificationIds = computed(() => this.certifications().map((item) => item.id));

  private previousBodyOverflow = '';
  private previousBodyPaddingRight = '';

  constructor() {
    queueMicrotask(() => {
      this.selection.set(this.restore() ?? presetSelection(this.profile(), 'recruiter'));
      this.generateButton()?.nativeElement.focus();
    });
  }

  ngOnInit(): void {
    // Bloquea el scroll de fondo mientras el modal está abierto; el
    // padding compensa la barra de scroll para que la página no salte.
    const { body, documentElement } = document;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
    this.previousBodyOverflow = body.style.overflow;
    this.previousBodyPaddingRight = body.style.paddingRight;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }

  ngOnDestroy(): void {
    // Restaura el scroll al cerrar por cualquier vía (×, clic fuera,
    // Escape o generar): el componente se destruye en todos los casos.
    document.body.style.overflow = this.previousBodyOverflow;
    document.body.style.paddingRight = this.previousBodyPaddingRight;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  applyPreset(preset: CvPreset): void {
    this.activePreset.set(preset);
    this.selection.set(presetSelection(this.profile(), preset));
  }

  toggleSection(key: SectionKey, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.update((current) => ({ ...current, [key]: checked }));
  }

  toggleItem(key: ListKey, id: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.update((current) => ({
      ...current,
      [key]: checked ? [...current[key], id] : current[key].filter((item) => item !== id),
    }));
  }

  toggleAll(key: ListKey, ids: string[], event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.update((current) => ({ ...current, [key]: checked ? [...ids] : [] }));
  }

  isChecked(key: ListKey, id: string): boolean {
    return this.selection()?.[key].includes(id) ?? false;
  }

  allChecked(key: ListKey, total: number): boolean {
    return total > 0 && (this.selection()?.[key].length ?? 0) >= total;
  }

  confirm(): void {
    const selection = this.selection();
    if (!selection) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // Sin almacenamiento disponible: la selección igual se usa esta vez.
    }
    this.generate.emit(selection);
  }

  private update(change: (current: CvSelection) => CvSelection): void {
    const current = this.selection();
    if (!current) return;
    this.activePreset.set('custom');
    this.selection.set(change(current));
  }

  private restore(): CvSelection | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw) as Partial<CvSelection>;
      const base = presetSelection(this.profile(), 'complete');
      const validIds = (key: ListKey, ids: unknown): string[] =>
        Array.isArray(ids)
          ? ids.filter((id): id is string => typeof id === 'string' && base[key].includes(id))
          : base[key];
      return {
        profile: saved.profile ?? base.profile,
        highlights: saved.highlights ?? base.highlights,
        experience: saved.experience ?? base.experience,
        education: saved.education ?? base.education,
        achievements: saved.achievements ?? base.achievements,
        projects: validIds('projects', saved.projects),
        skills: validIds('skills', saved.skills),
        certifications: validIds('certifications', saved.certifications),
      };
    } catch {
      return null;
    }
  }
}
