# CV Interactivo

[![CI](https://github.com/josuecheco02-prog/CV_Dinamico/actions/workflows/ci.yml/badge.svg)](https://github.com/josuecheco02-prog/CV_Dinamico/actions/workflows/ci.yml)

> Full Stack · Angular 20 + Express.js · Asistente IA simulado · Administración de perfil

---

## Estructura del proyecto

```
perfil/
├── package.json                        ← Scripts raíz (dev, lint, install:all)
├── .gitignore
├── compose.yml                         ← Compose local (almacenamiento configurado en .env)
├── .env.example                        ← Plantilla de configuración local
├── eslint.config.mjs                   ← Reglas ESLint para backend, TypeScript y templates Angular
├── .husky/                             ← Validaciones pre-commit, commit-msg y pre-push
├── .vscode/                            ← Ajustes y extensión recomendada para ESLint
├── .kiro/
│   ├── steering/                       ← Instrucciones y arquitectura para el agente Kiro
│   └── settings/                       ← Configuración MCP del workspace
├── .github/
│   ├── copilot-instructions.md         ← Instrucciones para GitHub Copilot
│   └── workflows/
│       └── ci.yml                      ← Pipeline CI: tests, lint y build en cada push/PR a main
│
├── backend/
│   ├── package.json                    ← Scripts y dependencias del API
│   ├── .env                            ← Variables locales de desarrollo (no subir)
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── database/
│   │   └── migrations/
│   │       ├── 001-create-profile-schema.sql        ← Esquema relacional cv (con instrucciones de rollback)
│   │       ├── 002-create-profile-translations.sql  ← Traducciones por entidad e idioma (con rollback)
│   │       ├── 003-profile-edit-version.sql         ← Versión para concurrencia optimista
│   │       └── 004-admin-session.sql                ← Sesión administrativa única compartida
│   ├── src/
│   │   ├── app.js                      ← Bootstrap Express, middlewares y graceful shutdown
│   │   ├── data/
│   │   │   └── profile.json            ← Fuente JSON de respaldo/rollback
│   │   ├── repositories/
│   │   │   ├── profile.repository.js           ← Fábrica JSON/SQL con caché en memoria
│   │   │   ├── sqlserver-profile.repository.js ← Adaptador SQL Server (esquema cv) con readCached TTL
│   │   │   └── admin-session.repository.js     ← Sesión única en SQL Server o memoria local JSON
│   │   ├── services/
│   │   │   └── transactional-file.service.js  ← Compensación al persistir metadatos de archivos
│   │   ├── controllers/
│   │   │   ├── profile.controller.js           ← CRUD de perfil con validación Zod
│   │   │   ├── pdf-certification.controller.js ← Gestión de certificados PDF
│   │   │   ├── auth.controller.js              ← Sesión única; comparación timing-safe
│   │   │   └── ai.controller.js                ← Motor de IA simulada con caché de perfil
│   │   ├── routes/
│   │   │   ├── profile.routes.js       ← GET público + POST/PUT/DELETE protegidos + endpoints granulares
│   │   │   ├── auth.routes.js          ← Rate limit 5/15 min
│   │   │   └── ai.routes.js            ← Rate limit 30/min
│   │   └── middlewares/
│   │       ├── auth.middleware.js      ← Protección de rutas administrativas (x-admin-token)
│   │       ├── async-handler.js        ← Wrapper de errores para controllers asíncronos
│   │       └── cors.middleware.js      ← Orígenes permitidos desde FRONTEND_URL
│   ├── scripts/
│   │   ├── import-json-to-sqlserver.js      ← Importador JSON → SQL (dry-run + apply)
│   │   └── run-sqlserver-repository-check.js ← Verificación CRUD contra base temporal
│   └── tests/
│       ├── auth.test.js                          ← Sesión, rate limit, PDFs y perfil público
│       ├── ai.controller.test.js                 ← Lectura actual del perfil por la IA
│       ├── profile.repository.test.js            ← Persistencia JSON con caché
│       ├── profile.controller.test.js            ← Validación Zod y enlaces skillIds del guardado
│       ├── profile.repository.config.test.js     ← Validación de configuración SQL
│       ├── profile-import.service.test.js        ← Preview, conteos y validación de importación
│       ├── sqlserver-profile.repository.test.js  ← Contrato de lectura relacional
│       └── cors.middleware.test.js               ← Orígenes permitidos
│
└── frontend/
    ├── Dockerfile                      ← Build multi-stage; Nginx corre como usuario no-root en :8080
    ├── nginx.conf                      ← SPA, proxy de API/uploads, cabeceras de seguridad HTTP
    └── src/
        ├── environments/
        │   ├── environment.ts              ← API para desarrollo (localhost:3000)
        │   └── environment.docker.ts       ← API relativa detrás de Nginx (/api)
        ├── styles.scss                     ← Variables CSS, reset, utilidades, fuentes Google
        └── app/
            ├── app.ts                      ← Componente raíz; AdminPanel diferido con @defer(on idle)
            ├── app.html
            ├── app.scss
            ├── app.config.ts               ← provideHttpClient, inicialización de idioma
            ├── app.routes.ts
            ├── i18n/
            │   ├── es.json                 ← Traducciones de UI en español (default)
            │   └── en.json                 ← Traducciones de UI en inglés
            ├── core/
            │   ├── models/
            │   │   └── profile.model.ts    ← Interfaces TypeScript + normalizeSections
            │   └── services/
            │       ├── profile.store.ts        ← Estado reactivo con signal<Profile>; normalización de avatar
            │       ├── auth.service.ts         ← Sesión admin en sessionStorage; restoreSession
            │       ├── theme.service.ts        ← Tema dinámico dark/light + colores en localStorage
            │       ├── language.service.ts     ← i18n con dynamic import; fallback a español
            │       ├── cv-export.service.ts       ← Documento de currículum PDF de dos páginas
            │       └── pdf-certification.store.ts ← API y carga de certificados bajo demanda
            ├── features/
            │   ├── hero/                   ← Intro, avatar, social links
            │   ├── about/                  ← Bio + puntos destacados
            │   ├── education/              ← Formación académica independiente
            │   ├── skills/                 ← Grid con filtros por categoría y nivel
            │   ├── experience/             ← Timeline expandible
            │   ├── projects/               ← Cards con filtros por tipo
            │   ├── certifications/         ← Certificaciones + logros
            │   ├── pdf-certifications/     ← Listado bajo demanda y visor modal (dialog siempre en DOM)
            │   └── how-it-works/           ← Stack actualizado, flujo de 9 pasos y diagrama
            ├── ai-chat/                    ← Chat flotante con IA simulada
            └── shared/
                ├── components/
                │   ├── nav/                ← Navbar sticky con hamburger desde 900px
                │   ├── admin-panel/        ← Acceso, panel lateral y ajustes de sesión
                │   ├── edit-profile/       ← Drawer coordinador y pestañas standalone
                │   ├── section-title/      ← Encabezado reutilizable de sección
                │   ├── empty-state/        ← Estado vacío con título y subtítulo
                │   ├── badge/              ← Chip de estado/nivel
                │   ├── tag-chip/           ← Botón de filtro seleccionable
                │   ├── cookie-banner/      ← Banner de consentimiento de cookies
                │   └── visit-counter/      ← Contador de visitas único (solo para admin)
                ├── directives/
                │   ├── scroll-reveal.directive.ts    ← Animación de entrada por scroll
                │   ├── drag-list.directive.ts        ← Reordenamiento con drag & drop nativo
                │   ├── input-filter.directive.ts     ← Filtro de caracteres configurado
                │   └── tooltip.directive.ts          ← Tooltip accesible
                └── pipes/
                    └── translate.pipe.ts   ← Resolución de claves i18n desde LanguageService
```

---

## Endpoints API

| Método | Endpoint | Descripción | Acceso |
|--------|----------|-------------|--------|
| `GET` | `/health` | Estado del servidor | Público |
| `GET` | `/api/profile` | Perfil completo (sin visitas ni IDs) | Público |
| `GET` | `/api/profile/personal` | Info personal + bio | Público |
| `GET` | `/api/profile/skills` | Skills — `?category=frontend\|backend\|devops\|tools\|soft` | Público |
| `GET` | `/api/profile/experience` | Experiencia — `?current=true` | Público |
| `GET` | `/api/profile/projects` | Proyectos — `?featured=true`, `?category=web\|api\|mobile\|oss` | Público |
| `GET` | `/api/profile/certifications` | Certificaciones + logros | Público |
| `GET` | `/api/profile/academic` | Formación académica | Público |
| `GET` | `/api/profile/pdf-certifications` | Metadatos públicos de certificados PDF | Público |
| `GET` | `/api/profile/visits` | Total de visitas únicas | Admin |
| `POST` | `/api/profile/visit` | Registra una visita consentida con cookie firmada — `{ cookieConsent: true }` | Público (rate limit) |
| `PUT` | `/api/profile` | Guarda perfil completo (validado con Zod) | Admin |
| `POST` | `/api/profile/skills` | Agrega un skill | Admin |
| `POST` | `/api/profile/experience` | Agrega una experiencia | Admin |
| `POST` | `/api/profile/projects` | Agrega un proyecto | Admin |
| `POST` | `/api/profile/certifications` | Agrega una certificación | Admin |
| `POST` | `/api/profile/academic` | Agrega entrada académica | Admin |
| `POST` | `/api/profile/avatar` | Sube y procesa el avatar (máx. 2 MB, redimensiona a 480×480) | Admin |
| `POST` | `/api/profile/pdf-certifications` | Sube un PDF (máx. 7.5 MB, valida magic bytes) | Admin |
| `DELETE` | `/api/profile/pdf-certifications/:id` | Elimina un certificado | Admin |
| `POST` | `/api/auth/login` | Inicia sesión — `{ password }` | Público (rate limit) |
| `GET` | `/api/auth/session` | Valida el token activo | Admin |
| `POST` | `/api/auth/logout` | Cierra la sesión | Admin |
| `GET` | `/api/ai/ask` | Consulta al asistente IA — `?query=texto` | Público (rate limit) |

Admin = requiere header `x-admin-token` con el token de sesión activo.

---

## Seguridad

| Medida | Dónde |
|--------|-------|
| Usuarios no-root en contenedores | `backend/Dockerfile` (`appuser`), `frontend/Dockerfile` (`nginx`) |
| Comparación de contraseña timing-safe | `auth.controller.js` (`crypto.timingSafeEqual`) |
| Validación de esquema con Zod | `profile.controller.js` — `updateProfile` y cada endpoint granular |
| Enlaces skill ↔ experiencia/proyecto íntegros | `profile.controller.js` — cada `skillId` de una experiencia o proyecto debe existir en las skills del perfil resultante; si no, responde 400 con un mensaje accionable |
| Rate limit en login | 5 intentos / 15 min por IP (`auth.routes.js`) |
| Rate limit en IA | 30 consultas / min por IP (`ai.routes.js`) |
| Cabeceras HTTP de seguridad | `nginx.conf` — `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `HSTS` |
| CSP contra handlers inline | `nginx.conf` — `script-src-attr 'none'`; Angular sirve el CSS global sin `onload` inline |
| CORS restrictivo | `cors.middleware.js` — solo orígenes en `FRONTEND_URL` + localhost:4200; orígenes rechazados reciben 403 |
| Proyección pública filtrada | `public-profile.js` — oculta colecciones con `visible: false` y datos privados |
| Visitantes deduplicados y firmados | `profile.controller.js` — cookie HttpOnly firmada, consentimiento backend y 20 solicitudes / 10 min |
| Sesión admin única compartida | `admin-session.repository.js` — SQL Server guarda el hash del token y expiración; JSON queda limitado a una instancia |
| Token admin fuera de localStorage | `AuthService` — `sessionStorage`; no es HttpOnly y requiere prevenir XSS |
| Magic bytes validados en PDF | `pdf-certification.controller.js` — verifica `%PDF-` |
| Caché SQL invalidada tras escrituras | `sqlserver-profile.repository.js` — perfil, visitas y colecciones usan datos inmediatos |
| Concurrencia optimista | `ProfileState.EditVersion` / `editVersion` — respuestas HTTP 409 ante escrituras obsoletas |
| Avatar con errores específicos | `profile.controller.js` — 413 por tamaño, 400/415 por archivo o MIME inválido |
| Superficies públicas y administrativas separadas | Funnel público `443` usa `8080`; Serve privado del tailnet `8443` enruta al panel administrativo `8081` |
| Origen administrativo permitido | `admin-origin.middleware.js` — operaciones críticas requieren un origen en `ADMIN_FRONTEND_URL` |
| Expiración corta de sesión | `auth.controller.js` — TTL configurable por `ADMIN_SESSION_TTL_MS` (30 minutos por defecto) |
| Auditoría administrativa mínima | `admin-audit.js` — fecha, operación y resultado sin contraseñas, tokens ni datos personales |
| Persistencia escalable | JSON se limita a una instancia; SQL Server es obligatorio para despliegues con más de una réplica |
| Chat limitado | `AiChatComponent` conserva como máximo 50 mensajes para evitar crecimiento ilimitado de memoria |
| Trust proxy restringido | `TRUST_PROXY` acepta proxies concretos o rangos; el backend no acepta todos los proxies por defecto |

Con `PROFILE_STORAGE=sqlserver`, ejecuta en orden las migraciones `001`–`005`
antes de iniciar el backend. La `005` añade la columna `Evidence` en `cv.Skills`,
las tablas de unión `cv.SkillExperienceLinks`/`cv.SkillProjectLinks` (claves foráneas
en cascada) y las vistas de lectura `cv.vw_Skills`, `cv.vw_Experience` y `cv.vw_Projects`
que agregan enlaces y evidencia con `FOR JSON PATH`. La cuenta SQL de la aplicación necesita permisos
de lectura de `cv.SchemaMigrations` y DML sobre `cv.AdminSession`; la ejecución
de migraciones corresponde a una cuenta con permisos DDL.

---

## Flujo de datos

```
profile.repository.js  (caché en memoria para JSON; readCached TTL 60s para SQL)
     │
     ├── lee/escribe en JSON o SQL Server (esquema cv)
     │
     ▼
Express Controller  ──→  validación Zod + filtros por query params
     │
     ▼  HTTP GET /api/profile
ProfileStore (Angular)
     │  signal<Profile>
     ├──▶ App muestra loader durante la consulta y error con opción de reintento
     ├──▶ LanguageService aplica traducciones del perfil con fallback al original
     ├──▶ computed() skills filtrados por categoría y nivel
     ├──▶ computed() proyectos filtrados por tipo
     └──▶ computed() experiencia, formación y certificaciones ordenadas
                │
                ▼
        Feature Components  ──→  leen signals, renderizan UI y estados vacíos

Visitante acepta cookies
     │
     ▼  POST /api/profile/visit  { cookieConsent: true }
Express  ──→  SQL: registerVisit() directo en UserVisitors + ProfileState
             JSON: update() del repositorio
             Cookie HttpOnly firmada para deduplicar el visitante

Visitante se acerca a Certificaciones PDF
     │
     ▼  GET /api/profile/pdf-certifications
PdfCertificationStore  ──→  obtiene metadatos bajo demanda (IntersectionObserver)
     │
     ▼  selecciona certificado
Visor PDF  ──→  <dialog> permanece en DOM (evita WeakSet error); iframe con SafeResourceUrl

Administrador inicia sesión
     │
     ▼  POST /api/auth/login  { password }
Express  ──→  timing-safe compare + rate limit + token UUID en memoria
     │
     ├──▶ PUT /api/profile               guarda perfil (Zod validado)
     ├──▶ POST /api/profile/skills|experience|...  agrega elementos (Zod validado)
     └──▶ POST /api/profile/pdf-certifications     sube PDF

Usuario escribe en chat
     │
     ▼  GET /api/ai/ask?query=...  (rate limit 30/min)
ai.controller.js  ──→  readCached() TTL 60s + detección de intent por keywords
     │
     ▼  JSON { answer, confidence, mode }
AiChatComponent  ──→  muestra respuesta con animación de escritura

AdminPanelComponent
     └──▶ cargado con @defer(on idle) — chunk separado, no bloquea render inicial
```

En desarrollo, Angular (`:4200`) y Express (`:3000`) corren por separado.
En Docker Compose, Nginx (`:8080`) sirve el build estático y enruta `/api`, `/uploads` y `/health` al backend interno (`:3000`).
El puerto público del frontend está limitado a `127.0.0.1:8080`; Tailscale Funnel publica esa superficie por HTTPS en `443`. El proxy administrativo escucha en `127.0.0.1:8081` y Tailscale Serve lo ofrece solo al tailnet por HTTPS en `8443`.
El perfil JSON y los archivos subidos se montan desde el host para que persistan al recrear contenedores.

---

## Secciones del frontend

| # | Sección | Componente | Interactividad |
|---|---------|------------|----------------|
| 01 | Hero | `HeroComponent` | Animación fadeInUp, enlaces de contacto y CV de dos páginas; abre el diálogo de impresión para guardar como PDF, también en móviles |
| 02 | Sobre mí | `AboutComponent` | Bio y puntos destacados |
| 03 | Formación académica | `EducationComponent` | Tarjetas giratorias de altura fija, con scroll interno solo cuando el contenido excede el espacio visible |
| 04 | Skills | `SkillsComponent` | Filtros combinables por categoría y nivel (Básico, Intermedio, Avanzado y Experto); grid ordenada de Experto a Básico; línea "Aplicada en" con referencias derivadas de los enlaces `skillIds` de experiencias y proyectos (el nombre visible sale de la empresa o del proyecto real) que hacen scroll suave a la sección correspondiente, y evidencia en texto para habilidades sin referencias; estado vacío |
| 05 | Experiencia | `ExperienceComponent` | Timeline expandible, estado vacío |
| 06 | Proyectos | `ProjectsComponent` | Tarjetas estáticas de altura fija con scroll interno cuando el contenido excede el espacio; descripción, tecnologías, estado y enlaces visibles |
| 07 | Certificaciones | `CertificationsComponent` | Certificaciones y logros con empty states |
| 08 | Certificaciones PDF | `PdfCertificationsComponent` | Carga bajo demanda; visor modal en escritorio y apertura directa en móviles para compatibilidad con el lector PDF del navegador |
| 09 | Cómo funciona | `HowItWorksComponent` | Stack actualizado con sesión administrativa compartida y seguridad Nginx; flujo de 9 pasos que incluye concurrencia optimista, rutas separadas Funnel/Serve y Angular :4200 como servidor de desarrollo; diagrama adaptable que se apila cuando el ancho disponible no permite mostrar todos los nodos |
| — | Chat IA | `AiChatComponent` | Panel flotante, mensajes y URLs largas ajustados a la burbuja, Enter para enviar |
| — | Panel admin | `AdminPanelComponent` | Diferido `@defer(on idle)`; editor con formato, listas y alineación izquierda, centrada, derecha y justificada; pestañas desplazables; chips de "Habilidades aplicadas" en cada tarjeta de experiencia y proyecto que guardan los enlaces `skillIds` (con preselección sembrada desde las tecnologías del elemento) |
| — | Navbar | `NavComponent` | Sticky, hamburger desde 900px, scroll independiente en móvil y tooltip del idioma de destino |
| — | Favicon | `favicon.svg` / `favicon.ico` | Identidad `<RJPC/>` con respaldo para navegadores antiguos |

---

## Idiomas

La barra de navegación alterna entre `ES` / `EN` con un botón de texto en negritas.
La preferencia se guarda en `localStorage` (`cv-language`) y actualiza el atributo `lang` del documento.

La opción **Descargar CV en PDF** del encabezado prepara un documento independiente en tamaño A4,
con contenido del perfil limitado para caber en un máximo de dos páginas. El navegador abre el
diálogo de impresión de ese documento; selecciona **Guardar como PDF** para descargarlo. No se
exporta ni imprime la página del portafolio.

- **Textos de UI**: `frontend/src/app/i18n/es.json` y `en.json`; resueltos con `TranslatePipe`.
- **Contenido del perfil**: las traducciones en inglés se guardan en las tablas `cv.*Translations` y se aplican sobre el contenido actual del perfil; los campos sin traducción conservan el original. `CV_Dinamico-insert-en.sql` actualiza las traducciones iniciales, incluida la evidencia EN de las skills en `cv.SkillsTranslations`. Nombres propios, tagline, nombres de habilidades, empresas y títulos académicos no se traducen; la evidencia textual de una habilidad sí se traduce al inglés (columna `cv.Skills.Evidence` para el texto base). Los enlaces entre habilidades y experiencia/proyectos se editan como chips en las tarjetas de experiencia y proyecto (`skillIds`), se persisten en JSON dentro del propio ítem y en SQL en las tablas de unión `cv.SkillExperienceLinks`/`cv.SkillProjectLinks`; las referencias "Aplicada en" de cada habilidad se derivan de esos enlaces y no se persisten.

---

## IA Simulada

El motor en `ai.controller.js` detecta intención por keywords normalizados (sin tildes, minúsculas) y responde con datos actuales del repositorio. Usa `readCached()` con TTL de 60 s en SQL Server para evitar queries en cada petición.

| Palabras clave | Responde sobre |
|----------------|----------------|
| `hola`, `hi`, `hey` | Saludo + instrucciones |
| `skill`, `tecnolog`, `stack` | Skills con nivel avanzado/experto |
| `experiencia`, `trabajo`, `empresa` | Puesto actual + historial |
| `proyecto`, `portafolio` | Proyectos destacados |
| `estudio`, `carrera`, `formaci` | Formación académica |
| `certif`, `aws`, `scrum` | Certificaciones y logros |
| `pdf`, `visor pdf` | Certificados PDF y gestión admin |
| `logro`, `premio`, `hackathon` | Logros y reconocimientos |
| `contacto`, `email`, `linkedin` | Datos de contacto |
| `quien`, `bio`, `sobre` | Presentación general |
| `angular`, `frontend` | Skills frontend y experiencia |
| `node`, `backend`, `api` | Skills backend y stack del proyecto |
| `visitas`, `cookies` | Contador con consentimiento |
| `admin`, `panel admin` | Sesión única y protección |
| `arquitectura`, `como funciona` | Stack y funciones actuales |
| `desplegad`, `despliegue` | Indica que el despliegue está pendiente |
| `ia simulada`, `chatbot`, `openai` | Explica el motor de intents |
| `signal`, `store`, `reactivo` | Arquitectura de estado Angular |
| `tema`, `dark`, `paleta` | Sistema de temas dinámico |

> No realiza llamadas a OpenAI ni Gemini. La arquitectura está preparada para integrarlo.

---

## Comandos

### Desarrollo local

```powershell
# Instalar todas las dependencias (una sola vez)
npm run install:all

# Levantar backend (3000) + frontend (4200) en paralelo
npm run dev

# Solo backend
npm run start:backend

# Solo frontend
npm run start:frontend

# Lint
npm run lint
npm run lint:fix

# Tests del backend (37 tests con Node test runner nativo)
npm test --prefix backend

# Build del frontend (también sirve como verificación de tipos TypeScript)
npm run build --prefix frontend
```

### Docker Compose local

El `.env` raíz configura el almacenamiento y las credenciales para Docker.
El `backend/.env` configura el entorno de desarrollo local con `localhost` como servidor SQL.

```powershell
# Primera vez o para aplicar cambios de código
docker compose up -d --build

# Apagar sin borrar datos
docker compose stop

# Encender contenedores detenidos (sin reconstruir)
docker compose start

# Si se ejecutó "docker compose down" anteriormente
docker compose up -d

# Aplicar cambios de .env
docker compose up -d --force-recreate

# Estado y health
docker compose ps
Invoke-WebRequest http://localhost:8080/health

# Logs
docker compose logs -f --tail=100

# Apagar y eliminar contenedores (datos del host permanecen)
docker compose down
```

Los cambios del panel admin se guardan directamente en SQL y no requieren reconstruir.
SQL Server corre como servicio del host: `docker compose stop` no lo detiene.

#### Acceso público y privado con Tailscale

Tailscale Funnel publica el sitio en `https://rjpacheco.tail972651.ts.net/` y lo enruta a `http://127.0.0.1:8080`, la superficie pública.
Tailscale Serve ofrece `https://rjpacheco.tail972651.ts.net:8443/` solo dentro del tailnet y lo enruta a `http://127.0.0.1:8081`, la superficie administrativa. Funnel permanece en `443` y no publica el panel admin.
SQL Server no se publica. CORS permite los orígenes configurados en `FRONTEND_URL` y `ADMIN_FRONTEND_URL`.

Para que el sitio remoto funcione, la PC debe estar encendida con Docker Desktop y Tailscale activos.
Si configuras `FRONTEND_URL` en `.env`, incluye exactamente los orígenes que usarán los navegadores y recrea el backend. Si cambia el dominio Tailscale, actualiza esos orígenes también.

#### Encender después de apagar la PC

Abre Docker Desktop e inicia sesión/conecta Tailscale. En PowerShell, desde la raíz del proyecto:

```powershell
# Levantar frontend y backend
docker compose up -d

# Asegurar la ruta pública de Tailscale
tailscale funnel --bg 8080

# Asegurar la ruta administrativa privada del tailnet
tailscale serve --bg --https=8443 http://127.0.0.1:8081

# Verificar contenedores y API pública
docker compose ps
Invoke-WebRequest http://localhost:8080/health
tailscale funnel status
tailscale serve status
```

Comparte únicamente `https://rjpacheco.tail972651.ts.net/` con visitantes. La ruta `:8443` requiere acceso al tailnet y es para administración. El propietario actualizará desde la interfaz el enlace público guardado en el perfil; ese cambio aún debe revalidarse.

#### Respaldo

```powershell
# Respaldo SQL (PowerShell con permisos de backup)
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$sqlBackupDir = Join-Path $env:ProgramFiles 'Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\Backup'
$backup = Join-Path $sqlBackupDir "LaboratorioDocker-$stamp.bak"
$safeBackup = $backup.Replace("'", "''")
sqlcmd -S . -E -b -Q "BACKUP DATABASE [LaboratorioDocker] TO DISK=N'$safeBackup' WITH COPY_ONLY, INIT, CHECKSUM, COMPRESSION; RESTORE VERIFYONLY FROM DISK=N'$safeBackup' WITH CHECKSUM;"

# Respaldo JSON + uploads (detiene brevemente el backend)
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupDir = Join-Path (Split-Path -Parent (Get-Location)) "backups\cv-dinamico-$stamp"
New-Item -ItemType Directory -Path $backupDir | Out-Null
docker compose stop backend
try {
  Copy-Item backend\src\data\profile.json (Join-Path $backupDir 'profile.json')
  Compress-Archive -Path backend\public\uploads\* -DestinationPath (Join-Path $backupDir 'uploads.zip')
} finally {
  docker compose start backend
}
Get-FileHash (Join-Path $backupDir 'profile.json'), (Join-Path $backupDir 'uploads.zip') -Algorithm SHA256
```

#### Importación JSON → SQL

```powershell
# Dry-run (no escribe en la base)
docker compose run --rm --no-deps backend npm run db:import

# Importar (solo tras revisar el dry-run y tener respaldo)
docker compose run --rm --no-deps backend npm run db:import -- --apply
```

---

## Stack tecnológico

| Capa | Tecnología | Notas |
|------|------------|-------|
| Frontend | Angular 20 | Standalone components, Signals, `@defer` |
| Lenguaje | TypeScript | Strict mode |
| Estado | Signals + `computed()` | Angular nativo, sin RxJS para estado global |
| Estilos | SCSS + BEM + CSS Variables | Dark/light theme dinámico |
| Backend | Express.js 4 | CommonJS, Zod para validación |
| Runtime | Node.js 22 | |
| Base de datos | SQL Server (esquema `cv`) | JSON como fallback/rollback |
| Orquestación | Docker Compose + Nginx | Usuario no-root, puerto 8080 |
| Calidad | ESLint + SonarJS + Husky + Commitlint | CI con GitHub Actions |
| Acceso remoto | Tailscale Funnel + Serve | Funnel HTTPS público hacia `8080`; Serve HTTPS privado del tailnet hacia el panel admin `8081` |

---

## Buenas prácticas aplicadas

- **Caché en repositorio** — JSON: en memoria, invalidado en cada `write`. SQL: `readCached()` con TTL 60 s.
- **Validación de esquema** — Zod en `updateProfile` y todos los endpoints de escritura granular.
- **Seguridad en contenedores** — procesos no-root, cabeceras HTTP de seguridad (CSP, X-Frame-Options, etc.).
- **Sesión admin única** — `createAuthController()` encapsula `activeToken` en un closure; `timingSafeEqual` para contraseñas.
- **Rate limit doble** — login (5/15 min) + IA (30/min) con `express-rate-limit`.
- **`@defer(on idle)`** — `AdminPanelComponent` en chunk separado; no bloquea el LCP.
- **Dialog en DOM** — el `<dialog>` del visor PDF permanece montado para evitar el bug de `WeakSet` del `IframeVisibilityNotifier`.
- **Navbar responsive** — hamburger activo desde 900 px; menú móvil con scroll independiente y tooltip que indica el idioma al que cambiará.
- **Standalone components** — sin módulos Angular; imports explícitos por componente.
- **`@if` / `@for`** — flujo de control nativo de Angular 17+.
- **BEM** — para todos los estilos; CSS Variables globales; sin `ngClass` / `ngStyle`.
- **Pipeline CI** — GitHub Actions ejecuta tests, lint y build en cada push/PR a `main`.
- **Tests frontend** — 22 specs (Jasmine/Karma) cubriendo `ProfileStore`, `AuthService` y `TranslatePipe`.
- **Rollbacks SQL documentados** — instrucciones de `DROP` en orden inverso en cada migración.
