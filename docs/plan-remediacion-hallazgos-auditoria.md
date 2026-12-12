# Plan de remediación de hallazgos de auditoría

## Estado

- Estado: Entrega 2 verificada
- Fecha de creación: 2026-12-12
- Revisión base: commit `4095d7d`, rama `master`
- Fuente: `auditoria_CV_Dinamico_hallazgos.md`
- Alcance: 17 hallazgos técnicos y mantenimiento de 17 PR de Dependabot
- Prioridad general: P1 antes que P2/P3

## Objetivo

Corregir los riesgos de seguridad, integridad y disponibilidad identificados en
la auditoría sin aumentar innecesariamente la complejidad del proyecto.

Estrategia:

1. Atacar primero F-06, F-07 y F-17.
2. Resolver después persistencia, concurrencia y sesión.
3. Integrar la CI de Dependabot por lotes pequeños.
4. Mantener Angular 20 como línea estable.
5. Ejecutar las validaciones focalizadas en cada entrega.

## Seguimiento por hallazgo

| ID | Prioridad | Estado | Entrega |
|---|---|---|---|
| F-06 | P1 | Verificado | 1 |
| F-07 | P1 | Verificado | 1 |
| F-17 | P1 | Verificado | 1 |
| F-01 | P2 | Verificado | 2 |
| F-02 | P2 | Pendiente | 3 |
| F-08 | P2 | Verificado | 2 |
| F-09 | P2 | Verificado | 2 |
| F-10 | P2 | Pendiente | 3 |
| F-13 | P2 | Verificado | 2 |
| F-14 | P2 | Pendiente | 3 |
| F-18 | P2 | Pendiente | 4 |
| F-03 | P3 | Pendiente | 4 |
| F-04 | P3 | Pendiente | 4 |
| F-12 | P3 | Pendiente | 4 |
| F-15 | P3 | Pendiente | 4 |
| F-16 | P3 | Pendiente | 4 |
| F-19 | P3 | Pendiente | 4 |
| F-20 | P3 | Pendiente | 4 |

Estados permitidos: Pendiente, En progreso, Bloqueado, Verificado.

## Entrega 1 — Riesgos P1

### F-06 — Filtrar elementos ocultos

- [x] Crear una proyección pública única para el perfil.
- [x] Aplicar `visible !== false` a academic, skills, experience, projects,
  certifications, achievements, sections y pdfCertifications.
- [x] Reutilizarla en todos los endpoints públicos.
- [x] Aplicarla a todas las respuestas públicas del asistente.
- [x] Mantener disponibles los registros ocultos para el administrador.
- [x] Añadir pruebas con una colección visible y otra oculta.

Archivos relacionados:

- `backend/src/controllers/profile.controller.js`
- `backend/src/controllers/ai.controller.js`
- `backend/src/controllers/pdf-certification.controller.js`

Criterio de aceptación:

- Los elementos ocultos no aparecen en ninguna respuesta pública.
- Los elementos ocultos no participan en respuestas del asistente.
- La administración continúa consultando y editando esos elementos.

### F-07 — Proteger el contador de visitas

- [x] Definir si el identificador será emitido por el servidor o firmado.
- [x] Validar consentimiento de cookies en el backend.
- [x] Rechazar identificadores arbitrarios o inválidos.
- [x] Añadir limitación de frecuencia específica al endpoint.
- [x] Definir deduplicación y retención de identificadores.
- [x] Añadir pruebas unitarias y de integración focalizadas.

Archivos relacionados:

- `backend/src/controllers/profile.controller.js`
- `backend/src/routes/profile.routes.js`
- `frontend/src/app/shared/components/visit-counter/visit-counter.component.ts`

Criterio de aceptación:

- Solicitudes repetidas no generan incrementos artificiales ilimitados.
- El contador solo se registra conforme al consentimiento.
- Las solicitudes automatizadas simples están limitadas.

### F-17 — Activar el gate de auditoría npm

- [x] Eliminar `continue-on-error: true` de las auditorías obligatorias.
- [x] Definir el umbral acordado de vulnerabilidades.
- [x] Hacer fallar CI ante vulnerabilidades incompatibles con la política.
- [x] Documentar excepciones, responsable y fecha de revisión.
- [x] Conservar el reporte de auditoría como salida o artefacto.

Política acordada: el gate falla ante vulnerabilidades `high` o `critical`.
No existen excepciones activas; si se aprueba una excepción en el futuro,
deberá incluir responsable y fecha de revisión.

Archivo relacionado:

- `.github/workflows/ci.yml`

Criterio de aceptación:

- Una vulnerabilidad que supera el umbral falla el job de seguridad.
- Las excepciones aprobadas tienen vencimiento y responsable.
- El reporte continúa disponible.

## Entrega 2 — Caché, respuestas vacías y errores

### F-01 — Invalidar caché SQL

- [x] Añadir `invalidateCache()` al repositorio SQL.
- [x] Invalidarla después de cada escritura exitosa que afecte el perfil.
- [x] Cubrir perfil, colecciones, avatar y visitas cuando corresponda.
- [x] Añadir una prueba de actualización seguida de consulta inmediata.

Archivos relacionados:

- `backend/src/repositories/sqlserver-profile.repository.js`
- `backend/src/controllers/ai.controller.js`

Criterio de aceptación:

- La respuesta inmediata del asistente usa el dato actualizado.

### F-09 — Colecciones vacías en el asistente

- [x] Manejar experiencia vacía.
- [x] Manejar formación vacía.
- [x] Manejar perfil sin experiencia y sin formación.
- [x] Añadir respuestas fallback explícitas.
- [x] Incorporar los elementos visibles a las consultas.

Archivo relacionado:

- `backend/src/controllers/ai.controller.js`

### F-08 — Errores de carga del avatar

- [x] Distinguir `MulterError`.
- [x] Responder 413 para tamaño excedido.
- [x] Responder 400 o 415 para archivos inválidos o MIME no permitido.
- [x] Mantener 500 para errores internos reales.
- [x] Añadir pruebas de archivo grande, MIME inválido e imagen corrupta.

Archivo relacionado:

- `backend/src/controllers/profile.controller.js`
- `backend/src/middlewares/error.middleware.js`

### F-13 — Concurrencia optimista

- [x] Seleccionar versión de perfil o `rowversion`.
- [x] Enviar la versión cargada por el editor.
- [x] Rechazar escrituras obsoletas con HTTP 409.
- [x] Impedir que la última escritura sobrescriba cambios previos.
- [x] Añadir pruebas de dos sesiones concurrentes.

Archivos relacionados:

- `backend/src/controllers/profile.controller.js`
- `backend/src/repositories/sqlserver-profile.repository.js`
- `frontend/src/app/shared/components/edit-profile/edit-profile.component.ts`

## Entrega 3 — Sesión, archivos y token

### F-02 — Sesión administrativa compartida

- [ ] Elegir SQL Server o Redis como almacén compartido.
- [ ] Persistir token activo y expiración.
- [ ] Mantener una sola sesión administrativa activa.
- [ ] Implementar expiración y revocación.
- [ ] Probar reinicio y más de una instancia.

Archivos relacionados:

- `backend/src/controllers/auth.controller.js`
- `backend/src/middlewares/auth.middleware.js`

### F-14 — Protección del token administrativo

- [ ] Evaluar cookie `HttpOnly`, `Secure` y `SameSite`.
- [ ] Añadir protección CSRF si se usa cookie.
- [ ] Revisar CORS y proxy administrativo.
- [ ] Si permanece `sessionStorage`, reforzar CSP y prevención XSS.
- [ ] Probar expiración y restauración de sesión.

Archivo relacionado:

- `frontend/src/app/core/services/auth.service.ts`

### F-10 — Consistencia entre archivos y base de datos

- [ ] Usar archivos temporales o versionados.
- [ ] Confirmar primero la persistencia necesaria.
- [ ] Añadir compensación ante fallos parciales.
- [ ] Evitar referencias rotas y archivos huérfanos.
- [ ] Revisar avatar y certificados PDF.
- [ ] Simular fallos de filesystem y base de datos.

Archivos relacionados:

- `backend/src/controllers/pdf-certification.controller.js`
- `backend/src/controllers/profile.controller.js`

## Entrega 4 — Integración y endurecimiento

### F-18 — Prueba integral de Docker Compose

- [ ] Levantar Compose en CI.
- [ ] Validar healthchecks.
- [ ] Comprobar comunicación Nginx/backend.
- [ ] Comprobar persistencia.
- [ ] Detener y limpiar el entorno temporal.

Archivo relacionado:

- `.github/workflows/ci.yml`

### F-20 — Pruebas de superficies Nginx

- [ ] Público: `GET /api/profile` responde 200.
- [ ] Público: `PUT /api/profile` responde 403.
- [ ] Público: `GET /api/auth/session` responde 403.
- [ ] Administrativo: `GET /api/profile` responde 200.
- [ ] Administrativo sin token responde 401.
- [ ] Administrativo con token válido funciona.
- [ ] Verificar exposición de puertos en el host.

Archivo relacionado:

- `frontend/nginx.conf`

### F-03 — Comparación de contraseña

- [ ] Normalizar ambos valores mediante hashes de longitud fija.
- [ ] Comparar los buffers con `timingSafeEqual`.

Archivo relacionado:

- `backend/src/controllers/auth.controller.js`

### F-04 — Endurecer CSP

- [ ] Evaluar hashes o nonces.
- [ ] Retirar `script-src 'unsafe-inline'` cuando Angular sea compatible.
- [ ] Verificar scripts legítimos y componentes de terceros.

Archivo relacionado:

- `frontend/nginx.conf`

### F-12 — Alcance del repositorio JSON

- [ ] Mantener JSON únicamente para una instancia.
- [ ] Usar SQL Server para despliegues escalables.
- [ ] Documentar la limitación si JSON continúa disponible.

Archivo relacionado:

- `backend/src/repositories/profile.repository.js`

### F-15 — Reducir responsabilidades del editor

- [ ] Extraer borrador y normalización a una clase o servicio pequeño.
- [ ] Extraer persistencia si existe una responsabilidad medible.
- [ ] Mantener el componente como coordinador de UI.

Archivo relacionado:

- `frontend/src/app/shared/components/edit-profile/edit-profile.component.ts`

### F-16 — Limitar historial del chat

- [ ] Definir un máximo, recomendado 50 mensajes.
- [ ] Implementar el recorte conservando contexto suficiente.
- [ ] Probar conversaciones largas.

Archivo relacionado:

- `frontend/src/app/ai-chat/ai-chat.component.ts`

### F-19 — Configurar trust proxy

- [ ] Identificar la topología real de proxies.
- [ ] Configurar ranges o proxies concretos.
- [ ] Restringir acceso directo al backend.
- [ ] Verificar límites de IP y rate limiting.

Archivo relacionado:

- `backend/src/app.js`

## Plan de gestión de Dependabot

No mezclar 17 PR de actualización con una entrega funcional grande.

- [ ] Clasificar PR por severidad y alcance.
- [ ] Priorizar vulnerabilidades altas o críticas.
- [ ] Mantener Angular 20 sin actualizar a versiones mayores durante
  remediaciones funcionales.
- [ ] Integrar actualizaciones compatibles en lotes de pocas dependencias.
- [ ] Investigar cada bloqueo de instalación y documentar su causa.
- [ ] Cerrar o diferir migraciones mayores como migraciones separadas.
- [ ] Ejecutar lint, backend tests y frontend build después de cada lote.

Lotes sugeridos:

1. Dependencias con vulnerabilidades confirmadas.
2. Dependencias menores y parches sin migración.
3. Dependencias mayores separadas y migraciones planificadas.

No actualizar Angular de 20 a 22 dentro del plan de hallazgos.

## Validación obligatoria por entrega

Ejecutar desde la raíz del repositorio:

```powershell
npm run lint
npm test --prefix backend
npm run build --prefix frontend
```

Validaciones adicionales según el alcance:

```powershell
docker compose config
docker compose up -d --build
```

Registrar en este documento:

- Commit aplicado.
- Validaciones ejecutadas.
- Resultado.
- Incidencias pendientes.
- Evidencias relevantes sin secretos.

## Registro de avances

| Fecha | Hallazgos completados | Validaciones | Observaciones |
|---|---|---|---|
|  |  |  |  |

## Criterio de cierre

El plan puede considerarse cerrado cuando:

- Todos los hallazgos P1 estén verificados.
- Los hallazgos P2 tengan una corrección o decisión documentada.
- Las excepciones P3 tengan responsable y criterio de revisión.
- CI no esté debilitada por fallos informativos que oculten vulnerabilidades.
- Las pruebas nuevas cubran los contratos más importantes.
- El README y la documentación funcional sigan representando el comportamiento real.
