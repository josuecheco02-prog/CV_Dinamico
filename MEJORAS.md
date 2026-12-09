# Análisis de Mejoras — CV Interactivo

> Revisión técnica del proyecto al 06/11/2026.  
> Cubre seguridad, arquitectura, calidad de código, rendimiento y mantenibilidad.

---

## Índice

1. [Seguridad](#1-seguridad)
2. [Calidad de código y arquitectura](#2-calidad-de-código-y-arquitectura)
3. [Rendimiento](#3-rendimiento)
4. [Mantenibilidad y DevOps](#4-mantenibilidad-y-devops)
5. [Frontend](#5-frontend)
6. [Base de datos](#6-base-de-datos)
7. [Resumen priorizado](#7-resumen-priorizado)

---

## 1. Seguridad

### 1.1 Dockerfiles sin usuario no-root ✅

**Problema:** Los procesos de Node.js (backend) y Nginx (frontend) corrían como `root` dentro del contenedor.

**Aplicado en `backend/Dockerfile`:**
```dockerfile
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser \
    && chown -R appuser:appgroup /app
USER appuser
```

**Aplicado en `frontend/Dockerfile`:**
```dockerfile
RUN chown -R nginx:nginx /usr/share/nginx/html
USER nginx
```

---

### 1.2 Comparación de contraseña sin timing-safe ✅

**Problema:** `auth.controller.js` comparaba la contraseña con `!==` y aplicaba `.trim()`.

**Aplicado en `auth.controller.js`:** Reemplazado por `crypto.timingSafeEqual` con función `safeCompare`. Eliminado el `.trim()`.

```js
const safeCompare = (a, b) => {
  try {
    return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch {
    return false;
  }
};
```

---

### 1.3 Mensaje de error CORS expone el origen ✅

**Problema:** El mensaje de error exponía el origen bloqueado en la respuesta HTTP.

**Aplicado en `cors.middleware.js`:** Mensaje genérico `"CORS: origen no permitido"`.

---

### 1.4 Sin rate limit en `/api/ai/ask` ✅

**Problema:** El endpoint público de IA no tenía throttling.

**Aplicado en `ai.routes.js`:** `express-rate-limit` con 30 consultas/minuto por IP.

```js
const aiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas consultas. Intenta de nuevo en un momento." },
});
```

---

### 1.5 Sin validación de esquema en `updateProfile` ✅

**Problema:** `PUT /api/profile` aceptaba cualquier JSON sin validar estructura ni tipos.

**Aplicado en `profile.controller.js`:** Instalado `zod@3.24.4`. Se definió `UpdateProfileSchema` que refleja todas las interfaces TypeScript del frontend (`profile.model.ts`). El endpoint retorna `400` con detalle de errores si el payload no cumple el esquema.

---

### 1.6 Cabeceras de seguridad HTTP ausentes en Nginx ✅

**Problema:** `nginx.conf` no enviaba ninguna cabecera de seguridad.

**Aplicado en `frontend/nginx.conf`:**

```nginx
add_header X-Frame-Options           "SAMEORIGIN"                        always;
add_header X-Content-Type-Options    "nosniff"                           always;
add_header Referrer-Policy           "strict-origin-when-cross-origin"   always;
add_header Permissions-Policy        "camera=(), microphone=(), geolocation=()" always;
add_header Content-Security-Policy   "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'self';" always;
# HSTS dejado comentado hasta configurar HTTPS:
# add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

> `'unsafe-inline'` en `style-src` es necesario porque Angular genera estilos inline en tiempo de ejecución. Scripts se sirven desde `'self'`.

---

### 1.7 `userId` sin límite de longitud en repositorio SQL ✅

**Problema:** Un `userId` más largo que 450 caracteres rompía la inserción en SQL Server (límite de `NVarChar(450)` en columnas con índice único) y podría contar al mismo usuario como nuevo.

**Aplicado:**
- `profile.controller.js`: trunca a 450 caracteres antes de entrar al sistema, garantizando que JSON y SQL almacenen siempre el mismo valor.
- `sqlserver-profile.repository.js`: aplica la misma constante `SQL_USER_ID_MAX = 450` como defensa en profundidad al escribir en la tabla `UserVisitors`.

---

## 2. Calidad de código y arquitectura

### 2.1 Funciones de controllers no registradas en el router ✅

**Problema:** `addSkill`, `addExperience`, `addProject`, `addCertification`, `addAcademic` estaban exportadas pero sin ruta registrada — código muerto.

**Aplicado (opción B):**
- `profile.controller.js`: `addItemToArray` ahora valida el body con el schema zod correspondiente por array (`ADD_ITEM_SCHEMAS`) antes de persistir. Responde `201` en éxito.
- `profile.routes.js`: 5 endpoints `POST` registrados con `requireAuth`:

```
POST /api/profile/skills          → requireAuth → addSkill
POST /api/profile/experience      → requireAuth → addExperience
POST /api/profile/projects        → requireAuth → addProject
POST /api/profile/certifications  → requireAuth → addCertification
POST /api/profile/academic        → requireAuth → addAcademic
```

---

### 2.2 `activeToken` como variable de módulo global ✅

**Problema:** `activeToken` era estado compartido a nivel de módulo, acoplando todos los imports al mismo singleton sin posibilidad de aislamiento.

**Aplicado en `auth.controller.js`:** El estado se encapsula dentro de `createAuthController()`. El módulo exporta `createAuthController()` — una sola instancia, misma API pública (`login`, `logout`, `validateToken`). `auth.middleware.js` no requirió ningún cambio.

---

### 2.3 Repositorio JSON con lectura síncrona ✅

**Problema:** `read()` hacía `readFileSync` en cada request, bloqueando el event loop.

**Aplicado en `profile.repository.js`:** Caché en memoria `let cache = null` inicializado en la primera lectura e invalidado/actualizado en cada `write` exitoso. El event loop ya no se bloquea en requests sucesivos; el archivo solo se lee una vez al arrancar (o tras un reinicio).

---

### 2.4 `replaceProfile` hace delete total en SQL Server para cualquier update ✅

**Problema:** Registrar una visita disparaba un DELETE + INSERT completo de todas las tablas.

**Aplicado:**
- `sqlserver-profile.repository.js`: nuevo método `registerVisit(userId)` que ejecuta una sola transacción `SERIALIZABLE` tocando únicamente `UserVisitors` y `ProfileState`.
- `profile.controller.js`: usa `profileRepository.registerVisit()` cuando el método existe (SQL Server) y cae al `update()` genérico en caso contrario (JSON). Sin cambio de interfaz para el resto del sistema.

---

## 3. Rendimiento

### 3.1 El controller de IA lee el perfil en cada request ✅

**Problema:** `GET /api/ai/ask` llamaba a `repository.read()` en cada consulta.

**Aplicado:**
- `sqlserver-profile.repository.js`: nuevo método `readCached()` con TTL de 60 s (IIFE con closure privado). Solo actualiza el caché cuando expira.
- `ai.controller.js`: usa `repository.readCached()` si existe (SQL Server), cae a `repository.read()` si no (JSON — que ya tiene su propio caché en memoria permanente desde 2.3).

---

### 3.2 SPA sin lazy loading de rutas ✅

**Problema:** `AdminPanelComponent` se incluía en el bundle inicial aunque la mayoría de visitantes nunca abre el panel de administración.

**Aplicado en `app.html`:** `@defer (on idle)` — Angular genera un chunk separado para `AdminPanelComponent` y sus dependencias (`EditProfileComponent`, `ThemePickerComponent`, `FormsModule`). El chunk se descarga cuando el hilo principal está libre, sin bloquear el LCP. El import en `app.ts` se mantiene con comentario explicativo — Angular lo requiere para la verificación de tipos en tiempo de compilación.

---

## 4. Mantenibilidad y DevOps

### 4.1 Sin pipeline CI/CD ✅

**Aplicado:** `.github/workflows/ci.yml` con tres jobs paralelos en cada push/PR a `main`:
- `backend-test` — `npm ci` + `npm test` en Node 22
- `lint` — `npm run lint` sobre backend/src y frontend/src
- `frontend-build` — `ng build --configuration production,docker` (verificación de tipos TypeScript)

Los tres jobs usan caché de `npm` para acelerar las ejecuciones sucesivas.

---

### 4.2 Hook pre-push no ejecuta tests ✅

**Aplicado en `.husky/pre-push`:**
```sh
npm run lint
npm test --prefix backend
```

---

### 4.3 Sin tests en el frontend (0% cobertura) ✅

**Aplicado:** 3 archivos spec con 21 tests en total, todos pasando en ChromeHeadless.

| Archivo | Tests | Qué cubre |
|---|---|---|
| `translate.pipe.spec.ts` | 4 | Fallback de clave, traducción existente, string vacío |
| `auth.service.spec.ts` | 6 | Inicio sin sesión, restore session, 401, setSession, logout, login POST |
| `profile.store.spec.ts` | 11 | Estado inicial, load(), idempotencia, error, filtros de skills/projects, setProfile, updateAvatar, normalizeSections, sectionTag |

---

### 4.4 `@angular/cdk` declarado en `package.json` raíz ✅

**Aplicado:** Eliminado de `package.json` raíz. Añadido en `frontend/package.json` bajo `dependencies`.

---

### 4.5 Sin migraciones de rollback en base de datos ✅

**Aplicado:** Comentarios de rollback añadidos al final de ambas migraciones:
- `001-create-profile-schema.sql` — DROP de las 14 tablas y el esquema `cv` en orden inverso de FK
- `002-create-profile-translations.sql` — DROP de las 11 tablas de traducciones e idiomas

---

## 5. Frontend

### 5.1 `CookieConsentService` sin manejo de errores en `localStorage`

```ts
private readStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
```

---

### 5.2 Sin opción de rechazo en el banner de cookies

Añadir `decline()` y botón de revocación en el footer.

---

### 5.3 Interval del countdown no destruido en `AdminPanelComponent`

```ts
ngOnDestroy() { clearInterval(this.countdown); }
```

---

### 5.4 Traducción hardcoded campo a campo en `ProfileStore`

Centralizar en un mapa `TRANSLATABLE_FIELDS` para reducir el acoplamiento entre código y migraciones SQL.

---

## 6. Base de datos

### 6.1 Sin índices en columnas de filtrado frecuente

```sql
CREATE INDEX IX_Skills_Category    ON [cv].[Skills]      ([Category]);
CREATE INDEX IX_Skills_IsVisible   ON [cv].[Skills]      ([IsVisible]);
CREATE INDEX IX_Experience_Current ON [cv].[Experience]  ([IsCurrent]);
CREATE INDEX IX_Projects_Featured  ON [cv].[Projects]    ([IsFeatured]);
```

---

### 6.2 Fechas almacenadas como `NVarChar`

Migrar a `DATE` o añadir CHECK de formato ISO si se necesitan strings flexibles.

---

## 7. Resumen priorizado

| # | Área | Problema | Impacto | Esfuerzo | Estado |
|---|------|----------|---------|---------|--------|
| 🔴 | Seguridad | Sin usuario no-root en Dockerfiles | Alto | Bajo | ✅ |
| 🔴 | Seguridad | Sin rate limit en `/api/ai/ask` | Alto | Bajo | ✅ |
| 🔴 | Seguridad | `updateProfile` sin validación de esquema | Alto | Medio | ✅ |
| 🔴 | Seguridad | Cabeceras HTTP de seguridad en Nginx | Alto | Bajo | ✅ |
| 🟠 | Seguridad | Comparación de contraseña no timing-safe | Bajo-Medio | Bajo | ✅ |
| 🟠 | Seguridad | Mensaje de error CORS expone origen | Bajo | Bajo | ✅ |
| 🟠 | Calidad | `userId` sin límite de longitud en SQL | Medio | Bajo | ✅ |
| 🟠 | Calidad | Funciones de controller no registradas en router | Medio | Bajo | ✅ |
| 🟠 | Calidad | `activeToken` como estado global de módulo | Medio | Bajo | ✅ |
| 🟡 | DevOps | Sin pipeline CI/CD | Medio | Medio | ✅ |
| 🟡 | DevOps | Tests frontend en 0% | Medio | Alto | ✅ |
| 🟡 | DevOps | Pre-push sin ejecución de tests | Bajo | Bajo | ✅ |
| 🟡 | Rendimiento | Caché en memoria para repositorio JSON | Bajo | Bajo | ✅ |
| 🟡 | BD | `replaceProfile` total en SQL para visitas | Bajo | Medio | ✅ || 🟢 | Frontend | `CookieConsentService` sin try/catch | Bajo | Bajo | pendiente |
| 🟢 | Frontend | Sin opción de rechazo de cookies | Bajo | Bajo | pendiente |
| 🟢 | Frontend | Countdown sin `clearInterval` en destroy | Bajo | Bajo | pendiente |
| 🟢 | BD | Sin índices en columnas de filtrado | Bajo | Bajo | pendiente |
| 🟢 | BD | Fechas como `NVarChar` | Bajo | Alto | pendiente |
| 🟢 | Mantenib. | `@angular/cdk` en package.json raíz | Bajo | Bajo | ✅ |
| 🟢 | Mantenib. | Sin migraciones de rollback | Bajo | Bajo | ✅ |

> **Leyenda:** 🔴 Alta prioridad · 🟠 Media · 🟡 Recomendable · 🟢 Mejora futura
