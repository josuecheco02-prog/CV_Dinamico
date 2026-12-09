import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { Profile } from '../../../core/models/profile.model';
import { AuthService } from '../../../core/services/auth.service';
import { PdfCertificationStore } from '../../../core/services/pdf-certification.store';
import { ProfileStore } from '../../../core/services/profile.store';
import { AdminPanelComponent } from './admin-panel.component';
import { EditProfileComponent } from '../edit-profile/edit-profile.component';

const PROFILE: Profile = {
  personal: {
    name: 'Test User',
    role: 'Developer',
    tagline: '',
    location: 'Toluca',
    email: 'test@example.com',
    phone: '5551234567',
    avatar: '',
    socials: { github: '', linkedin: '', portfolio: '' },
  },
  bio: { summary: '', highlights: [] },
  academic: [],
  skills: [],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
  sections: [{ id: 'hero', label: 'Home', visible: true, order: 0 }],
};

describe('AdminPanelComponent', () => {
  it('does not reopen the admin drawer when the language changes', async () => {
    const language = signal<'es' | 'en'>('es');
    const profileLoaded = signal(true);
    const isAdmin = signal(false);
    const profileStore = {
      profile: computed(() => {
        language();
        return profileLoaded() ? { ...PROFILE } : null;
      }),
      hasProfile: computed(() => profileLoaded()),
      sourceProfile: () => PROFILE,
    };

    TestBed.configureTestingModule({
      imports: [AdminPanelComponent],
      providers: [
        provideHttpClient(),
        { provide: AuthService, useValue: { isAdmin } },
        { provide: ProfileStore, useValue: profileStore },
        { provide: PdfCertificationStore, useValue: { load: () => undefined } },
      ],
    });
    TestBed.overrideComponent(AdminPanelComponent, {
      set: { template: '<app-edit-profile (openChange)="adminSidebarOpen.set($event)" />' },
    });
    TestBed.overrideComponent(EditProfileComponent, { set: { template: '' } });

    const fixture = TestBed.createComponent(AdminPanelComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    isAdmin.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.adminSidebarOpen()).toBeTrue();

    fixture.componentInstance.toggleAdminSidebar();
    expect(fixture.componentInstance.adminSidebarOpen()).toBeFalse();

    language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.adminSidebarOpen()).toBeFalse();

    fixture.destroy();
    TestBed.resetTestingModule();
  });
});
