const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const {
  createSqlServerProfileRepository,
} = require("../src/repositories/sqlserver-profile.repository");
const { getSqlServerConfig } = require("../src/repositories/profile.repository");
const { createProfileImportService } = require("../src/services/profile-import.service");

const sourcePath = path.resolve(__dirname, "../src/data/profile.json");
const applyRequested = process.argv.includes("--apply");
const unexpectedArguments = process.argv.slice(2).filter(
  (argument) => !["--apply"].includes(argument),
);

const main = async () => {
  if (unexpectedArguments.length) {
    throw new Error(`Argumentos no reconocidos: ${unexpectedArguments.join(", ")}`);
  }

  const profile = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  const repository = createSqlServerProfileRepository(getSqlServerConfig());
  const importer = createProfileImportService(repository);

  try {
    const preview = await importer.preview(profile);
    console.log(JSON.stringify({ mode: applyRequested ? "apply" : "dry-run", ...preview }, null, 2));
    if (!applyRequested) {
      console.log("Previsualización únicamente; usa --apply para importar.");
      return;
    }

    if (preview.action === "conflict_requires_manual_review") {
      process.exitCode = 2;
      console.error("La base ya contiene un perfil diferente; no se modificó ningún dato.");
      return;
    }

    const result = await importer.apply(profile);
    if (!result.matches) {
      process.exitCode = 2;
      console.error("La base cambió durante la operación; no se sobrescribió el perfil.");
      return;
    }
    console.log(
      result.imported
        ? "Importación completada dentro de una transacción."
        : "El perfil ya estaba importado y coincide; no se realizaron cambios.",
    );
  } finally {
    await repository.close();
  }
};

main().catch((error) => {
  console.error("No se pudo importar el perfil JSON a SQL Server:", error.message);
  process.exitCode = 1;
});
