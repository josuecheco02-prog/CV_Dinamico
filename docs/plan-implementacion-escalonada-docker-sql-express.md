# Plan de implementación escalonada: Docker y SQL Server Express

> **Estado del plan:** definido; implementación pendiente.  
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
| Base de datos | El usuario informa que SQL Server Express ya está instalado. La instancia, versión, puerto, TCP/IP, credenciales y conectividad aún deben verificarse. |
| Configuración de frontend | `frontend/src/environments/environment.ts` apunta actualmente a `http://localhost:3000/api`; no se debe usar esa URL para un navegador en otro dispositivo. |
| Dependencias locales | Frontend y backend declaran `perfil-cv` con `file:..`; los contextos Docker independientes propuestos en el plan de infraestructura no incluyen la raíz del repositorio. Debe resolverse y validarse antes de construir imágenes. |
| Cambios locales previos | El árbol de trabajo ya contiene modificaciones ajenas a este plan. No se deben incluir ni revertir como parte de su implementación. |

## Decisiones de implementación

1. **Primero conservar el almacenamiento JSON.** Dockerizar antes de migrar datos permite separar problemas de contenedores de problemas de persistencia SQL.
2. **No ejecutar SQL Server Express en Compose.** La base instalada se usará desde el host durante desarrollo; desde un contenedor, el backend tendrá que conectarse a `host.docker.internal` y a un puerto TCP explícito. No asumir que una instancia nombrada o el puerto 1433 están configurados.
3. **Mantener una selección explícita del repositorio** (por ejemplo, `PROFILE_STORAGE=json|sqlserver`) cuando ambos adaptadores estén listos. Nunca cambiar silenciosamente a una fuente vacía si la conexión SQL falla.
4. **No cambiar las rutas ni las formas de respuesta existentes** durante la extracción de persistencia y la migración.
5. **Persistir tanto datos como archivos.** Los volúmenes o montajes deben conservar `profile.json`, avatar y PDFs al recrear contenedores.
6. **Mantener secretos fuera de Git y de las imágenes.** Usar variables locales no versionadas y una cuenta SQL de aplicación con permisos mínimos.
7. **No confundir laboratorio local con producción.** SQL Server Express puede usarse para este entorno; cualquier despliegue público requiere decidir y documentar por separado su motor y controles operativos.

## Estados y reglas de seguimiento

- `[ ]` Pendiente
- `[-]` En progreso (indicar responsable/fecha si aplica)
- `[x]` Completa y validada (registrar evidencia)
- `[!]` Bloqueada (explicar el bloqueo y qué se necesita)

Al cerrar cada etapa, actualizar sus tareas, la matriz de cobertura, el estado general y el historial de cambios de este documento. No marcar cobertura por existir una función: debe haber una prueba automatizada o una verificación manual reproducible registrada.

## Etapas

### Etapa 0 — Baseline y verificación del entorno

**Estado: [ ] Pendiente**

- [ ] Registrar versión de Node.js/npm, Docker Desktop, WSL2 y Windows.
- [ ] Identificar instancia de SQL Express y versión; confirmar que el servicio está activo.
- [ ] Confirmar protocolo TCP/IP, puerto estático y conexión desde el host con SSMS o `sqlcmd`.
- [ ] Confirmar si el backend se ejecutará primero en Windows o en contenedor; para Compose, verificar resolución de `host.docker.internal` y acceso al puerto SQL.
- [ ] Crear y verificar respaldos íntegros de `profile.json` y `backend/public/uploads` antes de migrar.
- [ ] Ejecutar baseline y anotar resultado: `npm run lint`, `npm test --prefix backend`, `npm run build --prefix frontend`.
- [ ] Registrar cantidad de elementos e IDs de cada colección del JSON, número de visitas/IDs únicos y certificados existentes.

**Criterio de salida:** ambiente documentado y copia restaurable de los datos originales. No se habilita escritura en SQL todavía.

### Etapa 1 — Aislar el acceso a datos detrás de repositorios

**Estado: [ ] Pendiente**

- [ ] Añadir un repositorio JSON que encapsule lectura y escritura del perfil y de las visitas.
- [ ] Mover las lecturas/escrituras directas de `profile.controller.js` al repositorio, incluyendo edición de perfil y avatar.
- [ ] Hacer que `ai.controller.js` consulte datos actuales mediante el mismo acceso y no dependa de una copia obsoleta cargada al iniciar.
- [ ] Mantener un repositorio para metadatos PDF o integrar esos metadatos al repositorio de perfil sin cambiar su API pública.
- [ ] Preservar escritura segura y manejo explícito de errores; evitar respuestas exitosas si no se guardaron los datos.
- [ ] Añadir pruebas de equivalencia de respuestas y persistencia con almacenamiento JSON.

**Criterio de salida:** la aplicación sigue usando JSON por defecto y las pruebas de contrato existentes pasan sin cambio de comportamiento.

### Etapa 2 — Dockerizar el modo JSON

**Estado: [ ] Pendiente**

- [ ] Resolver la dependencia `file:..` en frontend/backend: comprobar usos reales y seleccionar un contexto de build que instale correctamente las dependencias, sin eliminar dependencias a ciegas.
- [ ] Añadir Dockerfile de backend y Dockerfile multi-stage de Angular con Nginx, alineados a las versiones del proyecto y a la salida real `dist/frontend/browser`.
- [ ] Añadir configuración Nginx para rutas SPA y proxy de `/api`, `/uploads` y `/health`.
- [ ] Configurar una URL de API adecuada al origen servido por Nginx; no fijar `localhost` para acceso desde otros equipos.
- [ ] Definir Compose para frontend y backend, sin servicio SQL en esta etapa.
- [ ] Montar almacenamiento persistente para datos JSON y uploads; comprobar que las rutas de escritura del backend apuntan al volumen.
- [ ] Definir `.dockerignore` y verificar que `.env`, `node_modules`, secretos y artefactos no se copian a las imágenes.
- [ ] Validar `docker compose config`, construir imágenes y levantar la aplicación.
- [ ] Probar `/`, rutas Angular al recargar, `/api/profile`, `/health`, avatar y PDFs.
- [ ] Recrear contenedores sin borrar volúmenes y confirmar que perfil, avatar y certificados permanecen.

**Criterio de salida:** aplicación local funcional en Docker con persistencia JSON comprobada y sin pérdida al recrear contenedores.

### Etapa 3 — Esquema y adaptador SQL Server Express

**Estado: [ ] Pendiente**

- [ ] Definir y versionar el esquema inicial en migraciones reproducibles.
- [ ] Acordar cómo se representan datos anidados y colecciones ordenadas/visibles; mantener IDs existentes y Unicode.
- [ ] Incluir el perfil y sus secciones, certificados PDF y visitas/IDs únicos en el modelo.
- [ ] Usar el driver `mssql` y configuración por variables de entorno; soportar la instancia y el puerto reales verificados en la etapa 0.
- [ ] Implementar el adaptador SQL para las operaciones requeridas por los controladores y la IA.
- [ ] Añadir conexión con errores explícitos y límites/reintentos acotados; no cambiar a JSON como fallback silencioso.
- [ ] Limitar el usuario SQL de la aplicación a los permisos necesarios; separar credenciales de administración/migración.
- [ ] Probar CRUD y filtros contra una base de pruebas desechable antes de importar el perfil real.
- [ ] Configurar `PROFILE_STORAGE` con valores validados y un valor por defecto explícito (`json`); un valor inválido debe impedir el arranque.

**Criterio de salida:** ambos adaptadores cumplen las mismas operaciones y el backend puede seleccionar SQL de forma explícita sin afectar el modo JSON.

### Etapa 4 — Importador JSON a SQL idempotente

**Estado: [ ] Pendiente**

- [ ] Crear comando de importación separado del arranque normal de la API.
- [ ] Añadir modo de previsualización/dry-run que informe conteos y conflictos sin escribir.
- [ ] Importar en transacción y conservar IDs; una segunda ejecución no debe duplicar secciones ni visitas.
- [ ] Definir explícitamente política para diferencias (actualizar, rechazar o preservar el registro SQL) y reportar conflictos.
- [ ] Validar campos requeridos, tipos y valores antes de modificar SQL.
- [ ] Comparar JSON y SQL por conteos, IDs, orden, visibilidad, campos clave, total de visitas y conjunto de IDs únicos.
- [ ] Exportar o respaldar la base antes de una importación real.
- [ ] Documentar los comandos, prerrequisitos, resultados esperados y recuperación ante error.

**Criterio de salida:** importación repetible y verificable; diferencias explicadas; JSON original intacto.

### Etapa 5 — Activar SQL en desarrollo y validar regresión

**Estado: [ ] Pendiente**

- [ ] Importar a una base local de desarrollo y ejecutar la API con `PROFILE_STORAGE=sqlserver`.
- [ ] Probar en modo SQL todas las rutas de lectura, filtros, edición admin, avatar, PDFs y asistente IA.
- [ ] Confirmar que visitas solo se registran con consentimiento y que el total solo es consultable por administrador autenticado.
- [ ] Confirmar que solo hay una sesión admin activa y que las operaciones administrativas siguen protegidas.
- [ ] Confirmar que los metadatos/archivos PDF son públicos para visitantes, pero carga/eliminación requieren autenticación.
- [ ] Confirmar que IA sigue siendo simulada y responde con el perfil actual y funcionalidades implementadas.
- [ ] Ejecutar lint, pruebas backend y build frontend; registrar resultados, incluidos fallos preexistentes y su clasificación.
- [ ] Probar rollback configurando `PROFILE_STORAGE=json` y verificar que la app vuelve a leer los datos previos.

**Criterio de salida:** paridad funcional comprobada y rollback probado. No borrar ni dejar de respaldar JSON en esta etapa.

### Etapa 6 — Operación local y persistencia

**Estado: [ ] Pendiente**

- [ ] Documentar el arranque, parada, logs, health checks y actualización de imágenes.
- [ ] Definir respaldos de SQL Express y de archivos subidos, almacenados fuera del volumen del contenedor.
- [ ] Probar restauración de la base y de archivos en un entorno limpio.
- [ ] Confirmar límites de recursos razonables para el equipo disponible.
- [ ] Definir procedimiento de migraciones de esquema y qué hacer si una migración falla.

**Criterio de salida:** otra ejecución desde las instrucciones puede iniciar, respaldar y restaurar el laboratorio sin depender de datos efímeros.

### Etapa 7 — Acceso remoto privado (opcional, posterior)

**Estado: [ ] Fuera de alcance actual**

- [ ] Confirmar explícitamente si se requiere Tailscale y qué dispositivos tendrán acceso.
- [ ] Restringir los puertos publicados y no exponer SQL Server directamente a Internet.
- [ ] Revisar CORS, proxy, autenticación, TLS y protección de secretos según la topología real.
- [ ] Probar desde un dispositivo autorizado y confirmar que un dispositivo no autorizado no accede.

**Criterio de salida:** acceso remoto privado probado sin exposición del motor SQL.

## Matriz de cobertura funcional y técnica

Actualizar la columna **Estado** con `Pendiente`, `En progreso`, `Cubierta` o `Bloqueada`; incluir referencia de prueba o evidencia. “Por cubrir” describe alcance, no cobertura ya conseguida.

| Requisito | Comportamiento que debe preservarse | Etapa | Prueba/evidencia requerida | Estado |
|---|---|---:|---|---|
| Contrato de API | Rutas y respuestas actuales se mantienen con JSON y SQL | 1, 3, 5 | Pruebas de rutas/contrato comparadas | Pendiente |
| Perfil y filtros | Perfil, colecciones, orden, visibilidad y filtros correctos | 1, 3, 5 | Pruebas de lectura/filtros en ambos repositorios | Pendiente |
| Visitas y consentimiento | Registro solo después de consentimiento; no revelar el total en registro | 1, 3, 5 | Prueba API y revisión del flujo frontend de cookies | Pendiente |
| Privacidad del contador | Total solo consultable por administrador autenticado | 3, 5 | Solicitud sin token rechazada; token válido autorizado | Pendiente |
| Sesión admin | Solo una sesión activa; logout invalida sesión; límites de login conservados | 5 | Suite backend de autenticación y regresión | Pendiente |
| Operaciones admin | Edición y cambios protegidos por autenticación | 1, 3, 5 | Intentos anónimos rechazados y flujo autorizado exitoso | Pendiente |
| Certificados PDF | Listado/descarga públicos; carga/eliminación solo admin | 1, 2, 3, 5 | Pruebas de acceso y persistencia de metadatos/archivos | Pendiente |
| Avatar | Carga autenticada y URL servida correctamente tras reinicios | 2, 5 | Carga, consulta y recreación de contenedor | Pendiente |
| Asistente IA | Simulado; usa datos actuales, no inventa proveedor ni capacidades | 1, 3, 5 | Pruebas de respuestas con perfil actualizado | Pendiente |
| Migración | Importación transaccional, repetible, sin duplicados y comparada | 4 | Dry-run, importación doble, reporte de diferencias | Pendiente |
| Rollback | Volver a JSON sin perder la fuente original | 5 | Cambio de configuración y lectura comprobada | Pendiente |
| Docker/Nginx | SPA, `/api`, `/uploads`, `/health`, configuración de API correcta | 2 | Build y pruebas HTTP local/remota | Pendiente |
| Persistencia | Datos, avatar y PDFs sobreviven recrear contenedores | 2, 6 | Prueba de recreación y restauración | Pendiente |
| Secretos y exposición | Secretos fuera de Git/imagen; SQL no expuesto a Internet | 2, 3, 6, 7 | Inspección de imagen/configuración y puertos publicados | Pendiente |
| Calidad | Lint, pruebas backend y build Angular ejecutables | Todas | Comandos y salidas registrados por etapa | Pendiente |

### Cobertura de pruebas automatizadas

No se declara un porcentaje de cobertura hasta que exista una herramienta de cobertura configurada y una ejecución guardada. Registrar por etapa:

| Fecha | Comando | Resultado | Pruebas nuevas/modificadas | Fallos y seguimiento |
|---|---|---|---|---|
| — | — | No ejecutado para este plan | — | — |

## Riesgos y bloqueos a vigilar

| Riesgo | Mitigación/condición para avanzar |
|---|---|
| Puerto o instancia SQL Express desconocidos | Verificar servicio, TCP/IP y puerto antes de configurar el backend; no asumir `localhost:1433`. |
| SQL Express no accesible desde Docker | Probar `host.docker.internal` y firewall local; mantener desarrollo fuera de Docker temporalmente si es necesario, sin abrir el puerto a redes públicas. |
| Dependencia `file:..` | Elegir y validar contexto de build antes de crear Dockerfiles definitivos. |
| Escritura dentro de imagen efímera | Configurar volúmenes y ubicación de datos antes de levantar la app en Compose. |
| Archivos y datos desincronizados | Respaldar JSON y uploads; importar metadatos y preservar archivos con una comprobación cruzada. |
| Diferencias de serialización/esquema | Mantener IDs, Unicode, orden y visibilidad; comparar respuestas antes de cambiar el repositorio activo. |
| Migración incompleta o repetida | Dry-run, transacción, idempotencia, reporte de diferencias y rollback probado. |
| Credenciales filtradas | `.env` ignorado por Git; verificar estado de Git y contenido de imagen antes de distribuirla. |

## Historial de ejecución

| Fecha | Etapa | Cambio realizado | Validación/evidencia | Estado |
|---|---|---|---|---|
| 2026-11-03 | Plan | Se creó este plan; no se modificó código ni se ejecutaron migraciones. SQL Express consta como instalado por indicación del usuario, aún no verificado técnicamente. | Revisión de configuración y código fuente; implementación pendiente. | Plan definido |
