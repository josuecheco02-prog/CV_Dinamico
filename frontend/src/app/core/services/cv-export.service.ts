import { Injectable } from '@angular/core';
import {
  Academic,
  Certification,
  Experience,
  Profile,
  Project,
  normalizeSections,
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
  present: string;
}

const LIMITS = {
  highlights: 4,
  experience: 3,
  education: 3,
  skills: 20,
  projects: 3,
  certifications: 4,
};

@Injectable({ providedIn: 'root' })
export class CvExportService {
  open(profile: Profile, labels: CvExportLabels, language: string): boolean {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return false;

    printWindow.addEventListener('load', () => printWindow.print(), { once: true });
    printWindow.document.open();
    printWindow.document.write(buildCvDocument(profile, labels, language));
    printWindow.document.close();
    return true;
  }
}

export function buildCvDocument(profile: Profile, labels: CvExportLabels, language: string): string {
  const personal = profile.personal;
  const visibleSections = new Set(
    normalizeSections(profile.sections)
      .filter((item) => item.visible)
      .map((item) => item.id),
  );
  const summary = plainText(profile.bio.summary);
  const highlights = profile.bio.highlights.slice(0, LIMITS.highlights);
  const experience = orderedVisible(profile.experience).slice(0, LIMITS.experience);
  const education = orderedVisible(profile.academic).slice(0, LIMITS.education);
  const skills = orderedVisible(profile.skills).slice(0, LIMITS.skills);
  const projects = orderedVisible(profile.projects).slice(0, LIMITS.projects);
  const certifications = orderedVisible(profile.certifications).slice(0, LIMITS.certifications);
  const highlightSection = highlights.length
    ? section(labels.highlights, renderHighlights(highlights))
    : '';
  const skillList = renderSkillList(skills);
  const profileSection =
    visibleSections.has('about') && summary
      ? section(labels.profile, `<p class="summary">${escapeHtml(limitText(summary, 520))}</p>`)
      : '';
  const highlightsSection = visibleSections.has('about') ? highlightSection : '';
  const experienceSection = visibleSections.has('experience')
    ? section(labels.experience, experience.map((item) => experienceEntry(item, labels.present)).join(''))
    : '';

  const contacts = [
    personal.location,
    personal.email,
    personal.phone,
    personal.socials.github,
    personal.socials.linkedin,
    personal.socials.portfolio,
  ]
    .map(plainText)
    .filter(Boolean)
    .map((item) => `<span>${escapeHtml(item)}</span>`)
    .join('');

  return `<!doctype html>
<html lang="${escapeHtml(language)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(personal.name)} — ${escapeHtml(labels.title)}</title>
    <style>
      @page { size: A4; margin: 0; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; }
      body { background: #e8edf2; color: #172433; font: 9.5pt/1.42 Arial, sans-serif; }
      .page {
        position: relative; width: 210mm; height: 297mm; overflow: hidden;
        margin: 14px auto; padding: 15mm 16mm; background: #fff;
        page-break-after: always; break-after: page;
      }
      .page:last-child { page-break-after: auto; break-after: auto; }
      .identity { margin: -15mm -16mm 8mm; padding: 16mm 16mm 10mm; background: #14283b; color: #fff; }
      .eyebrow { margin: 0 0 5mm; color: #66d9c2; font-size: 8pt; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
      h1 { margin: 0 0 2mm; font-size: 26pt; line-height: 1.08; letter-spacing: -.03em; overflow-wrap: anywhere; }
      .role { margin: 0; color: #cbd9e5; font-size: 13pt; }
      .contacts { display: flex; flex-wrap: wrap; gap: 2mm 5mm; margin-top: 6mm; color: #d7e2eb; font-size: 8pt; }
      .section { margin-top: 6mm; }
      h2 { display: flex; align-items: center; gap: 3mm; margin: 0 0 3mm; color: #14283b; font-size: 11pt; text-transform: uppercase; letter-spacing: .08em; }
      h2::before { width: 7mm; height: 1mm; background: #16a88a; content: ''; }
      p { margin: 0; }
      .summary { color: #344658; }
      .highlights { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 6mm; margin: 0; padding: 0; list-style: none; }
      .highlights li { position: relative; padding-left: 4mm; color: #344658; }
      .highlights li::before { position: absolute; left: 0; color: #16a88a; content: '•'; }
      .entry { position: relative; margin: 0 0 4mm; padding-left: 4mm; border-left: 1px solid #cbd7df; }
      .entry:last-child { margin-bottom: 0; }
      .entry-heading { display: flex; justify-content: space-between; gap: 4mm; align-items: baseline; }
      h3 { margin: 0; color: #172433; font-size: 10pt; line-height: 1.3; }
      .period { flex: 0 0 auto; color: #168a75; font-size: 8pt; font-weight: 700; }
      .contacts span { overflow-wrap: anywhere; }
      .subheading { margin-top: .5mm; color: #5a6c7d; font-size: 8.5pt; }
      .description { margin-top: 1.5mm; color: #344658; }
      .tags { display: flex; flex-wrap: wrap; gap: 1.5mm; margin-top: 2mm; }
      .tag { padding: .6mm 2mm; border-radius: 2mm; background: #e9f4f2; color: #176f61; font-size: 7.5pt; }
      .page-title { margin: 0 0 2mm; color: #14283b; font-size: 8pt; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
      .page-title strong { color: #16a88a; }
      .skill-list { display: flex; flex-wrap: wrap; gap: 2mm; }
      .skill-list .tag { padding: 1mm 2.5mm; font-size: 8.5pt; }
      .credential { display: flex; justify-content: space-between; gap: 4mm; margin: 0 0 2mm; }
      .credential:last-child { margin-bottom: 0; }
      .credential-name { font-weight: 700; }
      .credential-meta { color: #5a6c7d; font-size: 8pt; }
      .page-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10mm; align-items: start; }
      .page-grid > .section, .page-wide .section { margin-top: 5mm; }
      .page-wide { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 0 10mm; align-items: start; }
      @media print {
        body { background: #fff; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        .page { margin: 0; }
      }
    </style>
  </head>
  <body>
    <article class="page">
      <header class="identity">
        <p class="eyebrow">${escapeHtml(labels.title)}</p>
        <h1>${escapeHtml(plainText(personal.name))}</h1>
        <p class="role">${escapeHtml(plainText(personal.role))}</p>
        <div class="contacts">${contacts}</div>
      </header>
      ${profileSection}
      ${highlightsSection}
      ${experienceSection}
    </article>
    <article class="page">
      <p class="page-title"><strong>CV</strong> · ${escapeHtml(plainText(personal.name))}</p>
      <div class="page-grid">
        ${section(labels.projects, visibleSections.has('projects') ? projects.map(projectEntry).join('') : '')}
        ${section(labels.education, visibleSections.has('education') ? education.map(educationEntry).join('') : '')}
        <div class="page-wide">
          ${section(labels.skills, visibleSections.has('skills') ? skillList : '')}
          ${section(labels.certifications, visibleSections.has('certifications') ? certifications.map(certificationEntry).join('') : '')}
        </div>
      </div>
    </article>
  </body>
</html>`;
}

function section(title: string, content: string): string {
  return content
    ? `<section class="section"><h2>${escapeHtml(title)}</h2>${content}</section>`
    : '';
}

function renderHighlights(highlights: string[]): string {
  const items = highlights
    .map((item) => '<li>' + escapeHtml(limitText(plainText(item), 125)) + '</li>')
    .join('');
  return '<ul class="highlights">' + items + '</ul>';
}

function renderSkillList(skills: Array<{ name: string }>): string {
  const tags = skills
    .map((item) => '<span class="tag">' + escapeHtml(plainText(item.name)) + '</span>')
    .join('');
  return tags ? '<div class="skill-list">' + tags + '</div>' : '';
}

function renderTags(tags: string[]): string {
  const items = tags.map((tag) => '<span class="tag">' + escapeHtml(tag) + '</span>').join('');
  return items ? '<div class="tags">' + items + '</div>' : '';
}

function experienceEntry(item: Experience, present: string): string {
  const date = formatPeriod(item.period.start, item.period.end ?? (item.current ? present : ''));
  const description = plainText(item.description);
  const technologies = item.technologies.slice(0, 5).map(plainText).filter(Boolean);
  const descriptionMarkup = description
    ? `<p class="description">${escapeHtml(limitText(description, 230))}</p>`
    : '';
  const technologiesMarkup = renderTags(technologies);
  return `<div class="entry"><div class="entry-heading"><h3>${escapeHtml(plainText(item.role))}</h3><span class="period">${escapeHtml(date)}</span></div>
    <p class="subheading">${escapeHtml(plainText(item.company))}</p>
    ${descriptionMarkup}
    ${technologiesMarkup}
  </div>`;
}

function projectEntry(item: Project): string {
  const description = plainText(item.description);
  const technologies = item.technologies.slice(0, 5).map(plainText).filter(Boolean);
  const descriptionMarkup = description
    ? `<p class="description">${escapeHtml(limitText(description, 180))}</p>`
    : '';
  const technologiesMarkup = renderTags(technologies);
  return `<div class="entry"><div class="entry-heading"><h3>${escapeHtml(plainText(item.name))}</h3></div>
    ${descriptionMarkup}
    ${technologiesMarkup}
  </div>`;
}

function educationEntry(item: Academic): string {
  const date = formatPeriod(item.period.start, item.period.end ?? '');
  const description = plainText(item.description);
  const descriptionMarkup = description
    ? `<p class="description">${escapeHtml(limitText(description, 135))}</p>`
    : '';
  return `<div class="entry"><div class="entry-heading"><h3>${escapeHtml(plainText(item.degree))}</h3><span class="period">${escapeHtml(date)}</span></div>
    <p class="subheading">${escapeHtml(plainText(item.institution))}</p>
    ${descriptionMarkup}
  </div>`;
}

function certificationEntry(item: Certification): string {
  const meta = [plainText(item.issuer), plainText(item.date)].filter(Boolean).join(' · ');
  return `<div class="credential"><span class="credential-name">${escapeHtml(plainText(item.name))}</span><span class="credential-meta">${escapeHtml(meta)}</span></div>`;
}

function orderedVisible<T extends { order: number; visible: boolean }>(items: T[]): T[] {
  return items.filter((item) => item.visible).sort((left, right) => left.order - right.order);
}

function formatPeriod(start: string, end: string): string {
  const from = plainText(start);
  const to = plainText(end);
  return [from, to].filter(Boolean).join(' – ');
}

function plainText(value: string): string {
  const document = new DOMParser().parseFromString(value, 'text/html');
  document.querySelectorAll('script, style').forEach((element) => element.remove());
  document.querySelectorAll('br, p, li, div').forEach((element) => element.append(' '));
  return document.body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function limitText(value: string, maximum: number): string {
  const characters = Array.from(value);
  return characters.length > maximum ? `${characters.slice(0, maximum - 1).join('')}…` : value;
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
