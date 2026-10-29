# Plan gratuito de despliegue y migración de datos

## Objetivo

Publicar el portfolio con costo de plataforma de $0, mantener la URL del sitio disponible y permitir que API y base de datos se reactiven al recibir visitas. La fuente actual `profile.json` se migrará a SQL Server de forma gradual, sin cambiar las respuestas que consume Angular.

## Decisión recomendada

| Parte | Servicio | Comportamiento del nivel gratuito |
|---|---|---|
| Frontend Angular | Netlify Static Site | Permanece publicado; sujeto a límites gratuitos de uso y build. |
| API Express | Render Web Service Free | Se duerme tras 15 minutos sin tráfico y vuelve a arrancar al recibir una petición; el primer acceso puede tardar aproximadamente un minuto. |
| Base de datos | Azure SQL Database Free | SQL administrado compatible con SQL Server; se pausa tras inactividad y tiene una cuota mensual gratuita. |
| Administración visual | SSMS o DBeaver | Se conectan a la base remota; no instalan ni sustituyen el motor SQL Server. |

No hace falta instalar SQL Server en Windows para esta arquitectura. La base estará en Azure y se podrá administrar desde SSMS/DBeaver. Esto evita el bloqueo de idioma del instalador local.

## Disponibilidad y costo: expectativas reales

- La URL de Netlify puede quedarse fija y el sitio estático sigue sirviendo la página.
- No existe disponibilidad garantizada de extremo a extremo en un plan gratuito. La API y la base pueden dormir, así que la primera visita después de inactividad tendrá demora.
- Render Free duerme tras 15 minutos sin tráfico; al despertar tarda alrededor de un minuto. El límite gratuito documentado es de 750 horas de instancia por workspace al mes; el tiempo dormido no consume esas horas.
- Azure SQL Database Free incluye actualmente 100,000 segundos de vCore al mes por base y 32 GB de datos. Se pausa automáticamente después de 15 minutos sin actividad. Al crearla, seleccionar el comportamiento **AutoPause** al agotar la cuota mensual; no seleccionar la opción que continúa con cargos.
- La cuota gratis, los límites y la disponibilidad de Azure dependen de la suscripción. Revisar el resumen de costo antes de crear recursos y monitorear el uso. Si Azure no permite crear la oferta gratuita en la suscripción, detenerse antes de crear una base facturable.
- Render Free no ofrece disco persistente. No guardar datos que deban sobrevivir reinicios en el filesystem del backend.

Referencias oficiales consultadas:
- [Render: nivel gratuito y limitaciones](https://render.com/docs/free)
- [Azure SQL Database: oferta gratuita](https://learn.microsoft.com/en-us/azure/azure-sql/database/free-offer)
- [Netlify: configuración de build](https://docs.netlify.com/configure-builds/overview/)

## Flujo de una visita

1. El visitante abre la URL fija de Netlify.
2. Angular llama a la API de Render.
3. Si la API está dormida, Render la inicia; la primera carga dinámica puede tardar cerca de un minuto.
4. La API conecta a Azure SQL. Si la base también está pausada, SQL la reanuda y la primera consulta puede tardar más.
5. Las siguientes solicitudes son más rápidas hasta que ambos servicios vuelvan a estar inactivos.

No se necesita prender y apagar manualmente para ahorrar: la suspensión por inactividad lo hace. Si necesitas que cada visita cargue sin espera, un plan gratuito no puede garantizarlo; habría que pagar por servicios siempre activos.

## Arquitectura de datos para migrar desde JSON

La migración debe preservar las rutas y formas de respuesta actuales (`/api/profile`, `/api/ai/ask`, login, visitas y edición). Angular no debería enterarse de si los datos provienen de JSON o SQL.

### Etapa 1: aislar el acceso a datos

Crear una capa de repositorio en el backend con operaciones para leer y guardar el perfil, listas, visitas y cambios administrativos. Implementar primero un repositorio JSON que use el archivo actual. Los controllers no deben leer `profile.json` directamente.

Puntos que deben entrar en esta etapa:
- `profile.controller.js` hoy lee y escribe el JSON directamente, incluso para avatar, edición y visitas.
- `ai.controller.js` importa el JSON al cargar el proceso; también debe consultar el repositorio para no quedarse con datos anteriores en memoria.
- Mantener la respuesta HTTP actual durante el cambio, incluidos campos opcionales y filtros.

### Etapa 2: definir el esquema SQL

Usar `mssql` desde Express y crear migraciones SQL versionadas. El modelo inicial puede incluir:

- `Profile`, `PersonalInfo` y `Bio` para los datos individuales y sociales.
- `Skills`, `Experience`, `Projects`, `Certifications`, `Academic` y `Achievements` para las colecciones ordenadas/visibles.
- `Visits` para visitantes únicos y conteo.

Definir claves estables (usar los IDs actuales de los elementos), restricciones e índices necesarios. Mantener el secreto de administrador en variables de entorno; no guardarlo como texto plano en una tabla.

### Etapa 3: importar y comparar

Crear un script idempotente que lea `backend/src/data/profile.json` e inserte/actualice registros en una transacción. Si se ejecuta dos veces, no debe duplicar skills, proyectos ni visitas.

Antes de cambiar producción:
- guardar una copia del JSON original;
- comparar cantidades por sección, IDs y campos principales entre JSON y SQL;
- probar lectura, filtros, edición, alta de elementos, login y visitas;
- confirmar que la API entrega las mismas respuestas que antes.

### Etapa 4: cambiar el repositorio activo

Cambiar mediante configuración de backend (`PROFILE_STORAGE=json` o `PROFILE_STORAGE=sqlserver`) qué repositorio usa la API. Desplegar primero con SQL en un ambiente de prueba, verificar `/health` y `/api/profile`, y después cambiar producción. Conservar el JSON como respaldo hasta verificar la migración.

Si falla el cambio, volver temporalmente a `PROFILE_STORAGE=json`; no borrar el archivo original hasta tener exportación y respaldo comprobados.

## Configuración de despliegue

### Render: API

- Tipo: **Web Service**, plan **Free**.
- Para evitar acceso a rutas fuera del servicio, no desplegar con `Root Directory: backend` mientras `backend/package.json` dependa de `"perfil-cv": "file:.."`: Render no proporciona al servicio los archivos fuera de su root directory. Esa dependencia no se usa en `backend/src`; eliminarla de `backend/package.json` y regenerar `backend/package-lock.json` antes de desplegar.
- Build command: `npm install`.
- Start command: `npm start`.
- Configurar `FRONTEND_URL` y `ADMIN_PASSWORD` en Environment.
- Usar una contraseña administrativa única de al menos 20 caracteres aleatorios; guardarla únicamente como variable de entorno y no en Git ni en registros. La API permite cinco intentos fallidos de inicio de sesión por IP cada 15 minutos y mantiene una sola sesión admin activa.
- El backend confía en un salto de proxy (`trust proxy = 1`) para detectar la IP de origen detrás de Render. Mantener esta configuración acorde con la topología real del servicio y revisarla si cambia el proxy.
- **No fijar `PORT=3000`** en Render. El servidor ya usa `process.env.PORT || 3000`; dejar que Render inyecte el puerto.
- Añadir `engines.node` en `backend/package.json` para fijar una versión compatible con la usada localmente.
- Configurar variables SQL solo después de crear la base: servidor, nombre, usuario, contraseña y cifrado TLS. En producción, usar cifrado y una cuenta con permisos mínimos. No subir secretos al repositorio.
- Configurar la regla de firewall de Azure para permitir únicamente las conexiones necesarias desde Render y desde la IP propia cuando se use SSMS/DBeaver. No habilitar acceso irrestricto.

### Netlify: frontend

- Base directory: `frontend`.
- Build command: `npm run build`.
- Publish directory: `dist/frontend/browser` (relativo a `frontend`, que es el base directory).
- La API se configura al compilar: ahora `environment.ts` apunta a `http://localhost:3000/api` y Angular no tiene reemplazo de archivo de producción configurado. Añadir una configuración de producción con la URL de Render, sin cambiar la URL local de desarrollo. Una variable creada en Netlify no reemplaza automáticamente el valor de `environment.ts`; el build debe leerla o usar un archivo de entorno/reemplazo de Angular.
- Conservar `frontend/public/_redirects` con `/* /index.html 200` si se habilitan rutas Angular.

### Dependencia local del paquete raíz

El backend declara `perfil-cv` como dependencia `file:..`, aunque no hay imports de ese paquete en `backend/src`. Con `Root Directory: backend`, Render no puede acceder al padre. Eliminar esa dependencia es el camino recomendado; comprobar también si el frontend la necesita antes de retirarla de `frontend/package.json`.

## Datos que aún no son persistentes

- El endpoint de avatar guarda el archivo en `backend/public/uploads`. Render Free pierde cambios del filesystem al dormir, reiniciar o desplegar. Antes de usar cargas de avatar en producción, migrar las imágenes a almacenamiento persistente externo o desactivar la carga y usar una URL estable.
- Los PDFs de certificados (máximo 7.5 MB por archivo) también se guardan en `backend/public/uploads/certifications`; el listado se solicita bajo demanda al acercarse a esa sección y los archivos se muestran en un visor. En Render Free esos archivos no son persistentes y pueden desaparecer con reinicios o despliegues. Antes de depender de ellos en producción, configurar un disco persistente o migrarlos a almacenamiento externo.
- El token de administrador vive en memoria y se invalida al reiniciar el backend. Para el uso temporal del panel es aceptable, pero se debe considerar en cada arranque; no equivale a una sesión durable.

## Orden de trabajo

1. Confirmar que la suscripción de Azure ofrece Azure SQL Database Free y revisar el costo estimado antes de crearla.
2. Crear la base gratuita con auto pausa y tope mensual configurado para pausar, no facturar excedentes.
3. Separar repositorio JSON de los controllers, manteniendo las respuestas actuales.
4. Crear migraciones SQL y el importador idempotente desde `profile.json`.
5. Probar localmente contra Azure SQL con SSMS/DBeaver y el backend; no abrir el firewall a todo Internet.
6. Corregir el paquete local `file:..`, variables de producción y configuración de Render/Netlify.
7. Desplegar, validar API y UI, revisar cuotas y probar el despertar tras inactividad.
8. Mantener el JSON de respaldo; retirarlo solo después de verificar lecturas y escrituras en SQL.

## Alternativa si Azure SQL Free no está disponible

Supabase Free permite pausar/reanudar el proyecto desde el panel, pero usa PostgreSQL y ya no sería SQL Server. Solo elegirlo si la prioridad de control manual pesa más que conservar el motor SQL Server. Render Postgres Free no se recomienda para datos que deban durar: la oferta publicada caduca a los 30 días.
