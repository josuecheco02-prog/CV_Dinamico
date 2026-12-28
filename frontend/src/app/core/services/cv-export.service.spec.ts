import { Profile } from '../models/profile.model';
import {
  buildCvDocument,
  CvExportLabels,
  CvExportService,
  presetSelection,
} from './cv-export.service';

const LABELS: CvExportLabels = {
  title: 'Resume',
  profile: 'Profile',
  highlights: 'Highlights',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
  present: 'Present',
  verify: 'Verify',
  categories: {
    frontend: 'Frontend',
    backend: 'Backend',
    devops: 'DevOps',
    tools: 'Tools',
    soft: 'Soft Skills',
  },
  levels: {
    basic: 'Basic',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    expert: 'Expert',
  },
};

function createProfile(): Profile {
  return {
    personal: {
      name: '<b>Jane & Doe</b>',
      role: 'Developer',
      tagline: '',
      location: 'Toluca',
      email: 'jane@example.com',
      phone: '',
      avatar: '',
      socials: { github: 'https://github.com/jane', linkedin: '', portfolio: '' },
    },
    bio: {
      summary: '<script>alert(1)</script><p>Profile summary</p>',
      highlights: ['One', 'Two', 'Three', 'Four', 'Five'],
    },
    academic: [],
    skills: Array.from({ length: 22 }, (_, index) => ({
      id: `skill-${index}`,
      name: `Skill ${index}`,
      category: 'frontend' as const,
      level: 'intermediate' as const,
      icon: '',
      order: index,
      visible: true,
    })),
    experience: Array.from({ length: 4 }, (_, index) => ({
      id: `experience-${index}`,
      company: 'Company',
      role: `Role ${index}`,
      period: { start: '2020', end: '2021' },
      current: false,
      description: '',
      technologies: [],
      achievements: [],
      order: index,
      visible: true,
    })),
    projects: Array.from({ length: 8 }, (_, index) => ({
      id: `project-${index}`,
      name: `Project ${index}`,
      description: '',
      technologies: [],
      category: 'web' as const,
      status: 'completed' as const,
      featured: index < 2,
      links: { repo: '', demo: index === 0 ? 'https://example.com' : '' },
      order: index,
      visible: true,
    })),
    certifications: Array.from({ length: 9 }, (_, index) => ({
      id: `cert-${index}`,
      name: `Cert ${index}`,
      issuer: index === 0 ? 'Cisco' : 'Udemy',
      date: '2024',
      credentialUrl: index === 0 ? 'https://example.com/cred' : '',
      badge: index === 0 ? 'cisco' : 'udemy',
      order: index,
      visible: true,
    })),
    achievements: [
      {
        id: 'achievement-0',
        title: 'Honors degree',
        description: '',
        date: '2024',
        type: 'award' as const,
        order: 0,
        visible: true,
      },
    ],
    sections: [],
  };
}

describe('buildCvDocument', () => {
  it('includes everything without silent limits and renders text safely', () => {
    const html = buildCvDocument(createProfile(), LABELS, 'en');

    expect(html).toContain('Jane &amp; Doe');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('overflow: hidden');
    expect(html).toContain('Role 3');
    expect(html).toContain('Skill 21');
    expect(html).toContain('Project 7');
    expect(html).toContain('Cert 8');
    expect(html).toContain('Honors degree');
    expect(html).toContain('href="https://github.com/jane"');
    expect(html).toContain('href="https://example.com/cred"');
  });

  it('only renders what the selection includes', () => {
    const profile = createProfile();
    const selection = {
      ...presetSelection(profile, 'complete'),
      highlights: false,
      projects: ['project-1'],
      skills: ['skill-0'],
      certifications: [],
      achievements: false,
    };
    const html = buildCvDocument(profile, LABELS, 'en', selection);

    expect(html).toContain('Project 1');
    expect(html).not.toContain('Project 2');
    expect(html).toContain('Skill 0');
    expect(html).not.toContain('Skill 1');
    expect(html).not.toContain('Cert 0');
    expect(html).not.toContain('Honors degree');
    expect(html).not.toContain('Five');
  });
});

describe('presetSelection', () => {
  it('recruiter preset curates featured projects and main certifications', () => {
    const selection = presetSelection(createProfile(), 'recruiter');

    expect(selection.projects).toEqual(['project-0', 'project-1']);
    expect(selection.certifications[0]).toBe('cert-0');
    expect(selection.certifications).toHaveSize(6);
    expect(selection.achievements).toBeTrue();
  });

  it('technical preset drops soft skills and achievements', () => {
    const profile = createProfile();
    profile.skills[0].category = 'soft';
    const selection = presetSelection(profile, 'technical');

    expect(selection.skills).not.toContain('skill-0');
    expect(selection.projects).toHaveSize(8);
    expect(selection.achievements).toBeFalse();
  });
});

describe('CvExportService', () => {
  it('opens the print dialog synchronously after writing the CV', () => {
    const operations: string[] = [];
    const printDocument = jasmine.createSpyObj<Document>('document', ['open', 'write', 'close']);
    printDocument.close.and.callFake(() => operations.push('close'));
    const printWindow = jasmine.createSpyObj<WindowProxy>('printWindow', ['focus', 'print']);
    Object.defineProperty(printWindow, 'document', { value: printDocument });
    printWindow.print.and.callFake(() => operations.push('print'));
    spyOn(window, 'open').and.returnValue(printWindow);

    expect(new CvExportService().open(createProfile(), LABELS, 'en')).toBeTrue();
    expect(operations).toEqual(['close', 'print']);
  });
});
