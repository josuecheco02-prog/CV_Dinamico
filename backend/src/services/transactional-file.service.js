const { randomUUID } = require("crypto");

const isMissingFile = (error) => error.code === "ENOENT";

const moveExistingFile = async (targetPath, backupPath, fileSystem) => {
  try {
    await fileSystem.rename(targetPath, backupPath);
    return true;
  } catch (error) {
    if (isMissingFile(error)) return false;
    throw error;
  }
};

const rollbackReplacement = async ({
  primaryError,
  temporaryPath,
  targetPath,
  backupPath,
  hadPreviousFile,
  fileSystem,
}) => {
  const rollbackErrors = [];
  const actions = [
    () => fileSystem.rm(targetPath, { force: true }),
    ...(hadPreviousFile ? [() => fileSystem.rename(backupPath, targetPath)] : []),
    () => fileSystem.rm(temporaryPath, { force: true }),
  ];
  for (const action of actions) {
    try {
      await action();
    } catch (error) {
      rollbackErrors.push(error);
    }
  }
  if (rollbackErrors.length) {
    throw new AggregateError(
      [primaryError, ...rollbackErrors],
      "Falló la persistencia del archivo y su compensación.",
      { cause: primaryError },
    );
  }
};

const replaceFileAndPersist = async ({
  temporaryPath,
  targetPath,
  persist,
  fileSystem,
}) => {
  const backupPath = `${targetPath}.${randomUUID()}.backup`;
  const hadPreviousFile = await moveExistingFile(targetPath, backupPath, fileSystem);

  try {
    await fileSystem.rename(temporaryPath, targetPath);
    await persist();
  } catch (primaryError) {
    await rollbackReplacement({
      primaryError,
      temporaryPath,
      targetPath,
      backupPath,
      hadPreviousFile,
      fileSystem,
    });
    throw primaryError;
  }

  if (hadPreviousFile) await fileSystem.rm(backupPath);
};

const removeFileAndPersist = async ({ targetPath, persist, fileSystem }) => {
  const backupPath = `${targetPath}.${randomUUID()}.backup`;
  await fileSystem.rename(targetPath, backupPath);
  try {
    await persist();
  } catch (primaryError) {
    try {
      await fileSystem.rename(backupPath, targetPath);
    } catch (rollbackError) {
      throw new AggregateError(
        [primaryError, rollbackError],
        "Falló la persistencia de metadatos y la restauración del archivo.",
        { cause: primaryError },
      );
    }
    throw primaryError;
  }
  await fileSystem.rm(backupPath);
};

module.exports = {
  removeFileAndPersist,
  replaceFileAndPersist,
};
