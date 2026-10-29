# Seguimiento de mejoras del portafolio

## Objetivo

Dar seguimiento a las mejoras acordadas tras revisar el sitio en escritorio y móvil. Se consideran completadas cuando cumplen sus criterios de aceptación y se verifican en el navegador.

## Tareas

### 1. Optimizar y recortar la foto de perfil — Completada

- [x] Redimensionar y comprimir el avatar para su presentación en el sitio.
- [x] Permitir previsualizar, arrastrar, ajustar el zoom y elegir el recorte cuadrado al subir una foto.
- [x] Aceptar imágenes de hasta 15 MB y 40 megapíxeles; comprimir el recorte antes de enviarlo.
- [x] Aplicar normalización y compresión en el backend antes de guardar el avatar.
- [x] Declarar las dimensiones de la imagen para reservar su espacio al cargar.
- [x] Verificar dimensiones y peso del archivo resultante.
- [x] Probar desde el panel una carga autenticada y confirmar que el encuadre final coincide con la previsualización.

**Criterios de aceptación**

- La imagen se sirve en 480 × 480 px y pesa menos que el original.
- El administrador puede ajustar el encuadre y el zoom con previsualización antes de guardar.
- Las cargas futuras se recortan en el navegador y se comprimen en el backend.

**Resultado:** el archivo pasó de 551,556 bytes a 13,361 bytes (aproximadamente 97.6 % menos). La carga con sesión de administrador también fue probada. Lighthouse móvil dejó de reportar la proporción incorrecta de la imagen y no quedan advertencias en consola.

### 2. Mejorar el inicio en móvil — Completada

- [x] Ajustar tamaño y espaciado del nombre, subtítulo y descripción del hero.
- [x] Compactar el hero y sus acciones en pantallas estrechas.
- [x] Mostrar el aviso de cookies después de la navegación, en el flujo de página en lugar de superponerlo.

**Criterios de aceptación**

- A 390 px y 320 px de ancho no hay texto cortado ni desbordamiento horizontal.
- El aviso queda bajo la navegación y no oculta el contenido ni las acciones del hero.

**Resultado:** comprobado a 390 px y 320 px; el documento no presenta desbordamiento horizontal.

### 3. Reubicar los elementos flotantes — Completada

- [x] Revisar el contador de visitas y los botones flotantes de tema, administración y chat.
- [x] Reorganizar y reducir los controles en móviles, respetando sus áreas de interacción.
- [x] Agrupar tema y acciones de administración en un único menú de ajustes.

**Criterios de aceptación**

- Los elementos flotantes no se superponen con el texto, las acciones principales ni el aviso de cookies.
- La revisión cubre móvil y escritorio.

**Resultado:** el chat conserva su acceso flotante y tema/administración se agrupan bajo un botón de ajustes colocado encima del chat, en vertical y alineados al mismo borde derecho. El menú ofrece acceso admin a visitantes y edición/cierre de sesión a administradores; el contador se separa de los controles y el banner de cookies ya no queda debajo de ellos.

### 4. Corregir el contraste — Completada

- [x] Ajustar los colores del botón de cookies, el texto del pie de página, los acentos violetas y la etiqueta «IA».
- [x] Mantener la identidad visual sin sacrificar la legibilidad.

**Criterios de aceptación**

- El texto normal alcanza una relación de contraste de al menos 4.5:1.
- El texto grande y los elementos gráficos relevantes alcanzan al menos 3:1.
- Lighthouse ya no reporta los fallos de contraste identificados.

**Resultado:** Lighthouse no reporta problemas de contraste. Los colores verificados alcanzan al menos 6.7:1, por encima del criterio para texto normal.

### 5. Añadir descripción SEO — Completada

- [x] Agregar idioma español, título descriptivo y meta descripción fiel al perfil profesional.

**Criterios de aceptación**

- Lighthouse reconoce una meta descripción y deja de reportar su ausencia.

**Resultado:** SEO Lighthouse subió de 91 a 100.

### 6. Validar y comparar — Completada

- [x] Probar la página en escritorio y en anchos móviles de 390 px y 320 px.
- [x] Revisar navegación, controles, cookies, consola y solicitudes de red.
- [x] Ejecutar Lighthouse y comparar con la línea base móvil: accesibilidad 95, buenas prácticas 96 y SEO 91.
- [x] Registrar una traza de rendimiento para contar con una referencia local.

**Criterios de aceptación**

- No aparecen errores nuevos en consola ni fallos en los flujos comprobados.
- Se verifican las mejoras de accesibilidad y SEO y se comparan las métricas de rendimiento.

**Resultados finales:** Lighthouse móvil y escritorio: accesibilidad 100, buenas prácticas 100 y SEO 100. A 320 px y 390 px no hay desbordamiento horizontal; en escritorio tampoco. No se encontraron errores o advertencias de consola y las solicitudes de la página respondieron 200 o 304. La traza móvil local registró LCP de 338 ms y CLS de 0.00 (CPU sin limitación, red sin limitación); no hay datos CrUX para este localhost, así que las métricas de traza son una referencia de laboratorio, no una medición de usuarios reales.
