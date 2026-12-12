# Auditoría técnica --- CV_Dinamico

**Fecha de revisión:** 12 de diciembre de 2026\
**Repositorio:**
[josuecheco02-prog/CV_Dinamico](https://github.com/josuecheco02-prog/CV_Dinamico)\
**Rama revisada:** `master`\
**Commit observado:** `4095d7d`\
**Alcance:** revisión estática de frontend, backend, infraestructura y
CI/CD.\
**Estado:** informe de hallazgos; no se realizaron modificaciones ni
commits.

------------------------------------------------------------------------

## 1. Resumen ejecutivo

El proyecto presenta una base técnica razonable: Angular, TypeScript,
Express, SQL Server con alternativa JSON, Docker Compose y Nginx. Cuenta
con pruebas unitarias para varias áreas y automatización mediante GitHub
Actions.

No se recomienda reescribir la aplicación ni cambiar el stack. La
prioridad es corregir problemas concretos en la proyección de datos
públicos, la integridad del contador de visitas, la política de
auditoría de dependencias y algunos flujos de persistencia y sesión.

Los hallazgos más relevantes son:

1.  La API pública puede devolver elementos marcados como
    `visible: false`.
2.  El endpoint de visitas acepta identificadores arbitrarios
    proporcionados por el cliente.
3.  `npm audit` no bloquea CI aunque encuentre vulnerabilidades de nivel
    alto.
4.  El asistente puede trabajar con datos desactualizados durante el TTL
    de la caché.
5.  La sesión administrativa se mantiene en memoria del proceso.
6.  La actualización concurrente del perfil puede sobrescribir cambios
    de otra sesión.

### Distribución por prioridad

  ------------------------------------------------------------------------
  Prioridad                                 Cantidad Interpretación
  --------------------- ---------------------------- ---------------------
  P1                                               3 Corregir antes de
                                                     considerar el
                                                     despliegue endurecido
                                                     para producción

  P2                                               9 Corregir en el
                                                     siguiente ciclo de
                                                     mantenimiento

  P3                                               7 Mejoras de robustez,
                                                     escalabilidad y
                                                     mantenibilidad
  ------------------------------------------------------------------------

La prioridad es una evaluación técnica orientativa. Debe ajustarse según
el modelo de amenazas, el uso real del sitio y si los datos ocultos
representan información privada.

------------------------------------------------------------------------

## 2. Hallazgos P1 --- prioridad alta

### F-06 --- La API pública no filtra elementos marcados como ocultos

-   **Archivos:** `backend/src/controllers/profile.controller.js`,
    `backend/src/controllers/ai.controller.js`
-   **Problema:** `getFullProfile()` elimina algunas propiedades
    (`pdfCertifications`, `visits`, `userIds`), pero no filtra de forma
    general las colecciones `skills`, `experience`, `projects`,
    `certifications` y `academic` según `visible: false`.
-   **Alcance:** los endpoints públicos que entregan esas colecciones
    pueden incluir registros que la interfaz oculta visualmente. Algunas
    respuestas del asistente también pueden utilizar certificaciones,
    logros o experiencias no visibles.
-   **Reproducción conceptual:** guardar un elemento de una colección
    con `visible: false` y consultar `GET /api/profile` o el endpoint
    público correspondiente. Verificar si el elemento sigue apareciendo
    en el JSON.
-   **Impacto:** exposición de datos que el administrador esperaba
    mantener fuera de la vista pública. La gravedad es especialmente
    alta si el campo `visible` se utiliza como control de privacidad.
-   **Solución recomendada:** implementar una proyección pública común
    en una capa de servicio. Filtrar todas las colecciones por
    `visible !== false` antes de responder y reutilizar esa proyección
    en los endpoints públicos y en el asistente.
-   **Pruebas de aceptación:**
    -   Los registros ocultos no aparecen en ningún endpoint público.
    -   Los registros ocultos no se utilizan en respuestas del
        asistente.
    -   Los endpoints administrativos siguen permitiendo consultar y
        editar esos registros.
    -   Se cubren todas las colecciones, no solo una.

### F-07 --- El contador de visitas puede manipularse desde el cliente

-   **Archivos:** `backend/src/controllers/profile.controller.js`,
    `backend/src/routes/profile.routes.js`,
    `frontend/src/app/shared/components/visit-counter/visit-counter.component.ts`
-   **Problema:** `POST /api/profile/visit` acepta un `userId` enviado
    por el cliente y limitado en longitud, pero no se observa un
    mecanismo que demuestre que ese identificador fue emitido por el
    servidor. Tampoco se observa un límite de frecuencia específico para
    este endpoint.
-   **Alcance:** un cliente puede enviar identificadores aleatorios y
    provocar incrementos artificiales del contador y crecimiento de
    `cv.UserVisitors` o del arreglo JSON `userIds`.
-   **Reproducción conceptual:** enviar repetidamente solicitudes al
    endpoint con valores diferentes de `userId` y comprobar si cada
    solicitud incrementa el contador.
-   **Impacto:** pérdida de confiabilidad de la métrica y posible
    crecimiento innecesario del almacenamiento.
-   **Solución recomendada:** aplicar rate limiting específico, definir
    una política de retención y considerar identificadores o
    comprobantes emitidos/validados por el servidor. No confiar en el
    consentimiento almacenado únicamente en Angular como control del
    lado servidor.
-   **Pruebas de aceptación:**
    -   Las solicitudes repetidas desde un mismo origen tienen límites
        razonables.
    -   Los identificadores inválidos o no autorizados se rechazan.
    -   Se documenta la política de deduplicación y retención.
    -   El contador no puede incrementarse ilimitadamente mediante
        solicitudes automatizadas sencillas.

### F-17 --- `npm audit` no bloquea el pipeline

-   **Archivo:** `.github/workflows/ci.yml`
-   **Problema:** los pasos `npm audit --audit-level=high` de frontend y
    backend están configurados con `continue-on-error: true`.
-   **Impacto:** el workflow puede terminar correctamente aunque el
    análisis detecte vulnerabilidades de severidad alta o crítica.
-   **Solución recomendada:** separar el reporte informativo del control
    de calidad obligatorio. El gate debe fallar ante vulnerabilidades
    acordes con la política del proyecto; las excepciones deben tener
    justificación, responsable y fecha de revisión.
-   **Pruebas de aceptación:**
    -   Una vulnerabilidad que supere el umbral configurado hace fallar
        el job de seguridad.
    -   Las excepciones aprobadas quedan documentadas y tienen
        vencimiento.
    -   El reporte de auditoría sigue disponible como artefacto o salida
        del workflow.

------------------------------------------------------------------------

## 3. Hallazgos P2 --- prioridad media

### F-01 --- La caché SQL no se invalida después de escrituras

-   **Archivo:**
    `backend/src/repositories/sqlserver-profile.repository.js`

-   **Código relevante:**

    ``` js
    const CACHE_TTL_MS = 60_000;
    let cachedProfile = null;
    let cacheExpiresAt = 0;
    ```

-   **Problema:** los métodos de escritura y actualización no invalidan
    la caché.

-   **Alcance confirmado:** `readCached()` es utilizado por
    `backend/src/controllers/ai.controller.js`. Por ello, el efecto
    observado es que el asistente puede responder con información
    anterior hasta 60 segundos después de una modificación. No se debe
    asumir que afecta a todos los endpoints de perfil: los endpoints de
    perfil y contador observados utilizan `read()`.

-   **Solución recomendada:** agregar `invalidateCache()` y ejecutarlo
    después de cada escritura exitosa que modifique el perfil.

-   **Pruebas de aceptación:** actualizar un dato y consultar
    inmediatamente al asistente; la respuesta debe reflejar el valor
    nuevo.

### F-02 --- La sesión administrativa se almacena en memoria

-   **Archivos:** `backend/src/controllers/auth.controller.js`,
    `backend/src/middlewares/auth.middleware.js`
-   **Problema:** el estado de sesión utiliza variables globales del
    proceso, por ejemplo `activeToken` y `activeExpiresAt`.
-   **Impacto:** un nuevo inicio de sesión puede invalidar el anterior;
    reiniciar el backend elimina el estado; varias réplicas podrían
    tener estados distintos y aceptar o rechazar la misma sesión de
    manera inconsistente.
-   **Solución recomendada:** si el requisito es sesión única, conservar
    esa semántica con estado persistente compartido en SQL Server o
    Redis, incluyendo expiración y revocación. Si no se requiere sesión
    única, definir un modelo de sesiones por usuario.
-   **Pruebas de aceptación:** validar reinicios, expiración, revocación
    y comportamiento con más de una instancia.

### F-08 --- Los errores de Multer pueden terminar como HTTP 500

-   **Archivos:** `backend/src/controllers/profile.controller.js`,
    `backend/src/middlewares/error.middleware.js`,
    `backend/src/routes/profile.routes.js`
-   **Problema:** la ruta de avatar usa `avatarUpload.single("avatar")`.
    Los errores de tamaño, MIME o archivo inválido pueden llegar al
    middleware genérico y convertirse en 500.
-   **Impacto:** códigos HTTP poco precisos y respuestas engañosas para
    el cliente.
-   **Solución recomendada:** mapear explícitamente `MulterError` y
    errores de validación de archivo. Usar 413 para tamaño excedido y
    400 o 415 para contenido/tipo no aceptado, según el contrato de API.
-   **Pruebas de aceptación:** probar archivo mayor a 2 MB, MIME no
    permitido, archivo corrupto y error interno real.

### F-09 --- El asistente falla cuando las colecciones están vacías

-   **Archivo:** `backend/src/controllers/ai.controller.js`

-   **Problema:** el código busca un empleo actual o el primer elemento:

    ``` js
    const currentJob = (profile) =>
      profile.experience.find((e) => e.current) || profile.experience[0];
    ```

    Si `experience` está vacío, el resultado es `undefined`; acceder
    posteriormente a propiedades como `role` o `company` puede lanzar
    una excepción. Se observó un riesgo equivalente en consultas de
    formación cuando `academic` está vacío.

-   **Impacto:** ciertas preguntas válidas pueden producir HTTP 500 si
    el perfil no contiene experiencia o formación.

-   **Solución recomendada:** manejar explícitamente colecciones vacías
    y devolver una respuesta de fallback. Aplicar también el filtrado de
    elementos no visibles.

-   **Pruebas de aceptación:** probar perfil sin experiencia, sin
    formación y sin ambas colecciones.

### F-10 --- La base de datos y el sistema de archivos no se actualizan atómicamente

-   **Archivo:**
    `backend/src/controllers/pdf-certification.controller.js`; también
    revisar `uploadAvatar()` en
    `backend/src/controllers/profile.controller.js`.
-   **Problema:** al eliminar una certificación PDF se elimina primero
    el registro y después el archivo. Si falla la eliminación física,
    puede quedar un archivo huérfano servido desde `/uploads/`. En la
    actualización del avatar, el archivo `avatar.jpg` puede reemplazarse
    antes de confirmar la actualización de los metadatos del perfil.
-   **Impacto:** archivos huérfanos o desincronización entre archivo y
    metadatos.
-   **Solución recomendada:** utilizar archivos temporales o
    versionados, actualizar la referencia de base de datos después de
    confirmar el archivo y añadir operaciones compensatorias o una tarea
    de limpieza.
-   **Pruebas de aceptación:** simular fallos de filesystem y de base de
    datos en cada etapa; verificar que no queden referencias rotas ni
    archivos huérfanos persistentes.

### F-13 --- No hay control de concurrencia optimista en la edición del perfil

-   **Archivos:** `backend/src/controllers/profile.controller.js`,
    `backend/src/repositories/sqlserver-profile.repository.js`,
    `frontend/src/app/shared/components/edit-profile/edit-profile.component.ts`
-   **Problema:** el editor trabaja sobre una copia del perfil y envía
    el perfil completo mediante `PUT`. Dos sesiones pueden cargar la
    misma versión, editar campos distintos y guardar; la última
    escritura puede sobrescribir cambios de la primera.
-   **Impacto:** pérdida silenciosa de actualizaciones concurrentes. Una
    transacción SQL por sí sola no evita este escenario de *lost
    update*.
-   **Solución recomendada:** agregar una versión de perfil o
    `rowversion` en SQL Server. El cliente envía la versión que editó y
    el backend rechaza una versión obsoleta con HTTP 409 Conflict.
-   **Pruebas de aceptación:** dos sesiones editan el mismo perfil; la
    segunda escritura con versión antigua debe recibir 409 y no
    sobrescribir el primer cambio.

### F-14 --- El token se almacena en `sessionStorage`

-   **Archivo:** `frontend/src/app/core/services/auth.service.ts`
-   **Problema:** el token administrativo se guarda en `sessionStorage`
    bajo `admin-session-token`.
-   **Impacto:** cualquier JavaScript que consiga ejecutarse en el mismo
    origen ---por ejemplo, mediante una vulnerabilidad XSS--- podría
    leer el token.
-   **Solución recomendada:** evaluar una cookie `HttpOnly`, `Secure` y
    `SameSite`, con protección CSRF y configuración coherente de CORS y
    proxy. Si se conserva almacenamiento accesible a JavaScript,
    documentar el riesgo y endurecer la prevención de XSS.
-   **Nota:** no se demostró una vulnerabilidad XSS; este hallazgo
    describe la exposición inherente del mecanismo de almacenamiento.
-   **Pruebas de aceptación:** verificar atributos de cookie si se migra
    y probar los controles CSRF, CORS y expiración.

### F-18 --- CI construye imágenes, pero no prueba el despliegue integrado

-   **Archivo:** `.github/workflows/ci.yml`
-   **Problema:** el job Docker construye las imágenes de backend y
    frontend, pero no se observó una prueba integral que levante el
    stack Compose y valide la comunicación entre Nginx, backend y
    persistencia.
-   **Impacto:** una imagen puede compilar correctamente y aun así
    fallar al ejecutarse integrada.
-   **Solución recomendada:** añadir una etapa de integración que
    levante el entorno con healthchecks y ejecute pruebas HTTP contra
    las superficies pública y administrativa.
-   **Pruebas de aceptación:** comprobar disponibilidad, conectividad,
    persistencia y rutas públicas/admin después de levantar Compose.

------------------------------------------------------------------------

## 4. Hallazgos P3 --- mejoras de robustez y mantenibilidad

### F-03 --- `safeCompare` no normaliza longitudes antes de `timingSafeEqual`

-   **Archivo:** `backend/src/controllers/auth.controller.js`
-   **Problema:** `timingSafeEqual` requiere buffers de la misma
    longitud. El `try/catch` devuelve `false` ante longitudes distintas,
    pero no garantiza un patrón de comparación uniforme para todos los
    casos.
-   **Solución recomendada:** normalizar ambos valores mediante un hash
    criptográfico de longitud fija y comparar los buffers resultantes
    con `timingSafeEqual`.
-   **Nota:** no se demostró una explotación; es un endurecimiento del
    mecanismo de comparación.

### F-04 --- La CSP permite `unsafe-inline` en scripts

-   **Archivo:** `frontend/nginx.conf`
-   **Problema:** la directiva `script-src` incluye `'unsafe-inline'`,
    lo que reduce la protección que aporta Content Security Policy
    frente a ciertos escenarios XSS.
-   **Solución recomendada:** evaluar nonces o hashes y retirar
    `unsafe-inline` después de validar compatibilidad con Angular y los
    componentes de terceros, incluido CKEditor si aplica.
-   **Pruebas de aceptación:** probar la aplicación con la política
    endurecida y verificar que los scripts legítimos sigan funcionando.

### F-12 --- El repositorio JSON no está preparado para múltiples instancias concurrentes

-   **Archivo:** `backend/src/repositories/profile.repository.js`
-   **Problema:** la escritura utiliza archivo temporal y renombrado
    síncrono. Es un patrón razonable para una instancia única, pero la
    caché y la sincronización son locales al proceso.
-   **Impacto:** con varias instancias compartiendo almacenamiento,
    podrían aparecer cachés divergentes o sobrescrituras.
-   **Solución recomendada:** mantener JSON para desarrollo o
    despliegues de una sola instancia y utilizar SQL Server como
    almacenamiento de producción escalable. Si se requiere JSON
    compartido, diseñar bloqueo y sincronización explícitos.

### F-15 --- El componente editor concentra demasiadas responsabilidades

-   **Archivo:**
    `frontend/src/app/shared/components/edit-profile/edit-profile.component.ts`
-   **Problema:** el coordinador administra drawer, pestañas,
    normalización, orden, borrador, validación y guardado, además de
    coordinar los componentes hijos.
-   **Impacto:** mayor acoplamiento y dificultad para probar o
    evolucionar el flujo.
-   **Solución recomendada:** extraer la gestión del borrador,
    normalización y persistencia a un servicio/facade de edición.
    Mantener el componente como coordinador de UI.
-   **Criterio:** refactor incremental, sin introducir capas
    innecesarias.

### F-16 --- El historial del chat no tiene un límite explícito

-   **Archivo:** `frontend/src/app/ai-chat/ai-chat.component.ts`
-   **Problema:** el signal `messages` agrega mensajes sin un límite
    visible.
-   **Impacto:** crecimiento del DOM y memoria durante sesiones largas.
-   **Solución recomendada:** limitar el historial en memoria, por
    ejemplo a los últimos 50 mensajes, o compactar mensajes antiguos.
-   **Pruebas de aceptación:** enviar una conversación larga y verificar
    que el número de mensajes retenidos se mantenga acotado.

### F-19 --- `trust proxy` está configurado con un salto fijo

-   **Archivo:** `backend/src/app.js`

-   **Código observado:**

    ``` js
    app.set("trust proxy", 1);
    ```

-   **Problema:** confiar en un salto es correcto únicamente si la
    topología garantiza que el backend recibe tráfico a través del proxy
    esperado. Si existe acceso directo al backend, cabeceras
    `X-Forwarded-For` podrían influir en la IP que interpreta Express.

-   **Solución recomendada:** configurar proxies o rangos de confianza
    concretos y restringir el acceso directo al backend.

-   **Nota:** es un riesgo condicionado a la topología; no se confirmó
    que el backend sea accesible directamente.

### F-20 --- Faltan pruebas de integración de las superficies Nginx pública y administrativa

-   **Archivo:** `frontend/nginx.conf`
-   **Problema:** la configuración contempla superficies separadas para
    público (8080) y administración (8081), pero no se identificó una
    suite de integración que garantice sus reglas de acceso.
-   **Pruebas recomendadas:**
    -   `GET` público `/api/profile` → 200.
    -   `PUT` público `/api/profile` → 403.
    -   `GET` público `/api/auth/session` → 403.
    -   `GET` administrativo `/api/profile` → 200.
    -   `PUT` administrativo sin token → 401.
    -   `PUT` administrativo con token válido → respuesta de éxito.
    -   Verificar que los puertos publicados en el host estén limitados
        a `127.0.0.1` cuando esa sea la intención del despliegue.
-   **Solución recomendada:** automatizar estas verificaciones con
    Docker Compose y pruebas HTTP.

------------------------------------------------------------------------

## 5. Estado de pruebas y CI observado

### Cobertura existente identificada

Se localizaron pruebas para varias áreas del backend y frontend:

-   Backend: autenticación, CORS, middleware de errores, repositorio de
    perfil, repositorio SQL, importación de perfil y controlador de IA.
-   Frontend: `AuthService`, `ProfileStore`, exportación de CV, panel
    administrativo y traducciones.

### Áreas sin pruebas específicas identificadas

-   Controlador de perfil y reglas de visibilidad.
-   Controlador de certificaciones PDF y fallos de filesystem.
-   Traducción de errores de Multer.
-   Invalidación de caché SQL después de escrituras.
-   Concurrencia de actualizaciones.
-   Integración de Docker Compose y reglas Nginx público/admin.

### Ejecuciones de GitHub Actions revisadas

Se revisaron ejecuciones de Dependabot con estos identificadores:

-   `49028894723`
-   `49028878418`
-   `49028859094`

Se observaron fallos en actualizaciones de `@eslint/js` 10.0.1,
`jasmine-core` 7.0.2 y `@angular/router` 22.3.2 durante etapas de
instalación de dependencias; varios jobs posteriores fallaron como
consecuencia. Otras actualizaciones, como `angular-eslint` 22.8.0,
`dotenv` 18.0.10 y `mssql` 12.8.4, pasaron.

No se recuperó el detalle completo de todos los logs, por lo que no se
atribuye una causa raíz específica. Estos fallos de ramas de Dependabot
no demuestran por sí solos que la rama `master` esté rota.

**Recomendación:** mantener Angular 20 como línea estable del proyecto y
tratar actualizaciones de versiones mayores como migraciones
planificadas, no como simples actualizaciones automáticas.

------------------------------------------------------------------------

## 6. Arquitectura y observaciones generales

### Fortalezas

-   Stack coherente para una aplicación de CV dinámica.
-   Separación entre frontend Angular y backend Express.
-   Repositorios diferenciados para SQL Server y JSON.
-   Uso de Docker y Nginx.
-   Pruebas unitarias existentes en varias áreas.
-   CI con lint, pruebas y construcción de imágenes.
-   Separación de superficies pública y administrativa en Nginx.

### Recomendaciones de diseño

-   No reescribir la aplicación.
-   Introducir servicios de aplicación donde ayuden a centralizar reglas
    compartidas, especialmente la proyección pública del perfil.
-   Mantener la lógica de persistencia dentro de repositorios y evitar
    duplicarla en controladores.
-   Priorizar contratos HTTP consistentes y pruebas de integración.
-   Evitar una sobrearquitectura: extraer responsabilidades cuando
    exista una necesidad concreta y medible.

### Asistente IA

El código revisado implementa un motor de intenciones simulado; no debe
describirse como un modelo generativo conectado si no existe esa
integración. Conviene que la interfaz explique claramente qué puede
responder y qué fuentes utiliza.

Si el texto del asistente indica que el despliegue no está configurado,
conviene precisar si se refiere a publicación externa: el repositorio sí
contiene infraestructura local con Docker Compose, Nginx y Dockerfiles.

------------------------------------------------------------------------

## 7. Orden recomendado de remediación

  ------------------------------------------------------------------------
                         Orden Hallazgo              Acción
  ---------------------------- --------------------- ---------------------
                             1 F-06                  Filtrar datos ocultos
                                                     en todas las
                                                     respuestas públicas y
                                                     del asistente

                             2 F-07                  Limitar y validar el
                                                     registro de visitas

                             3 F-17                  Hacer que el control
                                                     de vulnerabilidades
                                                     tenga un gate
                                                     efectivo

                             4 F-01                  Invalidar la caché
                                                     SQL después de
                                                     escrituras

                             5 F-02                  Definir y persistir
                                                     el modelo de sesión

                             6 F-09                  Manejar colecciones
                                                     vacías en el
                                                     asistente

                             7 F-10                  Hacer robustas las
                                                     operaciones de
                                                     archivos y base de
                                                     datos

                             8 F-13                  Incorporar control de
                                                     concurrencia
                                                     optimista

                             9 F-08                  Mapear correctamente
                                                     los errores de carga

                            10 F-14                  Revisar el
                                                     almacenamiento y
                                                     protección del token

                            11 F-18 / F-20           Añadir pruebas
                                                     integrales de
                                                     despliegue y Nginx

                            12 F-03 / F-04 / F-12 /  Endurecimiento y
                               F-15 / F-16 / F-19    mejoras de
                                                     mantenibilidad
  ------------------------------------------------------------------------

------------------------------------------------------------------------

## 8. Limitaciones de esta auditoría

-   La revisión fue estática: se inspeccionó código, configuración y
    estado visible de CI.
-   No se levantó el entorno Docker ni se ejecutaron pruebas locales.
-   No se realizó pentest dinámico ni escaneo activo del sitio.
-   No se verificó el comportamiento del dominio Tailscale proporcionado
    posteriormente; esa revisión quedó pendiente por falta de acceso
    desde el entorno de auditoría.
-   Los escenarios de reproducción descritos son pruebas propuestas a
    partir del código observado; no deben interpretarse como pruebas
    dinámicas ya ejecutadas.
-   Los hallazgos condicionales (por ejemplo, `trust proxy` y escalado
    JSON) dependen de la topología real de despliegue.

## 9. Estado de cambios

**No se modificaron archivos, no se crearon ramas, no se abrieron pull
requests y no se realizaron commits.** Este documento es únicamente el
reporte de auditoría y no autoriza cambios en el repositorio.
