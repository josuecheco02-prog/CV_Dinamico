# TASK-FUNNEL-HARDEN-001 - Endurecer la exposición pública de Tailscale Funnel

## Estado

- Estado: Superficies Docker, Funnel y Serve revalidadas el 2026-12-12; actualización del enlace público del perfil pendiente del propietario
- Prioridad: Media-Alta
- Fecha: 2026-12-09
- Responsable: Propietario del entorno
- Entorno: Tailscale Funnel público, Serve privado del tailnet y Docker Compose local
- Alcance autorizado: solo `rjpacheco.tail972651.ts.net` y rutas locales asociadas

## Objetivo

Mantener disponible el portafolio mediante Tailscale Funnel sin exponer operaciones administrativas ni datos que no correspondan a visitantes.

## Restricciones

- No desactivar Tailscale Funnel.
- No probar otros dispositivos del tailnet.
- No publicar SQL Server ni el backend Express directamente.
- No realizar escaneo activo, carga intensiva ni cambios sobre datos reales.
- No guardar contraseñas, tokens o cookies en el código o evidencias.

## Estado actual observado

- Funnel público responde por HTTPS en `443`.
- Tailscale Serve ofrece `https://rjpacheco.tail972651.ts.net:8443/` solo dentro del tailnet y enruta a `127.0.0.1:8081`.
- Funnel enruta hacia `127.0.0.1:8080`.
- Docker publica `127.0.0.1:8080` (público) y `127.0.0.1:8081` (administrativo local).
- El backend está interno al Compose y expuesto solo en `3000/tcp` dentro de la red Docker.
- Perfil y certificados PDF públicos responden `200`.
- Contador de visitas protegido responde `401` sin sesión.
- El perfil tenía un enlace a `https://rjpacheco.tail972651.ts.net:8443/`; el propietario actualizará ese dato desde la interfaz para que visitantes usen la URL pública en `443`. El cambio aún no se ha revalidado.
- Origen CORS no autorizado responde `403`.
- Las rutas administrativas siguen protegidas por `x-admin-token`; SQL Server conserva una sesión activa compartida con hash de token y expiración cuando `PROFILE_STORAGE=sqlserver`.
- En modo JSON, la sesión administrativa permanece en memoria y solo es válida para una instancia.

## Propuesta recomendada

1. Dividir explícitamente las superficies pública y administrativa:
   - `443`: SPA pública y únicamente perfiles, certificados PDF, salud y registro de visitas consentido.
   - `8443`: ruta administrativa privada del tailnet hacia `127.0.0.1:8081` (habilitada y validada).
2. En Nginx, separar rutas públicas y administrativas por `server_name`/puerto lógico o por un proxy local dedicado.
3. Reforzar el backend para rechazar modificaciones administrativas si la solicitud no proviene de un origen de administración permitido.
4. Mantener CORS restrictivo y evitar confiar únicamente en controles visuales del frontend.
5. Mantener el límite de intentos de login y registrar eventos anónimos de intentos bloqueados sin contraseñas ni tokens.
6. Añadir expiración corta a sesiones administrativas y revalidar actividad sensible.
7. Mantener secreto administrativo fuera del repositorio y rotarlo periódicamente.
8. Agregar auditoría mínima de operaciones administrativas:
   - fecha/hora;
   - operación;
   - resultado;
   - sin token, contraseña ni datos personales.

## Recomendación de implementación

Usar dos rutas Nginx/Compose:

- Funnel `443` -> instancia pública solo de lectura.
- Tailnet `8443` -> ruta administrativa existente o instancia separada.

La instancia pública debe contener el frontend necesario para visitantes y un backend que únicamente permita:

- `GET /api/profile`
- `GET /api/profile/pdf-certifications`
- `POST /api/profile/visit`

El backend actual ya protege el perfil completo, visitas administrativas, cargas, eliminaciones y autenticación; cualquier división nueva debe evitar que el frontend administrativo dependa de APIs no protegidas.

## Criterios de aceptación

- Funnel público sigue mostrando perfil y certificados PDF.
- Funnel público no permite modificar perfil.
- Funnel público no permite consultar el contador administrativo.
- Funnel público no permite iniciar o mantener operaciones administrativas.
- El panel administrativo local `8081` conserva las operaciones autorizadas.
- Serve `8443` enruta a `8081` y no al proxy público `8080`; permanece tailnet-only.
- Corregir el enlace del perfil que apunta a `8443`: usar la URL pública `443` o, si debe ser privado, habilitar Serve hacia `8081`.
- Sesión expirada y token inválido reciben rechazo `401`.
- Origen CORS no autorizado recibe `403`.
- No se modifican SQL Server ni archivos reales durante las pruebas.
- Todas las evidencias son sanitizadas.
- Lint, backend tests y frontend build continúan aprobados.

## Revalidación ejecutada (2026-12-09)

- Superficie pública `8080`: modificaciones, visitas y cargas/eliminaciones PDF denegadas.
- Superficie administrativa `8081`: operaciones sin token reciben `401`.
- Login administrativo: cinco intentos inválidos reciben `401`; el sexto recibe `429`.
- JSON malformado: público y administrativo reciben `400`.
- Backend: 20/20 pruebas aprobadas.
- Lint aprobado.
- Build Angular aprobado con advertencias existentes de presupuesto.
- Funnel `443` mantiene la ruta pública hacia `8080`.
- Serve `8443` aparece como tailnet-only; la raíz responde 200, el contador sin sesión 401 y el preflight de un origen no autorizado 403.
- Funnel continúa en `443` hacia `8080`; no se probaron dispositivos ajenos del tailnet.
- El dato del enlace persistido en SQL no se modificó; el propietario lo actualizará por la interfaz y la modificación queda pendiente de revalidación.

## Revalidación ejecutada (2026-12-12)

- Se confirmó en `LaboratorioDocker` la migración 004 y la existencia de `cv.AdminSession`; los permisos de la cuenta de aplicación permiten iniciar el backend.
- `docker compose build` y `docker compose up -d --no-build` completaron. Backend healthy; frontend activo; Compose mantiene `8080` y `8081` ligados a loopback y backend solo interno en `3000/tcp`.
- La configuración Nginx de la imagen nueva pasó `nginx -t`; ambos puertos entregan `script-src-attr 'none'`.
- Matriz local: lecturas públicas de perfil, colecciones, PDF y asistente `200`; rutas administrativas y escrituras en el puerto público `403`; operaciones administrativas sin token `401`; visita sin consentimiento `400`; origen CORS no permitido `403`.
- Revalidación HTTPS de solo lectura: Funnel `443` (`/`, perfil y PDF `200`, contador `403`); Serve `8443` (`/` y perfil `200`, contador y sesión administrativa sin token `401`).
- Backend 31/31 pruebas, lint y build de Angular aprobados. Build con advertencias existentes de tamaño de bundle.
- No se enviaron credenciales ni se modificaron perfil, contador, archivos o configuración de Tailscale. No se probó un login válido porque abriría una sesión única y podría invalidar la sesión administrativa vigente.
- Revalidación visual posterior: se desactivó el inline critical CSS de Angular para que el CSS global no dependa de un handler `onload` bloqueado por la CSP. Los botones CTA recuperaron sus estilos en `8080`, `8081`, Funnel `443` y Serve `8443`; cargas nuevas sin errores CSP en consola. La CSP y la configuración Tailscale no se modificaron.

## Validaciones obligatorias

```powershell
npm run lint
npm test --prefix backend
npm run build --prefix frontend
docker compose config
docker compose up -d --build
curl.exe -i https://rjpacheco.tail972651.ts.net/
curl.exe -i https://rjpacheco.tail972651.ts.net/api/profile
curl.exe -i https://rjpacheco.tail972651.ts.net/api/profile/pdf-certifications
curl.exe -i https://rjpacheco.tail972651.ts.net/api/profile/visits
```

## Evidencia esperada

- Estado HTTP de rutas públicas y protegidas.
- Cabeceras HTTPS sanitizadas.
- Resultado de las validaciones disponibles.
- Diferencia antes/después sin secretos.
- Registro de revalidación en `docs/plan-pruebas-pentesting-seguimiento.md`.
