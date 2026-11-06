# CV Interactivo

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
│
├── backend/
│   ├── package.json                    ← Scripts y dependencias del API
│   ├── .env                            ← PORT, FRONTEND_URL, ADMIN_PASSWORD
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── database/
│   │   └── migrations/
│   │       ├── 001-create-profile-schema.sql ← Esquema relacional cv
│   │       └── 002-create-profile-translations.sql ← Traducciones relacionadas por entidad e idioma
│   ├── src/
│   │   ├── app.js                      ← Bootstrap Express y archivos estáticos
│   │   ├── data/
│   │   │   └── profile.json            ← Fuente JSON de respaldo/rollback
│   │   ├── repositories/
│   │   │   ├── profile.repository.js   ← Selección y configuración del repositorio
│   │   │   └── sqlserver-profile.repository.js ← Adaptador SQL Server (esquema cv)
│   │   ├── controllers/
│   │   │   ├── profile.controller.js   ← Lógica de endpoints de perfil
│   │   │   ├── pdf-certification.controller.js ← Gestión de certificados PDF
│   │   │   ├── auth.controller.js      ← Sesión única de administración
│   │   │   └── ai.controller.js        ← Motor de IA simulada
│   │   ├── routes/
│   │   │   ├── profile.routes.js
│   │   │   ├── auth.routes.js
│   │   │   └── ai.routes.js
│   │   └── middlewares/
│   │       ├── auth.middleware.js      ← Protección de rutas administrativas
│   │       ├── async-handler.js        ← Errores de controladores asíncronos
│   │       └── cors.middleware.js
│   └── tests/
│       ├── auth.test.js                ← Pruebas de sesión, rate limit y PDFs
│       ├── ai.controller.test.js       ← Prueba de lectura actual del perfil por la IA
│       ├── profile.repository.test.js  ← Prueba de persistencia JSON
│       ├── profile.repository.config.test.js ← Validación de configuración SQL
│       └── sqlserver-profile.repository.test.js ← Contrato de lectura relacional
│
└── frontend/
    ├── Dockerfile
    ├── .dockerignore
    ├── nginx.conf                      ← SPA y proxy de API/uploads en Compose
    └── src/
        ├── environments/
        │   ├── environment.ts              ← API para desarrollo
        │   └── environment.docker.ts       ← API relativa detrás de Nginx
        ├── styles.scss                     ← Variables CSS, reset, utilidades
        └── app/
            ├── app.ts                      ← Componente raíz y carga del perfil
            ├── app.html
            ├── app.scss
            ├── app.config.ts               ← provideHttpClient, provideRouter
            ├── app.routes.ts
            ├── core/
            │   ├── models/
            │   │   └── profile.model.ts    ← Interfaces TypeScript completas
            │   └── services/
            │       ├── profile.store.ts    ← Estado reactivo del perfil
            │       ├── auth.service.ts      ← Sesión de administrador
            │       └── pdf-certification.store.ts ← API y carga de certificados
            ├── features/
            │   ├── hero/                   ← Sección intro, avatar, social links
            │   ├── about/                  ← Bio + formación académica
            │   ├── skills/                 ← Grid con filtros por categoría
            │   ├── experience/             ← Timeline expandible
            │   ├── projects/                ← Cards con filtros por tipo
            │   ├── certifications/         ← Certificaciones + logros
            │   ├── pdf-certifications/     ← Listado bajo demanda y visor PDF
            │   └── how-it-works/           ← Stack y flujo de datos
            ├── ai-chat/                    ← Chat flotante con IA
            └── shared/
                ├── components/
                │   ├── nav/                ← Navbar sticky + menú mobile
                │   ├── admin-panel/        ← Acceso y ajustes de administración
                │   ├── edit-profile/       ← Drawer coordinador y pestañas standalone de edición de perfil/PDF
                │   ├── section-title/      ← Encabezado reutilizable de sección
                │   ├── empty-state/         ← Estado vacío reutilizable con título y subtítulo
                │   ├── badge/              ← Chip de estado/nivel
                │   └── tag-chip/           ← Botón de filtro seleccionable
                └── directives/
                    └── input-filter.directive.ts ← Filtro reutilizable de entrada
```

---

## Endpoints API

| Método | Endpoint | Descripción | Query params |
|--------|----------|-------------|--------------|
| `GET` | `/health` | Estado del servidor | — |
| `GET` | `/api/profile` | Perfil completo | — |
| `GET` | `/api/profile/personal` | Info personal + bio | — |
| `GET` | `/api/profile/skills` | Skills | `?category=frontend\|backend\|devops\|tools\|soft` |
| `GET` | `/api/profile/experience` | Experiencia laboral | `?current=true` |
| `GET` | `/api/profile/projects` | Proyectos | `?featured=true`, `?category=web\|api\|mobile\|oss` |
| `GET` | `/api/profile/certifications` | Certificaciones + logros | — |
| `GET` | `/api/profile/academic` | Formación académica | — |
| `GET` | `/api/profile/visits` | Consulta el total de visitas únicas (requiere token admin) | Header: `x-admin-token` |
| `POST` | `/api/profile/visit` | Registra una visita tras aceptar cookies; no devuelve el total | JSON: `userId` |
| `PUT` | `/api/profile` | Guarda el perfil (requiere token admin) | JSON: perfil actualizado |
| `GET` | `/api/profile/pdf-certifications` | Metadatos públicos de certificados PDF | — |
| `POST` | `/api/profile/pdf-certifications` | Sube un PDF (requiere token admin; máximo 7.5 MB) | multipart: `pdf`, `name`, `issuer`, `date` |
| `DELETE` | `/api/profile/pdf-certifications/:id` | Elimina un certificado (requiere token admin) | — |
| `POST` | `/api/auth/login` | Inicia sesión de administración | JSON: `password` |
| `GET` | `/api/auth/session` | Valida el token de sesión actual | Header: `x-admin-token` |
| `POST` | `/api/auth/logout` | Cierra la sesión (requiere token admin) | Header: `x-admin-token` |
| `GET` | `/api/ai/ask` | Consulta al asistente IA | `?query=texto` |

`GET /api/profile` no incluye los metadatos de los certificados PDF. La sección
pública solicita el listado cuando se aproxima a la pantalla; los archivos se
sirven desde `/uploads/certifications/:id.pdf`.

El panel de administración admite una sola sesión activa. Cada pestaña
individual del editor conserva sus campos originales y ofrece campos adicionales
en inglés solo para el contenido traducible: rol y ubicación personales, resumen
y puntos destacados, descripciones académicas, de experiencia y de proyectos,
logros de experiencia, títulos y descripciones de reconocimientos, y etiquetas de
sección. Los nombres propios y etiquetas que deben mantenerse intactos —nombre y
tagline personales, título e institución académicos, skills, empresa y rol,
nombre de proyecto, nombre y emisor de certificaciones y certificados PDF— no
tienen campos de traducción y se muestran igual en ambos idiomas. Si una
traducción no está disponible o queda vacía, se conserva el contenido original.
Los cambios al perfil y las operaciones protegidas de PDFs requieren el token de
esa sesión. Desde el
panel se puede agregar, editar, ocultar, eliminar y reordenar la formación
académica, además de gestionar las demás secciones del perfil. Las listas con más
de dos elementos editables permiten contraer o expandir cada elemento o el grupo
completo. Se permiten cinco intentos fallidos por IP cada 15 minutos. Los PDFs se
limitan a 7.5 MB; el
archivo se guarda en `backend/public/uploads/certifications/` y sus metadatos en
el repositorio configurado (JSON o SQL Server). El editor mantiene el drawer, las
pestañas y el guardado en un componente coordinador; cada pestaña es un componente
standalone. Los botones primario/secundario y las tarjetas ordenables son
componentes reutilizables parametrizados; las pestañas comparten lógica de
borrador, reordenamiento, colapso y visibilidad.
Los campos de texto multilínea usan CKEditor 5 con negrita, cursiva, subrayado
y listas; el formato se conserva como HTML y se muestra en el perfil con la
sanitización integrada de Angular. El texto editable y la barra de herramientas
se adaptan a los colores del tema claro u oscuro. Esta integración usa la distribución
self-hosted bajo GPL (`licenseKey: 'GPL'`), por lo que su uso debe cumplir los
términos de esa licencia.

---

## Flujo de datos

```
profile.repository.js
     │
     ├── lee/escribe en el repositorio configurado (JSON o SQL Server)
     │
     ▼
Express Controller  ──→  filtra por query params y conserva el contrato HTTP
     │
     ▼  HTTP GET /api/profile
ProfileStore (Angular)
     │  signal<Profile>
     ├──▶ App muestra loader durante la consulta y error con opción de reintento
     ├──▶ LanguageService selecciona traducciones del perfil con fallback al original
     ├──▶ computed() skills filtrados por categoría
     ├──▶ computed() proyectos filtrados por tipo
     └──▶ computed() experiencia ordenada por fecha
                │
                ▼
        Feature Components  ──→  leen signals, renderizan UI y estados vacíos reutilizables

Visitante se acerca a Certificaciones PDF
     │
     ▼  GET /api/profile/pdf-certifications
PdfCertificationStore  ──→  obtiene metadatos bajo demanda
     │
     ▼  selecciona certificado
Visor PDF  ──→  solicita el archivo y bloquea el scroll del fondo

Administrador inicia sesión
     │
     ▼  POST /api/auth/login
Express  ──→  limita intentos y mantiene un token activo
     │
     ├──▶ PUT /api/profile                       guarda cambios del perfil
     └──▶ POST /api/profile/pdf-certifications   sube certificados

Usuario escribe en chat
     │
     ▼  GET /api/ai/ask?query=...
ai.controller.js  ──→  detección de intent por keywords
     │
     ▼  JSON { answer, confidence, mode }
AiChatComponent  ──→  muestra respuesta con animación
```

En desarrollo, Angular y Express corren por separado. En Docker Compose,
Nginx sirve el build estático y enruta `/api`, `/uploads` y `/health` al backend.
El perfil JSON y los archivos subidos se montan desde el proyecto para que
persistan al recrear contenedores.

El backend accede a los datos mediante el repositorio seleccionado por
`PROFILE_STORAGE`: `json` usa `profile.json` y `sqlserver` usa el esquema
relacional `cv`. En este entorno Compose SQL Server está activo; JSON permanece
intacto como fuente de rollback.

---

## Secciones del frontend

| # | Sección | Componente | Interactividad |
|---|---------|------------|----------------|
| 01 | Hero | `HeroComponent` | Animación fadeInUp, scroll indicator y enlaces de contacto (GitHub, LinkedIn, portafolio, correo y teléfono) solo cuando hay datos |
| 02 | Sobre mí | `AboutComponent` | Bio y puntos destacados |
| 03 | Formación académica | `EducationComponent` | Sección independiente, tarjetas con detalle hover y orden configurable |
| 04 | Skills | `SkillsComponent` | Filtro por categoría y estado vacío reutilizable |
| 05 | Experiencia | `ExperienceComponent` | Timeline expandible y estado vacío |
| 06 | Proyectos | `ProjectsComponent` | Filtro por tipo, descripciones largas con scroll (sin girar la tarjeta al desplazarse), links y estado vacío por categoría |
| 07 | Certificaciones | `CertificationsComponent` | Certificaciones y logros con empty states |
| 08 | Certificaciones PDF | `PdfCertificationsComponent` | Carga bajo demanda, estado vacío y visor modal |
| 09 | Cómo funciona | `HowItWorksComponent` | Stack, flujo de datos y diagrama de arquitectura que se apila en móvil para mostrar Angular antes de Docker |
| — | Chat IA | `AiChatComponent` | Panel sobre los controles flotantes, typing indicator y Enter para enviar |
| — | Panel admin | `AdminPanelComponent` | Acceso, panel lateral, ajustes y cierre de sesión |
| — | Navbar | `NavComponent` | Navegación sticky y menú mobile con scroll independiente |

---

## Idiomas

La barra de navegación muestra un botón de texto en negritas, sin fondo ni
borde en estado normal. Al pasar el cursor, muestra un fondo translúcido con
desenfoque y esquinas redondeadas; la sombra del texto aparece solo en hover:
blanca en tema oscuro y negra en tema claro. El texto usa el color de contraste
del tema y al pasar el cursor cambia al color primario. El botón indica el idioma
al que cambiará: `EN` cuando la interfaz está en español y `ES` cuando está en
inglés. Al presionarlo alterna entre ambos idiomas. La preferencia se guarda en
`localStorage` (`cv-language`) y actualiza el atributo `lang` del documento. Los
textos de interfaz se mantienen en
`frontend/src/app/i18n/es.json` y `frontend/src/app/i18n/en.json`; las plantillas
usan `TranslatePipe` para resolverlos. Las propiedades usan nombres breves en
camelCase ASCII, por ejemplo `cambiarEs`, y deben coincidir entre ambos archivos.
Los textos dinámicos traducibles del perfil se capturan manualmente en los campos
de inglés de cada pestaña individual del panel; el idioma activo selecciona el
texto inglés disponible y cada campo vacío conserva como fallback el contenido
original en español. Los nombres propios y campos designados para conservarse
idénticos no se traducen. No se generan traducciones automáticas.

---

## IA Simulada

El motor de IA en `ai.controller.js` detecta la intención de la consulta por coincidencia de keywords normalizados (sin tilde, minúsculas) y responde con información actual obtenida a través del repositorio seleccionado. JSON continúa como valor predeterminado si no se configura `PROFILE_STORAGE`; el Compose local actualmente usa SQL Server.

**Intents disponibles:**

| Palabras clave | Responde sobre |
|----------------|----------------|
| `hola`, `hi`, `hey` | Saludo + instrucciones |
| `skill`, `tecnolog`, `stack` | Skills principales del perfil |
| `experiencia`, `trabajo`, `empresa` | Puesto actual + historial |
| `proyecto`, `portafolio` | Proyectos destacados |
| `estudio`, `carrera`, `formaci` | Formación académica |
| `certif`, `aws`, `scrum` | Certificaciones y certificados PDF |
| `pdf`, `visor pdf` | Visor público y gestión administrativa de certificados PDF |
| `logro`, `premio`, `hackathon` | Logros y reconocimientos |
| `contacto`, `email`, `linkedin` | Datos de contacto |
| `quien`, `bio`, `sobre` | Presentación general |
| `angular`, `frontend` | Habilidades frontend y experiencia relacionada |
| `node`, `backend`, `api` | Habilidades backend del perfil y stack de esta aplicación |
| `visitas`, `cookies` | Registro con consentimiento y contador visible solo para el admin |
| `admin`, `panel admin` | Sesión única y gestión del perfil |
| `arquitectura`, `como funciona la pagina` | Stack y funciones actuales, sin afirmar un despliegue configurado |
| `desplegad`, `despliegue` | Indica que el despliegue sigue pendiente |

> El chat actual es una IA simulada por intents y palabras clave; no realiza llamadas a OpenAI ni Gemini.

---

## Comandos

### Docker Compose local

El laboratorio local ejecuta frontend y backend con el almacenamiento definido
en `.env`. En este equipo `PROFILE_STORAGE=sqlserver`; Docker alcanza SQL Server
mediante `host.docker.internal:1433`. El perfil ya se importó y verificó en
`LaboratorioDocker`. El 2026-11-03 se sincronizó JSON desde SQL para actualizar
la ruta relativa del avatar y conservar las visitas más recientes; el dry-run
confirmó `matches=true`. El rollback de solo lectura a JSON se probó y después
se restauró SQL como almacenamiento activo. Si hay escrituras nuevas en SQL,
vuelve a ejecutar el dry-run y reconcilia antes de cambiar de fuente; SQL sigue
siendo la fuente activa y autoritativa.

1. Si todavía no existe `.env`, copia `.env.example` y define una contraseña
   administrativa única. No sobrescribas un `.env` ya configurado ni lo subas.
2. Ejecuta:

```powershell
docker compose up --build -d
```

3. Abre `http://localhost:8080`. Nginx sirve Angular y pasa las rutas de la API
   y los archivos al backend; el puerto del backend no se publica en el host.
4. Para detener los servicios sin borrar los datos:

```powershell
docker compose down
```

El JSON y `backend/public/uploads` se enlazan desde el proyecto y permanecen
en el host. No uses `docker compose down -v` como limpieza rutinaria.

#### Acceso privado con Tailscale

El acceso remoto aprobado es solo a la web del CV desde la PC Windows y un
celular. SQL Server no debe ser accesible desde esos dispositivos ni desde
Internet. Los dispositivos se administrarán desde la consola oficial de
Tailscale, separada del panel administrador del CV; no se guardarán claves ni
tokens de Tailscale en `.env` ni en SQL.

Tailscale está conectado en la PC y el celular autorizado. Serve publica el
frontend mediante HTTPS privado en
[https://rjpacheco.tail972651.ts.net/](https://rjpacheco.tail972651.ts.net/),
con proxy únicamente a `http://127.0.0.1:8080`. La prueba local al endpoint
`/health` devolvió HTTP 200. Compose conserva el puerto ligado a localhost, el
backend continúa interno y SQL Server no forma parte del proxy; no se habilitó
Funnel ni se abrieron puertos o modificaron reglas del firewall.
Compose permite como origen de CORS el sitio local y el dominio HTTPS de
Tailscale. Si se cambia el dominio, actualiza `FRONTEND_URL` en `.env` como una
lista de orígenes separados por comas y recrea el backend.

La PC es el servidor de esta instalación: debe permanecer encendida, conectada
a Internet, con Docker Desktop y Tailscale funcionando. Si la PC o los
contenedores se detienen, el sitio remoto deja de responder. El servicio de
SQL Server es independiente de los contenedores: detener la aplicación no
detiene la base de datos.

El usuario confirmó que la página carga desde el celular con Tailscale
conectado. Aún falta verificar que SQL Server no sea accesible desde otros
dispositivos del tailnet ni desde dispositivos no autorizados. El acceso depende
de las políticas de miembros/dispositivos de Tailscale: autoriza solo
dispositivos de confianza y no compartas contraseñas, auth keys, tokens ni
claves privadas.

#### Operación habitual

Abre PowerShell en la carpeta raíz del proyecto. Los cambios hechos desde el
panel administrador se guardan inmediatamente en SQL y no requieren compilar.
Los cambios al código fuente sí requieren reconstruir la imagen. Si editas
`.env`, hay que recrear los contenedores para que reciban las variables nuevas.

```powershell
# Encender o reconstruir para aplicar cambios de código
docker compose up -d --build

# Apagar temporalmente la aplicación sin borrar datos
docker compose stop

# Volver a encender contenedores detenidos, sin reconstruir
docker compose start

# Si previamente se ejecutó "docker compose down"
docker compose up -d

# Aplicar cambios en .env recreando los contenedores
docker compose up -d --force-recreate

# Estado y health del stack
docker compose ps
Invoke-WebRequest http://localhost:8080/health

# Seguir logs o consultar las últimas líneas
docker compose logs -f --tail=100

# Apagar y eliminar los contenedores (los datos del host permanecen)
docker compose down
```

El backend tiene health check y Compose espera a que esté saludable antes de
iniciar el frontend. Si cambia `.env`, recrea los servicios para que reciban las
nuevas variables: `docker compose up -d --force-recreate`. No imprimas el
contenido de `.env` en logs o reportes.
Al ejecutar `docker compose stop` o `down`, el enlace de Tailscale seguirá
configurado pero no servirá la página hasta que el frontend vuelva a estar
activo. `docker compose stop` no apaga el servicio SQL Server de Windows.

Compose limita la memoria del backend a 512 MiB y la del frontend Nginx a
128 MiB. Son límites por contenedor, no reservan memoria y no limitan SQL Server,
que corre como servicio del host. Ajusta estos topes solo si las mediciones de
uso o los registros de OOM muestran que hace falta.

#### Respaldo y restauración

Las copias de JSON y uploads verificadas se guardan fuera del repositorio y de
los volúmenes Docker, en `..\backups\cv-dinamico-20261103`, relativo a la raíz
del proyecto.
La política acordada es manual: conserva los respaldos necesarios y elimina los
antiguos solo después de comprobar que existe otro respaldo válido. No hay
retención automática ni tarea programada.

El SQL Server local escribe los `.bak` en la carpeta de backups de la instancia,
bajo `$env:ProgramFiles\Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\Backup`.
Ese directorio lo administra el servicio SQL y no es una carpeta del proyecto.
El respaldo de etapa 6 se verificó y restauró desde esa ubicación. Conserva una
copia accesible para el operador antes de depender de ella como único respaldo.
Antes de reconciliar el JSON con SQL se guardó
`profile-before-reconciliation-20261103.json` en
`..\backups\cv-dinamico-20261103\operation-20261103-115314`; su SHA-256 es
`57F780E12B313F6AF0BAF80BE820FD926C25B262158CC5AB205AA07BE1643D0F`.

Para obtener un respaldo SQL completo, usa PowerShell con una cuenta Windows
con permiso de backup. El directorio debe ser escribible por la identidad del
servicio SQL Server; en este equipo es `NT Service\MSSQLSERVER`.

```powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$sqlBackupDir = Join-Path $env:ProgramFiles 'Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\Backup'
$backup = Join-Path $sqlBackupDir "LaboratorioDocker-$stamp.bak"
$safeBackup = $backup.Replace("'", "''")
sqlcmd -S . -E -b -Q "BACKUP DATABASE [LaboratorioDocker] TO DISK=N'$safeBackup' WITH COPY_ONLY, INIT, CHECKSUM, COMPRESSION; RESTORE VERIFYONLY FROM DISK=N'$safeBackup' WITH CHECKSUM;"
```

Respalda también los datos y archivos del host. Para que el JSON y los uploads
sean una copia consistente, detén brevemente el backend durante la copia; el
JSON puede no coincidir con SQL, así que conserva ambas fuentes y no las
sincronices automáticamente. Ejecuta este bloque desde PowerShell en la raíz
del proyecto; crea los respaldos en `..\backups`:

```powershell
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

El procedimiento probado de SQL restaura el `.bak` a una base **nueva** con
`RESTORE DATABASE ... WITH MOVE`; después verifica `cv.ProfileState` y los
conteos antes de eliminar exclusivamente esa base temporal. No restaures sobre
`LaboratorioDocker` para una prueba. Para recuperar operación, detén el backend,
restaura en una base verificada, actualiza `SQL_DATABASE` solo tras revisar los
datos y vuelve a crear el backend. No uses `WITH REPLACE` sin un respaldo actual
y una decisión explícita de sobrescritura.

Para los uploads, extrae `uploads.zip` a un directorio vacío y compara SHA-256
antes de copiarlo a `backend/public/uploads`. Conserva el `.zip` original. La
prueba local verificó los hashes de avatar y PDF restaurados en un directorio
temporal limpio.

### Preparación de SQL Server

- La base objetivo es `LaboratorioDocker`; el esquema de la aplicación es `cv`.
- El esquema `cv` con 13 tablas ya fue creado en `LaboratorioDocker`. El script
  `backend/database/migrations/001-create-profile-schema.sql` es idempotente;
  ejecútalo desde SSMS con una cuenta de administración de esquema solo para
  preparar otra base o reconstruir el laboratorio.
- Concede al usuario de aplicación permisos `SELECT`, `INSERT`, `UPDATE` y
  `DELETE` sobre el esquema `cv`; no uses esa cuenta para administrar el esquema.
- `.env.example` muestra las variables esperadas (`SQL_SERVER`, `SQL_PORT`,
  `SQL_DATABASE`, `SQL_USER`, `SQL_PASSWORD`). Introduce la contraseña solo en
  el `.env` local. Para certificado local autofirmado, habilita
  `SQL_TRUST_SERVER_CERTIFICATE=true` únicamente en este entorno de desarrollo.
- La selección de almacenamiento valida la configuración y falla explícitamente;
  no cambia a JSON si SQL falla. En el Compose local SQL está activo y la API
  pública ya pasó una verificación HTTP. El rollback a JSON se probó con
  solicitudes de solo lectura; las escrituras administrativas de prueba se
  omitieron por decisión del usuario.
- El usuario SQL de la aplicación tiene permisos `SELECT`, `INSERT`, `UPDATE` y
  `DELETE` comprobados en las 13 tablas originales del esquema `cv`. Tras la
  migración nueva, verifica que esos permisos cubran también las tablas de
  traducciones; una concesión a nivel de esquema las incluye automáticamente.
- `backend/database/migrations/002-create-profile-translations.sql` agrega el
  catálogo de idiomas y tablas de traducciones con claves foráneas a cada
  registro de contenido. Es aditiva: conserva las tablas y los datos actuales.
  Debe aplicarse una vez en la base SQL antes de iniciar la API con la versión
  que incluye traducciones; la aplicación verifica que la versión 2 esté
  registrada en `cv.SchemaMigrations`.
- Se importó el perfil en una transacción, con respaldo SQL verificado. Un
  dry-run posterior confirmó `initialized=true`, `matches=true` y la acción
  `already_imported_without_changes`. El 2026-11-03, tras sincronizar la ruta
  relativa del avatar y las visitas más recientes desde SQL a JSON, el dry-run
  volvió a confirmar `matches=true`; SQL no se modificó. Antes de futuros
  cambios de fuente, revisa el dry-run: no uses `--apply` para resolver
  automáticamente un conflicto.
- La instancia conectada es SQL Server 2025 Enterprise Evaluation, no Express.
  Los respaldos de esta etapa son manuales; no se configuró programación
  automática ni retención porque el host y los requisitos de operación aún no
  se han definido.

Para repetir la importación en otra base, respalda el JSON y los archivos
subidos. Ejecuta primero el dry-run (no escribe en la base) y revisa que los
conteos y el estado del destino sean los esperados:

```powershell
docker compose run --rm --no-deps backend npm run db:import
```

Solo después de revisar esa salida y contar con un respaldo, la importación
explícita se ejecuta con `--apply`. La operación es transaccional; si detecta un
perfil ya inicializado y diferente, no lo sobrescribe. Si coincide, no duplica
registros:

```powershell
docker compose run --rm --no-deps backend npm run db:import -- --apply
```

`backend/scripts/run-sqlserver-repository-check.js` valida CRUD, importación,
idempotencia, conflicto y filtros HTTP, y rechaza bases cuyo nombre no empiece
con `CVPerfilCrudTest_`. Ejecuta esa prueba únicamente contra una base temporal
vacía con ese prefijo; elimina todos sus datos como parte de la comprobación.

Para un cambio futuro del esquema: detén el backend, crea y verifica un backup,
aplica la migración versionada desde SSMS con una cuenta administrativa, y
confirma la versión en `cv.SchemaMigrations` antes de iniciar la aplicación.
Las migraciones no se ejecutan automáticamente durante el arranque. No edites
una migración ya aplicada; crea una nueva versión. Antes de importar JSON en una
base nueva, el dry-run debe mostrar `ready_to_import`; no uses `--apply` si
indica conflicto.

```bash
# Instalar todas las dependencias (una sola vez)
npm run install:all

# Levantar backend + frontend en paralelo
npm run dev
#  API  →  http://localhost:3000
#  App  →  http://localhost:4200

# Solo backend
npm run start:backend

# Solo frontend
npm run start:frontend

# Revisar el código con ESLint
npm run lint

# Aplicar automáticamente las correcciones disponibles
npm run lint:fix

# Ejecutar pruebas del backend
npm test --prefix backend

# Compilar el frontend
npm run build --prefix frontend
```

ESLint incluye las reglas recomendadas de SonarJS para detectar problemas comunes
de errores, mantenibilidad y seguridad en JavaScript, TypeScript y templates
Angular. VS Code puede mostrar los diagnósticos al escribir y ofrecer correcciones
al guardar; instala la extensión recomendada `dbaeumer.vscode-eslint`.

Husky ejecuta `npm run lint` antes de cada commit y cada push. Commitlint valida
el formato Conventional Commits antes de cada commit; usa asuntos en minúsculas,
por ejemplo `feat: agrega modo oscuro` o `fix(api): valida el perfil`. Para
habilitar los hooks después de clonar el proyecto, instala las dependencias de
la raíz con `npm install`.

---

## Stack tecnológico

| Capa | Tecnología | Versión |
|------|------------|---------|
| Frontend | Angular | 20.3.18 |
| Lenguaje | TypeScript | Strict |
| Estado | Signals + computed() | Angular nativo |
| Estilos | SCSS + BEM + CSS Variables | — |
| Backend | Express.js | 4.x |
| Runtime | Node.js | — |
| Datos | JSON predeterminado; SQL Server `cv` activo en Compose local | — |
| Orquestación | concurrently | 8.x |
| Calidad | ESLint + SonarJS + Husky + Commitlint | — |

---

## Buenas prácticas aplicadas

- **Carga inicial del perfil** con un GET; los filtros locales usan `computed()`. La lista PDF se consulta bajo demanda.
- **Signal store** centralizado (`ProfileStore`) — el perfil se actualiza en el estado compartido tras confirmación de la API
- **Standalone components** — sin módulos Angular, imports explícitos por componente
- **`input()` / `output()`** en lugar de decoradores `@Input` / `@Output`
- **`@if` / `@for`** (flujo de control nativo) — sin `*ngIf` ni `*ngFor`
- **CORS restrictivo** — solo permite el origen del frontend configurado en `.env`
- **Sesión admin única** — token en memoria, rutas protegidas y límite de intentos de acceso
- **Certificados PDF** — validación del archivo y carga de metadatos bajo demanda
- **Validación de entradas** — teléfono de 10 dígitos, filtro de caracteres configurado y límites de archivo
- **Validación en API** — longitud máxima de query, tipo y presencia verificados antes de procesar
- **Lint en flujo de trabajo** — ESLint en VS Code, pre-commit y pre-push; Commitlint en commit-msg
- **BEM** para todos los estilos, variables CSS globales, sin `ngClass` / `ngStyle`
