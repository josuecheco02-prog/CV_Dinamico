import { Component } from '@angular/core';
import { SectionTitleComponent } from '../../shared/components/section-title/section-title.component';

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
  imports: [SectionTitleComponent],
  templateUrl: './how-it-works.component.html',
  styleUrl: './how-it-works.component.scss',
})
export class HowItWorksComponent {
  readonly stack: TechItem[] = [
    {
      name: 'Angular 20',
      role: 'Frontend SPA · Standalone Components · Signals',
      color: '#dd0031',
    },
    { name: 'Express.js', role: 'Backend REST API · Controllers · Middleware', color: '#68d391' },
    { name: 'Node.js', role: 'Runtime · JSON data source · AI engine simulado', color: '#f6e05e' },
    { name: 'TypeScript', role: 'Tipado estricto · Modelos · Store service', color: '#3b82f6' },
    {
      name: 'SCSS / BEM',
      role: 'Estilos modulares · Variables CSS · Dark theme',
      color: '#ed64a6',
    },
    {
      name: 'Netlify',
      role: 'Despliegue frontend · CD automático desde GitHub',
      color: '#00c7b7',
    },
    {
      name: 'Render',
      role: 'Despliegue backend · Node.js · API REST en la nube',
      color: '#a855f7',
    },
  ];

  readonly flow: FlowStep[] = [
    {
      step: '01',
      title: 'JSON → Express',
      desc: 'profile.json actúa como base de datos. Express lo lee al iniciar y lo expone a través de endpoints REST con opción de filtrado por query params.',
    },
    {
      step: '02',
      title: 'HTTP → Angular',
      desc: 'ProfileStore usa HttpClient para hacer un único GET /api/profile al cargar la app. El perfil completo se almacena en un signal central.',
    },
    {
      step: '03',
      title: 'Signals → UI',
      desc: 'Los componentes leen computed() derivados del signal. Los filtros (categoría de skills, tipo de proyectos) modifican signals locales — sin re-fetch.',
    },
    {
      step: '04',
      title: 'Pregunta → IA local',
      desc: 'El chat envía la consulta a GET /api/ai/ask?query=... El backend aplica detección de intención por keywords y responde con contexto del perfil.',
    },
    {
      step: '05',
      title: 'Deploy → producción',
      desc: 'El frontend se despliega en Netlify y el backend en Render, ambos con CD automático desde GitHub. La app queda accesible públicamente de forma permanente.',
    },
    {
      step: '06',
      title: 'Secciones → Orden dinámico',
      desc: 'El admin puede reordenar y ocultar secciones desde un panel con drag & drop nativo. El nuevo orden se persiste en profile.json vía PUT /profile, y el frontend refleja los cambios en tiempo real sin recargar.',
    },
  ];
}
