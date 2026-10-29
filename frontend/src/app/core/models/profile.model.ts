export interface Social {
  github: string;
  linkedin: string;
  portfolio: string;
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
}

export interface Bio {
  summary: string;
  highlights: string[];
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
}

export type SkillCategory = 'frontend' | 'backend' | 'devops' | 'tools' | 'soft';
export type SkillLevel = 'basic' | 'intermediate' | 'advanced' | 'expert';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  icon: string;
  order: number;
  visible: boolean;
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
  order: number;
  visible: boolean;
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
  order: number;
  visible: boolean;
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
}

export interface PdfCertification {
  id: string;
  name: string;
  issuer: string;
  date: string;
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
}

export interface Profile {
  personal: Personal;
  bio: Bio;
  academic: Academic[];
  skills: Skill[];
  experience: Experience[];
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  sections: Section[];
}

export interface AiResponse {
  query: string;
  answer: string;
  source: string;
  confidence: number;
  timestamp: string;
  mode: 'simulated' | 'openai';
}

export interface Section {
  id: string;
  label: string;
  visible: boolean;
  order: number;
}

export const DEFAULT_SECTIONS: Section[] = [
  { id: 'hero', label: 'Inicio', visible: true, order: 0 },
  { id: 'about', label: 'Sobre mí', visible: true, order: 1 },
  { id: 'skills', label: 'Skills', visible: true, order: 2 },
  { id: 'experience', label: 'Experiencia', visible: true, order: 3 },
  { id: 'projects', label: 'Proyectos', visible: true, order: 4 },
  { id: 'certifications', label: 'Certificaciones', visible: true, order: 5 },
  { id: 'pdf-certifications', label: 'Certificados PDF', visible: true, order: 6 },
  { id: 'how-it-works', label: 'Cómo funciona', visible: true, order: 7 },
];
