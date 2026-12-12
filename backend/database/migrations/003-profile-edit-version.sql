IF NOT EXISTS (SELECT 1 FROM [cv].[SchemaMigrations] WHERE [Version] = 3)
BEGIN
    IF COL_LENGTH(N'[cv].[ProfileState]', N'EditVersion') IS NULL
    BEGIN
        ALTER TABLE [cv].[ProfileState]
        ADD [EditVersion] int NOT NULL
            CONSTRAINT [DF_cv_ProfileState_EditVersion] DEFAULT 0;
    END;

    INSERT INTO [cv].[SchemaMigrations] ([Version])
    VALUES (3);
END;
GO
