import { Profile } from '../models/profile.model';
import { buildCvDocument, CvExportLabels, CvExportService } from './cv-export.service';

const LABELS: CvExportLabels = {
  title: 'Resume',
  profile: 'Profile',
  highlights: 'Highlights',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  present: 'Present',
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
      socials: { github: '', linkedin: '', portfolio: '' },
    },
    bio: {
      summary: '<script>alert(1)</script><p>Profile summary</p>',
      highlights: ['One', 'Two', 'Three', 'Four', 'Five'],
    },
    academic: [],
    skills: Array.from({ length: 22 }, (_, index) => ({
      id: `skill-${index}`,
      name: `Skill ${index}`,
      category: 'frontend',
      level: 'intermediate',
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
    projects: [],
    certifications: [],
    achievements: [],
    sections: [],
  };
}

describe('buildCvDocument', () => {
  it('creates exactly two pages, limits long lists, and safely renders profile text', () => {
    const html = buildCvDocument(createProfile(), LABELS, 'en');

    expect(html.match(/<article class="page">/g)).toHaveSize(2);
    expect(html).toContain('Jane &amp; Doe');
    expect(html).not.toContain('<script>');
    expect(html).toContain('Role 2');
    expect(html).not.toContain('Role 3');
    expect(html).toContain('Skill 19');
    expect(html).not.toContain('Skill 20');
    expect(html).not.toContain('Five');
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
