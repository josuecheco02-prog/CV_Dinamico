const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  createMemoryAdminSessionRepository,
  createSqlServerAdminSessionRepository,
} = require("../src/repositories/admin-session.repository");

test("memory session repository supports single-session refresh and revocation", async () => {
  const repository = createMemoryAdminSessionRepository();
  await repository.create("a".repeat(64), Date.now() + 60_000);
  assert.equal(await repository.validateAndRefresh("a".repeat(64), Date.now() + 120_000), true);
  await repository.create("b".repeat(64), Date.now() + 60_000);
  assert.equal(await repository.validateAndRefresh("a".repeat(64), Date.now() + 60_000), false);
  assert.equal(await repository.validateAndRefresh("b".repeat(64), Date.now() + 60_000), true);
  await repository.revoke("b".repeat(64));
  assert.equal(await repository.validateAndRefresh("b".repeat(64), Date.now() + 60_000), false);
});

test("SQL session repository shares and replaces the single active session", async () => {
  let activeSession = null;
  const database = { migrationVersion: 4 };
  class FakeRequest {
    constructor() {
      this.parameters = {};
    }
    input(name, _type, value) {
      this.parameters[name] = value;
      return this;
    }
    async query(query) {
      if (query.includes("FROM [cv].[SchemaMigrations]")) {
        return { recordset: [{ version: database.migrationVersion }] };
      }
      if (query.includes("SELECT [Id]") && query.includes("[cv].[AdminSession]")) {
        return { recordset: activeSession ? [{ Id: 1 }] : [] };
      }
      if (query.includes("UPDATE [cv].[AdminSession]") && query.includes("AND [TokenHash] = @tokenHash")) {
        if (activeSession?.tokenHash !== this.parameters.tokenHash || activeSession.expiresAt <= new Date()) {
          return { rowsAffected: [0] };
        }
        activeSession.expiresAt = this.parameters.expiresAt;
        return { rowsAffected: [1] };
      }
      if (query.includes("UPDATE [cv].[AdminSession]")) {
        activeSession = {
          tokenHash: this.parameters.tokenHash,
          expiresAt: this.parameters.expiresAt,
        };
        return { rowsAffected: [1] };
      }
      if (query.includes("INSERT INTO [cv].[AdminSession]")) {
        activeSession = {
          tokenHash: this.parameters.tokenHash,
          expiresAt: this.parameters.expiresAt,
        };
        return { rowsAffected: [1] };
      }
      if (query.includes("DELETE FROM [cv].[AdminSession]")) {
        if (activeSession?.tokenHash === this.parameters.tokenHash) activeSession = null;
        return { rowsAffected: [1] };
      }
      throw new Error(`Unexpected SQL in fake driver: ${query}`);
    }
  }
  class FakePool {
    async connect() {
      return this;
    }
    async close() {}
    request() {
      return new FakeRequest();
    }
  }
  class FakeTransaction {
    constructor() {}
    async begin() {}
    async commit() {}
    async rollback() {}
  }
  const driver = {
    ConnectionPool: FakePool,
    Request: FakeRequest,
    Transaction: FakeTransaction,
    ISOLATION_LEVEL: { SERIALIZABLE: 4 },
    Char: (length) => length,
    DateTime2: "datetime2",
  };
  const firstInstance = createSqlServerAdminSessionRepository({}, driver);
  const secondInstance = createSqlServerAdminSessionRepository({}, driver);

  await firstInstance.initialize();
  await secondInstance.initialize();
  const expiry = new Date(Date.now() + 60_000);
  await firstInstance.create("a".repeat(64), expiry);
  assert.equal(await secondInstance.validateAndRefresh("a".repeat(64), expiry), true);

  await firstInstance.close();
  const restartedInstance = createSqlServerAdminSessionRepository({}, driver);
  await restartedInstance.initialize();
  assert.equal(await restartedInstance.validateAndRefresh("a".repeat(64), expiry), true);

  await secondInstance.create("b".repeat(64), expiry);
  assert.equal(await restartedInstance.validateAndRefresh("a".repeat(64), expiry), false);
  assert.equal(await restartedInstance.validateAndRefresh("b".repeat(64), expiry), true);
  await restartedInstance.revoke("b".repeat(64));
  assert.equal(await secondInstance.validateAndRefresh("b".repeat(64), expiry), false);
  await restartedInstance.close();
  await secondInstance.close();
});
