const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const PROFILE_PATH = path.join(__dirname, "../data/profile.json");
const PROFILE_STORAGE = (process.env.PROFILE_STORAGE || "json").toLowerCase();

const createJsonProfileRepository = (profilePath = PROFILE_PATH) => {
  // Caché en memoria: evita leer el archivo en cada request.
  // Se invalida en cada write para mantener consistencia.
  let cache = null;
  let editVersion = 0;

  const read = () => {
    if (!cache) {
      cache = JSON.parse(fs.readFileSync(profilePath, "utf8"));
      editVersion = Number.isInteger(cache.editVersion) ? cache.editVersion : 0;
    }
    return cache;
  };

  const write = (profile) => {
    const temporaryPath = `${profilePath}.${randomUUID()}.tmp`;
    editVersion += 1;
    const versionedProfile = { ...profile, editVersion };

    try {
      fs.writeFileSync(temporaryPath, JSON.stringify(versionedProfile, null, 2), "utf8");
      fs.renameSync(temporaryPath, profilePath);
      cache = versionedProfile;
    } catch (error) {
      editVersion -= 1;
      try {
        fs.rmSync(temporaryPath, { force: true });
      } catch (cleanupError) {
        console.error("No se pudo limpiar el archivo temporal del perfil:", cleanupError);
      }
      throw error;
    }
    return versionedProfile;
  };

  const update = (mutate, expectedEditVersion) => {
    const profile = read();
    if (
      expectedEditVersion !== undefined &&
      Number.isInteger(expectedEditVersion) &&
      expectedEditVersion !== editVersion
    ) {
      const error = new Error("El perfil fue modificado por otra sesión.");
      error.code = "PROFILE_CONFLICT";
      throw error;
    }
    const updatedProfile = mutate(profile);
    return write(updatedProfile);
  };

  return { read, write, update };
};

const getSqlServerConfig = (environment = process.env) => {
  const required = ["SQL_SERVER", "SQL_DATABASE", "SQL_USER", "SQL_PASSWORD"];
  const missing = required.filter((key) => !environment[key]);
  if (missing.length) {
    throw new Error(`Falta configurar la conexión SQL Server: ${missing.join(", ")}.`);
  }

  const port = Number(environment.SQL_PORT || 1433);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SQL_PORT debe ser un puerto TCP válido.");
  }

  return {
    server: environment.SQL_SERVER,
    port,
    database: environment.SQL_DATABASE,
    user: environment.SQL_USER,
    password: environment.SQL_PASSWORD,
    connectionTimeout: 5000,
    requestTimeout: 10000,
    pool: { max: 5, min: 0, idleTimeoutMillis: 30000 },
    options: {
      encrypt: true,
      trustServerCertificate:
        environment.SQL_TRUST_SERVER_CERTIFICATE === "true",
      enableArithAbort: true,
    },
  };
};

if (!["json", "sqlserver"].includes(PROFILE_STORAGE)) {
  throw new Error('PROFILE_STORAGE solo admite los valores "json" o "sqlserver".');
}

const profileRepository =
  PROFILE_STORAGE === "json"
    ? createJsonProfileRepository()
    : require("./sqlserver-profile.repository").createSqlServerProfileRepository(
        () => getSqlServerConfig(),
      );

const initializeProfileRepository = async () => {
  if (profileRepository.initialize) await profileRepository.initialize();
};

const closeProfileRepository = async () => {
  if (profileRepository.close) await profileRepository.close();
};

module.exports = {
  createJsonProfileRepository,
  getSqlServerConfig,
  profileRepository,
  PROFILE_STORAGE,
  initializeProfileRepository,
  closeProfileRepository,
};
