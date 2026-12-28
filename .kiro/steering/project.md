# Instrucciones del proyecto — CV Interactivo

## Descripción general

CV interactivo full-stack compuesto por:
- **Backend**: API REST con Node.js/Express — `backend/`
- **Frontend**: SPA con Angular 20 (Signals, standalone components) — `frontend/`
- **Orquestación**: Docker Compose con healthcheck — `compose.yml`
- **Almacenamiento configurable**: JSON local (`src/data/profile.json`) o SQL Server (esquema `cv`)

---

## Decisiones del proyecto

- Mantén baja la complejidad cognitiva y aplica responsabilidad única. Prefiere cambios pequeños y directos; evita abstracciones o dependencias sin necesidad.
- En Angular, usa Signals para estado reactivo y `computed()` para valores derivados, siguiendo los patrones existentes en `ProfileStore`.
- Mantén sincronizados el comportamiento y la documentación: revisa y actualiza `README.md` en cada cambio funcional; actualiza "Cómo funciona" cuando el cambio afecte la interfaz, el flujo de datos, la arquitectura o las capacidades descritas. No documentes funciones que aún no existen.
- No agregues configuración ni afirmes que existe un despliegue hasta que se solicite explícitamente; el despliegue es un paso futuro.
- Al instalar o actualizar dependencias en backend, conserva versiones exactas en el `package.json`; evita rangos con `^` y actualizaciones no solicitadas.
- Conserva los cambios de código dentro del repositorio salvo autorización explícita para modificar infraestructura, Tailscale, SQL Server, contenedores o servicios externos.
- Las pruebas de seguridad y pentesting se limitan al entorno local autorizado. No pruebes producción ni hagas escaneo activo sin autorización expresa.
- No cambies Tailscale Funnel o Serve; solicita autorización antes de modificar enlaces o red.
- Revisa y actualiza `README.md` en cada cambio funcional o arquitectónico.
- No documentes funciones, despliegues, configuraciones ni integraciones que todavía no estén implementados.
- Usa `actions/checkout@v5` y `actions/setup-node@v5` en `.github/workflows/ci.yml`.
- Después de agregar o corregir integraciones Docker, valida el bloque YAML y la sintaxis Bash del workflow.
- Para CI con Compose y perfiles JSON, prepara permisos de escritura sobre `backend/src/data` y `backend/public/uploads` antes de levantar los contenedores.

---

## Reglas funcionales que deben preservarse

- El contador de visitas y su total **solo** son visibles/consultables por el administrador autenticado. Registrar una visita requiere consentimiento de cookies.
- Solo se permite **una sesión de administrador activa**; las operaciones de administración deben seguir protegidas por autenticación (`x-admin-token`).
- Los certificados PDF son visibles para visitantes, pero su carga y eliminación requieren autenticación de administrador.
- La IA del proyecto es **simulada** y debe responder con datos actuales del perfil y funcionalidades implementadas. No afirmes que usa un proveedor externo ni inventes datos.
- Los `userId` se truncan a 450 caracteres antes de persistir para mantener consistencia entre el repositorio JSON y SQL Server.

---

## Stack y convenciones

### Backend
- Node.js 22, Express 4, CommonJS (`require`/`module.exports`)
- Validación de entradas con `zod`
- Rate limiting con `express-rate-limit`
- Comparaciones sensibles con `crypto.timingSafeEqual`
- Archivos estáticos servidos desde `backend/public/uploads/`
- Tests con el runner nativo de Node (`node --test`) en `backend/tests/`

### Frontend
- Angular 20, TypeScript, standalone components
- Estado global en `ProfileStore` (`signal<Profile | null>`)
- i18n: español (default) + inglés vía traducciones en el modelo y JSON en `src/app/i18n/`
- Estilos: CSS custom properties para temas dinámico (dark/light + colores personalizables)
- Build target: `production,docker` genera `environment.docker.ts` con `api: '/api'`

### Infraestructura
- Contenedores corren como usuarios no-root (`appuser` en backend, `nginx` en frontend)
- Nginx sirve la SPA y hace proxy a `/api/`, `/uploads/`, `/health`
- Cabeceras de seguridad HTTP configuradas en `nginx.conf`

---

## Validación

Ejecuta la validación enfocada relacionada con el cambio:

```sh
npm run lint                      # ESLint sobre backend/src y frontend/src
npm test --prefix backend         # Tests con Node test runner nativo
npm run build --prefix frontend   # Compilación Angular (verifica tipos TS)
```

Para cambios de CI o Docker Compose también ejecuta:

```sh
docker compose config
```

---

## Formato de commits (Conventional Commits)

Todos los commits deben seguir el formato:

```
<tipo>(<scope>): <asunto en minúsculas, sin punto final>
```

**Tipos permitidos:**

| Tipo | Cuándo usarlo |
|------|---------------|
| `feat` | Nueva funcionalidad visible para el usuario |
| `fix` | Corrección de un bug |
| `refactor` | Cambio de código que no corrige un bug ni añade funcionalidad |
| `perf` | Mejora de rendimiento |
| `style` | Cambios de formato, espaciado o estilos visuales sin lógica |
| `test` | Añadir o corregir tests |
| `docs` | Solo documentación (README, comentarios, steering) |
| `chore` | Tareas de mantenimiento (dependencias, configuración de herramientas) |
| `ci` | Cambios en pipelines de CI/CD o scripts de automatización |
| `revert` | Revertir un commit anterior |

**Scopes sugeridos:** `backend`, `frontend`, `api`, `auth`, `ai`, `profile`, `pdf`, `nav`, `docker`, `nginx`, `sql`, `ci`, `deps`, `tests`, `i18n`, `theme`

**Reglas:**
- El asunto **empieza en minúscula**
- Sin punto final
- Máximo 100 caracteres en la primera línea
- Usar el idioma del cambio (español o inglés, consistente en el PR)

**Ejemplos válidos:**
```
feat(auth): añade comparación timing-safe en login
fix(nav): aumenta breakpoint del hamburger a 900px
refactor(profile): encapsula activeToken en fábrica createAuthController
perf(sql): agrega readCached con ttl de 60s en repositorio sql server
test(frontend): añade specs para profilestore, authservice y translatepipe
docs: actualiza readme con stack de seguridad y endpoints granulares
ci: añade workflow de github actions con jobs de test, lint y build
chore(deps): mueve @angular/cdk a package.json del frontend
fix(docker): corrige permisos de nginx para usuario no-root en puerto 8080
```

**Ejemplos inválidos** (commitlint los rechazará):
```
Fix bug en nav              ← tipo en mayúscula, sin scope
feat: Añade login.          ← asunto empieza en mayúscula y tiene punto final
update frontend stuff       ← sin tipo ni scope
FEAT(auth): nuevo token     ← tipo en mayúscula
```
