const assert = require("node:assert/strict");
const test = require("node:test");
const {
  projectPublicProfile,
  visibleItems,
} = require("../src/utils/public-profile");

test("public profile projection removes private data and hidden collections", () => {
  const profile = {
    personal: { name: "Public name" },
    visits: 25,
    userIds: ["visitor-1"],
    skills: [
      { id: "visible", name: "Angular", visible: true },
      { id: "hidden", name: "Secret", visible: false },
    ],
    experience: [
      { id: "visible-experience", visible: true },
      { id: "hidden-experience", visible: false },
    ],
    projects: [
      { id: "visible-project", visible: true },
      { id: "hidden-project", visible: false },
    ],
    certifications: [{ id: "hidden-certification", visible: false }],
    achievements: [{ id: "visible-achievement", visible: true }],
    academic: [{ id: "hidden-academic", visible: false }],
    sections: [{ id: "hidden-section", visible: false }],
    pdfCertifications: [{ id: "hidden-pdf", visible: false }],
  };

  const publicProfile = projectPublicProfile(profile);

  assert.equal(Object.hasOwn(publicProfile, "visits"), false);
  assert.equal(Object.hasOwn(publicProfile, "userIds"), false);
  assert.deepEqual(publicProfile.skills.map((item) => item.id), ["visible"]);
  assert.deepEqual(publicProfile.experience.map((item) => item.id), ["visible-experience"]);
  assert.deepEqual(publicProfile.projects.map((item) => item.id), ["visible-project"]);
  assert.deepEqual(publicProfile.certifications, []);
  assert.deepEqual(publicProfile.achievements.map((item) => item.id), ["visible-achievement"]);
  assert.deepEqual(publicProfile.academic, []);
  assert.deepEqual(publicProfile.sections, []);
  assert.equal(Object.hasOwn(publicProfile, "pdfCertifications"), false);
});

test("visibleItems defaults items without visibility to visible", () => {
  assert.deepEqual(
    visibleItems([{ id: "default" }, { id: "hidden", visible: false }]),
    [{ id: "default" }],
  );
});
