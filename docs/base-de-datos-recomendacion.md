# Evaluación de base de datos para el proyecto

> **Actualización:** la recomendación de instalar SQL Server local que aparece abajo ya no es el plan elegido. Para conservar SQL Server, evitar problemas de instalación local y permanecer en el nivel gratuito, consulta [el plan de despliegue y migración vigente](plan-despliegue-gratuito.md), basado en Azure SQL Database Free. Las instrucciones locales de este documento quedan como referencia, no como pasos actuales.

## Resumen ejecutivo

Para este proyecto, la mejor opción es usar Microsoft SQL Server, preferentemente SQL Server 2022 Express o SQL Server Developer Edition en entorno local.

### Recomendación final
- Mejor opción para este proyecto: SQL Server
- Motivo principal: menor fricción de instalación, mejor compatibilidad con Windows, excelente soporte en Node.js, menor complejidad operativa y más fácil de mantener para un portafolio personal o proyecto profesional de tamaño mediano.
- Oracle solo se recomienda si ya existe un estándar de empresa, licencias ya adquiridas o si el proyecto requiere requisitos estrictos de nivel enterprise/legacy que no tiene este caso.

---

## Comparativa: SQL Server vs Oracle

| Criterio | SQL Server | Oracle |
|---|---|---|
| Facilidad de instalación local | Alta | Media/Baja |
| Compatibilidad con Windows | Excelente | Buena, pero más compleja |
| Curva de aprendizaje | Baja/Media | Media/Alta |
| Licenciamiento para local | Express / Developer gratuitos o bajos costo | Más costoso y más estrictamente licenciado |
| Soporte Node.js | Muy bueno | Bueno, pero más pesado |
| Activación de servicios local | Simple | Más costosa y más compleja |
| Mantenimiento diario | Simple | Más exigente |
| Ideal para portfolio/proyecto personal | Sí | Solo si ya hay estándar corporativo |
| Coste de operación | Bajo | Más alto |

### Conclusión práctica
Para este proyecto, la prioridad no es tener una base de datos enorme ni ultra enterprise; la prioridad es:
- velocidad de desarrollo,
- facilidad de configuración local,
- buena experiencia con Node.js,
- despliegue simple en producción,
- menos fricción para mantenimiento.

SQL Server cumple mejor ese objetivo.

---

## Por qué SQL Server es la mejor opción aquí

### 1) Mejor encaje con el entorno actual
El proyecto ya corre en Windows y en Node.js. SQL Server está muy bien integrado en ese stack.

### 2) Instalación más simple
La versión Express/Developer es suficiente para:
- desarrollo local,
- CRUD del perfil,
- autenticación,
- almacenamiento de contenido del portfolio,
- posibilidad de escalar más adelante.

### 3) Menos complejidad de operación
Oracle suele implicar más:
- configuración de listeners,
- variables de entorno,
- gestión de usuarios/tablespaces,
- mayor consumo de recursos,
- mayor costo de administración.

### 4) Más adecuado para un proyecto de CV/portfolio
Este proyecto no necesita un sistema transaccional extremadamente complejo ni un entorno de banco o empresa multinacional. Necesita robustez, orden y rapidez de implementación.

---

## Recomendación técnica final

### Opción recomendada
- SQL Server 2022 Express (ideal para local y bajo costo)
- o SQL Server Developer Edition si quieres un entorno más cercano a producción y no te importa la versión de desarrollo

### Arquitectura recomendada
- Backend Express
- Base de datos: SQL Server
- Driver: `mssql`
- Variables de entorno con conexión por usuario SQL o autenticación integrada
- Un esquema simple con tablas para:
  - `Profile`
  - `PersonalInfo`
  - `Skills`
  - `Experiences`
  - `Projects`
  - `Certifications`
  - `Academic`
  - `Achievements`
  - `Visits`
  - `Users` (si se habilita admin/auth)

---

## Requisitos mínimos

### Hardware recomendado
- 4 GB RAM mínimo
- 2 o más núcleos
- 10 GB de disco libre mínimo

### Software requerido
- Windows 10/11 o Windows Server
- SQL Server 2022 Express o Developer
- SQL Server Management Studio (SSMS) opcional pero recomendado
- Node.js 18+ en el backend
- Git

---

## Instalación manual recomendada: SQL Server

## 1) Descargar SQL Server

1. Accede a la página oficial de Microsoft:
   - https://www.microsoft.com/es-es/sql-server/sql-server-downloads
2. Descarga:
   - SQL Server 2022 Express, o
   - SQL Server Developer Edition si prefieres un entorno de desarrollo más completo.

> Para un proyecto personal, Express es la mejor elección por costo y suficiente capacidad.

---

## 2) Instalar SQL Server

1. Ejecuta el instalador.
2. Elige la opción de instalación de base de datos.
3. Selecciona:
   - Nueva instalación independiente
4. En la configuración de instancia:
   - deja el nombre predeterminado o usa una instancia personalizada
   - por ejemplo: `SQLEXPRESS`
5. Cuando te pida autenticación:
   - usa SQL Server Authentication si quieres conectar con usuario y contraseña
   - o Windows Authentication si prefieres autenticación del sistema
6. Selecciona un modo de seguridad apropiado para el proyecto.
7. Completa la instalación.

### Recomendación práctica
Para un backend Node.js, normalmente es más simple usar SQL Server Authentication con un usuario dedicado.

---

## 3) Instalar SSMS (opcional pero recomendado)

1. Descarga SQL Server Management Studio desde Microsoft.
2. Instálalo.
3. Conéctate al servidor local usando:
   - Nombre del servidor: `localhost` o `localhost\\SQLEXPRESS`
   - Autenticación: SQL Server o Windows

---

## 4) Crear la base de datos

Desde SSMS o sqlcmd, crea la base de datos.

Ejemplo de nombre recomendado:
- `perfil_cv`

### Configuración sugerida
- Collation: SQL_Latin1_General_CP1_CI_AS
- Recovery model: Simple para desarrollo local
- Filegroups: por defecto

---

## 5) Crear usuario de base de datos (recomendado)

Se recomienda crear un login y usuario dedicado para la app.

Ejemplo de credenciales:
- usuario: `perfil_app`
- base de datos: `perfil_cv`
- rol: `db_datareader`, `db_datawriter` y permisos mínimos adicionales para CRUD

> En producción se recomienda usar un usuario con permisos limitados, no `sa`.

---

## 6) Activar TCP/IP y permitir conexiones remotas

Si vas a conectar desde el backend en la misma máquina, normalmente basta con la conexión local. Si necesitas acceso externo o conexión desde otra máquina:

1. Abre la configuración de SQL Server Configuration Manager.
2. Ve a:
   - SQL Server Network Configuration
   - Protocols for SQLEXPRESS
3. Habilita:
   - TCP/IP
4. Reinicia el servicio de SQL Server.
5. Verifica el puerto por defecto:
   - 1433

---

## 7) Instalar dependencia del backend

En la carpeta backend, una vez que se vaya a implementar la conexión real, se recomienda incluir:

- `mssql`

Comando sugerido:
- `npm install mssql`

También puede ser útil instalar herramientas de validación y documentación:
- `npm install dotenv`

> El proyecto ya usa dotenv, así que el flujo de conexión quedará muy limpio con variables en `.env`.

---

## 8) Variables de entorno recomendadas

Ejemplo de `.env` para backend:

```env
PORT=3000
DB_SERVER=localhost
DB_PORT=1433
DB_NAME=perfil_cv
DB_USER=perfil_app
DB_PASSWORD=TuPasswordSegura123
DB_ENCRYPT=false
```

> `DB_ENCRYPT=false` suele ser útil en local. En producción se puede usar `true` con certificados adecuados.

---

## 9) Esquema sugerido para la app

Aunque aún no se implementa, la estructura lógica recomendada es:

- `Profile` — un registro principal de perfil
- `PersonalInfo` — nombre, rol, email, ubicación, avatar, redes sociales
- `Bio` — resumen y highlights
- `Skills` — nombre, categoría, nivel, icono, orden, visible
- `Experience` — empresa, rol, periodos, descripción, actual
- `Projects` — nombre, categoría, descripción, tech stack, link, featured
- `Certifications` — nombre, institución, fecha, enlace
- `Academic` — grado, institución, periodo, descripción
- `Achievements` — título, descripción, fecha
- `Visits` — contador de visitas por usuario
- `Users` — si habilitas login/admin

---

## 10) Cuándo elegir Oracle en lugar de SQL Server

Solo lo recomendaría si:
- tu empresa ya usa Oracle como estándar
- hay requerimientos de soporte de infraestructura legacy
- ya tienes licencias y personal administrando Oracle
- se trabaja en un entorno altamente regulado con estándares específicos

En un proyecto como este, la decisión de Oracle no aporta suficiente valor para justificar la complejidad extra.

---

## Recomendación final del plan

### Opción elegida
SQL Server Express / Developer

### Por qué
- mejor experiencia local en Windows
- menos fricción de instalación
- excelente compatibilidad con Node.js
- más simple de operar
- suficiente para un portfolio con CRUD y admin panel

### Siguiente paso recomendado
1. instalar SQL Server local,
2. crear la base `perfil_cv`,
3. preparar esquema base,
4. conectar Express a SQL Server,
5. migrar el JSON a tablas,
6. dejar la API funcionando con DB real.

---

## Nota importante

Este documento es una evaluación técnica y un plan de instalación. Aún no se ha implementado la conexión real ni la migración a base de datos; solo se está definiendo la mejor opción tecnológica y el procedimiento de instalación para continuar con esa implementación después.
