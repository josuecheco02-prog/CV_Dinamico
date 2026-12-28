import { Component, computed, inject } from '@angular/core';
import { AiChatComponent } from './ai-chat/ai-chat.component';
import { ProfileStore } from './core/services/profile.store';
import { ThemeService } from './core/services/theme.service';
import { AboutComponent } from './features/about/about.component';
import { AchievementsComponent } from './features/achievements/achievements.component';
import { CertificationsComponent } from './features/certifications/certifications.component';
import { EducationComponent } from './features/education/education.component';
import { ExperienceComponent } from './features/experience/experience.component';
import { HeroComponent } from './features/hero/hero.component';
import { HowItWorksComponent } from './features/how-it-works/how-it-works.component';
import { ProjectsComponent } from './features/projects/projects.component';
import { SkillsComponent } from './features/skills/skills.component';
import { PdfCertificationsComponent } from './features/pdf-certifications/pdf-certifications.component';
import { CookieConsentService } from './shared/components/cookie-banner/cookie-consent.service';
import { AdminPanelComponent } from './shared/components/admin-panel/admin-panel.component';
import { CookieBannerComponent } from './shared/components/cookie-banner/cookie-banner.component';
import { NavComponent } from './shared/components/nav/nav.component';
import { VisitCounterComponent } from './shared/components/visit-counter/visit-counter.component';
import { ScrollRevealDirective } from './shared/directives/scroll-reveal.directive';
import { TranslatePipe } from './shared/pipes/translate.pipe';

@Component({
  selector: 'app-root',
  imports: [
    NavComponent,
    HeroComponent,
    AboutComponent,
    EducationComponent,
    SkillsComponent,
    ExperienceComponent,
    ProjectsComponent,
    CertificationsComponent,
    AchievementsComponent,
    PdfCertificationsComponent,
    HowItWorksComponent,
    AiChatComponent,
    // AdminPanelComponent se carga de forma diferida con @defer (on idle)
    // en el template, pero sigue declarado aquí para la verificación de tipos.
    AdminPanelComponent,
    CookieBannerComponent,
    VisitCounterComponent,
    ScrollRevealDirective,
    TranslatePipe,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly _theme = inject(ThemeService);
  readonly cookie = inject(CookieConsentService);
  readonly store = inject(ProfileStore);

  // Versión CalVer (año.mes) calculada en tiempo de ejecución:
  // siempre muestra el mes y año en curso sin necesidad de redesplegar.
  readonly version = computed(() => {
    const now = new Date();
    return `v${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  readonly currentYear = computed(() => new Date().getFullYear());
  readonly ownerName = computed(() => this.store.profile()?.personal.name ?? '');

  constructor() {
    this.store.load();
  }
}
