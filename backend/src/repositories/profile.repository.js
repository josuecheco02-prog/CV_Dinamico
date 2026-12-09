const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const PROFILE_PATH = path.join(__dirname, "../data/profile.json");
const PROFILE_STORAGE = (process.env.PROFILE_STORAGE || "json").toLowerCase();

const createJsonProfileRepository = (profilePath = PROFILE_PATH) => {
  // Caché en memoria: evita leer el archivo en cada request.
  // Se invalida en cada write para mantener consistencia.
  let cache = null;

  const read = () => {
    if (!cache) cache = JSON.parse(fs.readFileSync(profilePath, "utf8"));
    return cache;
  };

  const write = (profile) => {
    const temporaryPath = `${profilePath}.${randomUUID()}.tmp`;

    try {
      fs.writeFileSync(temporaryPath, JSON.stringify(profile, null, 2), "utf8");
      fs.renameSync(temporaryPath, profilePath);
      cache = profile; // actualiza la caché tras escritura exitosa
    } catch (error) {
      try {
        fs.rmSync(temporaryPath, { force: true });
      } catch (cleanupError) {
        console.error("No se pudo limpiar el archivo temporal del perfil:", cleanupError);
      }
      throw error;
    }
  };

  const update = (mutate) => {
    const profile = read();
    const updatedProfile = mutate(profile);
    write(updatedProfile);
    return updatedProfile;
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
