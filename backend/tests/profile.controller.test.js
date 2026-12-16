const assert = require("node:assert/strict");
const { after, beforeEach, test } = require("node:test");
const { profileRepository } = require("../src/repositories/profile.repository");
const {
  updateProfile,
  addExperience,
  addProject,
  firstUnknownSkillId,
} = require("../src/controllers/profile.controller");

const skill = (id) => ({
  id,
  name: `Skill ${id}`,
  category: "frontend",
  level: "advanced",
  icon: "",
  order: 0,
  visible: true,
});

const experience = (id, skillIds) => ({
  id,
  company: "Empresa",
  role: "Rol",
  period: { start: "2024-01", end: null },
  current: false,
  description: "Descripción",
  technologies: [],
  achievements: [],
  order: 0,
  visible: true,
  ...(skillIds ? { skillIds } : {}),
});

const project = (id, skillIds) => ({
  id,
  name: "Proyecto",
  description: "Descripción",
  technologies: [],
  category: "web",
  status: "active",
  featured: true,
  links: { repo: "", demo: "" },
  order: 0,
  visible: true,
  ...(skillIds ? { skillIds } : {}),
});

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const baseProfile = {
  personal: { name: "Perfil vigente" },
  skills: [skill("sk-1")],
  experience: [experience("exp-current", ["sk-1"])],
  projects: [project("pr-current")],
};

const originalRead = profileRepository.read;
const originalUpdate = profileRepository.update;
let updateResult = null;

beforeEach(() => {
  updateResult = null;
  profileRepository.read = async () => structuredClone(baseProfile);
  profileRepository.update = async (mutate) => {
    updateResult = mutate(structuredClone(baseProfile));
    return updateResult;
  };
});

after(() => {
  profileRepository.read = originalRead;
  profileRepository.update = originalUpdate;
});

test("updateProfile accepts skillIds that exist in the resulting skills", async () => {
  const response = createResponse();
  await updateProfile(
    {
      body: {
        skills: [skill("sk-1"), skill("sk-2")],
        experience: [experience("exp-1", ["sk-2"])],
        projects: [project("pr-1", ["sk-1", "sk-2"])],
      },
      headers: {},
    },
    response,
  );

  assert.equal(response.statusCode, 200);
  assert.deepEqual(updateResult.experience[0].skillIds, ["sk-2"]);
  assert.deepEqual(updateResult.projects[0].skillIds, ["sk-1", "sk-2"]);
});

test("updateProfile rejects an experience skillId missing from skills with an actionable message", async () => {
  const response = createResponse();
  await updateProfile(
    {
      body: {
        skills: [skill("sk-1")],
        experience: [experience("exp-1", ["sk-99"])],
      },
      headers: {},
    },
    response,
  );

  assert.equal(response.statusCode, 400);
  assert.equal(
    response.body.error,
    "skillId 'sk-99' in experience 'exp-1' does not exist in skills",
  );
  assert.equal(updateResult, null);
});

test("updateProfile rejects a project skillId missing from skills with an actionable message", async () => {
  const response = createResponse();
  await updateProfile(
    {
      body: {
        projects: [project("pr-1", ["sk-missing"])],
      },
      headers: {},
    },
    response,
  );

  assert.equal(response.statusCode, 400);
  assert.match(response.body.error, /skillId 'sk-missing' in projects 'pr-1'/);
  assert.equal(updateResult, null);
});

test("updateProfile keeps validating skillIds already stored in the current profile", async () => {
  const response = createResponse();
  await updateProfile(
    {
      body: { bio: { summary: "Solo bio" } },
      headers: {},
    },
    response,
  );
  assert.equal(response.statusCode, 200);

  profileRepository.read = async () => {
    const stored = structuredClone(baseProfile);
    stored.projects[0].skillIds = ["sk-legacy"];
    return stored;
  };
  const staleResponse = createResponse();
  await updateProfile(
    {
      body: { bio: { summary: "Otra bio" } },
      headers: {},
    },
    staleResponse,
  );
  assert.equal(staleResponse.statusCode, 400);
  assert.match(staleResponse.body.error, /skillId 'sk-legacy' in projects 'pr-current'/);
});

test("granular add endpoints reject skillIds that do not exist in the profile", async () => {
  const experienceResponse = createResponse();
  await addExperience(
    { body: experience("exp-new", ["sk-404"]) },
    experienceResponse,
  );
  assert.equal(experienceResponse.statusCode, 400);
  assert.match(experienceResponse.body.error, /skillId 'sk-404' in experience 'exp-new'/);

  const projectResponse = createResponse();
  await addProject({ body: project("pr-new", ["sk-1"]) }, projectResponse);
  assert.equal(projectResponse.statusCode, 201);
  assert.deepEqual(updateResult.projects.at(-1).skillIds, ["sk-1"]);
});

test("firstUnknownSkillId returns null when every link points to an existing skill", () => {
  assert.equal(
    firstUnknownSkillId({
      skills: [skill("sk-1")],
      experience: [experience("exp-1", ["sk-1"])],
      projects: [project("pr-1", ["sk-1"])],
    }),
    null,
  );
  assert.equal(firstUnknownSkillId(), null);
});
