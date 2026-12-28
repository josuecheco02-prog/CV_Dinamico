IF NOT EXISTS (SELECT 1 FROM [cv].[SchemaMigrations] WHERE [Version] = 5)
BEGIN
    IF COL_LENGTH(N'[cv].[Skills]', N'Evidence') IS NULL
        ALTER TABLE [cv].[Skills] ADD [Evidence] nvarchar(max) NULL;

    IF OBJECT_ID(N'[cv].[SkillExperienceLinks]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[SkillExperienceLinks] (
            [SkillId]      nvarchar(100) NOT NULL,
            [ExperienceId] nvarchar(100) NOT NULL,
            CONSTRAINT [PK_cv_SkillExperienceLinks] PRIMARY KEY ([SkillId], [ExperienceId]),
            CONSTRAINT [FK_cv_SkillExperienceLinks_Skill]
                FOREIGN KEY ([SkillId]) REFERENCES [cv].[Skills] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_SkillExperienceLinks_Experience]
                FOREIGN KEY ([ExperienceId]) REFERENCES [cv].[Experience] ([Id]) ON DELETE CASCADE
        );
    END;

    IF OBJECT_ID(N'[cv].[SkillProjectLinks]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[SkillProjectLinks] (
            [SkillId]     nvarchar(100) NOT NULL,
            [ProjectId]   nvarchar(100) NOT NULL,
            CONSTRAINT [PK_cv_SkillProjectLinks] PRIMARY KEY ([SkillId], [ProjectId]),
            CONSTRAINT [FK_cv_SkillProjectLinks_Skill]
                FOREIGN KEY ([SkillId]) REFERENCES [cv].[Skills] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_SkillProjectLinks_Project]
                FOREIGN KEY ([ProjectId]) REFERENCES [cv].[Projects] ([Id]) ON DELETE CASCADE
        );
    END;

    INSERT INTO [cv].[SchemaMigrations] ([Version])
    VALUES (5);
END;
GO

-- Las vistas usan CREATE OR ALTER para ser idempotentes y deben vivir en su
-- propio batch: CREATE VIEW no puede convivir con otras sentencias en el mismo.
CREATE OR ALTER VIEW [cv].[vw_Skills]
AS
SELECT
    s.[Id], s.[Name], s.[Category], s.[Level], s.[Icon],
    s.[DisplayOrder], s.[IsVisible], s.[Evidence],
    (
        SELECT sel.[ExperienceId] AS refId, N'experience' AS target
        FROM [cv].[SkillExperienceLinks] sel
        WHERE sel.[SkillId] = s.[Id]
        ORDER BY sel.[ExperienceId]
        FOR JSON PATH
    ) AS ExperienceLinksJson,
    (
        SELECT spl.[ProjectId] AS refId, N'projects' AS target
        FROM [cv].[SkillProjectLinks] spl
        WHERE spl.[SkillId] = s.[Id]
        ORDER BY spl.[ProjectId]
        FOR JSON PATH
    ) AS ProjectLinksJson
FROM [cv].[Skills] s;
GO

CREATE OR ALTER VIEW [cv].[vw_Experience]
AS
SELECT
    e.[Id], e.[Company], e.[Role], e.[PeriodStart], e.[PeriodEnd], e.[IsCurrent],
    e.[Description], e.[TechnologiesJson], e.[AchievementsJson],
    e.[DisplayOrder], e.[IsVisible],
    (
        SELECT sel.[SkillId]
        FROM [cv].[SkillExperienceLinks] sel
        WHERE sel.[ExperienceId] = e.[Id]
        ORDER BY sel.[SkillId]
        FOR JSON PATH
    ) AS SkillIdsJson
FROM [cv].[Experience] e;
GO

CREATE OR ALTER VIEW [cv].[vw_Projects]
AS
SELECT
    p.[Id], p.[Name], p.[Description], p.[TechnologiesJson], p.[Category],
    p.[Status], p.[IsFeatured], p.[LinksJson], p.[DisplayOrder], p.[IsVisible],
    (
        SELECT spl.[SkillId]
        FROM [cv].[SkillProjectLinks] spl
        WHERE spl.[ProjectId] = p.[Id]
        ORDER BY spl.[SkillId]
        FOR JSON PATH
    ) AS SkillIdsJson
FROM [cv].[Projects] p;
GO

-- ── ROLLBACK ─────────────────────────────────────────────────────────────────
-- Para revertir esta migración ejecutar en orden:
--
-- DROP VIEW IF EXISTS [cv].[vw_Projects];
-- DROP VIEW IF EXISTS [cv].[vw_Experience];
-- DROP VIEW IF EXISTS [cv].[vw_Skills];
-- DROP TABLE IF EXISTS [cv].[SkillProjectLinks];
-- DROP TABLE IF EXISTS [cv].[SkillExperienceLinks];
-- IF COL_LENGTH(N'[cv].[Skills]', N'Evidence') IS NOT NULL
--   ALTER TABLE [cv].[Skills] DROP COLUMN [Evidence];
-- DELETE FROM [cv].[SchemaMigrations] WHERE [Version] = 5;
