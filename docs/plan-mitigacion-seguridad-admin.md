# Plan de mitigación de seguridad del administrador

## Alcance

Este plan aborda los riesgos identificados en el flujo de autenticación y administración del portafolio. El sistema debe permitir **una sola sesión de administrador activa a la vez**. No se implementará soporte multisesión: un inicio de sesión nuevo invalida el token anterior.

## Hallazgos y acciones

### 1. Proteger el cierre de sesión

**Prioridad:** alta  
**Riesgo:** el endpoint `POST /api/auth/logout` no requiere autenticación y puede invalidar el token administrativo activo.

**Acciones:**

- Aplicar el middleware `requireAuth` a la ruta de cierre de sesión.
- Hacer que el cierre invalide la sesión correspondiente al token autenticado.
- Conservar el comportamiento de sesión única: una petición con un token anterior o inválido no debe cerrar la sesión activa.

**Archivos relacionados:**

- `backend/src/routes/auth.routes.js`
- `backend/src/controllers/auth.controller.js`
- `backend/src/middlewares/auth.middleware.js`

### 2. Limitar intentos de inicio de sesión

**Prioridad:** media  
**Riesgo:** no se observa un límite de intentos en `POST /api/auth/login`, lo que facilita intentos repetidos de adivinar la contraseña.

**Acciones:**

- Añadir limitación de solicitudes al endpoint de inicio de sesión por origen y ventana de tiempo.
- Responder con HTTP `429 Too Many Requests` cuando se exceda el límite.
- Configurar correctamente los proxies de confianza si el despliegue está detrás de un proxy, para que la identificación del origen sea fiable.
- Si se despliega una sola instancia, evaluar un almacén en memoria; si hay varias instancias, utilizar almacenamiento compartido para que el límite sea consistente.

**Archivos relacionados:**

- `backend/src/routes/auth.routes.js`
- `backend/src/app.js`
- `backend/package.json` (si se incorpora una dependencia de limitación)

### 3. Mantener y verificar la sesión única

**Prioridad:** media  
**Comportamiento requerido:** solo el token más reciente debe ser válido.

**Acciones:**

- Mantener un único token activo en el servidor.
- Al autenticar correctamente un nuevo inicio de sesión, invalidar el token previo.
- No sustituir este diseño por una colección de sesiones activas.
- Considerar una expiración del token además de su invalidación al cerrar sesión o reiniciar el servidor; definir la duración antes de implementarla.

**Archivos relacionados:**

- `backend/src/controllers/auth.controller.js`
- `backend/src/middlewares/auth.middleware.js`

### 4. Proteger la contraseña administrativa

**Prioridad:** alta  
**Acciones:**

- Configurar `ADMIN_PASSWORD` como un secreto fuerte en el entorno de ejecución.
- No guardar el valor real en el repositorio ni incluirlo en registros o mensajes de error.
- Verificar que las instrucciones de despliegue expliquen cómo configurar el secreto sin exponerlo.

**Archivo relacionado:**

- `DEPLOY.md`

## Pruebas de aceptación

1. El cierre de sesión sin token o con un token inválido responde `401` y no invalida el token vigente.
2. El cierre de sesión con el token vigente tiene éxito y ese token deja de autorizar operaciones administrativas.
3. Las rutas que modifican el perfil siguen rechazando solicitudes sin autenticación válida.
4. Al iniciar sesión desde un segundo cliente, el token del primer cliente deja de ser válido; solo el segundo token permite operaciones administrativas.
5. Al exceder el límite de intentos de inicio de sesión, el endpoint responde `429`.
6. Una vez transcurrido el periodo configurado, se pueden volver a realizar intentos según la política definida.
7. El valor de `ADMIN_PASSWORD` no aparece en el código fuente ni en los registros.

## Orden propuesto

1. Proteger y probar el cierre de sesión.
2. Incorporar el límite de intentos y validar su comportamiento en el entorno de despliegue.
3. Añadir pruebas que fijen el comportamiento de sesión única.
4. Revisar la configuración y documentación del secreto `ADMIN_PASSWORD`.
5. Ejecutar las pruebas relevantes y verificar manualmente los flujos administrativos.

## Estado

Implementado:

- El endpoint de cierre de sesión exige el token admin activo.
- El inicio de sesión limita cinco intentos fallidos por IP en una ventana de 15 minutos; los inicios exitosos no consumen el límite.
- El modal informa cuando la contraseña falla, muestra los intentos restantes y presenta una cuenta regresiva hasta que se reinicia el límite. Bloquea nuevos envíos mientras no queden intentos.
- Se mantiene una sola sesión admin activa; un nuevo inicio invalida el token anterior.
- Se configuró la confianza de un proxy para obtener la IP del cliente detrás de Render.
- Se añadieron pruebas automatizadas para autorización de cierre, sesión única y limitación de intentos.
- Se documentaron las recomendaciones para el secreto administrativo y la topología del proxy en el plan de despliegue vigente.

Pendiente para operación: configurar una contraseña fuerte como `ADMIN_PASSWORD` en el panel del proveedor, confirmar la topología de proxy del servicio desplegado y ejecutar las pruebas tras cada despliegue.
