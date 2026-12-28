-- ===============================================================
-- CV_Dinamico — traducciones del perfil al inglés (SQL Server)
-- Ejecutar después de CV_Dinamico-insert-es.sql y de las migraciones 001 y 002.
-- Reemplaza únicamente las traducciones en inglés que cubre el frontend.
-- ===============================================================

SET XACT_ABORT ON;
BEGIN TRANSACTION;

DELETE FROM [cv].[PersonalProfileTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[BioProfileTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[AcademicTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[ExperienceTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[ProjectsTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[AchievementsTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[SectionsTranslations] WHERE [LanguageCode] = N'en';
DELETE FROM [cv].[SkillsTranslations] WHERE [LanguageCode] = N'en';

-- Personal
INSERT INTO [cv].[PersonalProfileTranslations] ([ProfileId], [LanguageCode], [ContentJson])
VALUES (1, N'en', N'{"role":"Software Development and Management Engineer","location":"Toluca, State of Mexico, Mexico"}');

-- Biography
INSERT INTO [cv].[BioProfileTranslations] ([ProfileId], [LanguageCode], [ContentJson])
VALUES (1, N'en', N'{"summary":"<p>Full Stack Developer with experience in the analysis, design, development, modernization, and maintenance of enterprise applications.</p><p>&nbsp;</p><p>Specialized in technologies such as <strong>Angular, .NET Core, Laravel, SQL Server, and Oracle</strong>, with experience developing <strong>frontend</strong> and <strong>backend</strong> solutions, <strong>system integration and database management.</strong></p><p>&nbsp;</p><p>I have participated in technology transformation and legacy system reengineering projects, particularly migrating traditional platforms to modern and scalable architectures. I have experience technically leading development projects, coordinating multidisciplinary frontend, backend, and design teams, and actively participating in technical decision-making and solution definition.</p><p>&nbsp;</p><p>I have knowledge of agile methodologies such as <strong>Scrum</strong> and <strong>Scrumban</strong>, version control with <strong>Git</strong>, project management with <strong>Jira</strong>, interface design with <strong>Figma</strong>, and quality assurance through unit testing with <strong>Karma</strong> and <strong>Jasmine</strong>.</p><p>I complement my experience with technologies such as <strong>Elasticsearch</strong>, <strong>Power BI</strong>, <strong>IIS</strong>, and tools in the web development ecosystem.</p><p>I focus on software engineering best practices, <strong>SOLID</strong> principles, software quality, process optimization, and continuous improvement, aiming to develop efficient technology solutions that deliver business value.</p>","highlightsHtml":"<ul><li>Led the reengineering of legacy systems into modern architectures using Angular and Laravel.</li><li>Full-stack development in automotive manufacturing environments (Robert Bosch).</li><li>Experience with agile methodologies: Scrum, Scrumban, and Kanban using Jira.</li><li>Unit testing with Karma and Jasmine to ensure code quality.</li><li>Intermediate English - technical communication in multidisciplinary teams.</li><li>Use of AI with Spec-Driven Development practices.</li></ul>"}');

-- Academic descriptions
INSERT INTO [cv].[AcademicTranslations] ([AcademicId], [LanguageCode], [ContentJson])
VALUES
  (N'ac-1', N'en', N'{"description":"Education focused on the design, development and management of software projects, with an emphasis on modern architectures, design patterns and the software lifecycle."}'),
  (N'ac-2', N'en', N'{"description":"Specialization in multiplatform software development, databases, networks and object-oriented programming."}'),
  (N'ac-3', N'en', N'{"description":"General education with an emphasis on computing, basic programming, mathematics and science."}'),
  (N'academic-1793813739399', N'en', N'{"description":"Hands-on training in a real work environment, participating in I4.0 projects on automotive production lines, automation, and process optimization aligned with international information security and engineering standards, with an emphasis on full-stack development, server and database administration, and project management."}');

-- Experience descriptions
INSERT INTO [cv].[ExperienceTranslations] ([ExperienceId], [LanguageCode], [ContentJson])
VALUES
  (N'ex-0', N'en', N'{"description":"Frontend development of internal applications for the banking area using Angular, focused on user experience and performance."}'),
  (N'ex-1', N'en', N'{"description":"Lead developer in the reengineering of internal systems, migrating legacy applications built with ASP frames and plain PHP to a modern modular architecture using Angular (frontend) and Laravel (backend)."}'),
  (N'ex-2', N'en', N'{"description":"Development of multiple internal applications for the manufacturing and human resources areas within the automotive industrial environment of Robert Bosch, using Angular, .NET Core and SQL Server."}');

-- Project descriptions
INSERT INTO [cv].[ProjectsTranslations] ([ProjectId], [LanguageCode], [ContentJson])
VALUES
  (N'pr-1', N'en', N'{"description":"This very portfolio. Full stack Angular + Express app with a simulated AI that answers questions about the professional profile in real time."}'),
  (N'pr-2', N'en', N'{"description":"Control system for parts produced on the manufacturing line. It validates each part by part number, ensuring traceability in Robert Bosch''s production process."}'),
  (N'pr-3', N'en', N'{"description":"Application for managing materials held in quarantine for quality. It includes a table view, a plant-floor visual layout and KPI indicators for real-time tracking."}'),
  (N'pr-4', N'en', N'{"description":"Module for managing the company canteen services: room loans, special orders and staff request administration."}'),
  (N'pr-5', N'en', N'{"description":"Tool for running employee exit surveys and generating analytical statistics for Robert Bosch''s Human Resources area."}'),
  (N'pr-6', N'en', N'{"description":"System for evaluating and tracking intern performance to support the formal hiring process within the company."}');

-- Achievement titles and descriptions
INSERT INTO [cv].[AchievementsTranslations] ([AchievementId], [LanguageCode], [ContentJson])
VALUES
  (N'ach-1', N'en', N'{"title":"Reengineering leadership — XEIPN Canal Once","description":"Technical lead for the complete migration of legacy internal systems (ASP/PHP) to a modern modular architecture with Angular and Laravel."}'),
  (N'ach-2', N'en', N'{"title":"Dual development in an automotive environment — Robert Bosch","description":"Participation in the UTVT dual program, developing 6 internal applications in production for Manufacturing and Human Resources over 2 years."}'),
  (N'ach-3', N'en', N'{"title":"Degree - Software Development and Management Engineering","description":"Graduated with honors from the Software Development and Management Engineering program at Universidad Tecnológica del Valle de Toluca."}');

-- Skill evidence (solo las skills con contenido EN; el resto conserva el original)
INSERT INTO [cv].[SkillsTranslations] ([SkillId], [LanguageCode], [ContentJson])
VALUES
  (N'sk-19', N'en', N'{"evidence":"Scrumban with Jira tracking during the systems reengineering at Canal Once."}'),
  (N'sk-20', N'en', N'{"evidence":"Angular Project Lead at Canal Once: directed the development team and assigned its activities."}'),
  (N'sk-21', N'en', N'{"evidence":"Migrated legacy ASP/PHP applications to a modular Angular + Laravel architecture at Canal Once."}'),
  (N'sk-22', N'en', N'{"evidence":"6 internal applications in production with manufacturing and HR teams at Robert Bosch; multidisciplinary collaboration at Banco Azteca."}');

-- Section labels
INSERT INTO [cv].[SectionsTranslations] ([SectionId], [LanguageCode], [ContentJson])
SELECT source.[SectionId], N'en', source.[ContentJson]
FROM (VALUES
  (N'hero', N'{"label":"Home"}'),
  (N'skills', N'{"label":"Skills"}'),
  (N'about', N'{"label":"About me"}'),
  (N'education', N'{"label":"Education"}'),
  (N'experience', N'{"label":"Experience"}'),
  (N'projects', N'{"label":"Projects"}'),
  (N'certifications', N'{"label":"Certifications"}'),
  (N'pdf-certifications', N'{"label":"PDF certificates"}'),
  (N'how-it-works', N'{"label":"How it works"}')
) AS source ([SectionId], [ContentJson])
INNER JOIN [cv].[Sections] AS section ON section.[Id] = source.[SectionId];

COMMIT TRANSACTION;
GO
