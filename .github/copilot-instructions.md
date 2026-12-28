# Instrucciones del workspace

## Decisiones del proyecto

- Mantén baja la complejidad cognitiva y aplica responsabilidad única. Prefiere cambios pequeños y directos; evita abstracciones o dependencias sin necesidad.
- En Angular, usa Signals para estado reactivo y `computed()` para valores derivados, siguiendo los patrones existentes.
- Mantén sincronizados el comportamiento y la documentación: revisa y actualiza `README.md` en cada cambio funcional; actualiza “Cómo funciona” cuando el cambio afecte la interfaz, el flujo de datos, la arquitectura o las capacidades descritas. No documentes funciones que aún no existen.
- No agregues configuración ni afirmes que existe un despliegue hasta que se solicite explícitamente; el despliegue es un paso futuro.
- Al instalar dependencias, usa versiones exactas en el backend y evita actualizaciones no solicitadas.
- Conserva los cambios de código dentro del repositorio salvo autorización explícita para modificar infraestructura, Tailscale, SQL Server, contenedores o servicios externos.
- Usa CommonJS y el runner nativo de pruebas en backend; usa Angular standalone y Signals en frontend.

## Convenciones operativas acordadas

- Las pruebas de seguridad y pentesting deben limitarse al entorno local autorizado; no se debe probar producción ni realizar escaneo activo sin autorización expresa.
- No cambies configuración operativa de Tailscale Funnel o Serve; si una tarea requiere cambiarla, pide autorización antes de actuar.
- Los enlaces públicos o privados deben revalidarse después de cada cambio de interfaz o configuración antes de presentarlos como disponibles.
- Respeta el formato Conventional Commits: `<tipo>(<scope>): <asunto en minúsculas, sin punto final>`; asunto máximo de 100 caracteres.

## Reglas funcionales que deben preservarse

- El contador de visitas y su total solo son visibles/consultables por el administrador autenticado. Registrar una visita requiere consentimiento de cookies.
- Solo se permite una sesión de administrador activa; las operaciones de administración deben seguir protegidas por autenticación.
- Los certificados PDF son visibles para visitantes, pero su carga y eliminación requieren autenticación de administrador.
- La IA del proyecto es simulada y debe responder con datos actuales del perfil y funcionalidades implementadas. No afirmes que usa un proveedor externo ni inventes datos.

## Validación

- Ejecuta la validación enfocada relacionada con el cambio. Comandos disponibles: `npm run lint`, `npm test --prefix backend` y `npm run build --prefix frontend`.
