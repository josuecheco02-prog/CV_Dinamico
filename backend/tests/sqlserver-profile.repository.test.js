const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createSqlServerProfileRepository,
} = require("../src/repositories/sqlserver-profile.repository");

const createDriver = (recordsets) => ({
  ConnectionPool: class {
    async connect() {
      return this;
    }

    async close() {}

    request() {
      return {
        query: async (query) => {
          assert.match(query, /\[cv\]/);
          return { recordsets };
        },
      };
    }
  },
});

test("reads relational rows into the existing profile contract", async () => {
  const personal = {
    name: "Prueba",
    role: "Desarrollador",
    tagline: "Perfil",
    location: "Toluca",
    email: "test@example.com",
    phone: "555",
    avatar: "/uploads/avatar.jpg",
    socialsJson: '{"github":"https://example.com"}',
  };
  const bio = {
    summary: "Resumen",
    highlightsJson: '["Uno"]',
  };
  const academic = [
    {
      Id: "ac-1",
      Degree: "Ingeniería",
      Institution: "Universidad",
      PeriodStart: "2022",
      PeriodEnd: "2024",
      Description: "Estudios",
      DisplayOrder: 0,
      IsVisible: true,
    },
  ];
  const repository = createSqlServerProfileRepository(
    {},
    createDriver([
      [{ visits: 4, isInitialized: true }],
      [personal],
      [bio],
      academic,
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [{ userId: "visitor-1" }],
      [
        {
          entity: "personal",
          entityId: "1",
          languageCode: "en",
          contentJson: '{"name":"Test Profile"}',
        },
        {
          entity: "academic",
          entityId: "ac-1",
          languageCode: "en",
          contentJson: '{"degree":"Engineering","description":"Studies"}',
        },
      ],
    ]),
  );

  const profile = await repository.read();

  assert.deepEqual(profile.personal, {
    name: "Prueba",
    role: "Desarrollador",
    tagline: "Perfil",
    location: "Toluca",
    email: "test@example.com",
    phone: "555",
    avatar: "/uploads/avatar.jpg",
    socials: { github: "https://example.com" },
    translations: { en: { name: "Test Profile" } },
  });
  assert.deepEqual(profile.bio, { summary: "Resumen", highlights: ["Uno"] });
  assert.deepEqual(profile.academic, [
    {
      id: "ac-1",
      degree: "Ingeniería",
      institution: "Universidad",
      period: { start: "2022", end: "2024" },
      description: "Estudios",
      order: 0,
      visible: true,
      translations: {
        en: { degree: "Engineering", description: "Studies" },
      },
    },
  ]);
  assert.equal(profile.visits, 4);
  assert.deepEqual(profile.userIds, ["visitor-1"]);
  await repository.close();
});

test("does not return an unimported SQL profile as an empty success", async () => {
  const repository = createSqlServerProfileRepository(
    {},
    createDriver([
      [{ visits: 0, isInitialized: false }],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
    ]),
  );

  await assert.rejects(repository.read(), /aún no fue importado/);
  await repository.close();
});

test("requires the profile translation migration before activating SQL storage", async () => {
  const driver = {
    ConnectionPool: class {
      async connect() {
        return this;
      }

      async close() {}

      request() {
        return {
          query: async () => ({
          recordsets: [[{ version: 1 }, { version: 3 }], [{ isInitialized: true }]],
          }),
        };
      }
    },
  };
  const repository = createSqlServerProfileRepository({}, driver);

  await assert.rejects(repository.initialize(), /migración de traducciones/);
  await repository.close();
});

test("requires the skill links migration before activating SQL storage", async () => {
  const driver = {
    ConnectionPool: class {
      async connect() {
        return this;
      }

      async close() {}

      request() {
        return {
          query: async () => ({
          recordsets: [[{ version: 1 }, { version: 2 }, { version: 3 }], [{ isInitialized: true }]],
          }),
        };
      }
    },
  };
  const repository = createSqlServerProfileRepository({}, driver);

  await assert.rejects(repository.initialize(), /005-skill-links-evidence/);
  await repository.close();
});

test("invalidateCache forces an immediate SQL profile refresh", async () => {
  let readCalls = 0;
  const driver = {
    ConnectionPool: class {
      async connect() {
        return this;
      }
      async close() {}
      request() {
        return {
          query: async () => {
            readCalls += 1;
            return {
              recordsets: [
                [{ visits: readCalls, isInitialized: true, editVersion: readCalls }],
                [{
                  name: "Perfil",
                  role: "Rol",
                  tagline: "Tag",
                  location: "Lugar",
                  email: "correo@example.com",
                  phone: "555",
                  avatar: "/uploads/avatar.jpg",
                  socialsJson: "{}",
                }],
                [{ summary: "Bio", highlightsJson: "[]" }],
                [], [], [], [], [], [], [], [],
                [],
                [],
              ],
            };
          },
        };
      }
    },
  };
  const repository = createSqlServerProfileRepository({}, driver);

  const first = await repository.readCached();
  const second = await repository.readCached();
  assert.equal(readCalls, 1);
  assert.equal(second.visits, first.visits);

  repository.invalidateCache();
  const refreshed = await repository.readCached();
  assert.equal(readCalls, 2);
  assert.equal(refreshed.visits, 2);
  await repository.close();
});

test("reads evidence and skillIds from SQL rows", async () => {
  const personal = {
    name: "Prueba",
    role: "Desarrollador",
    tagline: "Perfil",
    location: "Toluca",
    email: "test@example.com",
    phone: "555",
    avatar: "/uploads/avatar.jpg",
    socialsJson: "{}",
  };
  const bio = { summary: "Resumen", highlightsJson: "[]" };
  const skills = [
    {
      Id: "sk-1",
      Name: "Angular",
      Category: "frontend",
      Level: "advanced",
      Icon: "angular",
      DisplayOrder: 0,
      IsVisible: true,
      Evidence: "texto",
    },
    {
      Id: "sk-2",
      Name: "Liderazgo",
      Category: "soft",
      Level: "advanced",
      Icon: "people",
      DisplayOrder: 1,
      IsVisible: true,
    },
  ];
  const experience = [
    {
      Id: "ex-1",
      Company: "Empresa",
      Role: "Rol",
      PeriodStart: "2024-01",
      PeriodEnd: null,
      IsCurrent: true,
      Description: "Descripción",
      TechnologiesJson: "[]",
      AchievementsJson: "[]",
      SkillIdsJson: '["sk-1"]',
      DisplayOrder: 0,
      IsVisible: true,
    },
  ];
  const projects = [
    {
      Id: "pr-1",
      Name: "Proyecto",
      Description: "Descripción",
      TechnologiesJson: "[]",
      Category: "web",
      Status: "active",
      IsFeatured: true,
      LinksJson: "{}",
      SkillIdsJson: '[{"SkillId":"sk-2"}]',
      DisplayOrder: 0,
      IsVisible: true,
    },
  ];
  const repository = createSqlServerProfileRepository(
    {},
    createDriver([
      [{ visits: 0, isInitialized: true, editVersion: 0 }],
      [personal],
      [bio],
      [],
      skills,
      experience,
      projects,
      [],
      [],
      [],
      [],
      [],
      [],
    ]),
  );

  const profile = await repository.read();

  assert.equal(profile.skills[0].evidence, "texto");
  assert.ok(!("evidence" in profile.skills[1]));
  assert.deepEqual(profile.experience[0].skillIds, ["sk-1"]);
  assert.deepEqual(profile.projects[0].skillIds, ["sk-2"]);
  await repository.close();
});

const createCaptureDriver = (queries) => {
  class Request {
    constructor() {
      this.inputs = {};
    }

    input(name, type, value) {
      this.inputs[name] = value;
      return this;
    }

    async query(text) {
      queries.push({ text, inputs: this.inputs });
      return { recordset: [{ Id: 1 }], recordsets: [] };
    }
  }
  class Transaction {
    async begin() {}

    async commit() {}

    async rollback() {}

    request() {
      return new Request();
    }
  }
  return {
    Request,
    Transaction,
    ISOLATION_LEVEL: { SERIALIZABLE: 1 },
    MAX: "max",
    NVarChar: () => "nvarchar",
    Int: () => "int",
    Bit: () => "bit",
    TinyInt: () => "tinyint",
    ConnectionPool: class {
      async connect() {
        return this;
      }

      async close() {}

      request() {
        return new Request();
      }
    },
  };
};

test("writes SkillExperienceLinks and SkillProjectLinks during replaceProfile", async () => {
  const queries = [];
  const repository = createSqlServerProfileRepository({}, createCaptureDriver(queries));

  const profile = {
    personal: {
      name: "Prueba",
      role: "Desarrollador",
      tagline: "Perfil",
      location: "Toluca",
      email: "test@example.com",
      phone: "555",
      avatar: "/uploads/avatar.jpg",
      socials: {},
    },
    bio: { summary: "Resumen", highlights: [] },
    academic: [],
    skills: [
      {
        id: "sk-1",
        name: "Angular",
        category: "frontend",
        level: "advanced",
        icon: "angular",
        evidence: "texto",
        order: 0,
        visible: true,
      },
      {
        id: "sk-2",
        name: "Express",
        category: "backend",
        level: "intermediate",
        icon: "express",
        order: 1,
        visible: true,
      },
    ],
    experience: [
      {
        id: "ex-1",
        company: "Empresa",
        role: "Rol",
        period: { start: "2024-01", end: null },
        current: true,
        description: "Descripción",
        technologies: [],
        achievements: [],
        skillIds: ["sk-1"],
        order: 0,
        visible: true,
      },
    ],
    projects: [
      {
        id: "pr-1",
        name: "Proyecto",
        description: "Descripción",
        technologies: [],
        category: "web",
        status: "active",
        featured: true,
        links: {},
        skillIds: ["sk-2"],
        order: 0,
        visible: true,
      },
    ],
    certifications: [],
    achievements: [],
    sections: [],
    pdfCertifications: [],
    visits: 0,
    userIds: [],
  };

  await repository.write(profile);

  const experienceLinkInsert = queries.find(({ text }) => text.includes("SkillExperienceLinks"));
  assert.ok(experienceLinkInsert, "falta el INSERT en cv.SkillExperienceLinks");
  assert.equal(experienceLinkInsert.inputs.skillId, "sk-1");
  assert.equal(experienceLinkInsert.inputs.ownerId, "ex-1");

  const projectLinkInsert = queries.find(({ text }) => text.includes("SkillProjectLinks"));
  assert.ok(projectLinkInsert, "falta el INSERT en cv.SkillProjectLinks");
  assert.equal(projectLinkInsert.inputs.skillId, "sk-2");
  assert.equal(projectLinkInsert.inputs.ownerId, "pr-1");

  const insertIndex = ({ table }) => queries.findIndex(({ text }) =>
    text.includes(`INSERT INTO [cv].[${table}]`),
  );
  const skillInsertIndex = insertIndex({ table: "Skills" });
  const experienceInsertIndex = insertIndex({ table: "Experience" });
  const projectInsertIndex = insertIndex({ table: "Projects" });
  assert.ok(skillInsertIndex >= 0 && skillInsertIndex < queries.indexOf(experienceLinkInsert));
  assert.ok(experienceInsertIndex >= 0 && experienceInsertIndex < queries.indexOf(experienceLinkInsert));
  assert.ok(projectInsertIndex >= 0 && projectInsertIndex < queries.indexOf(projectLinkInsert));

  const skillInsert = queries[skillInsertIndex];
  assert.equal(skillInsert.inputs.value5, "texto");
  await repository.close();
});
