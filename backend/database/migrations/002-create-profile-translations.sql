IF NOT EXISTS (SELECT 1 FROM [cv].[SchemaMigrations] WHERE [Version] = 2)
BEGIN
    IF OBJECT_ID(N'[cv].[Languages]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[Languages] (
            [LanguageCode] nvarchar(10) NOT NULL CONSTRAINT [PK_cv_Languages] PRIMARY KEY,
            [Name] nvarchar(100) NOT NULL
        );
    END;

    IF OBJECT_ID(N'[cv].[PersonalProfileTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[PersonalProfileTranslations] (
            [ProfileId] tinyint NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_PersonalProfileTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_PersonalProfileTranslations] PRIMARY KEY ([ProfileId], [LanguageCode]),
            CONSTRAINT [FK_cv_PersonalProfileTranslations_Profile] FOREIGN KEY ([ProfileId]) REFERENCES [cv].[PersonalProfile] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_PersonalProfileTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[BioProfileTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[BioProfileTranslations] (
            [ProfileId] tinyint NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_BioProfileTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_BioProfileTranslations] PRIMARY KEY ([ProfileId], [LanguageCode]),
            CONSTRAINT [FK_cv_BioProfileTranslations_Profile] FOREIGN KEY ([ProfileId]) REFERENCES [cv].[BioProfile] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_BioProfileTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[AcademicTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[AcademicTranslations] (
            [AcademicId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_AcademicTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_AcademicTranslations] PRIMARY KEY ([AcademicId], [LanguageCode]),
            CONSTRAINT [FK_cv_AcademicTranslations_Academic] FOREIGN KEY ([AcademicId]) REFERENCES [cv].[Academic] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_AcademicTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[SkillsTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[SkillsTranslations] (
            [SkillId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_SkillsTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_SkillsTranslations] PRIMARY KEY ([SkillId], [LanguageCode]),
            CONSTRAINT [FK_cv_SkillsTranslations_Skill] FOREIGN KEY ([SkillId]) REFERENCES [cv].[Skills] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_SkillsTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[ExperienceTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[ExperienceTranslations] (
            [ExperienceId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_ExperienceTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_ExperienceTranslations] PRIMARY KEY ([ExperienceId], [LanguageCode]),
            CONSTRAINT [FK_cv_ExperienceTranslations_Experience] FOREIGN KEY ([ExperienceId]) REFERENCES [cv].[Experience] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_ExperienceTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[ProjectsTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[ProjectsTranslations] (
            [ProjectId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_ProjectsTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_ProjectsTranslations] PRIMARY KEY ([ProjectId], [LanguageCode]),
            CONSTRAINT [FK_cv_ProjectsTranslations_Project] FOREIGN KEY ([ProjectId]) REFERENCES [cv].[Projects] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_ProjectsTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[CertificationsTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[CertificationsTranslations] (
            [CertificationId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_CertificationsTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_CertificationsTranslations] PRIMARY KEY ([CertificationId], [LanguageCode]),
            CONSTRAINT [FK_cv_CertificationsTranslations_Certification] FOREIGN KEY ([CertificationId]) REFERENCES [cv].[Certifications] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_CertificationsTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[AchievementsTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[AchievementsTranslations] (
            [AchievementId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_AchievementsTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_AchievementsTranslations] PRIMARY KEY ([AchievementId], [LanguageCode]),
            CONSTRAINT [FK_cv_AchievementsTranslations_Achievement] FOREIGN KEY ([AchievementId]) REFERENCES [cv].[Achievements] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_AchievementsTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[SectionsTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[SectionsTranslations] (
            [SectionId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_SectionsTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_SectionsTranslations] PRIMARY KEY ([SectionId], [LanguageCode]),
            CONSTRAINT [FK_cv_SectionsTranslations_Section] FOREIGN KEY ([SectionId]) REFERENCES [cv].[Sections] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_SectionsTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    IF OBJECT_ID(N'[cv].[PdfCertificationsTranslations]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[PdfCertificationsTranslations] (
            [PdfCertificationId] nvarchar(100) NOT NULL,
            [LanguageCode] nvarchar(10) NOT NULL,
            [ContentJson] nvarchar(max) NOT NULL CONSTRAINT [CK_cv_PdfCertificationsTranslations_ContentJson] CHECK (ISJSON([ContentJson]) = 1),
            CONSTRAINT [PK_cv_PdfCertificationsTranslations] PRIMARY KEY ([PdfCertificationId], [LanguageCode]),
            CONSTRAINT [FK_cv_PdfCertificationsTranslations_Certification] FOREIGN KEY ([PdfCertificationId]) REFERENCES [cv].[PdfCertifications] ([Id]) ON DELETE CASCADE,
            CONSTRAINT [FK_cv_PdfCertificationsTranslations_Language] FOREIGN KEY ([LanguageCode]) REFERENCES [cv].[Languages] ([LanguageCode])
        );
    END;

    MERGE [cv].[Languages] AS target
    USING (VALUES (N'es', N'Español'), (N'en', N'English')) AS source ([LanguageCode], [Name])
    ON target.[LanguageCode] = source.[LanguageCode]
    WHEN NOT MATCHED THEN
        INSERT ([LanguageCode], [Name]) VALUES (source.[LanguageCode], source.[Name]);

    INSERT INTO [cv].[SchemaMigrations] ([Version]) VALUES (2);
END;
GO

-- ── ROLLBACK ─────────────────────────────────────────────────────────────────
-- Para revertir esta migración ejecutar en orden:
--
-- DELETE FROM [cv].[SchemaMigrations] WHERE [Version] = 2;
-- DROP TABLE IF EXISTS [cv].[PdfCertificationsTranslations];
-- DROP TABLE IF EXISTS [cv].[SectionsTranslations];
-- DROP TABLE IF EXISTS [cv].[AchievementsTranslations];
-- DROP TABLE IF EXISTS [cv].[CertificationsTranslations];
-- DROP TABLE IF EXISTS [cv].[ProjectsTranslations];
-- DROP TABLE IF EXISTS [cv].[ExperienceTranslations];
-- DROP TABLE IF EXISTS [cv].[SkillsTranslations];
-- DROP TABLE IF EXISTS [cv].[AcademicTranslations];
-- DROP TABLE IF EXISTS [cv].[BioProfileTranslations];
-- DROP TABLE IF EXISTS [cv].[PersonalProfileTranslations];
-- DROP TABLE IF EXISTS [cv].[Languages];
