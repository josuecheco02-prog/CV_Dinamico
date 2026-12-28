---
inclusion: auto
name: architecture
description: Arquitectura del proyecto, capas de código, flujo de datos y patrones clave. Activar cuando se trabaje con repositorios, controllers, servicios Angular o la estructura de carpetas.
---

# Arquitectura del proyecto

## Estructura de carpetas

```
perfil/
├── backend/
│   ├── src/
│   │   ├── app.js                          # Punto de entrada, middlewares, graceful shutdown
│   │   ├── controllers/
│   │   │   ├── ai.controller.js            # IA simulada por detección de keywords
│   │   │   ├── auth.controller.js          # Sesión única, hashing y timing-safe compare
│   │   │   ├── pdf-certification.controller.js
│   │   │   └── profile.controller.js       # CRUD perfil + validación zod
│   │   ├── middlewares/
│   │   │   ├── async-handler.js
│   │   │   ├── auth.middleware.js          # Valida x-admin-token
│   │   │   ├── admin-origin.middleware.js  # Restringe operaciones administrativas por origen
│   │   │   └── cors.middleware.js
│   │   ├── repositories/
│   │   │   ├── profile.repository.js       # Fábrica: selecciona JSON o SQL según PROFILE_STORAGE
│   │   │   ├── sqlserver-profile.repository.js
│   │   │   └── admin-session.repository.js # Sesión única en memoria o SQL Server
│   │   ├── routes/
│   │   │   ├── ai.routes.js               # Rate limit 30 req/min
│   │   │   ├── auth.routes.js             # Rate limit 5 intentos/15 min
│   │   │   └── profile.routes.js
│   │   ├── services/
│   │   │   ├── profile-import.service.js  # Importador JSON → SQL (dry-run + apply)
│   │   │   └── transactional-file.service.js
│   │   └── data/profile.json              # Fuente de verdad en modo JSON
│   ├── database/migrations/
│   │   ├── 001-create-profile-schema.sql
│   │   ├── 002-create-profile-translations.sql
│   │   ├── 003-profile-edit-version.sql
│   │   └── 004-admin-session.sql
│   └── tests/                             # Node test runner
└── frontend/
    └── src/app/
        ├── core/
        │   ├── models/profile.model.ts    # Interfaces TypeScript + normalizeSections
        │   └── services/
        │       ├── profile.store.ts       # signal<Profile> + computed derivados
        │       ├── auth.service.ts        # sessionStorage, restoreSession
        │       ├── theme.service.ts       # localStorage, dark/light + colores
        │       ├── language.service.ts    # dynamic import de JSON i18n
        │       └── pdf-certification.store.ts
        ├── features/                      # Componentes de cada sección del CV
        └── shared/                        # Componentes, directivas y pipes reutilizables
```

## Flujo de datos

```
[JSON / SQL Server]
      ↓
profile.repository (fábrica)
      ↓
controllers (validación zod en updateProfile)
      ↓
Express routes (rate limit, auth middleware)
      ↓
GET /api/profile → signal<Profile> en ProfileStore
      ↓
computed() → skills, projects, experience, sections (filtrados/ordenados)
      ↓
Componentes Angular (lectura directa del store)
```

## Repositorio configurable

La variable `PROFILE_STORAGE` selecciona el repositorio al iniciar:
- `json` (default): Lee/escribe `src/data/profile.json` con escritura atómica (`.tmp` + `rename`).
- `sqlserver`: Pool de conexiones mssql, transacciones `SERIALIZABLE`, esquema `cv`.

El repositorio SQL persiste perfil y colecciones con transacciones. Las visitas tienen operaciones específicas para deduplicar `userId` sin reemplazar el perfil completo.

La sesión administrativa usa:
- memoria local cuando `PROFILE_STORAGE=json`;
- tabla `cv.AdminSession` compartida cuando `PROFILE_STORAGE=sqlserver`.

Solo debe existir una sesión activa. El backend acepta el token en `x-admin-token` y verifica su hash en el repositorio configurado.

## Seguridad implementada

- Contenedores no-root (`appuser` / `nginx`)
- Comparación de contraseña con `timingSafeEqual`
- Rate limit: login (5/15 min), IA (30/min)
- Validación de esquema con `zod` en `updateProfile`
- Cabeceras HTTP: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`
- CORS restrictivo con lista de orígenes configurables
- `userId` truncado a 450 chars para consistencia JSON/SQL
- Operaciones administrativas protegidas por origen y autenticación
- Concurrencia optimista mediante `editVersion`; conflictos devueltos como HTTP 409
- Certificados PDF visibles públicamente; alta y eliminación protegidas
- Visitas privadas para administradores y registro exclusivo con consentimiento de cookies

## CI y Docker Compose

El workflow `.github/workflows/ci.yml` ejecuta tests backend, lint, build y tests frontend, build de imágenes y integración Compose.

- Rama activa de CI: `master`
- Node.js: 22
- Acciones vigentes: `actions/checkout@v5`, `actions/setup-node@v5`
- La integración prepara permisos de datos JSON antes de iniciar Compose
- El script Bash debe mantener una función `expect_status` y mensajes explícitos ante fallos
