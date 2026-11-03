const PROFILE_COLLECTIONS = [
  "academic",
  "skills",
  "experience",
  "projects",
  "certifications",
  "achievements",
  "sections",
  "pdfCertifications",
];

const validateImportProfile = (profile) => {
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
    throw new Error("El origen JSON debe ser un objeto de perfil.");
  }
  if (!profile.personal || typeof profile.personal !== "object" || Array.isArray(profile.personal)) {
    throw new Error("El perfil JSON no contiene el objeto personal requerido.");
  }
  if (!profile.bio || typeof profile.bio !== "object" || Array.isArray(profile.bio)) {
    throw new Error("El perfil JSON no contiene el objeto bio requerido.");
  }
  for (const collection of PROFILE_COLLECTIONS) {
    if (!Array.isArray(profile[collection])) {
      throw new Error(`La colección "${collection}" debe ser un arreglo.`);
    }
  }
  if (!Number.isInteger(profile.visits) || profile.visits < 0) {
    throw new Error("El contador de visitas debe ser un entero no negativo.");
  }
  if (!Array.isArray(profile.userIds) || profile.userIds.some((id) => typeof id !== "string")) {
    throw new Error("userIds debe ser un arreglo de cadenas.");
  }
  if (new Set(profile.userIds).size !== profile.userIds.length) {
    throw new Error("userIds contiene identificadores duplicados.");
  }
};

const getProfileCounts = (profile) =>
  Object.fromEntries([
    ...PROFILE_COLLECTIONS.map((collection) => [collection, profile[collection].length]),
    ["visits", profile.visits],
    ["userIds", profile.userIds.length],
  ]);

const getImportAction = (initialized, matches) => {
  if (!initialized) return "ready_to_import";
  if (matches) return "already_imported_without_changes";
  return "conflict_requires_manual_review";
};

const createProfileImportService = (repository) => ({
  preview: async (profile) => {
    validateImportProfile(profile);
    const status = await repository.getImportStatus(profile);
    return {
      sourceCounts: getProfileCounts(profile),
      destinationCounts: status.rowCounts,
      initialized: status.initialized,
      matches: status.matches,
      action: getImportAction(status.initialized, status.matches),
    };
  },
  apply: async (profile) => {
    validateImportProfile(profile);
    return repository.importIfUninitialized(profile);
  },
});

module.exports = {
  createProfileImportService,
  getProfileCounts,
  validateImportProfile,
};
