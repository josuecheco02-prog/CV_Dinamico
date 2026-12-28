import { Component } from '@angular/core';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface TechItem {
  name: string;
  role: string;
  color: string;
}
interface FlowStep {
  step: string;
  title: string;
  desc: string;
}

@Component({
  selector: 'app-how-it-works',
  imports: [SectionTitleComponent, TranslatePipe],
  templateUrl: './how-it-works.component.html',
  styleUrl: './how-it-works.component.scss',
})
export class HowItWorksComponent {
  readonly stack: TechItem[] = [
    {
      name: 'Angular 20',
      role: 'frontendSpa',
      color: '#dd0031',
    },
    { name: 'Express.js', role: 'backendRest', color: '#68d391' },
    {
      name: 'Nginx (Docker)',
      role: 'servidorSpaSeguridad',
      color: '#009639',
    },
    {
      name: 'Node.js',
      role: 'runtimeRepositorio',
      color: '#f6e05e',
    },
    {
      name: 'SQL Server',
      role: 'persistenciaActiva',
      color: '#a855f7',
    },
    {
      name: 'Tailscale Funnel + Serve',
      role: 'accesoPrivado',
      color: '#38bdf8',
    },
    { name: 'TypeScript', role: 'tipadoEstricto', color: '#3b82f6' },
    {
      name: 'SCSS / BEM',
      role: 'estilosModulares',
      color: '#ed64a6',
    },
    {
      name: 'Multer + Zod',
      role: 'recepcionValidacion',
      color: '#00c7b7',
    },
    {
      name: 'ESLint + Husky + CI',
      role: 'analisisCodigo',
      color: '#a855f7',
    },
    {
      name: 'Sesión admin compartida',
      role: 'sesionSqlCompartida',
      color: '#38bdf8',
    },
  ];

  readonly flow: FlowStep[] = [
    {
      step: '01',
      title: 'repositorioPerfil',
      desc: 'repositorioConfigurado',
    },
    {
      step: '02',
      title: 'httpAngular',
      desc: 'profilestoreUsa',
    },
    {
      step: '03',
      title: 'signalsUi',
      desc: 'componentesLeen',
    },
    {
      step: '04',
      title: 'preguntaIa',
      desc: 'chatEnvia',
    },
    {
      step: '05',
      title: 'accesoPanel',
      desc: 'accesoLimita',
    },
    {
      step: '06',
      title: 'perfilCambios',
      desc: 'adminPuede',
    },
    {
      step: '07',
      title: 'certificadosVisor',
      desc: 'acercarseSeccion',
    },
    {
      step: '08',
      title: 'contenidoBilingue',
      desc: 'traduccionesManualFallback',
    },
    {
      step: '09',
      title: 'contadorVisitas',
      desc: 'contadorDesc',
    },
  ];
}
