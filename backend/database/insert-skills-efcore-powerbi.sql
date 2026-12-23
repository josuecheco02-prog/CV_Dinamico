-- ================================================================
-- CV_Dinamico — INSERT/UPDATE de skills EF Core y Power BI / DAX
-- Generado el 2026-12-23 desde backend/src/data/profile.json
-- (rama feat/skills-efcore-powerbi).
--
-- Refleja en la base de producción las skills confirmadas por
-- Josué el 23 dic 2026, sin reimportar todo el perfil:
--   * EF Core (nueva, backend, intermedio): trabajo real con
--     scaffold, Swagger, generación de Excel y Active Directory.
--   * Power BI / DAX (sk-15, ya existía como "Power BI",
--     intermedio): API que alimentaba un tablero de Power BI
--     con dashboards y modelos en DAX.
--
-- Cómo correrlo: abrir en SSMS conectado a la base del CV
-- (la misma que usa el backend en modo SQL), verificar que la
-- base seleccionada es la correcta y ejecutar todo (F5).
-- Requiere migraciones 001, 002 y 005 aplicadas (tablas
-- cv.Skills con columna Evidence, cv.SkillsTranslations y
-- cv.Languages con 'en').
--
-- Es idempotente: se puede correr más de una vez sin duplicar
-- (MERGE por Id). No toca enlaces skill-experiencia/proyecto:
-- los de Power BI ya existen y EF Core queda sin referencia
-- hasta que Josué confirme en qué empleo la usó.
--
-- PENDIENTE DE CONFIRMAR (Josué): empleador de cada experiencia
-- (para enlazar EF Core a esa experiencia) y nivel/años.
-- ================================================================

SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Skills --------------------------------------------------------------
MERGE [cv].[Skills] AS target
USING (VALUES
        (N'sk-15', N'Power BI / DAX', N'tools', N'intermediate', N'powerbi', 14, 1,
         N'API que alimentaba un tablero de Power BI: Power BI consultaba la información y mostraba dashboards con modelos en DAX.'),
        (N'sk-efcore', N'EF Core', N'backend', N'intermediate', N'dotnet', 30, 1,
         N'Trabajo real con EF Core: scaffold, documentación con Swagger, generación de Excel y Active Directory.')
) AS source ([Id], [Name], [Category], [Level], [Icon], [DisplayOrder], [IsVisible], [Evidence])
ON target.[Id] = source.[Id]
WHEN MATCHED THEN
    UPDATE SET
        [Name] = source.[Name],
        [Category] = source.[Category],
        [Level] = source.[Level],
        [Icon] = source.[Icon],
        [DisplayOrder] = source.[DisplayOrder],
        [IsVisible] = source.[IsVisible],
        [Evidence] = source.[Evidence]
WHEN NOT MATCHED THEN
    INSERT ([Id], [Name], [Category], [Level], [Icon], [DisplayOrder], [IsVisible], [Evidence])
    VALUES (source.[Id], source.[Name], source.[Category], source.[Level], source.[Icon], source.[DisplayOrder], source.[IsVisible], source.[Evidence]);

-- Traducciones EN (translations.en del seed: solo evidence) ----------
MERGE [cv].[SkillsTranslations] AS target
USING (VALUES
        (N'sk-15', N'en', N'{"evidence": "API feeding a Power BI dashboard: Power BI queried the data and rendered dashboards with DAX models."}'),
        (N'sk-efcore', N'en', N'{"evidence": "Real-world EF Core work: scaffolding, Swagger documentation, Excel generation and Active Directory."}')
) AS source ([SkillId], [LanguageCode], [ContentJson])
ON target.[SkillId] = source.[SkillId]
   AND target.[LanguageCode] = source.[LanguageCode]
WHEN MATCHED THEN
    UPDATE SET [ContentJson] = source.[ContentJson]
WHEN NOT MATCHED THEN
    INSERT ([SkillId], [LanguageCode], [ContentJson])
    VALUES (source.[SkillId], source.[LanguageCode], source.[ContentJson]);

-- Sube la versión de edición, igual que replaceProfile, para que el
-- panel admin detecte el cambio y no pise estos datos al guardar.
UPDATE [cv].[ProfileState]
SET [EditVersion] = [EditVersion] + 1
WHERE [Id] = 1;

COMMIT TRANSACTION;
GO

-- Verificación ---------------------------------------------------------
SELECT [Id], [Name], [Category], [Level], [Icon], [DisplayOrder], [IsVisible], [Evidence]
FROM [cv].[Skills]
WHERE [Id] IN (N'sk-15', N'sk-efcore')
ORDER BY [DisplayOrder];

SELECT [SkillId], [LanguageCode], [ContentJson]
FROM [cv].[SkillsTranslations]
WHERE [SkillId] IN (N'sk-15', N'sk-efcore')
ORDER BY [SkillId];

-- Enlaces actuales de Power BI (EF Core queda sin enlace hasta que
-- Josué confirme en qué empleo la usó; ejemplo comentado abajo).
SELECT [SkillId], [ExperienceId] FROM [cv].[SkillExperienceLinks]
WHERE [SkillId] IN (N'sk-15', N'sk-efcore');
SELECT [SkillId], [ProjectId] FROM [cv].[SkillProjectLinks]
WHERE [SkillId] IN (N'sk-15', N'sk-efcore');

-- Para enlazar EF Core a la experiencia que Josué confirme, ejemplo:
-- INSERT INTO [cv].[SkillExperienceLinks] ([SkillId], [ExperienceId])
-- VALUES (N'sk-efcore', N'ex-2');  -- ex-0 Banco Azteca, ex-1 Canal Once, ex-2 Bosch
