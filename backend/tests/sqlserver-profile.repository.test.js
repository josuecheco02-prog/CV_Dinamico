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
