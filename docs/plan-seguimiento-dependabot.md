# Plan de seguimiento y documentación de Dependabot

## Propósito

Gestionar las actualizaciones automáticas de dependencias de forma segura,
trazable y compatible con el proyecto. Este documento complementa el
[plan de remediación de hallazgos](./plan-remediacion-hallazgos-auditoria.md);
no autoriza una migración mayor ni cambios de despliegue.

## Contexto y límites de la evidencia

- La configuración de [Dependabot](../.github/dependabot.yml) revisa semanalmente
  los manifiestos npm de la raíz, `backend` y `frontend`, además de GitHub Actions.
- La auditoría registró 17 PR de Dependabot en el momento de la revisión. Ese
  número es una referencia histórica y debe reconciliarse con GitHub antes de
  iniciar los lotes.
- Se documentaron fallos de instalación para `@eslint/js` 10.0.1,
  `jasmine-core` 7.0.2 y `@angular/router` 22.3.2.
- Se documentaron ejecuciones exitosas para `angular-eslint` 22.8.0,
  `dotenv` 18.0.10 y `mssql` 12.8.4.
- La auditoría no recuperó todos los números de PR, versiones de origen,
  registros completos ni estados actuales. Los resultados anteriores no
  representan el estado presente de GitHub.
- El proyecto conserva Angular 20. No se actualizará Angular a 22 como parte
  de una actualización rutinaria; una migración mayor requiere su propio plan.

## Reglas de decisión

1. **Seguridad primero:** priorizar vulnerabilidades `critical` y `high` con
   GHSA/CVE confirmado. Registrar paquete afectado, rango vulnerable, versión
   corregida, severidad y ruta de dependencia.
2. **No asumir que una PR fallida es un defecto de `master`:** reproducir el
   fallo en su rama y localizar la etapa exacta antes de decidir.
3. **Mantener los cambios pequeños:** procesar una dependencia por PR o lotes
   pequeños de dependencias de bajo riesgo que compartan el mismo propósito.
   No combinar migraciones mayores con parches.
4. **Respetar las líneas soportadas:** mantener Angular 20 y versiones
   compatibles de `angular-eslint`, CLI, compiler y paquetes relacionados.
5. **No debilitar CI:** no usar `continue-on-error` para ocultar auditoría,
   lint, pruebas, builds o verificaciones requeridas.
6. **No actualizar manifiestos o lockfiles manualmente:** usar npm para que
   manifiestos y lockfiles queden sincronizados; validar instalaciones
   reproducibles con `npm ci`.
7. **Excepciones temporales:** toda excepción a una vulnerabilidad alta/crítica
   requiere motivo, responsable, mitigación y fecha de vencimiento.

## Procedimiento por PR

### 1. Inventariar

- [ ] Consultar en GitHub todas las PR abiertas, cerradas recientemente y
  fusionadas de Dependabot; no dar por vigentes las 17 PR históricas.
- [ ] Registrar número, URL, rama base, workspace, paquete y versiones.
- [ ] Confirmar que no hay otra PR abierta que actualice el mismo paquete o
  lockfile.
- [ ] Guardar el resultado y la fecha de consulta en el registro de este plan.

### 2. Clasificar y priorizar

Asignar una categoría por PR:

| Prioridad | Criterio | Acción |
|---|---|---|
| P0 — urgente | Vulnerabilidad crítica, explotación conocida o impacto inmediato confirmado | Revisar de inmediato; aislar el cambio y validar antes de integrar |
| P1 — seguridad | Vulnerabilidad alta confirmada | Priorizar sobre mejoras ordinarias; no fusionar sin corregir o excepción documentada |
| P2 — compatible | Parche/minor sin migración mayor y compatible con la línea actual | Procesar en lote pequeño después de seguridad |
| P3 — migración | Cambio major, incompatibilidad, ruptura de instalación o migración de framework | Separar en un plan de migración, con análisis y pruebas dedicadas |

Para cada PR, revisar notas de versión, breaking changes, advisories, impacto
en dependencias transitivas y manifiesto/lockfile afectado. Una versión major
no se aprueba únicamente porque sus checks pasen.

### 3. Diagnosticar bloqueos

- [ ] Leer el log del primer job fallido y distinguir instalación, lint, test,
  build, auditoría o Docker.
- [ ] Reproducir con Node 22 y `npm ci` en el workspace de la PR.
- [ ] Comparar el lockfile y la versión de Node/npm que usa CI.
- [ ] Registrar el mensaje de error relevante, sin publicar tokens u otros
  secretos.
- [ ] Si el bloqueo es de compatibilidad, dejar la PR en espera y documentar
  la alternativa; no forzar la actualización ni editar el lockfile a mano.

### 4. Validar e integrar

Ejecutar lo aplicable al workspace y confirmar los jobs requeridos de GitHub
Actions antes de aprobar:

```powershell
npm ci
npm run lint
npm test --prefix backend
npm test --prefix frontend -- --watch=false --browsers=ChromeHeadlessNoSandbox
npm run build --prefix frontend
```

La CI también construye imágenes Docker y ejecuta `npm audit --audit-level=high`
para backend y frontend. Si una actualización afecta un manifiesto, lockfile,
versión de Node, imagen base o pipeline, verificar igualmente ese flujo. No
ejecutar comandos de actualización en otros workspaces que no estén dentro del
alcance de la PR.

- [ ] Confirmar que los checks obligatorios pasen.
- [ ] Confirmar que la auditoría no introduce vulnerabilidades `high` o
  `critical`, o registrar una excepción aprobada con vencimiento.
- [ ] Revisar el diff final de manifiestos y lockfiles.
- [ ] Fusionar según la política del repositorio y registrar el commit/PR.

## Lotes de trabajo recomendados

| Lote | Contenido | Condición de entrada | Estado |
|---|---|---|---|
| A | Vulnerabilidades críticas/altas confirmadas | Inventario actualizado y alcance de cada advisory verificado | Pendiente |
| B | Parches y minors compatibles de backend y herramientas raíz | CI verde en A; cada PR identificada y sin cambios major | Pendiente |
| C | Parches y minors compatibles de Angular 20 y frontend | Compatibilidad entre paquetes Angular confirmada; mantener Angular 20 | Pendiente |
| D | Actualizaciones mayores o migraciones bloqueadas | Plan específico, análisis de breaking changes y criterios de aceptación | Pendiente |
| E | GitHub Actions y mantenimiento residual | Permisos, compatibilidad del runner y CI verificados | Pendiente |

Evitar agrupar más de tres a cinco PR en un lote. Reducir el lote si las
dependencias son centrales (Angular, TypeScript, ESLint, CKEditor, Express,
Multer, SQL Server) o si un fallo resultaría difícil de atribuir.

## Registro de PR

Completar una fila por PR consultada. No reutilizar la tabla como inventario
ficticio: indicar `sin consultar` hasta validar el estado actual en GitHub.

| PR | Paquete / workspace | De → a | Tipo / advisory | Estado GitHub | Checks / bloqueo | Decisión y evidencia |
|---|---|---|---|---|---|---|
| Pendiente de inventario | `@eslint/js` / raíz | no recuperado → 10.0.1 (histórico) | Major; causa del fallo no confirmada | Sin consultar | Auditoría observó fallo en instalación | No fusionar por la evidencia antigua; abrir de nuevo el log actual y clasificar |
| Pendiente de inventario | `jasmine-core` / frontend | no recuperado → 7.0.2 (histórico) | Major; causa del fallo no confirmada | Sin consultar | Auditoría observó fallo en instalación | Verificar compatibilidad con Karma/Jasmine antes de decidir |
| Pendiente de inventario | `@angular/router` / frontend | Angular 20 → 22.3.2 (histórico) | Major fuera de la línea acordada | Sin consultar | Auditoría observó fallo en instalación | Diferir; no integrar dentro del mantenimiento rutinario de Angular 20 |
| Pendiente de inventario | `angular-eslint` / raíz | no recuperado → 22.8.0 (histórico) | Major respecto a la línea 20 | Sin consultar | Auditoría observó ejecución exitosa | Éxito histórico no implica compatibilidad actual; revisar alineación con Angular 20 |
| Pendiente de inventario | `dotenv` / backend | no recuperado → 18.0.10 (histórico) | Major; revisar compatibilidad Node/CommonJS | Sin consultar | Auditoría observó ejecución exitosa | Validar runtime y tests antes de decidir |
| Pendiente de inventario | `mssql` / backend | no recuperado → 12.8.4 (histórico) | Actualización; salto exacto no recuperado | Sin consultar | Auditoría observó ejecución exitosa | Revisar changelog y pruebas SQL antes de integrar |
| Pendiente de inventario | Otras PR históricas | no recuperado | Detalle no recuperado | Sin consultar | Evidencia insuficiente | Identificar PR en GitHub y añadir filas individuales |

## Formato para documentar una decisión

Por cada PR, mantener una nota breve en la fila de seguimiento o vincular el
reporte de GitHub Actions:

```text
Fecha:
PR y paquete:
Workspace:
Versión anterior → nueva:
Tipo y advisory (GHSA/CVE, severidad), si aplica:
Jobs ejecutados y resultado:
Incidencias reproducidas:
Decisión (fusionar / diferir / cerrar / excepción):
Motivo, responsable y fecha de revisión (si hay excepción):
Commit o referencia de integración:
```

No copiar logs completos si contienen datos sensibles; conservar el enlace al
job y extractos mínimos saneados.

## Seguimiento y cierre

- Revisar semanalmente las nuevas PR generadas por Dependabot y al inicio de
  cada entrega de mantenimiento.
- Actualizar estados solo después de comprobarlos en GitHub.
- Marcar un lote como completado cuando todas sus PR estén fusionadas, cerradas
  con motivo o diferidas con responsable y fecha de revisión.
- Conciliar las 17 PR históricas con el inventario real; documentar cuántas
  siguen abiertas, se fusionaron, se cerraron o no pudieron identificarse.
- Revisar las excepciones de seguridad en su fecha de vencimiento.
- Cerrar este plan cuando no queden PR sin decisión, las migraciones mayores
  tengan un plan separado y todos los checks requeridos estén verdes.

## Historial de seguimiento

| Fecha | Lote / actividad | Resultado | Pendientes |
|---|---|---|---|
| 2026-12-12 | Creación del plan a partir de la auditoría | Contexto histórico documentado; no se atribuye causa raíz a los fallos observados | Consultar GitHub y completar el inventario actual |
