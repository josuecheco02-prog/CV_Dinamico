const assert = require("node:assert/strict");
const fsSync = require("node:fs");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");
const {
  removeFileAndPersist,
  replaceFileAndPersist,
} = require("../src/services/transactional-file.service");

const temporaryDirectory = fsSync.mkdtempSync(path.join(os.tmpdir(), "perfil-file-transaction-"));
after(async () => fs.rm(temporaryDirectory, { recursive: true, force: true }));

test("restores the original file when profile persistence fails during replacement", async () => {
  const targetPath = path.join(temporaryDirectory, "avatar.jpg");
  const temporaryPath = path.join(temporaryDirectory, "avatar.tmp");
  await fs.writeFile(targetPath, "old");
  await fs.writeFile(temporaryPath, "new");

  await assert.rejects(
    replaceFileAndPersist({
      temporaryPath,
      targetPath,
      fileSystem: fs,
      persist: async () => {
        throw new Error("profile write failed");
      },
    }),
    /profile write failed/,
  );
  assert.equal(await fs.readFile(targetPath, "utf8"), "old");
  await assert.rejects(fs.access(temporaryPath));
});

test("restores a PDF if removing its metadata fails", async () => {
  const targetPath = path.join(temporaryDirectory, "certificate.pdf");
  await fs.writeFile(targetPath, "pdf");

  await assert.rejects(
    removeFileAndPersist({
      targetPath,
      fileSystem: fs,
      persist: async () => {
        throw new Error("metadata write failed");
      },
    }),
    /metadata write failed/,
  );
  assert.equal(await fs.readFile(targetPath, "utf8"), "pdf");
});

test("replaces a file and removes its backup after successful persistence", async () => {
  const targetPath = path.join(temporaryDirectory, "successful-avatar.jpg");
  const temporaryPath = path.join(temporaryDirectory, "successful-avatar.tmp");
  await fs.writeFile(targetPath, "old");
  await fs.writeFile(temporaryPath, "new");

  await replaceFileAndPersist({
    temporaryPath,
    targetPath,
    fileSystem: fs,
    persist: async () => {},
  });
  assert.equal(await fs.readFile(targetPath, "utf8"), "new");
  const files = (await fs.readdir(temporaryDirectory)).sort();
  assert.deepEqual(files, ["avatar.jpg", "certificate.pdf", "successful-avatar.jpg"]);
});
