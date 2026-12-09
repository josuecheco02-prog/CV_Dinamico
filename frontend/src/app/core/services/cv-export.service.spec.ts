import { Profile } from '../models/profile.model';
import { buildCvDocument, CvExportLabels } from './cv-export.service';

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

describe('buildCvDocument', () => {
  it('creates exactly two pages, limits long lists, and safely renders profile text', () => {
    const profile: Profile = {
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

    const html = buildCvDocument(profile, LABELS, 'en');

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
