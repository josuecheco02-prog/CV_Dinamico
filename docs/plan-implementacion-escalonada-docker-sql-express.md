# Plan de implementación escalonada: Docker y SQL Server Express

> **Estado del plan:** etapa 0 parcialmente completada; etapas 1 a 6 completadas; etapa 7 en planificación.
> **Última actualización:** 2026-11-03  
> Este documento registra únicamente trabajo confirmado. Marca una tarea como completa cuando exista el cambio y su validación correspondiente; anota el comando y resultado en el historial.

## Objetivo y alcance

Preparar el CV dinámico para ejecutarse localmente en Windows 11 con Docker Compose y migrar gradualmente los datos desde `backend/src/data/profile.json` a la instalación existente de SQL Server Express, sin romper el contrato de la API ni perder los archivos subidos.

La migración debe poder probarse antes de cambiar el almacenamiento activo, repetirse sin duplicar registros y revertirse a JSON si falla. La primera meta es una ejecución local; el acceso remoto privado y cualquier publicación pública quedan para etapas posteriores.

### Fuera de alcance por ahora

- Publicación en Internet, dominio, TLS público, CI/CD o configuración de hosting.
- Reemplazar SQL Server Express por una base en contenedor o por Azure SQL.
- Cambiar la interfaz o añadir funcionalidades de producto.
- Eliminar el JSON o los archivos originales tras la primera importación.

## Estado inicial verificado

| Área | Estado observado |
|---|---|
| Frontend | Angular 20; `npm run build --prefix frontend` es el comando de compilación disponible. |
| Backend | Express; `npm test --prefix backend` ejecuta las pruebas con Node.js. El servidor usa `PORT` o 3000 y expone `/health`. |
| Persistencia actual | Perfil, contador/IDs de visitas y metadatos de certificados se guardan en `backend/src/data/profile.json`. |
| Archivos públicos | Avatar y certificados PDF se sirven desde `backend/public/uploads`. |
| Base de datos | El servicio `MSSQLSERVER` escucha TCP en `0.0.0.0:1433` y `[::]:1433`; Docker alcanza `host.docker.internal:1433`. `sqlcmd` reportó SQL Server 2025 (`17.0.1000.7`), **Enterprise Evaluation Edition**, solo para pruebas. El usuario confirma que creó la base `LaboratorioDocker` y un usuario dedicado; el acceso autenticado desde la app está pendiente de validación local. |
| Configuración de frontend | `frontend/src/environments/environment.ts` apunta actualmente a `http://localhost:3000/api`; no se debe usar esa URL para un navegador en otro dispositivo. |
| Dependencias locales | Se retiró la dependencia no utilizada `perfil-cv` con `file:..`; Compose construye cada servicio desde su propio contexto. |

## Decisiones de implementación

1. **Primero conservar el almacenamiento JSON.** Dockerizar antes de migrar datos permite separar problemas de contenedores de problemas de persistencia SQL.
2. **No ejecutar SQL Server en Compose.** La base instalada se usa desde el host durante desarrollo; desde un contenedor, el backend se conecta a `host.docker.internal:1433`. La edición observada es Enterprise Evaluation, solo temporal para pruebas.
3. **Mantener una selección explícita del repositorio** (`PROFILE_STORAGE=json|sqlserver`). JSON es el valor predeterminado; nunca cambiar silenciosamente de fuente si SQL falla.
4. **Usar el esquema SQL `cv`** dentro de la base `LaboratorioDocker`; la cuenta de aplicación solo requiere permisos DML y las migraciones se ejecutan por separado.
5. **No cambiar las rutas ni las formas de respuesta existentes** durante la extracción de persistencia y la migración.
6. **Persistir tanto datos como archivos.** Los volúmenes o montajes deben conservar `profile.json`, avatar y PDFs al recrear contenedores.
7. **Mantener secretos fuera de Git y de las imágenes.** Usar variables locales no versionadas y una cuenta SQL de aplicación con permisos mínimos.
8. **No confundir laboratorio local con producción.** La instancia actual es Evaluation temporal; decidir la edición estable antes de operación duradera.

## Estados y reglas de seguimiento

- `[ ]` Pendiente
- `[-]` En progreso (indicar responsable/fecha si aplica)
- `[x]` Completa y validada (registrar evidencia)
- `[!]` Bloqueada (explicar el bloqueo y qué se necesita)

Al cerrar cada etapa, actualizar sus tareas, la matriz de cobertura, el estado general y el historial de cambios de este documento. No marcar cobertura por existir una función: debe haber una prueba automatizada o una verificación manual reproducible registrada.

## Etapas

### Etapa 0 — Baseline y verificación del entorno

**Estado: [x] Completada**

- [x] Confirmar WSL2 y Ubuntu disponibles; Ubuntu y `docker-desktop` están ejecutándose bajo WSL 2.
- [x] Confirmar Docker Engine y Compose; `docker run --rm hello-world` terminó correctamente.
- [x] Registrar versiones observadas: Windows 10.0.26300.9711, WSL 3.0.3.0, Docker Engine 29.9.2, Compose 5.6.1, Node 26.12.1 y npm 11.20.0.
- [x] Confirmar que el servicio predeterminado `MSSQLSERVER` está activo.
- [x] Confirmar versión, edición, instancia y puerto: SQL Server 2025 Enterprise Evaluation (`17.0.1000.7`), instancia predeterminada `MSSQLSERVER`, puerto TCP 1433.
- [x] Verificar conectividad TCP desde el host (`127.0.0.1:1433`) y un contenedor (`host.docker.internal:1433`); ambas pruebas pasan.
- [x] Confirmar instancia temporal y base objetivo: SQL Server Enterprise Evaluation solo para pruebas; la base es `LaboratorioDocker`.
- [!] Recordar que Enterprise Evaluation no es Express y es temporal; confirmar la edición permanente antes de cualquier uso estable.
- [x] El usuario confirma que creó la base y un usuario SQL dedicado; no se solicitó ni se guardó su contraseña en el repositorio.
- [x] Verificar que la instancia ahora permite autenticación SQL y Windows (`IsIntegratedSecurityOnly=0`).
- [x] Verificar login desde Docker con el usuario dedicado hacia `LaboratorioDocker`; la instancia usa un certificado autofirmado y la prueba requirió `SQL_TRUST_SERVER_CERTIFICATE=true` como variable temporal del proceso.
- [x] Crear y verificar respaldos íntegros de `profile.json` y `backend/public/uploads` antes de migrar. Copia en `C:\Users\josue\Documents\SAT\Proyectos\perfil\backups\cv-dinamico-20261103`; hashes SHA-256 verificados.
- [x] Ejecutar lint y pruebas backend baseline; ambos pasaron usando `npm.cmd` por la política de PowerShell que bloquea `npm.ps1`.
- [x] Ejecutar build frontend baseline; compilación correcta con avisos de presupuesto de bundle/SCSS.
- [x] Registrar conteos iniciales del JSON: 3 academic, 23 skills, 3 experience, 6 projects, 3 certifications, 3 achievements, 8 sections, 1 PDF; 8 visitas y 8 userIds; 2 archivos en uploads.

**Criterio de salida:** baseline, respaldo, conectividad TCP y autenticación SQL desde Docker comprobados. El backend continúa en JSON y no se han importado datos.

### Etapa 1 — Aislar el acceso a datos detrás de repositorios

**Estado: [x] Completada**

- [x] Añadir un repositorio JSON que encapsula lectura y escritura del perfil y de las visitas.
- [x] Mover las lecturas/escrituras directas de `profile.controller.js` al repositorio, incluyendo edición, avatar y visitas.
- [x] Hacer que `ai.controller.js` consulte el perfil actual por medio del repositorio en cada consulta.
- [x] Integrar los metadatos PDF al repositorio del perfil sin cambiar la API pública.
- [x] Persistir escrituras mediante archivo temporal y renombrado atómico; reportar errores de almacenamiento.
- [x] Añadir prueba de lectura/actualización JSON y ejecutar las pruebas de contrato backend existentes.

**Criterio de salida:** alcanzado para el adaptador JSON. El backend sigue usando JSON por defecto; pruebas backend y lint pasan, y Angular compila. La build mantiene avisos de presupuesto preexistentes.

### Etapa 2 — Dockerizar el modo JSON

**Estado: [x] Completada**

- [x] Confirmar que `perfil-cv` con `file:..` no se usa en los sources; retirarlo de los manifiestos frontend/backend y regenerar lockfiles.
- [x] Añadir Dockerfile del backend y build multi-stage Angular/Nginx; salida `dist/frontend/browser`.
- [x] Configurar Nginx para SPA, `/api`, `/uploads` y `/health`, preservando Host/puerto.
- [x] Usar una configuración Angular exclusiva de Docker con API relativa `/api`; mantener sin cambios la URL de desarrollo y builds existentes.
- [x] Definir Compose local para frontend y backend; el backend no publica puerto al host y el frontend solo enlaza `127.0.0.1:8080`.
- [x] Persistir JSON y uploads mediante bind mounts del proyecto; probar escritura JSON a través de un reinicio de contenedor usando datos temporales.
- [x] Añadir `.dockerignore`; `.env` se excluye y `.env.example` no contiene secretos.
- [x] Validar `docker compose config` y construir ambas imágenes.
- [x] Probar inicio, `/`, fallback SPA, `/api/profile`, `/health`, avatar y PDF público.
- [x] Verificar que la prueba de persistencia no modificó los datos originales y que Compose se detuvo sin borrar archivos.

**Criterio de salida:** alcanzado para el modo JSON local. SQL Server no forma parte del Compose de esta etapa.

### Etapa 3 — Esquema y adaptador SQL Server

**Estado: [x] Completada**

- [x] Definir y versionar el esquema inicial en `backend/database/migrations/001-create-profile-schema.sql`, bajo `cv`.
- [x] Acordar e implementar tablas relacionales por sección, con IDs, Unicode, orden y visibilidad.
- [x] Incluir datos personales/bio, colecciones, certificados PDF y visitas/IDs únicos.
- [x] Añadir el driver `mssql` y configuración por variables de entorno para `host.docker.internal:1433` y `LaboratorioDocker`.
- [x] Implementar el adaptador SQL y actualizar los controladores a lecturas/escrituras asíncronas.
- [x] Añadir arranque con inicialización explícita; fallar sin fallback si la configuración/conexión SQL no está disponible.
- [x] Documentar separación de permisos DML de la app y ejecución administrativa de migraciones.
- [x] Ejecutar la migración inicial en `LaboratorioDocker` y repetirla para comprobar idempotencia: esquema `cv`, 13 tablas, una fila de versión y marcador de perfil no importado.
- [x] Validar conexión SQL autenticada con el usuario dedicado: se conecta a `LaboratorioDocker`, ve las 13 tablas `cv` y tiene `SELECT`, `INSERT`, `UPDATE` y `DELETE` en las 13 tablas.
- [x] Probar CRUD, lectura/escritura, round-trip y filtros HTTP contra una base desechable vacía con prefijo `CVPerfilCrudTest_`; eliminarla al terminar.
- [x] Configurar `PROFILE_STORAGE` con valores validados y un valor por defecto explícito (`json`); configurar SQL no activa SQL por sí solo.
- [x] Configurar `SQL_TRUST_SERVER_CERTIFICATE=true` en `.env` local para el certificado autofirmado del laboratorio; no aplicar esta opción a un entorno público.

**Criterio de salida:** alcanzado. Esquema, login SQL y CRUD/filtros en una base desechable validados. Durante esta etapa JSON siguió activo hasta completar la importación; la activación de SQL se registró en etapa 5.

### Etapa 4 — Importador JSON a SQL idempotente

**Estado: [x] Completada**

- [x] Crear comando de importación separado del arranque normal de la API.
- [x] Añadir modo de previsualización/dry-run que informe conteos y conflictos sin escribir.
- [x] Importar en transacción y conservar IDs; una segunda ejecución no duplica secciones ni visitas.
- [x] Rechazar perfiles SQL divergentes y reportar conflictos sin sobrescribirlos.
- [x] Validar campos requeridos, tipos y valores antes de modificar SQL.
- [x] Comparar perfil JSON y SQL, incluyendo conteos, campos, orden, visibilidad, visitas e IDs únicos.
- [x] Respaldar JSON y archivos subidos fuera del repositorio antes de migrar; los hashes fueron verificados.
- [x] Documentar comandos, prerrequisitos, resultados del dry-run y recuperación ante error.
- [x] Crear y verificar un respaldo de `LaboratorioDocker` antes de la importación real.
- [x] Revisar el dry-run y ejecutar la importación real a `LaboratorioDocker`; conservar JSON como fuente activa.
- [x] Ejecutar un dry-run posterior: `initialized=true`, `matches=true` y `already_imported_without_changes`.

**Criterio de salida:** alcanzado. Importación repetible y verificada en el destino real; sin diferencias; JSON original intacto. El CRUD, filtros, idempotencia y protección de conflictos también se validaron en una base temporal.

### Etapa 5 — Activar SQL en desarrollo y validar regresión

**Estado: [x] Completada para el alcance aprobado**

- [x] Importar a la base local de desarrollo; conservar el JSON original como fuente de rollback.
- [x] Ejecutar Compose con `PROFILE_STORAGE=sqlserver`; backend saludable y frontend iniciado.
- [x] Validar por HTTP health, perfil público (sin visitas/userIds/PDFs), datos personales, skills, experiencia, proyectos, certificaciones, formación, PDFs y respuesta IA.
- [x] Confirmar que el contador y las operaciones de perfil/avatar/PDF rechazan solicitudes anónimas (401/403).
- [x] Confirmar por inspección del flujo Angular que el POST de visitas solo se dispara tras aceptar cookies; no se registraron visitas durante las pruebas.
- [x] Confirmar que el total de visitas se obtiene solo con sesión admin válida; solicitud anónima rechazada.
- [x] Probar inicio/cierre de sesión, invalidación del token anterior y sesión única en la API activa.
- [x] Confirmar que IA conserva modo simulado, usa el nombre del perfil SQL actual y describe con exactitud el repositorio configurable.
- [x] Comprobar que avatar y archivo PDF público se sirven usando las rutas del perfil SQL.
- [x] Omitir las escrituras administrativas de prueba por decisión del usuario; no se modificaron datos de perfil, avatar ni PDF.
- [x] Ejecutar lint, pruebas backend y build frontend; registrar avisos y resultados.
- [x] Sincronizar en JSON la ruta relativa del avatar y las dos visitas nuevas de SQL; respaldar JSON antes del cambio y confirmar `matches=true` con dry-run.
- [x] Probar rollback de solo lectura con `PROFILE_STORAGE=json`; verificar el perfil público y restaurar después `PROFILE_STORAGE=sqlserver`.

**Criterio de salida:** alcanzado para el alcance aprobado. El rollback de solo lectura pasó y SQL permanece activo. Las escrituras administrativas de prueba se omitieron por decisión del usuario y no se consideran validadas; deben probarse antes de depender de ellas.

### Etapa 6 — Operación local y persistencia

**Estado: [x] Completada**

- [x] Documentar arranque, parada, logs, health checks, recreación tras cambiar `.env` y actualización de imágenes.
- [x] Definir respaldo manual de la base SQL Server y de los datos/uploads del host, fuera de los volúmenes del contenedor; verificar integridad con `RESTORE VERIFYONLY` y SHA-256.
- [x] Restaurar el `.bak` en una base SQL aislada, verificar marcador y conteos, y eliminar solamente la base temporal.
- [x] Restaurar `uploads.zip` en un directorio vacío y verificar nombres y SHA-256 de los dos archivos.
- [x] Acordar y configurar límites modestos de memoria para contenedores: backend 512 MiB y frontend 128 MiB; SQL Server del host queda fuera de estos límites.
- [x] Documentar migraciones manuales versionadas, validación de versión y recuperación desde backup; no se aplican al arrancar.
- [x] Mantener retención de respaldos manual, sin borrado automático ni tareas programadas.

**Criterio de salida:** alcanzado. Operación local, recursos, respaldo y restauración documentados y comprobados. La retención es manual. La instancia observada es Enterprise Evaluation, no SQL Express.

### Etapa 7 — Acceso remoto privado (opcional, posterior)

**Estado: [-] Acceso desde celular validado; falta confirmar aislamiento**

- [x] El usuario eligió Tailscale y administrar el acceso desde su consola oficial, no desde la UI de admin del CV.
- [x] Alcance confirmado: acceso solo a la web del CV desde la PC Windows y un celular; SQL Server no se ofrecerá a esos dispositivos.
- [x] Revisar la topología actual: frontend publicado solo en `127.0.0.1:8080`, backend interno a Compose y API bajo el mismo origen mediante Nginx (`/api` relativo).
- [x] Instalar y conectar Tailscale en Windows; verificar que la PC y el celular Android autorizado aparecen en línea en el mismo tailnet.
- [x] Mantener el acceso a la app únicamente en la consola oficial de Tailscale; no integrar gestión de dispositivos en el panel admin del CV.
- [x] Configurar Tailscale Serve por HTTPS hacia `http://127.0.0.1:8080`; mantener el bind local de Compose, el backend interno y SQL Server fuera del proxy.
- [x] Verificar HTTPS mediante `curl.exe` al endpoint `/health` de Serve; respondió HTTP 200 y `status=ok`.
- [x] Inspeccionar SQL: escucha en `0.0.0.0:1433` y `[::]:1433`; no se encontró una regla explícita de Windows Firewall para TCP 1433. El efecto de las políticas de entrada aún no está verificado desde otro dispositivo.
- [x] El usuario confirma que desde el celular, con Tailscale conectado, carga la página privada; PC y celular aparecen conectados en el mismo tailnet.
- [ ] Verificar el alcance efectivo de Windows Firewall para SQL Server y asegurar que TCP 1433 no sea accesible desde dispositivos no autorizados ni Internet, preservando la conectividad Docker hacia `host.docker.internal`.
- [x] Revisar HTTPS de Tailscale Serve, flujo de mismo origen a API, autenticación admin existente y secretos; no se añadieron credenciales Tailscale a la aplicación.
- [ ] Probar desde un dispositivo no autorizado que no pueda acceder; validar por separado que SQL Server no es accesible desde el tailnet.

**Criterio de salida:** acceso HTTPS privado a la aplicación desde la PC Windows y el celular aprobados, sin acceso desde dispositivos no autorizados y sin exponer el motor SQL. La app carga en el celular y Serve reenvía solo a localhost; quedan pendientes las pruebas de aislamiento de SQL y dispositivos no autorizados, así como la revisión de las políticas de entrada del firewall.

## Matriz de cobertura funcional y técnica

Actualizar la columna **Estado** con `Pendiente`, `En progreso`, `Cubierta` o `Bloqueada`; incluir referencia de prueba o evidencia. “Por cubrir” describe alcance, no cobertura ya conseguida.

| Requisito | Comportamiento que debe preservarse | Etapa | Prueba/evidencia requerida | Estado |
|---|---|---:|---|---|
| Contrato de API | Rutas y respuestas actuales se mantienen con JSON y SQL | 1, 3, 5 | SQL: rutas públicas comprobadas por HTTP; comparación completa con JSON sin diferencias en el dry-run posterior a la reconciliación | Cubierta |
| Perfil y filtros | Perfil, colecciones, orden, visibilidad y filtros correctos | 1, 3, 5 | SQL: round-trip y filtros HTTP en base desechable; rutas reales de perfil y filtros comprobadas con los datos importados | Cubierta |
| Visitas y consentimiento | Registro solo después de consentimiento; no revelar el total en registro | 1, 3, 5 | Flujo cliente verificado: solo registra tras aceptar; respuesta API `{ registered: true }`; las comprobaciones HTTP no llamaron al endpoint de registro; SQL presenta actividad posterior a la importación | Cubierta |
| Privacidad del contador | Total solo consultable por administrador autenticado | 3, 5 | Anónimo rechazado; sesión autorizada obtuvo conteo entero sin mostrarlo | Cubierta |
| Sesión admin | Solo una sesión activa; logout invalida sesión; límites de login conservados | 5 | API activa: segunda sesión invalida token anterior; logout revoca la sesión; suite conserva límites de intentos | Cubierta |
| Operaciones admin | Edición y cambios protegidos por autenticación | 1, 3, 5 | PUT anónimo rechazado en API SQL; flujo autorizado de escritura pendiente | En progreso |
| Certificados PDF | Listado/descarga públicos; carga/eliminación solo admin | 1, 2, 3, 5 | Listado público y carga/eliminación anónimas rechazadas; descarga/operación autorizada pendientes | En progreso |
| Avatar | Carga autenticada y URL servida correctamente tras reinicios | 2, 5 | Imagen del perfil SQL servida por HTTP; carga anónima rechazada; carga autorizada aún pendiente | En progreso |
| Asistente IA | Simulado; usa datos actuales, no inventa proveedor ni capacidades | 1, 3, 5 | API en modo `simulated` incluye el nombre del perfil SQL; arquitectura corregida para describir repositorio configurable | Cubierta |
| Migración | Importación transaccional, repetible, sin duplicados y comparada | 4 | Backup SQL verificado; importación aplicada; dry-run posterior: conteos coinciden, `initialized=true`, `matches=true`, `already_imported_without_changes` | Cubierta |
| Rollback | Volver a JSON sin perder la fuente original | 5 | JSON respaldado antes de sincronizar; dry-run `matches=true`; cambio temporal a JSON validó perfil público; SQL restaurado como fuente activa | Cubierta |
| Respaldos y restauración | Recuperar base, JSON y uploads fuera de contenedores | 6 | `.bak` verificado y restaurado en base aislada; JSON verificado por hash; ZIP de uploads extraído en directorio limpio y hashes coincidentes | Cubierta |
| Docker/Nginx | SPA, `/api`, `/uploads`, `/health`, configuración de API correcta | 2 | Build y smoke HTTP local; puertos verificados en Compose | Cubierta |
| Persistencia | Datos, avatar y PDFs sobreviven recrear contenedores | 2, 6 | Bind mounts JSON/uploads; copia y restauración de uploads probadas; SQL restaurado en base aislada | Cubierta |
| Recursos | Límites acordes a capacidad disponible | 6 | Compose aplica 512 MiB al backend y 128 MiB al frontend; SQL Server host no está limitado por Compose. Tras recrear: backend 51.54 MiB/10.07% y frontend 12.98 MiB/10.14% | Cubierta |
| Secretos y exposición | Secretos fuera de Git/imagen; SQL no expuesto a Internet | 2, 3, 6, 7 | `.env` ignorado, `.dockerignore`, backend sin puerto publicado; falta revisar configuración final de SQL | En progreso |
| Calidad | Lint, pruebas backend y build Angular ejecutables | Todas | 2026-11-03: lint pasa; backend 10/10; build Angular y Compose pasan. Persisten avisos de presupuesto de bundle/SCSS | Cubierta |

### Cobertura de pruebas automatizadas

No se declara un porcentaje de cobertura hasta que exista una herramienta de cobertura configurada y una ejecución guardada. Registrar por etapa:

| Fecha | Comando | Resultado | Pruebas nuevas/modificadas | Fallos y seguimiento |
|---|---|---|---|---|
| 2026-11-03 | `npm.cmd run lint`; `npm.cmd test --prefix backend`; `npm.cmd run build --prefix frontend`; `docker compose config`; `docker compose build`; smoke HTTP en `localhost:8080` | Lint pasa; backend 3/3; build Angular, imágenes y smoke pasan | Pruebas JSON/IA; SPA, fallback, API, health, avatar, PDF; persistencia JSON tras reinicio de contenedor temporal | Angular reporta avisos de bundle inicial y SCSS; no bloquean la compilación |
| 2026-11-03 | `npm.cmd run lint`; `npm.cmd test --prefix backend`; `docker compose config`; `docker compose build backend`; `sqlcmd` migración idempotente | Lint pasa; backend 7/7; Compose config/build pasan; migración idempotente con 13 tablas | Configuración SQL, mapeo de filas relacionales, rechazo de perfil SQL sin importar; autenticación real del backend aún no probada | Compose no tenía `SQL_USER` ni `SQL_PASSWORD`; preparar `.env` local. El perfil sigue en JSON y no se importó |
| 2026-11-03 | `npm.cmd run lint`; `npm.cmd test --prefix backend`; `docker compose build backend`; `npm run db:test-sql` en base temporal; `npm run db:import` en `LaboratorioDocker` | Lint pasa; backend 9/9; build backend pasa; CRUD, filtros HTTP, importación, idempotencia y conflicto pasan; dry-run real reporta `ready_to_import`, todos los conteos de destino en cero y `initialized=false` | Prueba SQL desechable bajo prefijo protegido; dry-run no escribió en `LaboratorioDocker`. La base temporal se eliminó. Cobertura porcentual no configurada | Pendiente revisar y autorizar importación real; `PROFILE_STORAGE=json` permanece activo |
| 2026-11-03 | `BACKUP DATABASE` + `RESTORE VERIFYONLY`; `npm run db:import -- --apply`; `npm run db:import` | Respaldo válido; importación completada transaccionalmente; dry-run posterior verifica `matches=true`, destino inicializado y `already_imported_without_changes` | Backup `C:\Program Files\Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\Backup\LaboratorioDocker-before-profile-import-20261103-111951.bak`; JSON no modificado; almacenamiento activo sigue en JSON | Etapa 4 completada; falta regresión integral en SQL antes de activarlo |
| 2026-11-03 | `npm.cmd run lint`; `npm.cmd test --prefix backend`; `npm.cmd run build --prefix frontend`; `docker compose up -d --build`; smoke HTTP, pruebas de sesión y MCP de navegador en `localhost:8080` | Lint pasa; backend 10/10; build Angular y Compose pasan. API SQL pública, filtros, privacidad, sesión única, contador admin, IA, assets e interfaz renderizada pasan. Sin errores de consola. Persisten avisos de presupuesto Angular | El MCP MSSQL no reporta servidores configurados en esta sesión; se validó la app con el MCP de navegador y peticiones HTTP. No se escribieron visitas ni datos del perfil. Escrituras administrativas de prueba omitidas por decisión del usuario; rollback pendiente | Etapa 5 en progreso; `PROFILE_STORAGE=sqlserver` activo en Compose |
| 2026-11-03 | `BACKUP DATABASE ... CHECKSUM`; `RESTORE VERIFYONLY`; `RESTORE DATABASE` a base desechable; `Compress-Archive` + extracción de verificación | Backup SQL válido y restaurado en `CVPerfilRestoreCheck_20261103115347`: `IsInitialized=1`, 1 personal, 1 bio, 3 academic, 23 skills, 3 experience, 6 projects, 3 certifications, 3 achievements, 8 sections, 1 PDF y 9 userIds. La base temporal se eliminó. ZIP de uploads se extrajo en carpeta limpia; 2/2 SHA-256 coinciden. | `.bak`: `C:\Program Files\Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\Backup\LaboratorioDocker-stage6-20261103-115250.bak` (fuera del repo/contendor, carpeta administrada por SQL Server). Archivos host: `C:\Users\josue\Documents\SAT\Proyectos\perfil\backups\cv-dinamico-20261103\operation-20261103-115314`; `profile.json` SHA-256 `57F780E12B313F6AF0BAF80BE820FD926C25B262158CC5AB205AA07BE1643D0F`; `uploads.zip` SHA-256 `B35CE041723BC2B11A5755F6B6F577708903EAC8C3F4D43CFB13247059F91AE3` | Respaldo y restauración probados |
| 2026-11-03 | `docker compose config -q`; `docker compose up -d --force-recreate`; `docker compose ps`; `docker inspect`; `docker stats --no-stream`; `GET /health` y `/` | Límites verificados en runtime: backend 536,870,912 bytes; frontend 134,217,728 bytes. Servicios `healthy`/activos; frontend y health responden HTTP; consumo tras recrear: backend 51.54 MiB/10.07%, frontend 12.98 MiB/10.14%. Política de respaldo manual, sin retención automática. | `compose.yml`: backend 512 MiB, frontend 128 MiB; SQL Server permanece en el host. Sin cambios en `.env` ni datos SQL. | Etapa 6 completada; Enterprise Evaluation observada, no SQL Express |
| 2026-11-03 | Lectura del repositorio SQL; respaldo JSON; `npm.cmd run db:import --prefix backend`; recreación temporal con `PROFILE_STORAGE=json`; smoke HTTP; restauración con `PROFILE_STORAGE=sqlserver` | JSON y SQL coincidían salvo ruta del avatar y dos visitas nuevas en SQL. Se copió solo esa ruta y la actividad aditiva a JSON; hash del respaldo preconciliación `57F780E12B313F6AF0BAF80BE820FD926C25B262158CC5AB205AA07BE1643D0F`. Dry-run posterior: `initialized=true`, `matches=true`, `already_imported_without_changes`. Rollback de solo lectura pasó; SQL quedó activo y healthy. No se hicieron escrituras administrativas. | Respaldo: `C:\Users\josue\Documents\SAT\Proyectos\perfil\backups\cv-dinamico-20261103\operation-20261103-115314\profile-before-reconciliation-20261103.json`. El backend se detuvo durante la sincronización para evitar nuevas visitas concurrentes. | Etapas 5 y 6 completadas para el alcance acordado; escrituras administrativas omitidas |
| 2026-11-03 | Etapa 7 | Tailscale instalado y conectado en la PC; el celular Android aparece en línea. Activado Serve HTTPS hacia `http://127.0.0.1:8080`; el usuario confirma que la página carga desde el celular. No se integró administración de dispositivos al panel del CV ni se modificaron firewall, `.env` o SQL. | `tailscale serve status --json` muestra solo HTTPS 443 proxy a `127.0.0.1:8080`; `curl.exe` a `/`, `/api/profile` y `/health` devuelve respuestas correctas. Compose conserva el puerto ligado a localhost; backend sigue interno y `PROFILE_STORAGE=sqlserver`. Firewall bloquea entrada por defecto, sin regla específica para `sqlservr.exe`; no se ha probado conectividad desde dispositivos no autorizados ni el aislamiento de SQL desde el tailnet. | Acceso privado confirmado desde el celular; aislamiento aún por validar |
| 2026-11-03 | Etapas 5 y 7 | “Cómo funciona” actualizado con SQL Server y Tailscale Serve, instrucciones para iniciar/detener/reconstruir Compose y aplicar cambios de `.env`; README ampliado para distinguir cambios de datos, código, configuración y servicio SQL del host. Frontend reconstruido y desplegado en Compose. | Lint pasa; build Angular pasa; contenedor frontend recreado. Snapshot del navegador confirma las instrucciones y el enlace Tailscale; sin errores de consola. Se mantienen avisos de presupuesto (bundle inicial 513.91 kB; SCSS de How It Works 5.50 kB). JSON ES/EN parsea y `git diff --check` pasa. | Interfaz y documentación actualizadas y desplegadas |
| 2026-11-03 | Frontend | Sustituido el selector de idioma por un botón accesible que muestra `EN` o `ES` (idioma destino); texto negrita sin fondo ni borde. La sombra aparece solo en hover: blanca en tema oscuro y negra en claro; el texto cambia del contraste del tema al color primario. Se conserva preferencia en `localStorage`. README actualizado. | Lint y build pasan; frontend reconstruido en Compose. Navegador valida estado normal sin sombra, hover con sombra según ambos temas y transición del texto al color primario; sin errores de consola. HTTPS sigue saludable. | Ajuste visual completado y desplegado |
| 2026-11-03 | Frontend | En hover, el botón de idioma añade fondo translúcido, `backdrop-filter: blur(8px)` y radio de 8 px para formar una tarjeta redondeada; fuera de hover permanece transparente. README actualizado. | Lint y build pasan; estilos de hover verificados en navegador y frontend reconstruido en Compose. HTTP local responde 200. Persisten warnings de presupuesto Angular preexistentes. | Refinamiento visual completado y desplegado |

## Riesgos y bloqueos a vigilar

| Riesgo | Mitigación/condición para avanzar |
|---|---|
| Edición/instancia SQL no coincide con lo esperado | El usuario eligió Enterprise Evaluation solo para pruebas; no tratarla como Express ni como edición permanente. Confirmar una edición permanente antes de operación estable. |
| Certificado SQL autofirmado | El login con el usuario dedicado funciona desde Docker con `SQL_TRUST_SERVER_CERTIFICATE=true` en `.env`. En entornos estables usar un certificado confiable y no confiar certificados arbitrarios. |
| SQL Server no accesible desde Docker | La prueba TCP a `host.docker.internal:1433` ya pasa desde el contenedor. No abrir el puerto a redes públicas. |
| JSON y SQL pueden volver a divergir | SQL es la fuente activa; nuevas visitas o cambios pueden desincronizar JSON. Respaldar y revisar el dry-run antes de volver a cambiar de fuente. |
| Diferencias de serialización/esquema | Mantener IDs, Unicode, orden y visibilidad; comparar respuestas antes de cambiar el repositorio activo. |
| Migración incompleta o repetida | Dry-run, transacción, idempotencia, reporte de diferencias y rollback probado. |
| Credenciales filtradas | `.env` ignorado por Git; verificar estado de Git y contenido de imagen antes de distribuirla. |
| Avisos de dependencias | Durante la actualización de lockfiles, npm reportó 2 vulnerabilidades moderadas en backend y 60 en frontend (incluidas 3 críticas). No se revisaron ni corrigieron en esta etapa; requieren triage separado antes de cualquier exposición pública. |

## Historial de ejecución

| Fecha | Etapa | Cambio realizado | Validación/evidencia | Estado |
|---|---|---|---|---|
| 2026-11-03 | Etapa 0 | Verificados WSL2/Ubuntu, Docker Desktop/Compose y ejecución de `hello-world`; `MSSQLSERVER` está activo. No se encontró listener TCP asociado a `sqlservr`. | Baseline: lint pasa; backend 1/1; build correcta con avisos de presupuesto. Conteos iniciales registrados. | Parcial; respaldo y conectividad SQL pendientes |
| 2026-11-03 | Etapa 1 | Añadido repositorio JSON con escrituras atómicas; controladores de perfil, visitas, certificados e IA consultan el repositorio. Actualizados README y sección “Cómo funciona”. | Lint pasa; backend 3/3; build frontend correcta con los mismos avisos de presupuesto; pruebas temporales de persistencia JSON y datos actuales de IA. | Completada |
| 2026-11-03 | Etapa 0 | Respaldados `profile.json` y los dos archivos de uploads fuera del repositorio; hashes SHA-256 coinciden. El registro de SQL Express confirma TCP/IP deshabilitado (`Enabled=0`). | Respaldo verificado en `C:\Users\josue\Documents\SAT\Proyectos\perfil\backups\cv-dinamico-20261103`. | Parcial; SQL/TCP pendiente |
| 2026-11-03 | Etapa 2 | Añadidos Dockerfiles, Nginx, Compose, entorno Angular específico de Docker y bind mounts; eliminada dependencia `file:..` no usada. README actualizado. | Compose config y builds pasan; smoke local valida SPA, API, health, avatar y PDF; actualización JSON en datos temporales persiste tras reinicio. Lint/backend/frontend pasan. | Completada |
| 2026-11-03 | Etapa 0 | Verificados listener local y conectividad TCP al puerto 1433 desde Windows y desde un contenedor vía `host.docker.internal`. Consultado `@@VERSION`: SQL Server 2025 Enterprise Evaluation (`17.0.1000.7`), no Express; autenticación solo Windows. | `Get-NetTCPConnection` muestra listener en `0.0.0.0` y `::`; `Test-NetConnection 127.0.0.1 -Port 1433` pasa; `docker compose run ...` logra TCP; `sqlcmd -S . -E` consulta versión y `IsIntegratedSecurityOnly=1`. | Parcial; confirmar instancia/edición destino y habilitar/preparar autenticación de aplicación |
| 2026-11-03 | Etapa 3 | El usuario confirmó la base `LaboratorioDocker`, una cuenta dedicada y el esquema `cv`. | `SERVERPROPERTY('IsIntegratedSecurityOnly')` devuelve `0`; no se consultaron ni guardaron credenciales. | Pendiente validar login desde la app |
| 2026-11-03 | Etapa 3 | Añadido driver `mssql`, configuración `PROFILE_STORAGE` (JSON por defecto), adaptador relacional, migración `cv` y controladores asíncronos. El perfil sigue activo desde JSON; SQL rechaza explícitamente un perfil aún no importado. | Lint pasa; backend 7/7; Compose config y build del backend pasan. Migración ejecutada dos veces: 13 tablas, una migración registrada y `IsInitialized=0`; no se tocó JSON ni se importaron datos. | En progreso; falta probar login/permisos/CRUD con el usuario dedicado e implementar importador |
| 2026-11-03 | Etapa 3 | Probada conexión autenticada desde un contenedor con el usuario SQL dedicado. | Conexión exitosa a `LaboratorioDocker`; esquema `cv`, 13 tablas, migración 1 y permisos DML verificados. El perfil sigue sin importar (`IsInitialized=0`). Se usó `SQL_TRUST_SERVER_CERTIFICATE=true` como override temporal, sin mostrar ni almacenar secretos. | Conexión validada; configurar confianza local del certificado y continuar con CRUD/importador |
| 2026-11-03 | Etapa 3 | Repetida la prueba usando `SQL_TRUST_SERVER_CERTIFICATE=true` ya configurado en `.env`. | Desde Docker conecta a `LaboratorioDocker`; encuentra `cv`, las 13 tablas y migración 1; permisos SELECT/INSERT/UPDATE/DELETE en `cv.ProfileState` confirmados; `IsInitialized=0`. Prueba de solo lectura; no alteró el perfil. | Conexión de la app validada |
| 2026-11-03 | Etapas 3 y 4 | Corregidos alias de conteo SQL; añadidas pruebas CRUD y filtros de rutas sobre SQL, importador transaccional/dry-run y resguardo de conflictos. README y seguimiento actualizados. | Lint pasa; backend 9/9; build backend pasa; integración pasa en `CVPerfilCrudTest_*` (base eliminada al finalizar); dry-run en `LaboratorioDocker`: origen 3/23/3/6/3/3/8/1, destino vacío, `ready_to_import`, `initialized=false`. | Etapa 3 completada; etapa 4 pendiente de importación real tras revisar el dry-run; JSON sigue activo |
| 2026-11-03 | Etapa 4 | Respaldada y verificada `LaboratorioDocker`; importado el JSON con `--apply` y comprobada la idempotencia con un dry-run posterior. | `BACKUP DATABASE` y `RESTORE VERIFYONLY` pasan; destino contiene 3 academic, 23 skills, 3 experience, 6 projects, 3 certifications, 3 achievements, 8 sections, 1 PDF, 1 personal, 1 bio y 8 userIds; `initialized=true`, `matches=true`. JSON sigue intacto y `PROFILE_STORAGE=json`. | Completada; pendiente validar la API en modo SQL antes de activarlo |
| 2026-11-03 | Etapa 5 | Activado `PROFILE_STORAGE=sqlserver` en `.env`; reconstruido e iniciado Compose. Ajustados “Cómo funciona” y las respuestas de arquitectura/flujo de IA para reflejar el repositorio configurable. | Health, rutas públicas/filtros, privacidad del perfil, avatar/PDF, IA basada en datos SQL, guardas anónimas, login/logout, sesión única y privacidad del contador comprobados. Lint pasa, backend 10/10, build Angular/Compose pasan con avisos de presupuesto existentes. Las comprobaciones HTTP no llamaron al registro de visitas; el dry-run posterior detecta divergencia en `personal.socials.github` y actividad de visitas en SQL, sin hacer cambios. | En progreso: mantener SQL; revisar/reconciliar JSON, probar mutaciones administrativas en SQL de prueba y rollback |
