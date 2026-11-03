const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createProfileImportService,
  validateImportProfile,
} = require("../src/services/profile-import.service");

const profile = {
  personal: { name: "Prueba" },
  bio: { summary: "Prueba" },
  academic: [],
  skills: [{ id: "sk-1" }],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
  sections: [],
  pdfCertifications: [],
  visits: 1,
  userIds: ["visitor-1"],
};

test("validates the import profile and reports source/destination counts", async () => {
  let observedProfile;
  const service = createProfileImportService({
    async getImportStatus(source) {
      observedProfile = source;
      return {
        initialized: false,
        matches: false,
        rowCounts: { skills: 0 },
      };
    },
  });

  const preview = await service.preview(profile);

  assert.equal(observedProfile, profile);
  assert.equal(preview.action, "ready_to_import");
  assert.equal(preview.sourceCounts.skills, 1);
  assert.equal(preview.sourceCounts.visits, 1);
  assert.equal(preview.sourceCounts.userIds, 1);
  assert.equal(preview.destinationCounts.skills, 0);
});

test("rejects malformed or duplicate visitor identifiers before import", () => {
  assert.throws(
    () => validateImportProfile({ ...profile, skills: undefined }),
    /skills.*arreglo/,
  );
  assert.throws(
    () => validateImportProfile({ ...profile, userIds: ["same", "same"] }),
    /duplicados/,
  );
});
