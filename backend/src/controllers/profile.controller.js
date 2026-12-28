const path = require("path");
const fs = require("fs");
const { randomUUID, createHmac, timingSafeEqual } = require("crypto");
const multer = require("multer");
const sharp = require("sharp");
const { z } = require("zod");
const { profileRepository } = require("../repositories/profile.repository");
const { projectPublicProfile, visibleItems } = require("../utils/public-profile");
const { replaceFileAndPersist } = require("../services/transactional-file.service");

const UPLOADS_DIR = path.join(__dirname, "../../public/uploads");

// ── Esquema de validación para updateProfile ──────────────────────────────────
// Refleja las interfaces TypeScript del frontend (profile.model.ts).
// Todos los campos son opcionales porque el endpoint acepta actualizaciones parciales.
const PeriodSchema = z.object({
  start: z.string(),
  end: z.string().nullable(),
});

const TranslationsSchema = z.record(z.record(z.union([z.string(), z.array(z.string())]))).optional();

const PersonalSchema = z.object({
  name: z.string().max(200),
  role: z.string().max(300),
  tagline: z.string(),
  location: z.string().max(300),
  email: z.string().max(320),
  phone: z.string().max(50),
  avatar: z.string().max(1000),
  socials: z.object({
    github: z.string(),
    linkedin: z.string(),
    portfolio: z.string(),
  }).partial(),
  translations: TranslationsSchema,
}).partial();

const BioSchema = z.object({
  summary: z.string(),
  highlights: z.array(z.string()),
  translations: TranslationsSchema,
}).partial();

const AcademicItemSchema = z.object({
  id: z.string().max(100),
  degree: z.string().max(500),
  institution: z.string().max(300),
  period: PeriodSchema,
  description: z.string(),
  order: z.number().int(),
  visible: z.boolean(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const SkillItemSchema = z.object({
  id: z.string().max(100),
  name: z.string().max(200),
  category: z.enum(["frontend", "backend", "devops", "tools", "soft"]),
  level: z.enum(["basic", "intermediate", "advanced", "expert"]),
  icon: z.string().max(200),
  order: z.number().int(),
  visible: z.boolean(),
  evidence: z.string().max(500).optional(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const SkillIdsSchema = z.array(z.string().max(100)).max(50).optional();

const ExperienceItemSchema = z.object({
  id: z.string().max(100),
  company: z.string().max(300),
  role: z.string().max(300),
  period: PeriodSchema,
  current: z.boolean(),
  description: z.string(),
  technologies: z.array(z.string()),
  achievements: z.array(z.string()),
  skillIds: SkillIdsSchema,
  order: z.number().int(),
  visible: z.boolean(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const ProjectItemSchema = z.object({
  id: z.string().max(100),
  name: z.string().max(300),
  description: z.string(),
  technologies: z.array(z.string()),
  category: z.enum(["web", "mobile", "api", "oss"]),
  status: z.enum(["active", "completed", "archived"]),
  featured: z.boolean(),
  links: z.object({ repo: z.string(), demo: z.string() }).partial(),
  skillIds: SkillIdsSchema,
  order: z.number().int(),
  visible: z.boolean(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const CertificationItemSchema = z.object({
  id: z.string().max(100),
  name: z.string().max(300),
  issuer: z.string().max(300),
  date: z.string().max(100),
  credentialUrl: z.string().max(1000),
  badge: z.string().max(200),
  order: z.number().int(),
  visible: z.boolean(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const AchievementItemSchema = z.object({
  id: z.string().max(100),
  title: z.string().max(500),
  description: z.string(),
  date: z.string().max(100),
  type: z.enum(["award", "recognition", "publication", "talk"]),
  order: z.number().int(),
  visible: z.boolean(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const SectionItemSchema = z.object({
  id: z.string().max(100),
  label: z.string().max(200),
  visible: z.boolean(),
  order: z.number().int(),
  translations: TranslationsSchema,
}).partial({ translations: true });

const UpdateProfileSchema = z.object({
  personal:       PersonalSchema,
  bio:            BioSchema,
  academic:       z.array(AcademicItemSchema),
  skills:         z.array(SkillItemSchema),
  experience:     z.array(ExperienceItemSchema),
  projects:       z.array(ProjectItemSchema),
  certifications: z.array(CertificationItemSchema),
  achievements:   z.array(AchievementItemSchema),
  sections:       z.array(SectionItemSchema),
}).partial();

// ── Validación cruzada de enlaces skillIds ─────────────────────────────────────
// Equivalente JSON de la clave foránea: todo skillId referenciado desde una
// experiencia o proyecto debe existir en las skills del perfil resultante.
// Recibe colecciones ya resueltas (payload o perfil vigente tras el merge).
const firstUnknownSkillId = ({ skills = [], experience = [], projects = [] } = {}) => {
  const knownSkillIds = new Set(skills.map((skill) => skill.id));
  const linkedCollections = [
    ["experience", experience],
    ["projects", projects],
  ];
  for (const [collection, items] of linkedCollections) {
    for (const item of items) {
      for (const skillId of item.skillIds ?? []) {
        if (!knownSkillIds.has(skillId)) {
          return `skillId '${skillId}' in ${collection} '${item.id}' does not exist in skills`;
        }
      }
    }
  }
  return null;
};

const getExperience = async (req, res) => {
  const { current } = req.query;
  const experiences = visibleItems((await profileRepository.read()).experience);
  res.json(current === "true" ? experiences.filter((item) => item.current) : experiences);
};

// Máximo de caracteres del userId. Coincide con el límite NVarChar(450)
// de SQL Server en cv.UserVisitors (máximo para columnas con índice único).
// Se trunca aquí para que JSON y SQL almacenen siempre el mismo valor
// y el mismo visitante no se cuente dos veces al migrar entre repositorios.
const USER_ID_MAX_LENGTH = 450;
const VISITOR_COOKIE_NAME = "cv_visitor";
const VISITOR_TOKEN_SECRET =
  process.env.VISITOR_TOKEN_SECRET ||
  process.env.ADMIN_PASSWORD ||
  randomUUID();

const signVisitorToken = (token) => {
  return createHmac("sha256", VISITOR_TOKEN_SECRET).update(token).digest("hex");
};

const readVisitorCookie = (req) => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${VISITOR_COOKIE_NAME}=`));
  if (!cookie) return null;
  const rawValue = decodeURIComponent(cookie.slice(cookie.indexOf("=") + 1));
  const separator = rawValue.lastIndexOf(".");
  if (separator < 1) return null;
  const token = rawValue.slice(0, separator);
  const signature = rawValue.slice(separator + 1);
  if (!/^[0-9a-f]{64}$/i.test(signature)) return null;
  const expected = signVisitorToken(token);
  const signatureBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }
  return token;
};

const registerVisit = async (req, res) => {
  if (req.body?.cookieConsent !== true) {
    return res.status(400).json({ error: "Se requiere consentimiento de cookies." });
  }

  let userId = readVisitorCookie(req);
  if (!userId) {
    userId = randomUUID();
    const signature = signVisitorToken(userId);
    const cookieValue = encodeURIComponent(`${userId}.${signature}`);
    const secure = req.secure ? "; Secure" : "";
    res.setHeader(
      "Set-Cookie",
      `${VISITOR_COOKIE_NAME}=${cookieValue}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}`,
    );
  }
  userId = userId.slice(0, USER_ID_MAX_LENGTH);

  try {
    // Si el repositorio expone registerVisit (SQL Server), lo usa directamente
    // para evitar el DELETE + INSERT completo de replaceProfile.
    // Para JSON usa el flujo update() estándar.
    if (typeof profileRepository.registerVisit === "function") {
      await profileRepository.registerVisit(userId);
    } else {
      await profileRepository.update((profile) => {
        if (!Array.isArray(profile.userIds)) profile.userIds = [];
        if (!profile.userIds.includes(userId)) {
          profile.userIds.push(userId);
          profile.visits = (profile.visits || 0) + 1;
        }
        return profile;
      });
    }
    res.json({ registered: true });
  } catch (error) {
    console.error("No se pudo registrar la visita:", error);
    res.status(500).json({ error: "No se pudo registrar la visita." });
  }
};

const getVisitCount = async (_req, res) => {
  try {
    const profile = await profileRepository.read();
    res.json({ visits: Number.isInteger(profile.visits) ? profile.visits : 0 });
  } catch (error) {
    console.error("No se pudo consultar el contador de visitas:", error);
    res.status(500).json({ error: "No se pudo consultar el contador de visitas." });
  }
};

const fileFilter = (_req, file, cb) => {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Solo se permiten imágenes"), false);
};

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

const parseAvatarUpload = (req, res, next) => {
  avatarUpload.single("avatar")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "El avatar no puede superar los 2 MB." });
    }
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ error: "Archivo de avatar inválido." });
    }
    return res.status(415).json({ error: error.message || "Tipo de archivo no permitido." });
  });
};

const getFullProfile = async (req, res) => {
  const profile = await profileRepository.read();
  res.json(projectPublicProfile(profile));
};

const getPersonal = async (req, res) => {
  const profile = await profileRepository.read();
  res.json({ personal: profile.personal, bio: profile.bio });
};

const getSkills = async (req, res) => {
  const profile = await profileRepository.read();
  const { category } = req.query;
  let skills = visibleItems(profile.skills);
  if (category) skills = skills.filter((s) => s.category === category);
  res.json(skills);
};

const getProjects = async (req, res) => {
  const profile = await profileRepository.read();
  let projects = visibleItems(profile.projects);
  const { featured, category } = req.query;
  if (featured === "true") projects = projects.filter((p) => p.featured);
  if (category) projects = projects.filter((p) => p.category === category);
  res.json(projects);
};

const getCertifications = async (req, res) => {
  const profile = await profileRepository.read();
  res.json({
    certifications: visibleItems(profile.certifications),
    achievements: visibleItems(profile.achievements),
  });
};

const getAcademic = async (req, res) => {
  const profile = await profileRepository.read();
  res.json(visibleItems(profile.academic));
};

// ── Avatar upload ─────────────────────────────────────────────────────────────
const uploadAvatar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No se recibió ningún archivo." });
  }

  let image;
  try {
    image = sharp(req.file.buffer, { limitInputPixels: 40000000 }).rotate();
    await image.metadata();
  } catch {
    return res.status(400).json({ error: "El archivo no contiene una imagen válida." });
  }

  let optimizedAvatar;
  try {
    optimizedAvatar = await image
      .resize(480, 480, { fit: "cover", position: sharp.strategy.attention })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch {
    return res.status(400).json({ error: "No se pudo procesar la imagen del avatar." });
  }

  const tempPath = path.join(UPLOADS_DIR, `.avatar-${randomUUID()}.tmp`);
  const finalPath = path.join(UPLOADS_DIR, "avatar.jpg");
  const avatarPath = `/uploads/avatar.jpg?t=${Date.now()}`;
  try {
    await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
    await fs.promises.writeFile(tempPath, optimizedAvatar, { flag: "wx" });
    await replaceFileAndPersist({
      temporaryPath: tempPath,
      targetPath: finalPath,
      fileSystem: fs.promises,
      persist: () =>
        profileRepository.update((current) => {
          current.personal.avatar = avatarPath;
          return current;
        }),
    });
  } catch (error) {
    try {
      await fs.promises.rm(tempPath, { force: true });
    } catch (cleanupError) {
      console.error("No se pudo limpiar el avatar temporal:", cleanupError);
    }
    console.error("No se pudo guardar la imagen del avatar:", error);
    return res.status(500).json({ error: "No se pudo guardar la imagen del avatar." });
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  res.json({ avatar: `${baseUrl}${avatarPath}` });
};

// ── Update full profile ───────────────────────────────────────────────────────
const normalizeArray = (arr) => {
  if (!Array.isArray(arr)) return [];
  return arr.map((item, idx) => ({
    ...item,
    order: typeof item.order === "number" ? item.order : idx,
    visible: typeof item.visible === "boolean" ? item.visible : true,
  }));
};

const updateProfile = async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Payload inválido." });
  }

  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Datos del perfil inválidos.", details: parsed.error.flatten() });
  }

  let currentProfile;
  try {
    currentProfile = await profileRepository.read();
  } catch (error) {
    console.error("No se pudo leer el perfil antes de guardar:", error);
    return res.status(500).json({ error: "No se pudo guardar el perfil." });
  }

  // Valida el perfil resultante del merge: los skillIds de experiencia y
  // proyectos deben apuntar a skills existentes.
  const invalidSkillLink = firstUnknownSkillId({
    skills: parsed.data.skills ?? currentProfile.skills ?? [],
    experience: parsed.data.experience ?? currentProfile.experience ?? [],
    projects: parsed.data.projects ?? currentProfile.projects ?? [],
  });
  if (invalidSkillLink) {
    return res.status(400).json({ error: invalidSkillLink });
  }

  try {
    const expectedEditVersion = req.headers["x-profile-version"] !== undefined
      ? Number(req.headers["x-profile-version"])
      : undefined;
    const merged = await profileRepository.update((current) => {
      const updatedProfile = { ...current, ...parsed.data };
      if (parsed.data.personal) {
        updatedProfile.personal = { ...current.personal, ...parsed.data.personal };
      }
      if (parsed.data.skills) updatedProfile.skills = normalizeArray(parsed.data.skills);
      if (parsed.data.experience) updatedProfile.experience = normalizeArray(parsed.data.experience);
      if (parsed.data.projects) updatedProfile.projects = normalizeArray(parsed.data.projects);
      if (parsed.data.certifications) {
        updatedProfile.certifications = normalizeArray(parsed.data.certifications);
      }
      if (parsed.data.academic) updatedProfile.academic = normalizeArray(parsed.data.academic);
      return updatedProfile;
    }, expectedEditVersion);
    res.json(merged);
  } catch (error) {
    if (error.code === "PROFILE_CONFLICT") {
      return res.status(409).json({ error: "El perfil fue modificado por otra sesión. Recarga antes de guardar." });
    }
    console.error("No se pudo guardar el perfil:", error);
    res.status(500).json({ error: "No se pudo guardar el perfil." });
  }
};

// ── Schemas por array para addItemToArray ────────────────────────────────────
const ADD_ITEM_SCHEMAS = {
  skills:         SkillItemSchema,
  experience:     ExperienceItemSchema,
  projects:       ProjectItemSchema,
  certifications: CertificationItemSchema,
  academic:       AcademicItemSchema,
};

// Métodos para agregar elementos a cada array (skills, experience, projects, certifications, academic)
function addItemToArray(arrayName) {
  const schema = ADD_ITEM_SCHEMAS[arrayName];
  return async (req, res) => {
    const item = req.body;
    if (!item || typeof item !== "object") {
      return res.status(400).json({ error: "Elemento inválido." });
    }
    const parsed = schema.safeParse(item);
    if (!parsed.success) {
      return res.status(400).json({ error: "Datos del elemento inválidos.", details: parsed.error.flatten() });
    }
    try {
      const newItem = parsed.data;

      // Los endpoints granulares de experiencia y proyectos también deben
      // rechazar skillIds que no existan en las skills del perfil vigente.
      if (arrayName === "experience" || arrayName === "projects") {
        const currentProfile = await profileRepository.read();
        const invalidSkillLink = firstUnknownSkillId({
          skills: currentProfile.skills ?? [],
          [arrayName]: [newItem],
        });
        if (invalidSkillLink) {
          return res.status(400).json({ error: invalidSkillLink });
        }
      }

      await profileRepository.update((current) => {
        if (!Array.isArray(current[arrayName])) current[arrayName] = [];
        const arr = current[arrayName];
        newItem.order = typeof newItem.order === "number" ? newItem.order : arr.length;
        newItem.visible = typeof newItem.visible === "boolean" ? newItem.visible : true;
        arr.push(newItem);
        return current;
      });
      res.status(201).json(newItem);
    } catch (error) {
      console.error("No se pudo agregar el elemento al perfil:", error);
      res.status(500).json({ error: "No se pudo agregar el elemento." });
    }
  };
}

const addSkill = addItemToArray("skills");
const addExperience = addItemToArray("experience");
const addProject = addItemToArray("projects");
const addCertification = addItemToArray("certifications");
const addAcademic = addItemToArray("academic");

module.exports = {
  getFullProfile,
  getPersonal,
  getSkills,
  getExperience,
  getProjects,
  getCertifications,
  getAcademic,
  avatarUpload,
  parseAvatarUpload,
  uploadAvatar,
  updateProfile,
  registerVisit,
  getVisitCount,
  addSkill,
  addExperience,
  addProject,
  addCertification,
  addAcademic,
  firstUnknownSkillId,
};
