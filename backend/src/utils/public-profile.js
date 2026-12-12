const PUBLIC_COLLECTIONS = [
  "academic",
  "skills",
  "experience",
  "projects",
  "certifications",
  "achievements",
  "sections",
];

const visibleItems = (items) =>
  Array.isArray(items)
    ? items.filter((item) => item && item.visible !== false)
    : [];

const projectPublicProfile = (profile, options = {}) => {
  if (!profile || typeof profile !== "object") return {};

  const publicProfile = { ...profile };
  for (const key of PUBLIC_COLLECTIONS) {
    publicProfile[key] = visibleItems(profile[key]);
  }
  if (options.includePdfCertifications) {
    publicProfile.pdfCertifications = visibleItems(profile.pdfCertifications);
  } else {
    delete publicProfile.pdfCertifications;
  }

  delete publicProfile.visits;
  delete publicProfile.userIds;
  return publicProfile;
};

module.exports = {
  PUBLIC_COLLECTIONS,
  projectPublicProfile,
  visibleItems,
};
