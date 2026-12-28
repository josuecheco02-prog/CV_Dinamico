import {
  Achievement,
  Academic,
  Certification,
  Experience,
  Profile,
  Project,
  Skill,
  normalizeSections,
} from '../../../core/models/profile.model';

const normalizeItems = <T extends { id: string }>(
  items: T[],
): Array<T & { order: number; visible: boolean }> =>
  items.map((item, index) => {
    const entity = item as T & { order?: number; visible?: boolean };
    return {
      ...item,
      order: typeof entity.order === 'number' ? entity.order : index,
      visible: typeof entity.visible === 'boolean' ? entity.visible : true,
    };
  });

export const normalizeProfileDraft = (draft: Profile): Profile => ({
  ...draft,
  sections: normalizeSections(draft.sections),
  skills: normalizeItems<Skill>(draft.skills),
  experience: normalizeItems<Experience>(draft.experience),
  projects: normalizeItems<Project>(draft.projects),
  certifications: normalizeItems<Certification>(draft.certifications),
  achievements: normalizeItems<Achievement>(draft.achievements),
  academic: normalizeItems<Academic>(draft.academic),
});

const sortAndReindex = <T extends { order: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => a.order - b.order).map((item, index) => ({ ...item, order: index }));

export const buildProfileSaveDraft = (draft: Profile): Profile => {
  const normalized = normalizeProfileDraft(draft);
  return {
    ...normalized,
    skills: sortAndReindex(normalized.skills),
    experience: sortAndReindex(normalized.experience),
    projects: sortAndReindex(normalized.projects),
    certifications: sortAndReindex(normalized.certifications),
    achievements: sortAndReindex(normalized.achievements),
    academic: sortAndReindex(normalized.academic),
    sections: sortAndReindex(normalized.sections),
  };
};
