import { Injectable } from '@angular/core';
import {
  Academic,
  Achievement,
  Certification,
  Experience,
  Profile,
  Project,
  Skill,
  SkillCategory,
  SkillLevel,
} from '../models/profile.model';

export interface CvExportLabels {
  title: string;
  profile: string;
  highlights: string;
  experience: string;
  education: string;
  skills: string;
  projects: string;
  certifications: string;
  achievements: string;
  present: string;
  verify: string;
  categories: Record<SkillCategory, string>;
  levels: Record<SkillLevel, string>;
}

// Selección del usuario en el modal de descarga: qué secciones y qué
// elementos entran al CV. Sin selección (undefined) se incluye todo.
export interface CvSelection {
  profile: boolean;
  highlights: boolean;
  experience: boolean;
  projects: string[];
  skills: string[];
  certifications: string[];
  education: boolean;
  achievements: boolean;
}

export type CvPreset = 'recruiter' | 'complete' | 'technical';

const LEVEL_RANK: Record<SkillLevel, number> = {
  expert: 4,
  advanced: 3,
  intermediate: 2,
  basic: 1,
};

const CATEGORY_ORDER: SkillCategory[] = ['frontend', 'backend', 'devops', 'tools', 'soft'];

export function visibleOrdered<T extends { order: number; visible: boolean }>(items: T[]): T[] {
  return items.filter((item) => item.visible).sort((a, b) => a.order - b.order);
}

export function presetSelection(profile: Profile, preset: CvPreset): CvSelection {
  const projects = visibleOrdered(profile.projects);
  const skills = visibleOrdered(profile.skills);
  const certifications = visibleOrdered(profile.certifications);

  if (preset === 'complete') {
    return {
      profile: true,
      highlights: true,
      experience: true,
      projects: projects.map((item) => item.id),
      skills: skills.map((item) => item.id),
      certifications: certifications.map((item) => item.id),
      education: true,
      achievements: true,
    };
  }

  if (preset === 'technical') {
    return {
      profile: true,
      highlights: false,
      experience: true,
      projects: projects.map((item) => item.id),
      skills: skills.filter((item) => item.category !== 'soft').map((item) => item.id),
      certifications: certifications.map((item) => item.id),
      education: true,
      achievements: false,
    };
  }

  // Reclutador: curado ~2 páginas. Proyectos destacados primero (máx. 5),
  // skills de nivel intermedio en adelante y certificaciones principales
  // (las que no son de Udemy primero, máx. 6).
  const featured = projects.filter((item) => item.featured);
  const topProjects = (featured.length ? featured : projects).slice(0, 5);
  const isUdemy = (item: Certification) => /udemy/i.test(item.badge + item.issuer);
  const mainCertifications = [
    ...certifications.filter((item) => !isUdemy(item)),
    ...certifications.filter(isUdemy),
  ].slice(0, 6);
  return {
    profile: true,
    highlights: true,
    experience: true,
    projects: topProjects.map((item) => item.id),
    skills: skills
      .filter((item) => LEVEL_RANK[item.level] >= LEVEL_RANK.intermediate)
      .map((item) => item.id),
    certifications: mainCertifications.map((item) => item.id),
    education: true,
    achievements: true,
  };
}

@Injectable({ providedIn: 'root' })
export class CvExportService {
  open(
    profile: Profile,
    labels: CvExportLabels,
    language: string,
    selection?: CvSelection,
  ): boolean {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return false;

    printWindow.document.open();
    printWindow.document.write(buildCvDocument(profile, labels, language, selection));
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    return true;
  }
}

export function buildCvDocument(
  profile: Profile,
  labels: CvExportLabels,
  language: string,
  selection?: CvSelection,
): string {
  const personal = profile.personal;
  const selected = selection ?? presetSelection(profile, 'complete');
  const projectIds = new Set(selected.projects);
  const skillIds = new Set(selected.skills);
  const certificationIds = new Set(selected.certifications);

  const summary = plainText(profile.bio.summary);
  const highlights = profile.bio.highlights.map(plainText).filter(Boolean);
  const experience = visibleOrdered(profile.experience);
  const education = visibleOrdered(profile.academic);
  const skills = visibleOrdered(profile.skills).filter((item) => skillIds.has(item.id));
  const projects = visibleOrdered(profile.projects).filter((item) => projectIds.has(item.id));
  const certifications = visibleOrdered(profile.certifications).filter((item) =>
    certificationIds.has(item.id),
  );
  const achievements = visibleOrdered(profile.achievements);

  const contacts = [
    contactLink(personal.location),
    contactLink(personal.email, `mailto:${plainText(personal.email)}`),
    contactLink(personal.phone, `tel:${plainText(personal.phone).replace(/\s+/g, '')}`),
    contactLink(personal.socials.github),
    contactLink(personal.socials.linkedin),
    contactLink(personal.socials.portfolio),
  ]
    .filter(Boolean)
    .join('');

  const sections = [
    selected.profile && summary
      ? section(labels.profile, `<p class="summary">${escapeHtml(summary)}</p>`)
      : '',
    selected.highlights && highlights.length
      ? section(labels.highlights, renderHighlights(highlights))
      : '',
    selected.experience && experience.length
      ? section(
          labels.experience,
          experience.map((item) => experienceEntry(item, labels.present)).join(''),
        )
      : '',
    projects.length ? section(labels.projects, projects.map(projectEntry).join('')) : '',
    skills.length ? section(labels.skills, renderSkills(skills, labels)) : '',
    certifications.length
      ? section(
          labels.certifications,
          `<div class="credentials">${certifications
            .map((item) => certificationEntry(item, labels.verify))
            .join('')}</div>`,
        )
      : '',
    selected.education && education.length
      ? section(labels.education, education.map(educationEntry).join(''))
      : '',
    selected.achievements && achievements.length
      ? section(labels.achievements, achievements.map(achievementEntry).join(''))
      : '',
  ].join('');

  return `<!doctype html>
<html lang="${escapeHtml(language)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(plainText(personal.name))} — ${escapeHtml(labels.title)}</title>
    <style>
      @page { size: A4; margin: 12mm 14mm; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; }
      body { background: #eceaf6; color: #18182e; font: 9.5pt/1.45 Arial, sans-serif; }
      .sheet { width: 210mm; min-height: 297mm; margin: 14px auto; padding: 15mm 16mm; background: #fff; }
      .identity { margin: -15mm -16mm 7mm; padding: 13mm 16mm 9mm; background: linear-gradient(120deg, #0a0a10, #2a1650 70%, #1d3a6e); color: #fff; }
      .brand { margin: 0 0 4mm; font: 700 11pt 'Courier New', monospace; }
      .brand .angle { color: #f97316; }
      .eyebrow { margin: 0 0 3mm; color: #c4b5fd; font-size: 8pt; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
      h1 { margin: 0 0 2mm; font-size: 25pt; line-height: 1.08; letter-spacing: -.03em; overflow-wrap: anywhere; }
      .role { margin: 0; color: #dbeafe; font-size: 12.5pt; }
      .contacts { display: flex; flex-wrap: wrap; gap: 2mm 5mm; margin-top: 5mm; font-size: 8pt; }
      .contacts a, .contacts span { color: #e9e4ff; overflow-wrap: anywhere; }
      .section { margin-top: 6mm; }
      h2 { display: flex; align-items: center; gap: 3mm; margin: 0 0 3mm; color: #2a1650; font-size: 11pt; text-transform: uppercase; letter-spacing: .08em; page-break-after: avoid; break-after: avoid; }
      h2::before { width: 7mm; height: 1mm; background: linear-gradient(90deg, #7c3aed, #3b82f6); content: ''; }
      p { margin: 0; }
      .summary, .description { color: #33334d; }
      .highlights { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 6mm; margin: 0; padding: 0; list-style: none; }
      .highlights li { position: relative; padding-left: 4mm; color: #33334d; }
      .highlights li::before { position: absolute; left: 0; color: #7c3aed; content: '•'; }
      .entry { margin: 0 0 4mm; padding-left: 4mm; border-left: 1px solid #d0d0e8; page-break-inside: avoid; break-inside: avoid; }
      .entry:last-child { margin-bottom: 0; }
      .entry-heading { display: flex; justify-content: space-between; gap: 4mm; align-items: baseline; }
      h3 { margin: 0; font-size: 10pt; line-height: 1.3; }
      h3 a { color: inherit; text-decoration: none; }
      .period { flex: 0 0 auto; color: #6d28d9; font-size: 8pt; font-weight: 700; }
      .subheading { margin-top: .5mm; color: #55557a; font-size: 8.5pt; }
      .subheading a { color: #6d28d9; overflow-wrap: anywhere; }
      .description { margin-top: 1.5mm; }
      .entry ul { margin: 1.5mm 0 0; padding-left: 4.5mm; color: #33334d; }
      .tags { display: flex; flex-wrap: wrap; gap: 1.5mm; margin-top: 2mm; }
      .tag { padding: .6mm 2mm; border-radius: 2mm; background: #ede9fe; color: #5b21b6; font-size: 7.5pt; }
      .skill-group { margin-bottom: 2.5mm; page-break-inside: avoid; break-inside: avoid; }
      .skill-group:last-child { margin-bottom: 0; }
      .skill-category { margin: 0 0 1.5mm; color: #55557a; font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
      .skill-list { display: flex; flex-wrap: wrap; gap: 1.8mm; }
      .skill-list .tag { padding: 1mm 2.5mm; font-size: 8.5pt; }
      .skill-level { color: #7c6aa8; }
      .credentials { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 8mm; }
      .credential { page-break-inside: avoid; break-inside: avoid; }
      .credential-name { font-weight: 700; }
      .credential-meta { display: block; color: #55557a; font-size: 8pt; }
      .credential a { color: #6d28d9; }
      @media print {
        body { background: #fff; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .sheet { width: auto; min-height: auto; margin: 0; padding: 0; }
        /* Sin márgenes negativos: el encabezado vive dentro del área
           imprimible de @page para que el logo no se recorte arriba. */
        .identity { margin: 0 0 7mm; padding: 10mm 12mm 8mm; border-radius: 3mm; }
      }
    </style>
  </head>
  <body>
    <article class="sheet">
      <header class="identity">
        <p class="brand"><span class="angle">&lt;</span>RJPC <span class="angle">/&gt;</span></p>
        <p class="eyebrow">${escapeHtml(labels.title)}</p>
        <h1>${escapeHtml(plainText(personal.name))}</h1>
        <p class="role">${escapeHtml(plainText(personal.role))}</p>
        <div class="contacts">${contacts}</div>
      </header>
      ${sections}
    </article>
  </body>
</html>`;
}

function section(title: string, content: string): string {
  return content ? `<section class="section"><h2>${escapeHtml(title)}</h2>${content}</section>` : '';
}

function contactLink(value: string, href?: string): string {
  const text = plainText(value ?? '');
  if (!text) return '';
  let url = '';
  if (href) url = href;
  else if (isHttpUrl(text)) url = text;
  return url
    ? `<a href="${escapeHtml(url)}">${escapeHtml(text)}</a>`
    : `<span>${escapeHtml(text)}</span>`;
}

function renderHighlights(highlights: string[]): string {
  const items = highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  return `<ul class="highlights">${items}</ul>`;
}

function renderSkills(skills: Skill[], labels: CvExportLabels): string {
  return CATEGORY_ORDER.map((category) => {
    const group = skills
      .filter((item) => item.category === category)
      .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || a.order - b.order);
    if (!group.length) return '';
    const tags = group
      .map(
        (item) =>
          `<span class="tag">${escapeHtml(plainText(item.name))} <span class="skill-level">· ${escapeHtml(labels.levels[item.level])}</span></span>`,
      )
      .join('');
    return `<div class="skill-group"><p class="skill-category">${escapeHtml(labels.categories[category])}</p><div class="skill-list">${tags}</div></div>`;
  }).join('');
}

function renderTags(tags: string[]): string {
  const items = tags
    .map(plainText)
    .filter(Boolean)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join('');
  return items ? `<div class="tags">${items}</div>` : '';
}

function experienceEntry(item: Experience, present: string): string {
  const date = formatPeriod(item.period.start, item.period.end ?? (item.current ? present : ''));
  const description = plainText(item.description);
  const achievements = (item.achievements ?? []).map(plainText).filter(Boolean);
  return `<div class="entry"><div class="entry-heading"><h3>${escapeHtml(plainText(item.role))}</h3><span class="period">${escapeHtml(date)}</span></div>
    <p class="subheading">${escapeHtml(plainText(item.company))}</p>
    ${description ? `<p class="description">${escapeHtml(description)}</p>` : ''}
    ${achievementsMarkup(achievements)}
    ${renderTags(item.technologies)}
  </div>`;
}

function achievementsMarkup(achievements: string[]): string {
  if (!achievements.length) return '';
  const items = achievements.map((text) => `<li>${escapeHtml(text)}</li>`).join('');
  return `<ul>${items}</ul>`;
}

function projectEntry(item: Project): string {
  const description = plainText(item.description);
  const demo = plainText(item.links?.demo ?? '');
  const repo = plainText(item.links?.repo ?? '');
  const title = isHttpUrl(demo)
    ? `<a href="${escapeHtml(demo)}">${escapeHtml(plainText(item.name))}</a>`
    : escapeHtml(plainText(item.name));
  const links = [demo, repo]
    .filter(isHttpUrl)
    .map((url) => `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`)
    .join(' · ');
  return `<div class="entry"><div class="entry-heading"><h3>${title}</h3></div>
    ${description ? `<p class="description">${escapeHtml(description)}</p>` : ''}
    ${links ? `<p class="subheading">${links}</p>` : ''}
    ${renderTags(item.technologies)}
  </div>`;
}

function educationEntry(item: Academic): string {
  const date = formatPeriod(item.period.start, item.period.end ?? '');
  const description = plainText(item.description);
  return `<div class="entry"><div class="entry-heading"><h3>${escapeHtml(plainText(item.degree))}</h3><span class="period">${escapeHtml(date)}</span></div>
    <p class="subheading">${escapeHtml(plainText(item.institution))}</p>
    ${description ? `<p class="description">${escapeHtml(description)}</p>` : ''}
  </div>`;
}

function certificationEntry(item: Certification, verify: string): string {
  const meta = [plainText(item.issuer), plainText(item.date)].filter(Boolean).join(' · ');
  const url = plainText(item.credentialUrl ?? '');
  const verifyLink = isHttpUrl(url) ? ` · <a href="${escapeHtml(url)}">${escapeHtml(verify)}</a>` : '';
  return `<div class="credential"><span class="credential-name">${escapeHtml(plainText(item.name))}</span><span class="credential-meta">${escapeHtml(meta)}${verifyLink}</span></div>`;
}

function achievementEntry(item: Achievement): string {
  const description = plainText(item.description);
  return `<div class="entry"><div class="entry-heading"><h3>${escapeHtml(plainText(item.title))}</h3><span class="period">${escapeHtml(plainText(item.date))}</span></div>
    ${description ? `<p class="description">${escapeHtml(description)}</p>` : ''}
  </div>`;
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function formatPeriod(start: string, end: string): string {
  return [plainText(start), plainText(end)].filter(Boolean).join(' – ');
}

function plainText(value: string): string {
  const document = new DOMParser().parseFromString(value ?? '', 'text/html');
  document.querySelectorAll('script, style').forEach((element) => element.remove());
  document.querySelectorAll('br, p, li, div').forEach((element) => element.append(' '));
  return document.body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}
