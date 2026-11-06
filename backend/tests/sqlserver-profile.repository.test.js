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
            recordsets: [[{ version: 1 }], [{ isInitialized: true }]],
          }),
        };
      }
    },
  };
  const repository = createSqlServerProfileRepository({}, driver);

  await assert.rejects(repository.initialize(), /migración de traducciones/);
  await repository.close();
});
