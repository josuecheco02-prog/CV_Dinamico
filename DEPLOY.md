# Guía de despliegue — Netlify (frontend) + Render (backend)

> **Plan reemplazado:** esta guía contiene instrucciones anteriores que no contemplan Azure SQL Database Free, las cuotas actuales ni la dependencia local `file:..`. Para el plan vigente, sigue [docs/plan-despliegue-gratuito.md](docs/plan-despliegue-gratuito.md). No apliques los pasos antiguos de `PORT=3000` ni de cambiar `environment.ts` directamente.

## Requisitos previos

- Repositorio en GitHub con el proyecto subido
- Cuenta gratuita en [netlify.com](https://netlify.com)
- Cuenta gratuita en [render.com](https://render.com)

---

## 0. Configuración previa en Windows

Los servidores de Netlify y Render corren en Linux. Git en Windows convierte los saltos de línea a CRLF por defecto, lo que puede romper el archivo `_redirects` de Netlify.

Crear un archivo `.gitattributes` en la raíz del proyecto:

```
# .gitattributes
* text=auto
frontend/public/_redirects text eol=lf
```

Luego ejecutar en la terminal:

```bash
git add --renormalize .
git commit -m "fix: normalizar line endings para deploy"
```

> Esto garantiza que el archivo `_redirects` siempre se suba con LF sin importar el OS.

## 1. Backend en Render

### 1.1 Crear el Web Service

1. En Render, ir a **New → Web Service**
2. Conectar el repositorio de GitHub
3. Configurar:

| Campo | Valor |
|---|---|
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |

### 1.2 Especificar versión de Node

Render usa Node 18 por defecto. Para asegurarse de que use la misma versión que en tu equipo (v22), agregar en `backend/package.json`:

```json
"engines": {
  "node": "22.x"
}
```

Hacer commit y push antes de crear el servicio en Render.

### 1.3 Variables de entorno

En la sección **Environment** de Render, agregar:

| Variable | Valor |
|---|---|
| `PORT` | `3000` |
| `FRONTEND_URL` | URL de Netlify (se obtiene en el paso 2, se puede actualizar después) |
| `ADMIN_PASSWORD` | Tu contraseña de administrador |

### 1.3 Obtener la URL del backend

Una vez desplegado, Render asigna una URL pública con el formato:

```
https://<nombre-del-servicio>.onrender.com
```

Guardarla — se necesita en el paso siguiente.

> **Nota:** En el plan gratuito el servicio se duerme tras 15 minutos de inactividad. La primera petición puede tardar ~30 segundos en responder.

---

## 2. Frontend en Netlify

### 2.1 Actualizar la URL de la API

Antes de desplegar, editar `frontend/src/environments/environment.ts`:

```ts
export const environment = {
  production: false,
  api: 'https://<nombre-del-servicio>.onrender.com/api',
};
```

> Si el proyecto usa `fileReplacements` con `environment.prod.ts`, editar ese archivo en su lugar.

Hacer commit y push de este cambio.

### 2.2 Crear el site en Netlify

1. En Netlify, ir a **Add new site → Import an existing project**
2. Conectar el repositorio de GitHub
3. Configurar:

| Campo | Valor |
|---|---|
| **Base directory** | `frontend` |
| **Build command** | `npm run build` |
| **Publish directory** | `frontend/dist/frontend/browser` |

### 2.3 Solucionar el problema de rutas en SPA

Angular usa rutas del lado del cliente. Para que Netlify no devuelva 404 al recargar la página, crear el archivo `frontend/public/_redirects` con el siguiente contenido:

```
/*  /index.html  200
```

Hacer commit y push de este archivo.

### 2.4 Variable de entorno (opcional)

Si se prefiere no hardcodear la URL en el código, se puede usar una variable en el build. En **Site configuration → Environment variables**:

| Variable | Valor |
|---|---|
| `API_URL` | `https://<nombre-del-servicio>.onrender.com/api` |

---

## 3. Actualizar CORS en el backend

Una vez que Netlify asigne la URL del frontend, actualizar la variable en Render:

```
FRONTEND_URL=https://<nombre-del-site>.netlify.app
```

Render hace redeploy automático al guardar la variable.

---

## 4. Flujo de CD automático

Con la configuración anterior, cada push a la rama principal dispara:

1. **Render** — rebuild y redeploy del backend
2. **Netlify** — rebuild y redeploy del frontend

No se requiere ninguna acción manual adicional.

---

## Resumen de URLs

| Servicio | URL |
|---|---|
| Frontend | `https://<site>.netlify.app` |
| Backend | `https://<servicio>.onrender.com` |
| Health check | `https://<servicio>.onrender.com/health` |
