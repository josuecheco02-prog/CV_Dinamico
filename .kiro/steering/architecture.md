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
│   │   │   ├── auth.controller.js          # Token en memoria, timing-safe compare
│   │   │   ├── pdf-certification.controller.js
│   │   │   └── profile.controller.js       # CRUD perfil + validación zod
│   │   ├── middlewares/
│   │   │   ├── async-handler.js
│   │   │   ├── auth.middleware.js          # Valida x-admin-token
│   │   │   └── cors.middleware.js
│   │   ├── repositories/
│   │   │   ├── profile.repository.js       # Fábrica: selecciona JSON o SQL según PROFILE_STORAGE
│   │   │   └── sqlserver-profile.repository.js
│   │   ├── routes/
│   │   │   ├── ai.routes.js               # Rate limit 30 req/min
│   │   │   ├── auth.routes.js             # Rate limit 5 intentos/15 min
│   │   │   └── profile.routes.js
│   │   ├── services/
│   │   │   └── profile-import.service.js  # Importador JSON → SQL (dry-run + apply)
│   │   └── data/profile.json              # Fuente de verdad en modo JSON
│   ├── database/migrations/
│   │   ├── 001-create-profile-schema.sql
│   │   └── 002-create-profile-translations.sql
│   └── tests/                             # 13 tests con node --test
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

El repositorio SQL hace un `DELETE + INSERT` completo en cada `update()`. Esto es correcto para cambios de perfil; para el contador de visitas es excesivo (pendiente de optimizar, ver MEJORAS.md §2.4).

## Seguridad implementada

- Contenedores no-root (`appuser` / `nginx`)
- Comparación de contraseña con `timingSafeEqual`
- Rate limit: login (5/15 min), IA (30/min)
- Validación de esquema con `zod` en `updateProfile`
- Cabeceras HTTP: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `CSP`
- CORS restrictivo con lista de orígenes configurables
- `userId` truncado a 450 chars para consistencia JSON/SQL
