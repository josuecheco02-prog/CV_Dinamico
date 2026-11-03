const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getSqlServerConfig } = require("../src/repositories/profile.repository");

test("builds SQL Server connection settings without exposing credentials", () => {
  const config = getSqlServerConfig({
    SQL_SERVER: "host.docker.internal",
    SQL_PORT: "1433",
    SQL_DATABASE: "LaboratorioDocker",
    SQL_USER: "cv_app",
    SQL_PASSWORD: "test-password",
    SQL_TRUST_SERVER_CERTIFICATE: "true",
  });

  assert.equal(config.server, "host.docker.internal");
  assert.equal(config.port, 1433);
  assert.equal(config.database, "LaboratorioDocker");
  assert.equal(config.user, "cv_app");
  assert.equal(config.password, "test-password");
  assert.equal(config.options.encrypt, true);
  assert.equal(config.options.trustServerCertificate, true);
});

test("rejects incomplete or invalid SQL Server settings", () => {
  assert.throws(
    () => getSqlServerConfig({ SQL_SERVER: "host.docker.internal" }),
    /SQL_DATABASE, SQL_USER, SQL_PASSWORD/,
  );
  assert.throws(
    () =>
      getSqlServerConfig({
        SQL_SERVER: "host.docker.internal",
        SQL_PORT: "0",
        SQL_DATABASE: "LaboratorioDocker",
        SQL_USER: "cv_app",
        SQL_PASSWORD: "test-password",
      }),
    /SQL_PORT/,
  );
});
