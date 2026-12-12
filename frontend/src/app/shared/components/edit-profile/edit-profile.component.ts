import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, inject, output, signal, ViewChild, ViewEncapsulation } from '@angular/core';
import { environment } from '../../../../environments/environment';
import {
  Achievement,
  Academic,
  Certification,
  Experience,
  Profile,
  Project,
  Skill,
  normalizeSections,
} from '../../../core/models/profile.model';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileStore } from '../../../core/services/profile.store';
import { PdfCertificationStore } from '../../../core/services/pdf-certification.store';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { AcademicTabComponent } from './academic-tab.component';
import { AchievementsTabComponent } from './achievements-tab.component';
import { BioTabComponent } from './bio-tab.component';
import { ExperienceTabComponent } from './experience-tab.component';
import { PdfTabComponent } from './pdf-tab.component';
import { ProfileEditorListState } from './profile-editor-list-state';
import { PersonalTabComponent } from './personal-tab.component';
import { ProjectsTabComponent } from './projects-tab.component';
import { SectionsTabComponent } from './sections-tab.component';
import { SkillsTabComponent } from './skills-tab.component';

type Tab =
  | 'personal'
  | 'bio'
  | 'academic'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'logros'
  | 'pdf-certifications'
  | 'sections';

@Component({
  selector: 'app-edit-profile',
  standalone: true,
  imports: [
    TranslatePipe,
    ButtonComponent,
    PersonalTabComponent,
    BioTabComponent,
    AcademicTabComponent,
    SkillsTabComponent,
    ExperienceTabComponent,
    ProjectsTabComponent,
    AchievementsTabComponent,
    PdfTabComponent,
    SectionsTabComponent,
  ],
  providers: [ProfileEditorListState],
  templateUrl: './edit-profile.component.html',
  styleUrl: './edit-profile.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class EditProfileComponent {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  readonly store = inject(ProfileStore);
  private readonly pdfCertificates = inject(PdfCertificationStore);
  @ViewChild('drawerBody') private drawerBody?: ElementRef<HTMLDivElement>;
  @ViewChild(PdfTabComponent) pdfTab?: PdfTabComponent;

  readonly open = signal(false);
  readonly openChange = output<boolean>();
  readonly activeTab = signal<Tab>('personal');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly saveSuccess = signal(false);
  readonly draft = signal<Profile | null>(null);

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'personal', label: 'personal' },
    { id: 'bio', label: 'bio' },
    { id: 'academic', label: 'formacionAcademica' },
    { id: 'skills', label: 'skills' },
    { id: 'experience', label: 'experiencia' },
    { id: 'projects', label: 'proyectos' },
    { id: 'logros', label: 'logros' },
    { id: 'pdf-certifications', label: 'certificadosPdf' },
    { id: 'sections', label: 'secciones' },
  ];

  private normalizeItems<T extends { id: string }>(
    items: T[],
  ): Array<T & { order: number; visible: boolean }> {
    return items.map((item, index) => {
      const entity = item as T & { order?: number; visible?: boolean };
      return {
        ...item,
        order: typeof entity.order === 'number' ? entity.order : index,
        visible: typeof entity.visible === 'boolean' ? entity.visible : true,
      };
    });
  }

  private normalizeDraft(draft: Profile): Profile {
    return {
      ...draft,
      sections: normalizeSections(draft.sections),
      skills: this.normalizeItems<Skill>(draft.skills),
      experience: this.normalizeItems<Experience>(draft.experience),
      projects: this.normalizeItems<Project>(draft.projects),
      certifications: this.normalizeItems<Certification>(draft.certifications),
      achievements: this.normalizeItems<Achievement>(draft.achievements),
      academic: this.normalizeItems<Academic>(draft.academic),
    };
  }

  private sortAndReindex<T extends { order: number }>(items: T[]): T[] {
    return [...items]
      .sort((a, b) => a.order - b.order)
      .map((item, index) => ({ ...item, order: index }));
  }

  private buildSaveDraft(draft: Profile): Profile {
    const normalized = this.normalizeDraft(draft);
    return {
      ...normalized,
      skills: this.sortAndReindex(normalized.skills),
      experience: this.sortAndReindex(normalized.experience),
      projects: this.sortAndReindex(normalized.projects),
      certifications: this.sortAndReindex(normalized.certifications),
      achievements: this.sortAndReindex(normalized.achievements),
      academic: this.sortAndReindex(normalized.academic),
      sections: this.sortAndReindex(normalized.sections),
    };
  }

  selectTab(tab: Tab): void {
    this.activeTab.set(tab);
    if (tab === 'pdf-certifications') this.pdfCertificates.load();
  }

  openDrawer(): void {
    const profile = this.store.sourceProfile();
    if (!profile) return;
    this.draft.set(this.normalizeDraft(structuredClone(profile)));
    this.saveError.set('');
    this.saveSuccess.set(false);
    this.activeTab.set('personal');
    this.open.set(true);
  }

  close(): void {
    this.open.set(false);
    this.openChange.emit(false);
  }

  toggleDrawer(): void {
    if (this.open()) this.close();
    else this.openDrawer();
  }

  onFieldEnter(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    const target = keyboardEvent.target as HTMLElement | null;
    if (!target || target instanceof HTMLTextAreaElement) return;

    const body = this.drawerBody?.nativeElement;
    if (!body) return;
    const focusables = Array.from(
      body.querySelectorAll<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      ),
    ).filter((element) => element.tabIndex !== -1);
    const currentIndex = focusables.indexOf(target);
    if (currentIndex === -1) return;
    const next = focusables[currentIndex + 1];
    if (next) {
      keyboardEvent.preventDefault();
      next.focus();
    }
  }

  save(): void {
    const draft = this.draft();
    if (!draft) return;
    if (!/^\d{10}$/.test(draft.personal.phone)) {
      this.activeTab.set('personal');
      this.saveError.set('telefonoDebe');
      return;
    }

    const normalizedDraft = this.buildSaveDraft(draft);
    this.draft.set(normalizedDraft);
    this.saving.set(true);
    this.saveError.set('');
    this.saveSuccess.set(false);
    this.http
      .put<Profile>(`${environment.api}/profile`, normalizedDraft, {
        headers: {
          'x-admin-token': this.auth.getToken(),
          'x-profile-version': String(draft.editVersion ?? 0),
        },
      })
      .subscribe({
        next: (updated) => {
          const mergedProfile = {
            ...normalizedDraft,
            editVersion: updated.editVersion ?? normalizedDraft.editVersion,
            personal: {
              ...normalizedDraft.personal,
              avatar: updated.personal?.avatar ?? normalizedDraft.personal.avatar,
            },
          };
          this.store.setProfile(this.normalizeDraft(mergedProfile));
          this.saving.set(false);
          this.saveSuccess.set(true);
          setTimeout(() => this.saveSuccess.set(false), 2500);
        },
        error: (response: HttpErrorResponse) => {
          let saveError = response.error?.error ?? 'errorGuardar';
          if (response.status === 401) saveError = 'sesionAdministrador';
          if (response.status === 409) saveError = 'perfilModificado';
          this.saveError.set(saveError);
          this.saving.set(false);
        },
      });
  }
}
