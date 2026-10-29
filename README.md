# ✅ Implementación completa — CV Interactivo

> Full Stack · Angular 20 + Express.js · IA Simulada · Netlify + Render

---

## Estructura del proyecto

```
perfil/
├── package.json                        ← Scripts raíz (dev, tunnel, install:all)
├── .gitignore
│
├── backend/
│   ├── package.json
│   ├── .env                            ← PORT, FRONTEND_URL
│   └── src/
│       ├── app.js                      ← Bootstrap Express
│       ├── data/
│       │   └── profile.json            ← Fuente de datos (simula BD)
│       ├── controllers/
│       │   ├── profile.controller.js   ← Lógica de endpoints de perfil
│       │   └── ai.controller.js        ← Motor de IA simulada
│       ├── routes/
│       │   ├── profile.routes.js
│       │   └── ai.routes.js
│       └── middlewares/
│           └── cors.middleware.js
│
└── frontend/
    └── src/
        ├── environments/
        │   └── environment.ts          ← baseUrl API
        ├── styles.scss                 ← Variables CSS, reset, utilidades
        └── app/
            ├── app.ts                  ← Componente raíz
            ├── app.html
            ├── app.scss
            ├── app.config.ts           ← provideHttpClient, provideRouter
            ├── app.routes.ts
            ├── core/
            │   ├── models/
            │   │   └── profile.model.ts     ← Interfaces TypeScript completas
            │   └── services/
            │       └── profile.store.ts     ← Signal store centralizado
            ├── features/
            │   ├── hero/                    ← Sección intro, avatar, social links
            │   ├── about/                   ← Bio + formación académica
            │   ├── skills/                  ← Grid con filtros por categoría
            │   ├── experience/              ← Timeline expandible
            │   ├── projects/               ← Cards con filtros por tipo
            │   ├── certifications/          ← Certificaciones + logros
            │   └── how-it-works/            ← Stack, flujo y diagrama de arquitectura
            ├── ai-chat/                     ← Chat flotante con IA
            └── shared/
                └── components/
                    ├── nav/                 ← Navbar sticky + menú mobile
                    ├── section-title/       ← Encabezado reutilizable de sección
                    ├── badge/               ← Chip de estado/nivel
                    └── tag-chip/            ← Botón de filtro seleccionable
```

---

## Endpoints API

| Método | Endpoint | Descripción | Query params |
|--------|----------|-------------|--------------|
| `GET` | `/health` | Estado del servidor | — |
| `GET` | `/api/profile` | Perfil completo | — |
| `GET` | `/api/profile/personal` | Info personal + bio | — |
| `GET` | `/api/profile/skills` | Skills | `?category=frontend\|backend\|devops\|tools\|soft` |
| `GET` | `/api/profile/experience` | Experiencia laboral | `?current=true` |
| `GET` | `/api/profile/projects` | Proyectos | `?featured=true`, `?category=web\|api\|mobile\|oss` |
| `GET` | `/api/profile/certifications` | Certificaciones + logros | — |
| `GET` | `/api/profile/academic` | Formación académica | — |
| `GET` | `/api/ai/ask` | Consulta al asistente IA | `?query=texto` |

---

## Flujo de datos

```
profile.json
     │
     ▼
Express Controller  ──→  filtra por query params
     │
     ▼  HTTP GET /api/profile
ProfileStore (Angular)
     │  signal<Profile>
     ├──▶ computed() skills filtrados por categoría
     ├──▶ computed() proyectos filtrados por tipo
     └──▶ computed() experiencia ordenada por fecha
                │
                ▼
        Feature Components  ──→  leen signals, renderizan UI

Usuario escribe en chat
     │
     ▼  GET /api/ai/ask?query=...
ai.controller.js  ──→  detección de intent por keywords
     │
     ▼  JSON { answer, confidence, mode }
AiChatComponent  ──→  muestra respuesta con animación
```

---

## Secciones del frontend

| # | Sección | Componente | Interactividad |
|---|---------|------------|----------------|
| 01 | Hero | `HeroComponent` | Animación fadeInUp, scroll indicator |
| 02 | Sobre mí | `AboutComponent` | Bio + cards de educación hover |
| 03 | Skills | `SkillsComponent` | Filtro por categoría con chips |
| 04 | Experiencia | `ExperienceComponent` | Timeline expandible por tarjeta |
| 05 | Proyectos | `ProjectsComponent` | Filtro por tipo, cards con links |
| 06 | Certificaciones | `CertificationsComponent` | Grid certs + logros con íconos |
| 07 | Cómo funciona | `HowItWorksComponent` | Stack coloreado, flujo y diagrama ASCII |
| — | Chat IA | `AiChatComponent` | FAB flotante, typing indicator, Enter para enviar |
| — | Navbar | `NavComponent` | Scroll spy, sticky, menú mobile hamburguesa |

---

## IA Simulada

El motor de IA en `ai.controller.js` detecta la intención de la consulta por coincidencia de keywords normalizados (sin tilde, minúsculas) y responde con información real del `profile.json`.

**Intents disponibles:**

| Palabras clave | Responde sobre |
|----------------|----------------|
| `hola`, `hi`, `hey` | Saludo + instrucciones |
| `skill`, `tecnolog`, `stack` | Skills principales del perfil |
| `experiencia`, `trabajo`, `empresa` | Puesto actual + historial |
| `proyecto`, `portafolio` | Proyectos destacados |
| `estudio`, `carrera`, `formaci` | Formación académica |
| `certif`, `aws`, `scrum` | Certificaciones obtenidas |
| `logro`, `premio`, `hackathon` | Logros y reconocimientos |
| `contacto`, `email`, `linkedin` | Datos de contacto |
| `quien`, `bio`, `sobre` | Presentación general |
| `angular`, `frontend` | Detalles stack frontend |
| `node`, `backend`, `api` | Detalles stack backend |

> **Listo para swap real:** reemplazar `resolveLocally()` por `resolveWithAI()` con una llamada a OpenAI / Gemini sin modificar el resto de la arquitectura.

---

## Comandos

```bash
# Instalar todas las dependencias (una sola vez)
npm run install:all

# Levantar backend + frontend en paralelo
npm run dev
#  API  →  http://localhost:3000
#  App  →  http://localhost:4200

# Solo backend
npm run start:backend

# Solo frontend
npm run start:frontend

# Revisar el código con ESLint
npm run lint

# Aplicar automáticamente las correcciones disponibles
npm run lint:fix
```

ESLint incluye las reglas recomendadas de SonarJS para detectar problemas comunes
de errores, mantenibilidad y seguridad en JavaScript y TypeScript. Para análisis
completo del proyecto con SonarQube, configura también el servidor o SonarCloud.
Husky ejecuta `npm run lint` antes de cada `git push`; si el análisis falla, el
push se cancela. También valida el formato Conventional Commits antes de cada
commit, por ejemplo `feat: agrega modo oscuro` o `fix(api): valida el perfil`.
Para habilitar los hooks después de clonar el proyecto, instala las dependencias
de la raíz con `npm install`.

---

## Stack tecnológico

| Capa | Tecnología | Versión |
|------|------------|---------|
| Frontend | Angular | 20.3.18 |
| Lenguaje | TypeScript | Strict |
| Estado | Signals + computed() | Angular nativo |
| Estilos | SCSS + BEM + CSS Variables | — |
| Backend | Express.js | 4.x |
| Runtime | Node.js | — |
| Datos | JSON (profile.json) | — |
| Orquestación | concurrently | 8.x |
| Despliegue | Netlify (frontend) + Render (backend) | — |

---

## Buenas prácticas aplicadas

- **Un único GET** al iniciar la app; filtrado 100% en cliente con `computed()`
- **Signal store** centralizado (`ProfileStore`) — los componentes solo leen, nunca mutilan estado directamente
- **Standalone components** — sin módulos Angular, imports explícitos por componente
- **`input()` / `output()`** en lugar de decoradores `@Input` / `@Output`
- **`@if` / `@for`** (flujo de control nativo) — sin `*ngIf` ni `*ngFor`
- **CORS restrictivo** — solo permite el origen del frontend configurado en `.env`
- **Validación en API** — longitud máxima de query, tipo y presencia verificados antes de procesar
- **BEM** para todos los estilos, variables CSS globales, sin `ngClass` / `ngStyle`
- **Sin `console.log`** en producción salvo el arranque del servidor
