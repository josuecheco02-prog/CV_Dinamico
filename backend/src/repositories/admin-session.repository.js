const PROFILE_STORAGE = (process.env.PROFILE_STORAGE || "json").toLowerCase();

const createMemoryAdminSessionRepository = () => {
  let activeSession = null;

  return {
    initialize: async () => {},
    close: async () => {},
    create: async (tokenHash, expiresAt) => {
      activeSession = { tokenHash, expiresAt };
    },
    validateAndRefresh: async (tokenHash, expiresAt) => {
      if (!activeSession || activeSession.tokenHash !== tokenHash) return false;
      if (Date.now() >= activeSession.expiresAt) {
        activeSession = null;
        return false;
      }
      activeSession.expiresAt = expiresAt;
      return true;
    },
    revoke: async (tokenHash) => {
      if (activeSession?.tokenHash === tokenHash) activeSession = null;
    },
  };
};

const createSqlServerAdminSessionRepository = (config, driver = require("mssql")) => {
  let poolPromise;
  const getPool = () => {
    if (!poolPromise) {
      const resolvedConfig = typeof config === "function" ? config() : config;
      poolPromise = new driver.ConnectionPool(resolvedConfig).connect().catch((error) => {
        poolPromise = null;
        throw error;
      });
    }
    return poolPromise;
  };

  const withTransaction = async (operation) => {
    const transaction = new driver.Transaction(await getPool());
    await transaction.begin(driver.ISOLATION_LEVEL.SERIALIZABLE);
    try {
      const result = await operation(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  };

  return {
    initialize: async () => {
      const result = await (await getPool()).request().query(`
        SELECT [Version] AS version
        FROM [cv].[SchemaMigrations]
        WHERE [Version] = 4;
      `);
      if (!result.recordset?.some(({ version }) => Number(version) === 4)) {
        throw new Error("No se encontró la migración de sesión administrativa SQL cv. Ejecuta 004-admin-session.sql.");
      }
    },
    close: async () => {
      if (poolPromise) await (await poolPromise).close();
      poolPromise = null;
    },
    create: async (tokenHash, expiresAt) =>
      withTransaction(async (transaction) => {
        const request = new driver.Request(transaction)
          .input("tokenHash", driver.Char(64), tokenHash)
          .input("expiresAt", driver.DateTime2, new Date(expiresAt));
        const state = await request.query(`
          SELECT [Id]
          FROM [cv].[AdminSession] WITH (UPDLOCK, HOLDLOCK)
          WHERE [Id] = 1;
        `);
        if (state.recordset[0]) {
          await request.query(`
            UPDATE [cv].[AdminSession]
            SET [TokenHash] = @tokenHash, [ExpiresAt] = @expiresAt
            WHERE [Id] = 1;
          `);
        } else {
          await request.query(`
            INSERT INTO [cv].[AdminSession] ([Id], [TokenHash], [ExpiresAt])
            VALUES (1, @tokenHash, @expiresAt);
          `);
        }
      }),
    validateAndRefresh: async (tokenHash, expiresAt) => {
      const request = (await getPool()).request()
        .input("tokenHash", driver.Char(64), tokenHash)
        .input("expiresAt", driver.DateTime2, new Date(expiresAt));
      const result = await request.query(`
        UPDATE [cv].[AdminSession]
        SET [ExpiresAt] = @expiresAt
        WHERE [Id] = 1
          AND [TokenHash] = @tokenHash
          AND [ExpiresAt] > SYSUTCDATETIME();
      `);
      return (result.rowsAffected ?? []).some((affected) => affected > 0);
    },
    revoke: async (tokenHash) => {
      const request = (await getPool()).request()
        .input("tokenHash", driver.Char(64), tokenHash);
      await request.query(`
        DELETE FROM [cv].[AdminSession]
        WHERE [Id] = 1 AND [TokenHash] = @tokenHash;
      `);
    },
  };
};

const adminSessionRepository = (() => {
  if (PROFILE_STORAGE === "json") return createMemoryAdminSessionRepository();
  const { getSqlServerConfig } = require("./profile.repository");
  return createSqlServerAdminSessionRepository(() => getSqlServerConfig());
})();

module.exports = {
  adminSessionRepository,
  createMemoryAdminSessionRepository,
  createSqlServerAdminSessionRepository,
};
