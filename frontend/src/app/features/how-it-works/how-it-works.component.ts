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
      name: 'Multer',
      role: 'Recepción y validación de archivos PDF',
      color: '#00c7b7',
    },
    {
      name: 'ESLint + Husky',
      role: 'Análisis de código y validación antes de commit y push',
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
      desc: 'ProfileStore usa HttpClient para cargar el perfil en un signal central. Los metadatos de certificados PDF se consultan aparte y bajo demanda.',
    },
    {
      step: '03',
      title: 'Signals → UI',
      desc: 'Los componentes leen computed() derivados del signal. Los filtros (categoría de skills, tipo de proyectos) modifican signals locales — sin re-fetch. Un componente compartido presenta estados vacíos.',
    },
    {
      step: '04',
      title: 'Pregunta → IA local',
      desc: 'El chat envía la consulta a GET /api/ai/ask?query=... El backend aplica detección de intención por keywords y responde con contexto del perfil.',
    },
    {
      step: '05',
      title: 'Acceso → Panel administrador',
      desc: 'El acceso limita a cinco los intentos fallidos por IP durante 15 minutos. Solo se conserva una sesión activa; el token protege la edición y la carga o eliminación de certificados.',
    },
    {
      step: '06',
      title: 'Perfil → Cambios guardados',
      desc: 'El admin puede reordenar y ocultar secciones desde un panel con drag & drop nativo. El nuevo orden se persiste en profile.json vía PUT /profile, y el frontend refleja los cambios en tiempo real sin recargar.',
    },
    {
      step: '07',
      title: 'Certificados → Visor PDF',
      desc: 'Al acercarse a la sección pública se solicitan sus metadatos. El PDF se abre en un diálogo superpuesto que bloquea el scroll del contenido de fondo.',
    },
  ];
}
