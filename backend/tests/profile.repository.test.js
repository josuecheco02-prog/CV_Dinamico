const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const { createJsonProfileRepository } = require("../src/repositories/profile.repository");

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "perfil-profile-repository-"));
const profilePath = path.join(temporaryDirectory, "profile.json");
const repository = createJsonProfileRepository(profilePath);

after(() => {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});

test("reads, updates, and atomically persists the JSON profile", async () => {
  const initialProfile = {
    personal: { name: "Test profile" },
    visits: 0,
    userIds: [],
  };
  await repository.write(initialProfile);

  const updatedProfile = await repository.update((profile) => {
    profile.visits += 1;
    profile.userIds.push("visitor-1");
    return profile;
  });

  assert.deepEqual(await repository.read(), {
    personal: { name: "Test profile" },
    visits: 1,
    userIds: ["visitor-1"],
    editVersion: 2,
  });
  assert.deepEqual(updatedProfile, await repository.read());
  assert.deepEqual(fs.readdirSync(temporaryDirectory), ["profile.json"]);
});

test("rejects stale JSON profile updates with a conflict", async () => {
  await repository.write({
    personal: { name: "Versión inicial" },
    visits: 0,
    userIds: [],
  });
  const firstVersion = (await repository.read()).editVersion;

  await repository.update((profile) => {
    profile.personal.name = "Primera edición";
    return profile;
  }, firstVersion);

  assert.throws(
    () => repository.update((profile) => {
      profile.personal.name = "Edición obsoleta";
      return profile;
    }, firstVersion),
    (error) => error.code === "PROFILE_CONFLICT",
  );
});
