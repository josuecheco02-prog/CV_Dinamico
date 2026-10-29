# Instrucciones del workspace

## Decisiones del proyecto

- Mantén baja la complejidad cognitiva y aplica responsabilidad única. Prefiere cambios pequeños y directos; evita abstracciones o dependencias sin necesidad.
- En Angular, usa Signals para estado reactivo y `computed()` para valores derivados, siguiendo los patrones existentes.
- Mantén sincronizados el comportamiento y la documentación: revisa y actualiza `README.md` en cada cambio funcional; actualiza “Cómo funciona” cuando el cambio afecte la interfaz, el flujo de datos, la arquitectura o las capacidades descritas. No documentes funciones que aún no existen.
- No agregues configuración ni afirmes que existe un despliegue hasta que se solicite explícitamente; el despliegue es un paso futuro.

## Reglas funcionales que deben preservarse

- El contador de visitas y su total solo son visibles/consultables por el administrador autenticado. Registrar una visita requiere consentimiento de cookies.
- Solo se permite una sesión de administrador activa; las operaciones de administración deben seguir protegidas por autenticación.
- Los certificados PDF son visibles para visitantes, pero su carga y eliminación requieren autenticación de administrador.
- La IA del proyecto es simulada y debe responder con datos actuales del perfil y funcionalidades implementadas. No afirmes que usa un proveedor externo ni inventes datos.

## Validación

- Ejecuta la validación enfocada relacionada con el cambio. Comandos disponibles: `npm run lint`, `npm test --prefix backend` y `npm run build --prefix frontend`.
