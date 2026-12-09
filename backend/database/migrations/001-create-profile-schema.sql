IF SCHEMA_ID(N'cv') IS NULL
    EXEC(N'CREATE SCHEMA [cv] AUTHORIZATION [dbo]');
GO

IF OBJECT_ID(N'[cv].[SchemaMigrations]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[SchemaMigrations] (
        [Version] int NOT NULL CONSTRAINT [PK_cv_SchemaMigrations] PRIMARY KEY,
        [AppliedAt] datetime2(0) NOT NULL CONSTRAINT [DF_cv_SchemaMigrations_AppliedAt] DEFAULT SYSUTCDATETIME()
    );
END;
GO

IF OBJECT_ID(N'[cv].[ProfileState]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[ProfileState] (
        [Id] tinyint NOT NULL CONSTRAINT [PK_cv_ProfileState] PRIMARY KEY
            CONSTRAINT [CK_cv_ProfileState_Id] CHECK ([Id] = 1),
        [Visits] int NOT NULL CONSTRAINT [DF_cv_ProfileState_Visits] DEFAULT 0
            CONSTRAINT [CK_cv_ProfileState_Visits] CHECK ([Visits] >= 0),
        [IsInitialized] bit NOT NULL CONSTRAINT [DF_cv_ProfileState_IsInitialized] DEFAULT 0
    );
    INSERT INTO [cv].[ProfileState] ([Id], [Visits], [IsInitialized]) VALUES (1, 0, 0);
END;
GO

IF OBJECT_ID(N'[cv].[PersonalProfile]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[PersonalProfile] (
        [Id] tinyint NOT NULL CONSTRAINT [PK_cv_PersonalProfile] PRIMARY KEY
            CONSTRAINT [CK_cv_PersonalProfile_Id] CHECK ([Id] = 1),
        [Name] nvarchar(200) NOT NULL,
        [Role] nvarchar(300) NOT NULL,
        [Tagline] nvarchar(max) NOT NULL,
        [Location] nvarchar(300) NOT NULL,
        [Email] nvarchar(320) NOT NULL,
        [Phone] nvarchar(50) NOT NULL,
        [Avatar] nvarchar(1000) NOT NULL,
        [SocialsJson] nvarchar(max) NOT NULL
            CONSTRAINT [CK_cv_PersonalProfile_SocialsJson] CHECK (ISJSON([SocialsJson]) = 1)
    );
END;
GO

IF OBJECT_ID(N'[cv].[BioProfile]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[BioProfile] (
        [Id] tinyint NOT NULL CONSTRAINT [PK_cv_BioProfile] PRIMARY KEY
            CONSTRAINT [CK_cv_BioProfile_Id] CHECK ([Id] = 1),
        [Summary] nvarchar(max) NOT NULL,
        [HighlightsJson] nvarchar(max) NOT NULL
            CONSTRAINT [CK_cv_BioProfile_HighlightsJson] CHECK (ISJSON([HighlightsJson]) = 1)
    );
END;
GO

IF OBJECT_ID(N'[cv].[Academic]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Academic] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Academic] PRIMARY KEY,
        [Degree] nvarchar(500) NOT NULL,
        [Institution] nvarchar(300) NOT NULL,
        [PeriodStart] nvarchar(50) NOT NULL,
        [PeriodEnd] nvarchar(50) NULL,
        [Description] nvarchar(max) NOT NULL,
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[Skills]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Skills] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Skills] PRIMARY KEY,
        [Name] nvarchar(200) NOT NULL,
        [Category] nvarchar(100) NOT NULL,
        [Level] nvarchar(100) NOT NULL,
        [Icon] nvarchar(200) NOT NULL,
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[Experience]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Experience] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Experience] PRIMARY KEY,
        [Company] nvarchar(300) NOT NULL,
        [Role] nvarchar(300) NOT NULL,
        [PeriodStart] nvarchar(50) NOT NULL,
        [PeriodEnd] nvarchar(50) NULL,
        [IsCurrent] bit NOT NULL,
        [Description] nvarchar(max) NOT NULL,
        [TechnologiesJson] nvarchar(max) NOT NULL
            CONSTRAINT [CK_cv_Experience_TechnologiesJson] CHECK (ISJSON([TechnologiesJson]) = 1),
        [AchievementsJson] nvarchar(max) NOT NULL
            CONSTRAINT [CK_cv_Experience_AchievementsJson] CHECK (ISJSON([AchievementsJson]) = 1),
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[Projects]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Projects] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Projects] PRIMARY KEY,
        [Name] nvarchar(300) NOT NULL,
        [Description] nvarchar(max) NOT NULL,
        [TechnologiesJson] nvarchar(max) NOT NULL
            CONSTRAINT [CK_cv_Projects_TechnologiesJson] CHECK (ISJSON([TechnologiesJson]) = 1),
        [Category] nvarchar(100) NOT NULL,
        [Status] nvarchar(100) NOT NULL,
        [IsFeatured] bit NOT NULL,
        [LinksJson] nvarchar(max) NOT NULL
            CONSTRAINT [CK_cv_Projects_LinksJson] CHECK (ISJSON([LinksJson]) = 1),
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[Certifications]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Certifications] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Certifications] PRIMARY KEY,
        [Name] nvarchar(300) NOT NULL,
        [Issuer] nvarchar(300) NOT NULL,
        [Date] nvarchar(100) NOT NULL,
        [CredentialUrl] nvarchar(1000) NOT NULL,
        [Badge] nvarchar(200) NOT NULL,
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[Achievements]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Achievements] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Achievements] PRIMARY KEY,
        [Title] nvarchar(500) NOT NULL,
        [Description] nvarchar(max) NOT NULL,
        [Date] nvarchar(100) NOT NULL,
        [Type] nvarchar(100) NOT NULL,
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[Sections]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[Sections] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_Sections] PRIMARY KEY,
        [Label] nvarchar(200) NOT NULL,
        [IsVisible] bit NOT NULL,
        [DisplayOrder] int NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[PdfCertifications]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[PdfCertifications] (
        [Id] nvarchar(100) NOT NULL CONSTRAINT [PK_cv_PdfCertifications] PRIMARY KEY,
        [Name] nvarchar(120) NOT NULL,
        [Issuer] nvarchar(120) NOT NULL,
        [Date] nvarchar(40) NOT NULL,
        [DisplayOrder] int NOT NULL,
        [IsVisible] bit NOT NULL
    );
END;
GO

IF OBJECT_ID(N'[cv].[UserVisitors]', N'U') IS NULL
BEGIN
    CREATE TABLE [cv].[UserVisitors] (
        [UserId] nvarchar(450) NOT NULL CONSTRAINT [PK_cv_UserVisitors] PRIMARY KEY,
        [DisplayOrder] int NOT NULL CONSTRAINT [UQ_cv_UserVisitors_DisplayOrder] UNIQUE
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM [cv].[SchemaMigrations] WHERE [Version] = 1)
    INSERT INTO [cv].[SchemaMigrations] ([Version]) VALUES (1);
GO

-- ── ROLLBACK ─────────────────────────────────────────────────────────────────
-- Para revertir esta migración ejecutar en orden (las FK se eliminan en cascada):
--
-- DELETE FROM [cv].[SchemaMigrations] WHERE [Version] = 1;
-- DROP TABLE IF EXISTS [cv].[UserVisitors];
-- DROP TABLE IF EXISTS [cv].[PdfCertifications];
-- DROP TABLE IF EXISTS [cv].[Sections];
-- DROP TABLE IF EXISTS [cv].[Achievements];
-- DROP TABLE IF EXISTS [cv].[Certifications];
-- DROP TABLE IF EXISTS [cv].[Projects];
-- DROP TABLE IF EXISTS [cv].[Experience];
-- DROP TABLE IF EXISTS [cv].[Skills];
-- DROP TABLE IF EXISTS [cv].[Academic];
-- DROP TABLE IF EXISTS [cv].[BioProfile];
-- DROP TABLE IF EXISTS [cv].[PersonalProfile];
-- DROP TABLE IF EXISTS [cv].[ProfileState];
-- DROP TABLE IF EXISTS [cv].[SchemaMigrations];
-- DROP SCHEMA IF EXISTS [cv];
