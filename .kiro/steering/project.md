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
- Al instalar dependencias en backend, usa versiones exactas (`"zod": "3.24.4"`, no `"^3.24.4"`).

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
npm test --prefix backend         # 13 tests con Node test runner nativo
npm run build --prefix frontend   # Compilación Angular (verifica tipos TS)
```
