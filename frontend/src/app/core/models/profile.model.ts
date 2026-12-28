export interface Social {
  github: string;
  linkedin: string;
  portfolio: string;
}

export interface ContentTranslation {
  [field: string]: string | string[];
}

export interface ProfileTranslations {
  en?: ContentTranslation;
}

export interface Personal {
  name: string;
  role: string;
  tagline: string;
  location: string;
  email: string;
  phone: string;
  avatar: string;
  socials: Social;
  translations?: ProfileTranslations;
}

export interface Bio {
  summary: string;
  highlights: string[];
  translations?: ProfileTranslations;
}

export interface Period {
  start: string;
  end: string | null;
}

export interface Academic {
  id: string;
  degree: string;
  institution: string;
  period: Period;
  description: string;
  order: number;
  visible: boolean;
  translations?: ProfileTranslations;
}

export type SkillCategory = 'frontend' | 'backend' | 'devops' | 'tools' | 'soft';
export type SkillLevel = 'basic' | 'intermediate' | 'advanced' | 'expert';

export type SkillReferenceTarget = 'projects' | 'experience';

// Referencia derivada: apunta por id a la experiencia o proyecto que la respalda.
// El label no se persiste; se resuelve desde Experience.company o Project.name.
export interface SkillReference {
  target: SkillReferenceTarget;
  refId: string;
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  icon: string;
  order: number;
  visible: boolean;
  // Derivado en ProfileStore a partir de experience/projects skillIds; no se edita ni persiste.
  references?: SkillReference[];
  evidence?: string;
  translations?: ProfileTranslations;
}

export interface Experience {
  id: string;
  company: string;
  role: string;
  period: Period;
  current: boolean;
  description: string;
  technologies: string[];
  achievements: string[];
  // Enlaces salientes a skills por id; origen de las referencias derivadas de cada skill.
  skillIds?: string[];
  order: number;
  visible: boolean;
  translations?: ProfileTranslations;
}

export type ProjectCategory = 'web' | 'mobile' | 'api' | 'oss';
export type ProjectStatus = 'active' | 'completed' | 'archived';

export interface ProjectLinks {
  repo: string;
  demo: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  links: ProjectLinks;
  // Enlaces salientes a skills por id; origen de las referencias derivadas de cada skill.
  skillIds?: string[];
  order: number;
  visible: boolean;
  translations?: ProfileTranslations;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialUrl: string;
  badge: string;
  order: number;
  visible: boolean;
  translations?: ProfileTranslations;
}

export interface PdfCertification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  translations?: ProfileTranslations;
}

export type AchievementType = 'award' | 'recognition' | 'publication' | 'talk';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  date: string;
  type: AchievementType;
  order: number;
  visible: boolean;
  translations?: ProfileTranslations;
}

export interface Profile {
  editVersion?: number;
  personal: Personal;
  bio: Bio;
  academic: Academic[];
  skills: Skill[];
  experience: Experience[];
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  sections: Section[];
  pdfCertifications?: PdfCertification[];
}

export interface AiActionLink {
  label: string;
  url: string;
}

export interface AiAction {
  label?: string;
  sectionId?: string;
  links?: AiActionLink[];
}

export interface AiResponse {
  query: string;
  answer: string;
  source: string;
  confidence: number;
  timestamp: string;
  mode: 'simulated' | 'openai';
  action?: AiAction | null;
}

export interface Section {
  id: string;
  label: string;
  visible: boolean;
  order: number;
  translations?: ProfileTranslations;
}

export const DEFAULT_SECTIONS: Section[] = [
  { id: 'hero', label: 'inicio', visible: true, order: 0 },
  { id: 'about', label: 'sobreMi', visible: true, order: 1 },
  { id: 'education', label: 'formacionAcademica', visible: true, order: 2 },
  { id: 'skills', label: 'skills', visible: true, order: 3 },
  { id: 'experience', label: 'experiencia', visible: true, order: 4 },
  { id: 'projects', label: 'proyectos', visible: true, order: 5 },
  { id: 'certifications', label: 'certificaciones', visible: true, order: 6 },
  { id: 'achievements', label: 'logros', visible: true, order: 7 },
  { id: 'pdf-certifications', label: 'certificadosPdf', visible: true, order: 8 },
  { id: 'how-it-works', label: 'funciona', visible: true, order: 9 },
];

export function normalizeSections(sections?: Section[]): Section[] {
  if (!sections?.length) return DEFAULT_SECTIONS.map((section) => ({ ...section }));

  const normalized = [...sections].sort((a, b) => a.order - b.order);
  if (!normalized.some((section) => section.id === 'education')) {
    const education = DEFAULT_SECTIONS.find((section) => section.id === 'education');
    if (education) {
      const aboutIndex = normalized.findIndex((section) => section.id === 'about');
      normalized.splice(aboutIndex < 0 ? normalized.length : aboutIndex + 1, 0, { ...education });
    }
  }

  // Certificaciones y Logros son secciones separadas: si los datos guardados
  // (SQL/panel) aún no traen 'achievements', se deriva tras 'certifications'
  // sin tocar el modelo de datos, igual que 'education' arriba.
  if (!normalized.some((section) => section.id === 'achievements')) {
    const achievements = DEFAULT_SECTIONS.find((section) => section.id === 'achievements');
    if (achievements) {
      const certificationsIndex = normalized.findIndex(
        (section) => section.id === 'certifications',
      );
      normalized.splice(
        certificationsIndex < 0 ? normalized.length : certificationsIndex + 1,
        0,
        { ...achievements },
      );
    }
  }

  // Etiquetas canónicas i18n para estas dos secciones: en producción pueden
  // venir como texto literal («Certificaciones») y el nav debe traducirlas.
  const canonicalLabels: Record<string, string> = {
    certifications: 'certificaciones',
    achievements: 'logros',
  };
  return normalized.map((section, order) => ({
    ...section,
    label: canonicalLabels[section.id] ?? section.label,
    order,
  }));
}
