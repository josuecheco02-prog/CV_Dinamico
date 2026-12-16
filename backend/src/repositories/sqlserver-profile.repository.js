const PROFILE_STATE_ID = 1;
const PROFILE_SCHEMA = "cv";
const COLLECTIONS = [
  {
    table: "Academic",
    key: "academic",
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Degree", "degree", (sql) => sql.NVarChar(500), (item) => item.degree],
      ["Institution", "institution", (sql) => sql.NVarChar(300), (item) => item.institution],
      ["PeriodStart", "period.start", (sql) => sql.NVarChar(50), (item) => item.period?.start],
      ["PeriodEnd", "period.end", (sql) => sql.NVarChar(50), (item) => item.period?.end],
      ["Description", "description", (sql) => sql.NVarChar(sql.MAX), (item) => item.description],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      degree: row.Degree,
      institution: row.Institution,
      period: { start: row.PeriodStart, end: row.PeriodEnd },
      description: row.Description,
      order: row.DisplayOrder,
      visible: row.IsVisible,
    }),
  },
  {
    table: "Skills",
    key: "skills",
    // Lectura desde la vista que agrega los enlaces normalizados con FOR JSON.
    query: `SELECT [Id], [Name], [Category], [Level], [Icon], [DisplayOrder], [IsVisible], [Evidence]
            FROM [${PROFILE_SCHEMA}].[vw_Skills] ORDER BY [DisplayOrder], [Id]`,
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Name", "name", (sql) => sql.NVarChar(200), (item) => item.name],
      ["Category", "category", (sql) => sql.NVarChar(100), (item) => item.category],
      ["Level", "level", (sql) => sql.NVarChar(100), (item) => item.level],
      ["Icon", "icon", (sql) => sql.NVarChar(200), (item) => item.icon],
      ["Evidence", "evidence", (sql) => sql.NVarChar(sql.MAX), (item) => item.evidence ?? null],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      name: row.Name,
      category: row.Category,
      level: row.Level,
      icon: row.Icon,
      order: row.DisplayOrder,
      visible: row.IsVisible,
      ...(row.Evidence != null ? { evidence: row.Evidence } : {}),
    }),
  },
  {
    table: "Experience",
    key: "experience",
    // La vista aporta SkillIdsJson desde cv.SkillExperienceLinks (FOR JSON PATH).
    query: `SELECT [Id], [Company], [Role], [PeriodStart], [PeriodEnd], [IsCurrent],
                    [Description], [TechnologiesJson], [AchievementsJson], [SkillIdsJson],
                    [DisplayOrder], [IsVisible]
            FROM [${PROFILE_SCHEMA}].[vw_Experience] ORDER BY [DisplayOrder], [Id]`,
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Company", "company", (sql) => sql.NVarChar(300), (item) => item.company],
      ["Role", "role", (sql) => sql.NVarChar(300), (item) => item.role],
      ["PeriodStart", "periodStart", (sql) => sql.NVarChar(50), (item) => item.period?.start],
      ["PeriodEnd", "periodEnd", (sql) => sql.NVarChar(50), (item) => item.period?.end],
      ["IsCurrent", "current", (sql) => sql.Bit, (item) => item.current],
      ["Description", "description", (sql) => sql.NVarChar(sql.MAX), (item) => item.description],
      ["TechnologiesJson", "technologies", (sql) => sql.NVarChar(sql.MAX), (item) => JSON.stringify(item.technologies)],
      ["AchievementsJson", "achievements", (sql) => sql.NVarChar(sql.MAX), (item) => JSON.stringify(item.achievements)],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      company: row.Company,
      role: row.Role,
      period: { start: row.PeriodStart, end: row.PeriodEnd },
      current: row.IsCurrent,
      description: row.Description,
      technologies: JSON.parse(row.TechnologiesJson),
      achievements: JSON.parse(row.AchievementsJson),
      order: row.DisplayOrder,
      visible: row.IsVisible,
      ...(row.SkillIdsJson ? { skillIds: parseSkillIds(row.SkillIdsJson) } : {}),
    }),
  },
  {
    table: "Projects",
    key: "projects",
    // La vista aporta SkillIdsJson desde cv.SkillProjectLinks (FOR JSON PATH).
    query: `SELECT [Id], [Name], [Description], [TechnologiesJson], [Category], [Status],
                    [IsFeatured], [LinksJson], [SkillIdsJson], [DisplayOrder], [IsVisible]
            FROM [${PROFILE_SCHEMA}].[vw_Projects] ORDER BY [DisplayOrder], [Id]`,
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Name", "name", (sql) => sql.NVarChar(300), (item) => item.name],
      ["Description", "description", (sql) => sql.NVarChar(sql.MAX), (item) => item.description],
      ["TechnologiesJson", "technologies", (sql) => sql.NVarChar(sql.MAX), (item) => JSON.stringify(item.technologies)],
      ["Category", "category", (sql) => sql.NVarChar(100), (item) => item.category],
      ["Status", "status", (sql) => sql.NVarChar(100), (item) => item.status],
      ["IsFeatured", "featured", (sql) => sql.Bit, (item) => item.featured],
      ["LinksJson", "links", (sql) => sql.NVarChar(sql.MAX), (item) => JSON.stringify(item.links)],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      name: row.Name,
      description: row.Description,
      technologies: JSON.parse(row.TechnologiesJson),
      category: row.Category,
      status: row.Status,
      featured: row.IsFeatured,
      links: JSON.parse(row.LinksJson),
      order: row.DisplayOrder,
      visible: row.IsVisible,
      ...(row.SkillIdsJson ? { skillIds: parseSkillIds(row.SkillIdsJson) } : {}),
    }),
  },
  {
    table: "Certifications",
    key: "certifications",
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Name", "name", (sql) => sql.NVarChar(300), (item) => item.name],
      ["Issuer", "issuer", (sql) => sql.NVarChar(300), (item) => item.issuer],
      ["Date", "date", (sql) => sql.NVarChar(100), (item) => item.date],
      ["CredentialUrl", "credentialUrl", (sql) => sql.NVarChar(1000), (item) => item.credentialUrl],
      ["Badge", "badge", (sql) => sql.NVarChar(200), (item) => item.badge],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      name: row.Name,
      issuer: row.Issuer,
      date: row.Date,
      credentialUrl: row.CredentialUrl,
      badge: row.Badge,
      order: row.DisplayOrder,
      visible: row.IsVisible,
    }),
  },
  {
    table: "Achievements",
    key: "achievements",
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Title", "title", (sql) => sql.NVarChar(500), (item) => item.title],
      ["Description", "description", (sql) => sql.NVarChar(sql.MAX), (item) => item.description],
      ["Date", "date", (sql) => sql.NVarChar(100), (item) => item.date],
      ["Type", "type", (sql) => sql.NVarChar(100), (item) => item.type],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      title: row.Title,
      description: row.Description,
      date: row.Date,
      type: row.Type,
      order: row.DisplayOrder,
      visible: row.IsVisible,
    }),
  },
  {
    table: "Sections",
    key: "sections",
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Label", "label", (sql) => sql.NVarChar(200), (item) => item.label],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
    ],
    fromRow: (row) => ({
      id: row.Id,
      label: row.Label,
      visible: row.IsVisible,
      order: row.DisplayOrder,
    }),
  },
  {
    table: "PdfCertifications",
    key: "pdfCertifications",
    columns: [
      ["Id", "id", (sql) => sql.NVarChar(100), (item) => item.id],
      ["Name", "name", (sql) => sql.NVarChar(120), (item) => item.name],
      ["Issuer", "issuer", (sql) => sql.NVarChar(120), (item) => item.issuer],
      ["Date", "date", (sql) => sql.NVarChar(40), (item) => item.date],
      ["DisplayOrder", "order", (sql) => sql.Int, (item) => item.order],
      ["IsVisible", "visible", (sql) => sql.Bit, (item) => item.visible],
    ],
    fromRow: (row) => ({
      id: row.Id,
      name: row.Name,
      issuer: row.Issuer,
      date: row.Date,
      order: row.DisplayOrder,
      visible: row.IsVisible,
    }),
  },
];

const TRANSLATION_ENTITIES = [
  { entity: "personal", table: "PersonalProfileTranslations", idColumn: "ProfileId", singleton: true },
  { entity: "bio", table: "BioProfileTranslations", idColumn: "ProfileId", singleton: true },
  { entity: "academic", table: "AcademicTranslations", idColumn: "AcademicId", key: "academic" },
  { entity: "skills", table: "SkillsTranslations", idColumn: "SkillId", key: "skills" },
  { entity: "experience", table: "ExperienceTranslations", idColumn: "ExperienceId", key: "experience" },
  { entity: "projects", table: "ProjectsTranslations", idColumn: "ProjectId", key: "projects" },
  { entity: "certifications", table: "CertificationsTranslations", idColumn: "CertificationId", key: "certifications" },
  { entity: "achievements", table: "AchievementsTranslations", idColumn: "AchievementId", key: "achievements" },
  { entity: "sections", table: "SectionsTranslations", idColumn: "SectionId", key: "sections" },
  { entity: "pdfCertifications", table: "PdfCertificationsTranslations", idColumn: "PdfCertificationId", key: "pdfCertifications" },
];

const PROFILE_QUERIES = [
  `SELECT [Visits] AS visits, [IsInitialized] AS isInitialized,
          [EditVersion] AS editVersion
   FROM [${PROFILE_SCHEMA}].[ProfileState]`,
  `SELECT [Name] AS name, [Role] AS role, [Tagline] AS tagline,
          [Location] AS location, [Email] AS email, [Phone] AS phone,
          [Avatar] AS avatar, [SocialsJson] AS socialsJson
   FROM [${PROFILE_SCHEMA}].[PersonalProfile]`,
  `SELECT [Summary] AS summary, [HighlightsJson] AS highlightsJson
   FROM [${PROFILE_SCHEMA}].[BioProfile]`,
  ...COLLECTIONS.map(
    ({ table, query }) =>
      query ??
      `SELECT * FROM [${PROFILE_SCHEMA}].[${table}] ORDER BY [DisplayOrder], [Id]`,
  ),
  `SELECT [UserId] AS userId FROM [${PROFILE_SCHEMA}].[UserVisitors] ORDER BY [DisplayOrder]`,
  TRANSLATION_ENTITIES.map(
    ({ entity, table, idColumn }) =>
      `SELECT N'${entity}' AS entity, CONVERT(nvarchar(100), [${idColumn}]) AS entityId,
              [LanguageCode] AS languageCode, [ContentJson] AS contentJson
       FROM [${PROFILE_SCHEMA}].[${table}]`,
  ).join("\nUNION ALL\n"),
];

const decodeJson = (value) => JSON.parse(value);

// FOR JSON PATH devuelve arreglos de objetos (p. ej. [{"SkillId":"sk-1"}]);
// los tests unitarios simulan filas con arreglos planos de cadenas, así que
// el parser tolera ambas formas antes de filtrar valores vacíos.
const parseSkillIds = (value) =>
  JSON.parse(value)
    .map((entry) => (typeof entry === "string" ? entry : entry?.SkillId ?? entry?.refId))
    .filter(Boolean);

const normalizeForComparison = (value) => {
  if (Array.isArray(value)) return value.map(normalizeForComparison);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalizeForComparison(value[key])]),
    );
  }
  return value;
};

const profilesMatch = (left, right) =>
  JSON.stringify(normalizeForComparison(left)) ===
  JSON.stringify(normalizeForComparison(right));

const attachTranslations = (profile, rows) => {
  for (const row of rows) {
    const entity = TRANSLATION_ENTITIES.find((item) => item.entity === row.entity);
    if (!entity) continue;
    const target = entity.singleton
      ? profile[entity.entity]
      : profile[entity.key]?.find((item) => String(item.id) === String(row.entityId));
    if (!target) continue;
    target.translations ??= {};
    target.translations[row.languageCode] = decodeJson(row.contentJson);
  }
};

const readProfile = async (executor, transactionLock = false) => {
  const queries = transactionLock
    ? PROFILE_QUERIES.map((query, index) =>
        index === 0
          ? query.replace(
              `FROM [${PROFILE_SCHEMA}].[ProfileState]`,
              `FROM [${PROFILE_SCHEMA}].[ProfileState] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = ${PROFILE_STATE_ID}`,
            )
          : query,
      )
    : PROFILE_QUERIES;
  const result = await executor.request().query(queries.join(";\n"));
  const [state, personal, bio, ...remaining] = result.recordsets;
  if (!state?.[0]) {
    throw new Error("No existe el estado inicial del perfil en SQL Server.");
  }
  if (!state[0].isInitialized) {
    throw new Error("El perfil SQL aún no fue importado. Ejecuta el importador JSON antes de activar SQL.");
  }
  if (!personal?.[0] || !bio?.[0]) {
    throw new Error("El perfil SQL está incompleto; revisa la migración y el estado de importación.");
  }

  const collections = remaining.slice(0, COLLECTIONS.length);
  const visitors = remaining[COLLECTIONS.length] ?? [];
  const translationRows = remaining[COLLECTIONS.length + 1] ?? [];
  const { socialsJson, ...personalFields } = personal[0];
  const { highlightsJson, ...bioFields } = bio[0];
  const profile = {
    personal: { ...personalFields, socials: decodeJson(socialsJson) },
    bio: { ...bioFields, highlights: decodeJson(highlightsJson) },
    ...Object.fromEntries(
      COLLECTIONS.map(({ key, fromRow }, index) => [
        key,
        collections[index].map(fromRow),
      ]),
    ),
    visits: state[0].visits,
    editVersion: Number(state[0].editVersion ?? 0),
    userIds: visitors.map(({ userId }) => userId),
  };
  attachTranslations(profile, translationRows);
  return profile;
};

const writeRows = async (transaction, sql, table, columns, records = []) => {
  for (const record of records) {
    const request = new sql.Request(transaction);
    const parameters = columns.map(([, , getType, getValue], index) => {
      request.input(`value${index}`, getType(sql), getValue(record) ?? null);
      return `@value${index}`;
    });
    const names = columns.map(([column]) => `[${column}]`).join(", ");
    await request.query(
      `INSERT INTO [${PROFILE_SCHEMA}].[${table}] (${names}) VALUES (${parameters.join(", ")})`,
    );
  }
};

const writeItemTranslations = async (transaction, sql, entity, item) => {
  for (const [languageCode, content] of Object.entries(item.translations ?? {})) {
    if (!content || typeof content !== "object" || Array.isArray(content)) continue;
    const request = new sql.Request(transaction)
      .input("entityId", entity.singleton ? sql.TinyInt : sql.NVarChar(100), item.id)
      .input("languageCode", sql.NVarChar(10), languageCode)
      .input("contentJson", sql.NVarChar(sql.MAX), JSON.stringify(content));
    await request.query(
      `INSERT INTO [${PROFILE_SCHEMA}].[${entity.table}]
       ([${entity.idColumn}], [LanguageCode], [ContentJson])
       VALUES (@entityId, @languageCode, @contentJson)`,
    );
  }
};

const writeTranslations = async (transaction, sql, profile) => {
  for (const entity of TRANSLATION_ENTITIES) {
    const items = entity.singleton
      ? [{ id: PROFILE_STATE_ID, ...(profile[entity.entity] ?? {}) }]
      : profile[entity.key] ?? [];
    for (const item of items) {
      await writeItemTranslations(transaction, sql, entity, item);
    }
  }
};

const writeSkillLinks = async (transaction, sql, profile) => {
  const insertLink = async (table, idColumn, ownerId, skillId) => {
    const request = new sql.Request(transaction)
      .input("ownerId", sql.NVarChar(100), ownerId)
      .input("skillId", sql.NVarChar(100), skillId);
    await request.query(
      `INSERT INTO [${PROFILE_SCHEMA}].[${table}] ([SkillId], [${idColumn}])
       VALUES (@skillId, @ownerId)`,
    );
  };
  for (const experience of profile.experience ?? []) {
    for (const skillId of experience.skillIds ?? []) {
      await insertLink("SkillExperienceLinks", "ExperienceId", experience.id, skillId);
    }
  }
  for (const project of profile.projects ?? []) {
    for (const skillId of project.skillIds ?? []) {
      await insertLink("SkillProjectLinks", "ProjectId", project.id, skillId);
    }
  }
};

const replaceProfile = async (transaction, sql, profile) => {
  await new sql.Request(transaction).query(`
    ${TRANSLATION_ENTITIES.map(({ table }) => `DELETE FROM [${PROFILE_SCHEMA}].[${table}];`).join("\n")}
    DELETE FROM [${PROFILE_SCHEMA}].[PersonalProfile];
    DELETE FROM [${PROFILE_SCHEMA}].[BioProfile];
    DELETE FROM [${PROFILE_SCHEMA}].[UserVisitors];
    ${COLLECTIONS.map(({ table }) => `DELETE FROM [${PROFILE_SCHEMA}].[${table}];`).join("\n")}
  `);

  await writeRows(
    transaction,
    sql,
    "PersonalProfile",
    [
      ["Id", "id", (driver) => driver.TinyInt, () => PROFILE_STATE_ID],
      ["Name", "name", (driver) => driver.NVarChar(200), (item) => item.name],
      ["Role", "role", (driver) => driver.NVarChar(300), (item) => item.role],
      ["Tagline", "tagline", (driver) => driver.NVarChar(driver.MAX), (item) => item.tagline],
      ["Location", "location", (driver) => driver.NVarChar(300), (item) => item.location],
      ["Email", "email", (driver) => driver.NVarChar(320), (item) => item.email],
      ["Phone", "phone", (driver) => driver.NVarChar(50), (item) => item.phone],
      ["Avatar", "avatar", (driver) => driver.NVarChar(1000), (item) => item.avatar],
      ["SocialsJson", "socials", (driver) => driver.NVarChar(driver.MAX), (item) => JSON.stringify(item.socials)],
    ],
    [profile.personal],
  );
  await writeRows(
    transaction,
    sql,
    "BioProfile",
    [
      ["Id", "id", (driver) => driver.TinyInt, () => PROFILE_STATE_ID],
      ["Summary", "summary", (driver) => driver.NVarChar(driver.MAX), (item) => item.summary],
      ["HighlightsJson", "highlights", (driver) => driver.NVarChar(driver.MAX), (item) => JSON.stringify(item.highlights)],
    ],
    [profile.bio],
  );

  for (const { table, key, columns } of COLLECTIONS) {
    await writeRows(transaction, sql, table, columns, profile[key] ?? []);
  }
  // Los DELETE de Skills/Experience/Projects ya limpiaron las tablas de unión
  // por cascada; los enlaces se insertan cuando los padres ya existen.
  await writeSkillLinks(transaction, sql, profile);
  await writeTranslations(transaction, sql, profile);
  // NVarChar(450) es el máximo para columnas con índice único en SQL Server.
  // El controller ya trunca a este límite antes de llamar al repositorio.
  const SQL_USER_ID_MAX = 450;
  await writeRows(
    transaction,
    sql,
    "UserVisitors",
    [
      ["UserId", "userId", (driver) => driver.NVarChar(SQL_USER_ID_MAX), (item) => item.userId],
      ["DisplayOrder", "order", (driver) => driver.Int, (item) => item.order],
    ],
    (profile.userIds ?? [])
      .map((userId, order) => ({ userId: userId.slice(0, SQL_USER_ID_MAX), order })),
  );

  const stateRequest = new sql.Request(transaction)
    .input("visits", sql.Int, profile.visits ?? 0)
    .input("initialized", sql.Bit, true);
  await stateRequest.query(`
    UPDATE [${PROFILE_SCHEMA}].[ProfileState]
    SET [Visits] = @visits, [IsInitialized] = @initialized,
        [EditVersion] = [EditVersion] + 1
    WHERE [Id] = ${PROFILE_STATE_ID};
    IF @@ROWCOUNT = 0
      THROW 50001, 'Falta la fila de estado del perfil; ejecuta la migración SQL.', 1;
  `);
};

const createSqlServerProfileRepository = (config, driver = require("mssql")) => {
  let poolPromise;
  const getPool = () => {
    if (!poolPromise) {
      try {
        const resolvedConfig = typeof config === "function" ? config() : config;
        poolPromise = new driver.ConnectionPool(resolvedConfig).connect().catch((error) => {
          poolPromise = null;
          throw error;
        });
      } catch (error) {
        return Promise.reject(error);
      }
    }
    return poolPromise;
  };

  const withTransaction = async (operation) => {
    const pool = await getPool();
    const transaction = new driver.Transaction(pool);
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

  const CACHE_TTL_MS = 60_000;
  let cachedProfile = null;
  let cacheExpiresAt = 0;
  const invalidateCache = () => {
    cachedProfile = null;
    cacheExpiresAt = 0;
  };
  const readCached = async () => {
    const now = Date.now();
    if (!cachedProfile || now >= cacheExpiresAt) {
      cachedProfile = await readProfile(await getPool());
      cacheExpiresAt = now + CACHE_TTL_MS;
    }
    return cachedProfile;
  };

  return {
    initialize: async () => {
      const pool = await getPool();
      const result = await pool.request().query(`
        SELECT [Version] AS version
        FROM [${PROFILE_SCHEMA}].[SchemaMigrations]
        WHERE [Version] IN (1, 2, 3, 5)
        ORDER BY [Version];
        SELECT [IsInitialized] AS isInitialized
        FROM [${PROFILE_SCHEMA}].[ProfileState]
        WHERE [Id] = ${PROFILE_STATE_ID};
      `);
      const versions = new Set((result.recordsets[0] ?? []).map(({ version }) => Number(version)));
      if (!versions.has(1)) {
        throw new Error("No se encontró la migración inicial del esquema SQL cv.");
      }
      if (!versions.has(2)) {
        throw new Error("No se encontró la migración de traducciones SQL cv. Ejecuta 002-create-profile-translations.sql.");
      }
      if (!versions.has(3)) {
        throw new Error("No se encontró la migración de concurrencia SQL cv. Ejecuta 003-profile-edit-version.sql.");
      }
      if (!versions.has(5)) {
        throw new Error(
          "No se encontró la migración de enlaces de skills SQL cv. Ejecuta 005-skill-links-evidence.sql.",
        );
      }
      if (!result.recordsets[1]?.[0]?.isInitialized) {
        throw new Error("El perfil SQL aún no fue importado; conserva PROFILE_STORAGE=json.");
      }
    },
    close: async () => {
      if (poolPromise) await (await poolPromise).close();
      poolPromise = null;
    },
    read: async () => readProfile(await getPool()),
    // readCached: lectura con TTL de 60 s para consultas de alta frecuencia
    // (como el endpoint de IA) que no necesitan datos en tiempo real.
    readCached,
    invalidateCache,
    getImportStatus: async (sourceProfile) => {
      const pool = await getPool();
      const result = await pool.request().query(`
        SELECT [IsInitialized] AS isInitialized
        FROM [${PROFILE_SCHEMA}].[ProfileState]
        WHERE [Id] = ${PROFILE_STATE_ID};
        ${COLLECTIONS.map(
          ({ table }) =>
            `SELECT COUNT_BIG(*) AS totalRows FROM [${PROFILE_SCHEMA}].[${table}];`,
        ).join("\n")}
        SELECT COUNT_BIG(*) AS totalRows FROM [${PROFILE_SCHEMA}].[PersonalProfile];
        SELECT COUNT_BIG(*) AS totalRows FROM [${PROFILE_SCHEMA}].[BioProfile];
        SELECT COUNT_BIG(*) AS totalRows FROM [${PROFILE_SCHEMA}].[UserVisitors];
      `);
      const initialized = Boolean(result.recordsets[0]?.[0]?.isInitialized);
      const rowCounts = Object.fromEntries(
        COLLECTIONS.map(({ key }, index) => [
          key,
          Number(result.recordsets[index + 1]?.[0]?.totalRows ?? 0),
        ]),
      );
      rowCounts.personal = Number(
        result.recordsets[COLLECTIONS.length + 1]?.[0]?.totalRows ?? 0,
      );
      rowCounts.bio = Number(
        result.recordsets[COLLECTIONS.length + 2]?.[0]?.totalRows ?? 0,
      );
      rowCounts.userIds = Number(
        result.recordsets[COLLECTIONS.length + 3]?.[0]?.totalRows ?? 0,
      );
      const currentProfile = initialized ? await readProfile(pool) : null;
      return {
        initialized,
        matches: currentProfile ? profilesMatch(sourceProfile, currentProfile) : false,
        rowCounts,
      };
    },
    importIfUninitialized: async (profile) =>
      withTransaction(async (transaction) => {
        const state = await transaction.request().query(
          `SELECT [IsInitialized] AS isInitialized
           FROM [${PROFILE_SCHEMA}].[ProfileState] WITH (UPDLOCK, HOLDLOCK)
           WHERE [Id] = ${PROFILE_STATE_ID}`,
        );
        if (!state.recordset[0]) {
          throw new Error("No existe el estado inicial del perfil en SQL Server.");
        }
        if (state.recordset[0].isInitialized) {
          const currentProfile = await readProfile(transaction, true);
          if (!profilesMatch(profile, currentProfile)) {
            return { imported: false, alreadyImported: false, matches: false };
          }
          return { imported: false, alreadyImported: true, matches: true };
        }
        await replaceProfile(transaction, driver, profile);
        return { imported: true, alreadyImported: false, matches: true };
      }).then((result) => {
        invalidateCache();
        return result;
      }),
    write: async (profile) =>
      withTransaction(async (transaction) => {
        const state = await transaction
          .request()
          .query(
            `SELECT [Id] FROM [${PROFILE_SCHEMA}].[ProfileState] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = ${PROFILE_STATE_ID}`,
          );
        if (!state.recordset[0]) {
          throw new Error("No existe el estado inicial del perfil en SQL Server.");
        }
        await replaceProfile(transaction, driver, profile);
        return profile;
      }).then((result) => {
        invalidateCache();
        return result;
      }),
    update: async (mutate, expectedEditVersion) =>
      withTransaction(async (transaction) => {
        const profile = await readProfile(transaction, true);
        if (
          expectedEditVersion !== undefined &&
          Number.isInteger(expectedEditVersion) &&
          expectedEditVersion !== profile.editVersion
        ) {
          const error = new Error("El perfil fue modificado por otra sesión.");
          error.code = "PROFILE_CONFLICT";
          throw error;
        }
        const updatedProfile = mutate(profile);
        updatedProfile.editVersion = Number(profile.editVersion ?? 0) + 1;
        await replaceProfile(transaction, driver, updatedProfile);
        return updatedProfile;
      }).then((result) => {
        invalidateCache();
        return result;
      }),
    // Operación optimizada para registrar visitas: evita el DELETE + INSERT
    // completo de replaceProfile actualizando solo las dos tablas afectadas.
    registerVisit: async (userId) =>
      withTransaction(async (transaction) => {
        const request = new driver.Request(transaction);
        request.input("userId", driver.NVarChar(450), userId);
        request.input("profileStateId", driver.TinyInt, PROFILE_STATE_ID);
        await request.query(`
          IF NOT EXISTS (
            SELECT 1 FROM [${PROFILE_SCHEMA}].[UserVisitors]
            WHERE [UserId] = @userId
          )
          BEGIN
            INSERT INTO [${PROFILE_SCHEMA}].[UserVisitors] ([UserId], [DisplayOrder])
            SELECT @userId, COALESCE(MAX([DisplayOrder]) + 1, 0)
            FROM [${PROFILE_SCHEMA}].[UserVisitors];
            UPDATE [${PROFILE_SCHEMA}].[ProfileState]
            SET [Visits] = [Visits] + 1
            WHERE [Id] = @profileStateId;
          END
        `);
      }).then((result) => {
        invalidateCache();
        return result;
      }),
  };
};

module.exports = {
  createSqlServerProfileRepository,
  PROFILE_SCHEMA,
};
