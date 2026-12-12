const { profileRepository } = require("../repositories/profile.repository");
const { projectPublicProfile } = require("../utils/public-profile");

/**
 * IA Simulada — Motor de respuestas contextuales basado en el perfil.
 * Arquitectura preparada para reemplazar el motor por OpenAI / Gemini
 * agregando la llamada a la API en `resolveWithAI()` y desactivando `resolveLocally()`.
 */

// ── Helpers ──────────────────────────────────────────────────────────────────
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

const topSkills = (profile, n = 5) =>
  profile.skills
    .filter((s) => s.visible !== false && ["expert", "advanced"].includes(s.level))
    .slice(0, n)
    .map((s) => s.name)
    .join(", ") || "no hay habilidades con ese nivel registradas";

const currentJob = (profile) =>
  profile.experience
    .filter((experience) => experience.visible !== false)
    .find((experience) => experience.current) ||
  profile.experience.filter((experience) => experience.visible !== false)[0];

const featuredProjects = (profile) =>
  profile.projects
    .filter((p) => p.featured && p.visible !== false)
    .map((p) => `**${p.name}**: ${p.description}`)
    .join("\n");

const sectionNames = {
  hero: "Presentación",
  about: "Sobre mí",
  education: "Formación académica",
  skills: "Habilidades",
  experience: "Experiencia",
  projects: "Proyectos",
  certifications: "Certificaciones y logros",
  "pdf-certifications": "Certificaciones PDF",
  "how-it-works": "Cómo funciona",
};

const visibleSectionNames = (profile) => {
  const sections = [...(profile.sections ?? [])].sort((a, b) => a.order - b.order);
  if (sections.length && !sections.some((section) => section.id === "education")) {
    const aboutIndex = sections.findIndex((section) => section.id === "about");
    sections.splice(aboutIndex < 0 ? sections.length : aboutIndex + 1, 0, {
      id: "education",
      visible: true,
      order: 0,
    });
  }

  return sections
    .filter((section) => section.visible !== false)
    .map((section) => sectionNames[section.id] ?? section.id);
};

// ── Contacto ───────────────────────────────────────────────────────────────────
// WhatsApp directo (wa.me) a partir del teléfono del perfil (10 dígitos MX).
const whatsappUrl = (profile) => {
  const digits = (profile.personal.phone ?? '').replace(/\D/g, '');
  if (digits.length !== 10) return null;
  const text = encodeURIComponent(
    'Hola Josué, vi tu portafolio y me gustaría ponerme en contacto contigo.',
  );
  return `https://wa.me/52${digits}?text=${text}`;
};

const contactLinks = (profile) => {
  const links = [];
  const whatsapp = whatsappUrl(profile);
  if (whatsapp) links.push({ label: 'WhatsApp', url: whatsapp });
  if (profile.personal.email)
    links.push({ label: 'Email', url: `mailto:${profile.personal.email}` });
  return links;
};

// ── Intent detection ─────────────────────────────────────────────────────────

const createIntents = (profile) => [
  {
    keywords: ["hola", "hi", "hey", "buenas", "saludos"],
    response: () =>
      `¡Hola! Soy el asistente de **${profile.personal.name}**. Puedes preguntarme sobre sus habilidades, experiencia laboral, proyectos o formación académica. ¿En qué te puedo ayudar?`,
  },
  {
    section: "skills",
    actionLabel: "Ver habilidades",
    keywords: [
      "skill",
      "habilidad",
      "tecnolog",
      "sabe",
      "conoce",
      "domina",
      "stack",
      "herramienta",
    ],
    response: () =>
      `Las habilidades registradas en el perfil con nivel avanzado o experto son: ${topSkills(profile, 10)}. Para ver el resto de tecnologías y sus niveles, consulta la sección de habilidades del CV.`,
  },
  {
    section: "experience",
    actionLabel: "Ver experiencia",
    keywords: [
      "experiencia",
      "trabajo",
      "empresa",
      "laboral",
      "trabaja",
      "empleo",
    ],
    response: () => {
      const job = currentJob(profile);
      if (!job) {
        return "Aún no hay experiencia laboral visible registrada en el perfil.";
      }
      return `Actualmente trabaja como **${job.role}** en **${job.company}**.\n\nEl perfil incluye ${profile.experience.length} experiencias laborales.`;
    },
  },
  {
    section: "projects",
    actionLabel: "Ver proyectos",
    keywords: [
      "proyecto",
      "project",
      "portafolio",
      "construy",
      "hizo",
      "desarrolló",
    ],
    response: () =>
      `Proyectos destacados:\n\n${featuredProjects(profile)}\n\nPuedes ver más en la sección de proyectos.`,
  },
  {
    section: "pdf-certifications",
    actionLabel: "Ver certificados PDF",
    keywords: ["certificaciones pdf", "certificados pdf", "visor pdf", "subir pdf", "pdf"],
    response: () => {
      const certificates = profile.pdfCertifications ?? [];
      const details = certificates
        .map(
          (certificate) =>
            `• **${certificate.name}** — ${certificate.issuer} (${certificate.date})`,
        )
        .join("\n");
      const certificateDetails = details
        ? `\n\nCertificados disponibles:\n${details}`
        : "\n\nAún no hay certificados PDF cargados.";
      return (
        "El portafolio cuenta con una sección pública para visualizar certificados PDF. " +
        "El administrador puede iniciar sesión para agregar o eliminar certificados." +
        certificateDetails
      );
    },
  },
  {
    keywords: ["contador de visitas", "visitas", "cookies", "consentimiento"],
    response: () =>
      "El contador registra visitas únicas solo después de aceptar las cookies. El total únicamente se muestra y consulta desde la sesión autenticada del administrador.",
  },
  {
    keywords: [
      "administrador",
      "admin",
      "panel admin",
      "iniciar sesion",
      "intentos fallidos",
      "cerrar sesion",
    ],
    response: () =>
      "El panel de administración permite editar el perfil y gestionar certificados PDF. Solo se permite una sesión de administrador activa; después de cinco intentos fallidos de acceso se aplica un bloqueo temporal de 15 minutos.",
  },
  {
    section: "education",
    actionLabel: "Ver formación académica",
    keywords: [
      "estudio",
      "carrera",
      "universidad",
      "estudiaste",
      "estudiar",
      "formaci",
      "academ",
      "titulo",
      "titulacion",
    ],
    response: () => {
      const edu = profile.academic[0];
      if (!edu) {
        return "Aún no hay formación académica visible registrada en el perfil.";
      }
      return `Estudió **${edu.degree}** en **${edu.institution}** (${edu.period.start}–${edu.period.end}). ${edu.description}`;
    },
  },
  {
    section: "certifications",
    actionLabel: "Ver certificaciones",
    keywords: ["certif", "certificacion", "aws", "scrum", "mongodb"],
    response: () => {
      const certs = profile.certifications
        .map((c) => `• **${c.name}** — ${c.issuer} (${c.date})`)
        .join("\n");
      const pdfCerts = (profile.pdfCertifications ?? [])
        .map((c) => `• **${c.name}** — ${c.issuer} (${c.date})`)
        .join("\n");
      const pdfDetails = pdfCerts ? `\n\nCertificados PDF:\n${pdfCerts}` : "";
      return (
        `Certificaciones y logros académicos:\n\n${certs || "No hay certificaciones registradas."}` +
        pdfDetails
      );
    },
  },
  {
    section: "certifications",
    actionLabel: "Ver logros",
    keywords: [
      "logro",
      "premio",
      "award",
      "reconocimiento",
      "hackathon",
      "charla",
      "publicacion",
    ],
    response: () => {
      const items = profile.achievements
        .map((a) => `• **${a.title}** (${a.date})\n  ${a.description}`)
        .join("\n");
      return `Logros y reconocimientos:\n\n${items}`;
    },
  },
  {
    keywords: [
      "contacto",
      "contactar",
      "contactarme",
      "email",
      "correo",
      "llamar",
      "telefono",
      "celular",
      "escribir",
      "mensaje",
      "comunica",
      "whatsapp",
      "linkedin",
      "github",
    ],
    links: contactLinks,
    response: () => {
      const lines = [`Puedes contactar a **${profile.personal.name}** por:`];
      const whatsapp = whatsappUrl(profile);
      if (whatsapp) lines.push(`• WhatsApp: ${whatsapp}`);
      if (profile.personal.email) lines.push(`• Email: ${profile.personal.email}`);
      if (profile.personal.socials?.linkedin)
        lines.push(`• LinkedIn: ${profile.personal.socials.linkedin}`);
      if (profile.personal.socials?.github)
        lines.push(`• GitHub: ${profile.personal.socials.github}`);
      return lines.join("\n");
    },
  },
  {
    section: "about",
    actionLabel: "Ver sobre mí",
    keywords: [
      "quien",
      "quien es",
      "sobre mi",
      "sobre ti",
      "sobre reynaldo",
      "acerca de",
      "presentate",
      "nombre",
      "bio",
      "presentacion",
    ],
    response: () =>
      `Soy el asistente de **${profile.personal.name}**, ${profile.personal.role} ubicado en ${profile.personal.location}.\n\n${profile.bio.summary}`,
  },
  {
    keywords: ["angular", "frontend", "react", "vue"],
    response: (query) => {
      const normalizedQuery = normalize(query);
      const requestedTechnology = ["angular", "react", "vue"].find((technology) =>
        normalizedQuery.includes(technology),
      );
      const requestedSkill = profile.skills.find(
        (skill) =>
          skill.visible !== false &&
          requestedTechnology &&
          normalize(skill.name).includes(requestedTechnology),
      );
      const experience = profile.experience
        .filter(
          (job) =>
            requestedTechnology &&
            job.description.toLowerCase().includes(requestedTechnology),
        )
        .map((job) => `${job.role} en ${job.company}`)
        .join("; ");
      const frontendSkills = profile.skills
        .filter((skill) => skill.visible !== false && skill.category === "frontend")
        .map((skill) => `${skill.name} (${skill.level})`)
        .join(", ");
      const skillSummary = requestedSkill
        ? `El perfil registra **${requestedSkill.name}** con nivel ${requestedSkill.level}.`
        : `Las habilidades frontend registradas incluyen: ${frontendSkills}.`;
      const experienceSummary = experience
        ? ` Experiencia relacionada con ${requestedTechnology}: ${experience}.`
        : "";
      return `${skillSummary}${experienceSummary}`;
    },
  },
  {
    keywords: ["node", "backend", "api", "servidor", "express", "nest"],
    response: () => {
      const backendSkills = profile.skills
        .filter(
          (skill) =>
            skill.visible !== false &&
            ["backend", "tools"].includes(skill.category) &&
            ["advanced", "expert"].includes(skill.level),
        )
        .map((skill) => skill.name)
        .join(", ");
      return `En el perfil aparecen como habilidades backend de nivel avanzado: ${backendSkills || "no hay habilidades registradas con ese nivel"}. El portafolio, por su parte, utiliza Express.js y Node.js para su API.`;
    },
  },
  // ── Intents: Cómo funciona la página ─────────────────────────────────────
  {
    section: "how-it-works",
    actionLabel: "Ver cómo funciona",
    keywords: [
      "ia simulada",
      "como funciona la ia",
      "como funciona el chat",
      "como funciona el asistente",
      "inteligencia artificial",
      "chatbot",
      "openai",
      "gemini",
      "motor de intents",
    ],
    response: () =>
      `El asistente que estás usando es una **IA simulada** que corre en el backend de Express.\n\nFunciona con un motor de detección de intención basado en palabras clave (keywords). Para cada consulta normaliza el texto, busca coincidencias en un catálogo de intents y responde con información real del perfil en JSON.\n\nLa arquitectura está preparada para reemplazar este motor por **OpenAI** o **Gemini** sin cambiar los componentes del frontend.`,
  },
  {
    section: "how-it-works",
    actionLabel: "Ver cómo funciona",
    keywords: [
      "como esta hecha la pagina",
      "como fue construida",
      "arquitectura de la pagina",
      "tecnologia de la pagina",
      "tech stack de la pagina",
      "como funciona la pagina",
      "como esta construida",
      "arquitectura",
    ],
    response: () =>
      `Esta página es una SPA full stack construida con:\n\n• **Angular 20** (frontend) — componentes standalone y Signals\n• **Express.js / Node.js** (backend) — API REST\n• **Repositorio configurable** — almacenamiento JSON o SQL Server (esquema cv)\n• **IA simulada** — detección local de intenciones por palabras clave\n• **Panel de administración** — edición de perfil con sesión única\n• **Certificaciones PDF** — carga administrativa y visor público\n• **Contador de visitas** — registro con consentimiento y total privado para el administrador\n\nEl despliegue aún no se ha configurado. Puedes ver el flujo en la sección **"Cómo funciona"** de la página.`,
  },
  {
    keywords: [
      "flujo",
      "dato",
      "json",
      "como viaja",
      "request",
      "respuesta",
      "endpoint",
    ],
    response: () =>
      `El flujo de datos funciona así:\n\n1. **Repositorio configurado** → lee y guarda el perfil en JSON o SQL Server (esquema cv)\n2. **GET /api/profile** → Express expone el perfil a Angular\n3. **signal<Profile>** → el perfil se guarda en el store central\n4. **computed()** → los filtros (skills, proyectos) derivan del signal sin re-fetch\n5. **GET /api/ai/ask?query=...** → el chat consulta datos actuales del perfil\n\nTodo el filtrado y ordenamiento visual ocurre en el cliente.`,
  },
  {
    keywords: ["signal", "signals", "estado", "store", "rxjs", "reactivo"],
    response: () =>
      `El estado de la interfaz se gestiona con **Signals de Angular 20**.\n\n• \`ProfileStore\` — servicio central con \`signal<Profile>\`\n• \`computed()\` — deriva habilidades y proyectos filtrados\n• HttpClient usa observables para las solicitudes HTTP\n• Los filtros actualizan signals locales y la UI reacciona automáticamente.`,
  },
  {
    keywords: [
      "tema",
      "theme",
      "color",
      "modo oscuro",
      "modo claro",
      "dark",
      "light",
      "paleta",
    ],
    response: () =>
      `La página tiene un **sistema de temas dinámico**:\n\n• **Dark mode** — paleta oscura por defecto (#0a0a10)\n• **Light mode** — tonos pastel suaves (#f0f0fa)\n• **Color primario y secundario** editables con presets o color libre\n• El tema se persiste en \`localStorage\` y se restaura al recargar\n• Puedes abrirlo con el ícono ⚙️ flotante en la esquina inferior derecha.`,
  },
  {
    keywords: [
      "netlify",
      "render",
      "deploy",
      "despliegue",
      "desplegad",
      "produccion",
      "publicar",
    ],
    response: () =>
      "El despliegue todavía no está configurado; se contempla como un siguiente paso del proyecto.",
  },
  {
    keywords: [
      "seccion",
      "pagina",
      "navegacion",
      "que tiene",
      "que muestra",
      "contenido",
    ],
    response: () => {
      const sections = visibleSectionNames(profile);
      const sectionList = sections
        .map((name, index) => `${index + 1}. **${name}**`)
        .join("\n");
      return (
        `La página tiene **${sections.length} secciones visibles**:\n\n${sectionList}` +
        "\n\nTambién incluye el chat IA y el panel de administración."
      );
    },
  },
];

// ── Resolvers ─────────────────────────────────────────────────────────────────

const resolveLocally = (query, profile) => {
  const q = normalize(query);
  const match = createIntents(profile).find((intent) =>
    intent.keywords.some((kw) => q.includes(normalize(kw))),
  );
  if (match) {
    // Acción opcional: botón que desplaza a la sección o enlaces directos
    // (WhatsApp / Email) según el intent que coincidió.
    let action = null;
    if (match.links) {
      action = { links: match.links(profile) };
    } else if (match.section) {
      action = { label: match.actionLabel, sectionId: match.section };
    }
    return { answer: match.response(query), action, source: "local-ai", confidence: 0.9 };
  }
  return {
    answer: `No encontré información específica sobre "${query}". Puedes preguntarme sobre:\n• Habilidades, experiencia, proyectos y formación\n• Certificaciones PDF y panel de administración\n• Cómo funciona esta página, su arquitectura y tecnologías\n• El contador de visitas, la IA simulada o sus secciones`,
    action: null,
    source: "local-ai",
    confidence: 0.2,
  };
};

// Stub para futura integración real con OpenAI / Gemini
// const resolveWithAI = async (query) => { ... };

// ── Controller ────────────────────────────────────────────────────────────────

const createAskAI = (repository = profileRepository) => {
  return async (req, res) => {
    const { query } = req.query;

    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return res
        .status(400)
        .json({ error: 'El parámetro "query" es requerido.' });
    }

    if (query.length > 300) {
      return res
        .status(400)
        .json({ error: "La consulta no puede superar 300 caracteres." });
    }

    let profile;
    try {
      // Usa readCached si el repositorio lo expone (SQL Server con TTL de 60 s).
      // Para JSON el repositorio ya mantiene su propio caché en memoria.
      profile = typeof repository.readCached === "function"
        ? await repository.readCached()
        : await repository.read();
    } catch (error) {
      console.error("No se pudo leer el perfil para responder a la consulta:", error);
      return res.status(500).json({ error: "No se pudo procesar la consulta." });
    }

    const publicProfile = projectPublicProfile(profile, {
      includePdfCertifications: true,
    });
    const result = resolveLocally(query.trim(), publicProfile);
    res.json({
      query: query.trim(),
      ...result,
      timestamp: new Date().toISOString(),
      mode: "simulated", // Cambiar a "openai" cuando se integre la API real
    });
  };
};

const askAI = createAskAI();

module.exports = { askAI, createAskAI };
