const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const { createAskAI } = require("../src/controllers/ai.controller");
const { createJsonProfileRepository } = require("../src/repositories/profile.repository");

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "perfil-ai-controller-"));
const repository = createJsonProfileRepository(path.join(temporaryDirectory, "profile.json"));
const askAI = createAskAI(repository);

after(() => {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});

const askWhoIsTheProfileOwner = async () => {
  let responseBody;
  await askAI(
    { query: { query: "¿Quién eres?" } },
    {
      status() {
        return this;
      },
      json(body) {
        responseBody = body;
      },
    },
  );
  return responseBody;
};

test("uses the current profile data for each simulated AI response", async () => {
  await repository.write({
    personal: { name: "First name", role: "Developer", location: "Toluca" },
    bio: { summary: "First summary" },
  });
  assert.match((await askWhoIsTheProfileOwner()).answer, /First name/);

  await repository.update((profile) => {
    profile.personal.name = "Updated name";
    profile.bio.summary = "Updated summary";
    return profile;
  });
  const updatedAnswer = (await askWhoIsTheProfileOwner()).answer;
  assert.match(updatedAnswer, /Updated name/);
  assert.match(updatedAnswer, /Updated summary/);
});

test("describes the configurable JSON and SQL Server repositories accurately", async () => {
  const ask = async (query) => {
    let responseBody;
    await askAI(
      { query: { query } },
      {
        status() {
          return this;
        },
        json(body) {
          responseBody = body;
        },
      },
    );
    return responseBody.answer;
  };

  assert.match(await ask("arquitectura"), /Repositorio configurable/);
  assert.match(await ask("flujo de datos"), /Repositorio configurado/);
  assert.match(await ask("flujo de datos"), /SQL Server/);
});
