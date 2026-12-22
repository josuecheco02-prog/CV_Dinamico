-- ================================================================
-- CV_Dinamico — INSERT de certificaciones de Udemy (SQL Server)
-- Generado el 2026-12-22 desde backend/src/data/profile.json
-- (rama feat/cursos-udemy-cv, PR #32).
--
-- Inserta en la base de producción las 6 certificaciones de cursos
-- de Udemy completados al 100%, sin reimportar todo el perfil:
--   DevOps Essentials, Angular Testing con Jasmine y Karma,
--   Fundamentos de Docker, Git + GitHub, Curso de TypeScript y
--   Administración de Windows Server 2016/2019/2022.
-- También elimina la entrada de prueba 'vvv' de PdfCertifications
-- si existe en la base (limpieza incluida en el mismo PR).
--
-- Cómo correrlo: abrir en SSMS conectado a la base del CV
-- (la misma que usa el backend en modo SQL, p. ej. LaboratorioDocker),
-- verificar que la base seleccionada es la correcta y ejecutar todo
-- el script (F5). Requiere migraciones 001 y 002 aplicadas
-- (tablas cv.Certifications, cv.CertificationsTranslations,
-- cv.PdfCertifications y cv.Languages con 'en').
--
-- Es idempotente: se puede correr más de una vez sin duplicar
-- (MERGE por Id). Si una certificación ya existe, actualiza
-- nombre/issuer/badge/orden/visibilidad y CONSERVA la fecha y la
-- URL de credencial que ya tenga en la base.
--
-- PENDIENTE DE CONFIRMAR (Josué): [Date] y [CredentialUrl] van
-- vacíos porque Udemy no mostró fechas de finalización. Poner el
-- año real de cada curso y la URL de verificación del certificado
-- desde el panel admin, o con un UPDATE como el del final.
-- ================================================================

SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Certificaciones de Udemy -------------------------------------------
MERGE [cv].[Certifications] AS target
USING (VALUES
        (N'cert-udemy-devops-essentials', N'DevOps Essentials: The Complete Guide to Modern DevOps', N'Udemy — Julián Meléndez', N'', N'', N'udemy', 3, 1),
        (N'cert-udemy-angular-testing', N'Angular Testing con Jasmine y Karma', N'Udemy — Efisio Chessa', N'', N'', N'udemy', 4, 1),
        (N'cert-udemy-docker', N'Fundamentos de Docker: Aprende desde cero', N'Udemy — Juan Pablo De la torre Valdez', N'', N'', N'udemy', 5, 1),
        (N'cert-udemy-git-github', N'Git + GitHub: Todo un sistema de control de versiones de cero', N'Udemy — Fernando Herrera', N'', N'', N'udemy', 6, 1),
        (N'cert-udemy-typescript', N'Curso de TypeScript: Tu completa guía y manual de mano', N'Udemy — Fernando Herrera', N'', N'', N'udemy', 7, 1),
        (N'cert-udemy-windows-server', N'Administración de Windows Server 2016/2019/2022 para principiantes', N'Udemy — Pedro Sánchez', N'', N'', N'udemy', 8, 1)
) AS source ([Id], [Name], [Issuer], [Date], [CredentialUrl], [Badge], [DisplayOrder], [IsVisible])
ON target.[Id] = source.[Id]
WHEN MATCHED THEN
    UPDATE SET
        [Name] = source.[Name],
        [Issuer] = source.[Issuer],
        [Date] = CASE WHEN target.[Date] <> N'' THEN target.[Date] ELSE source.[Date] END,
        [CredentialUrl] = CASE WHEN target.[CredentialUrl] <> N'' THEN target.[CredentialUrl] ELSE source.[CredentialUrl] END,
        [Badge] = source.[Badge],
        [DisplayOrder] = source.[DisplayOrder],
        [IsVisible] = source.[IsVisible]
WHEN NOT MATCHED THEN
    INSERT ([Id], [Name], [Issuer], [Date], [CredentialUrl], [Badge], [DisplayOrder], [IsVisible])
    VALUES (source.[Id], source.[Name], source.[Issuer], source.[Date], source.[CredentialUrl], source.[Badge], source.[DisplayOrder], source.[IsVisible]);

-- Traducciones EN (translations.en del seed: solo issuer) ------------
MERGE [cv].[CertificationsTranslations] AS target
USING (VALUES
        (N'cert-udemy-devops-essentials', N'en', N'{"issuer": "Udemy — Julián Meléndez"}'),
        (N'cert-udemy-angular-testing', N'en', N'{"issuer": "Udemy — Efisio Chessa"}'),
        (N'cert-udemy-docker', N'en', N'{"issuer": "Udemy — Juan Pablo De la torre Valdez"}'),
        (N'cert-udemy-git-github', N'en', N'{"issuer": "Udemy — Fernando Herrera"}'),
        (N'cert-udemy-typescript', N'en', N'{"issuer": "Udemy — Fernando Herrera"}'),
        (N'cert-udemy-windows-server', N'en', N'{"issuer": "Udemy — Pedro Sánchez"}')
) AS source ([CertificationId], [LanguageCode], [ContentJson])
ON target.[CertificationId] = source.[CertificationId]
   AND target.[LanguageCode] = source.[LanguageCode]
WHEN MATCHED THEN
    UPDATE SET [ContentJson] = source.[ContentJson]
WHEN NOT MATCHED THEN
    INSERT ([CertificationId], [LanguageCode], [ContentJson])
    VALUES (source.[CertificationId], source.[LanguageCode], source.[ContentJson]);

-- Limpieza: entrada de prueba 'vvv' en PdfCertifications -------------
-- (las traducciones se borran primero; la FK además es ON DELETE CASCADE)
DELETE FROM [cv].[PdfCertificationsTranslations]
WHERE [PdfCertificationId] IN (
    SELECT [Id] FROM [cv].[PdfCertifications]
    WHERE [Id] = N'82db0283-63bf-4f15-bcaf-171bb968bdd6'
       OR ([Name] = N'vvv' AND [Issuer] = N'vvv')
);

DELETE FROM [cv].[PdfCertifications]
WHERE [Id] = N'82db0283-63bf-4f15-bcaf-171bb968bdd6'
   OR ([Name] = N'vvv' AND [Issuer] = N'vvv');

-- Sube la versión de edición, igual que replaceProfile, para que el
-- panel admin detecte el cambio y no pise estos datos al guardar.
UPDATE [cv].[ProfileState]
SET [EditVersion] = [EditVersion] + 1
WHERE [Id] = 1;

COMMIT TRANSACTION;
GO

-- Verificación ---------------------------------------------------------
SELECT [Id], [Name], [Issuer], [Date], [CredentialUrl], [Badge], [DisplayOrder], [IsVisible]
FROM [cv].[Certifications]
ORDER BY [DisplayOrder];

SELECT [CertificationId], [LanguageCode], [ContentJson]
FROM [cv].[CertificationsTranslations]
WHERE [CertificationId] LIKE N'cert-udemy-%'
ORDER BY [CertificationId];

SELECT [Id], [Name], [Issuer], [Date], [DisplayOrder], [IsVisible]
FROM [cv].[PdfCertifications]
ORDER BY [DisplayOrder];
-- Debe salir vacío (sin la entrada 'vvv').

-- Para completar fecha y URL cuando Josué las confirme, ejemplo:
-- UPDATE [cv].[Certifications]
-- SET [Date] = N'2025', [CredentialUrl] = N'https://www.udemy.com/certificate/...'
-- WHERE [Id] = N'cert-udemy-devops-essentials';
