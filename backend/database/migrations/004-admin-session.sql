IF NOT EXISTS (SELECT 1 FROM [cv].[SchemaMigrations] WHERE [Version] = 4)
BEGIN
    IF OBJECT_ID(N'[cv].[AdminSession]', N'U') IS NULL
    BEGIN
        CREATE TABLE [cv].[AdminSession] (
            [Id] tinyint NOT NULL
                CONSTRAINT [PK_cv_AdminSession] PRIMARY KEY
                CONSTRAINT [CK_cv_AdminSession_Id] CHECK ([Id] = 1),
            [TokenHash] char(64) NOT NULL,
            [ExpiresAt] datetime2(3) NOT NULL
        );
    END;

    INSERT INTO [cv].[SchemaMigrations] ([Version])
    VALUES (4);
END;
GO
