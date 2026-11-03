# CV Interactivo

> Full Stack · Angular 20 + Express.js · Asistente IA simulado · Administración de perfil

---

## Estructura del proyecto

```
perfil/
├── package.json                        ← Scripts raíz (dev, lint, install:all)
├── .gitignore
├── eslint.config.mjs                   ← Reglas ESLint para backend, TypeScript y templates Angular
├── .husky/                             ← Validaciones pre-commit, commit-msg y pre-push
├── .vscode/                            ← Ajustes y extensión recomendada para ESLint
│
├── backend/
│   ├── package.json                    ← Scripts y dependencias del API
│   ├── .env                            ← PORT, FRONTEND_URL, ADMIN_PASSWORD
│   ├── src/
│       ├── app.js                      ← Bootstrap Express y archivos estáticos
│       ├── data/
│       │   └── profile.json            ← Fuente de datos (simula BD)
│       ├── controllers/
│       │   ├── profile.controller.js   ← Lógica de endpoints de perfil
│       │   ├── pdf-certification.controller.js ← Gestión de certificados PDF
│       │   ├── auth.controller.js      ← Sesión única de administración
│       │   └── ai.controller.js        ← Motor de IA simulada
│       ├── routes/
│       │   ├── profile.routes.js
│       │   ├── auth.routes.js
│       │   └── ai.routes.js
│       └── middlewares/
│           ├── auth.middleware.js      ← Protección de rutas administrativas
│           └── cors.middleware.js
│   └── tests/
│       └── auth.test.js                ← Pruebas de sesión, rate limit y PDFs
│
└── frontend/
    └── src/
        ├── environments/
        │   └── environment.ts          ← baseUrl API
        ├── styles.scss                 ← Variables CSS, reset, utilidades
        └── app/
            ├── app.ts                  ← Componente raíz
            ├── app.html
            ├── app.scss
            ├── app.config.ts           ← provideHttpClient, provideRouter
            ├── app.routes.ts
            ├── core/
            │   ├── models/
            │   │   └── profile.model.ts     ← Interfaces TypeScript completas
            │   └── services/
            │       ├── profile.store.ts     ← Estado reactivo del perfil
            │       ├── auth.service.ts      ← Sesión de administrador
            │       └── pdf-certification.store.ts ← API y carga de certificados
            ├── features/
            │   ├── hero/                    ← Sección intro, avatar, social links
            │   ├── about/                   ← Bio + formación académica
            │   ├── skills/                  ← Grid con filtros por categoría
            │   ├── experience/              ← Timeline expandible
            │   ├── projects/               ← Cards con filtros por tipo
            │   ├── certifications/          ← Certificaciones + logros
            │   ├── pdf-certifications/      ← Listado bajo demanda y visor PDF
            │   └── how-it-works/            ← Stack y flujo de datos
            ├── ai-chat/                     ← Chat flotante con IA
            └── shared/
                ├── components/
                    ├── nav/                 ← Navbar sticky + menú mobile
                    ├── admin-panel/         ← Acceso y ajustes de administración
                    ├── edit-profile/        ← Edición de perfil y carga de PDFs
                    ├── section-title/       ← Encabezado reutilizable de sección
                    ├── empty-state/         ← Estado vacío reutilizable con título y subtítulo
                    ├── badge/               ← Chip de estado/nivel
                    └── tag-chip/            ← Botón de filtro seleccionable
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

El panel de administración admite una sola sesión activa. Los cambios al perfil
y las operaciones protegidas de PDFs requieren el token de esa sesión. Se permiten
cinco intentos fallidos por IP cada 15 minutos. Los PDFs se limitan a 7.5 MB; el
archivo se guarda en `backend/public/uploads/certifications/` y sus metadatos en
`backend/src/data/profile.json`.

---

## Flujo de datos

```
profile.json
     │
     ▼
Express Controller  ──→  filtra por query params
     │
     ▼  HTTP GET /api/profile
ProfileStore (Angular)
     │  signal<Profile>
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

---

## Secciones del frontend

| # | Sección | Componente | Interactividad |
|---|---------|------------|----------------|
| 01 | Hero | `HeroComponent` | Animación fadeInUp, scroll indicator |
| 02 | Sobre mí | `AboutComponent` | Bio + cards de educación hover |
| 03 | Skills | `SkillsComponent` | Filtro por categoría y estado vacío reutilizable |
| 04 | Experiencia | `ExperienceComponent` | Timeline expandible y estado vacío |
| 05 | Proyectos | `ProjectsComponent` | Filtro por tipo, cards con links y estado vacío por categoría |
| 06 | Certificaciones | `CertificationsComponent` | Certificaciones y logros con empty states |
| 07 | Certificaciones PDF | `PdfCertificationsComponent` | Carga bajo demanda, estado vacío y visor modal |
| 08 | Cómo funciona | `HowItWorksComponent` | Stack, flujo, sesión admin y PDFs |
| — | Chat IA | `AiChatComponent` | FAB flotante, typing indicator, Enter para enviar |
| — | Panel admin | `AdminPanelComponent` | Acceso, panel lateral, ajustes y cierre de sesión |
| — | Navbar | `NavComponent` | Navegación sticky y menú mobile |

---

## Idiomas

La interfaz permite cambiar entre español e inglés desde el selector ES/EN de la
barra de navegación. La preferencia se guarda en `localStorage` (`cv-language`)
y actualiza el atributo `lang` del documento. Los textos de interfaz se mantienen
en `frontend/src/app/i18n/es.json` y `frontend/src/app/i18n/en.json`; las plantillas
usan `TranslatePipe` para resolverlos. El contenido editable del perfil continúa
mostrándose en el idioma guardado en el perfil.

---

## IA Simulada

El motor de IA en `ai.controller.js` detecta la intención de la consulta por coincidencia de keywords normalizados (sin tilde, minúsculas) y responde con información real del `profile.json`.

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
| Datos | JSON (profile.json) | — |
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
