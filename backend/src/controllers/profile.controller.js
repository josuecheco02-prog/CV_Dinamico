// ── Restaurar getExperience ───────────────────────────────────────────────
const getExperience = (req, res) => {
  const { current } = req.query;
  const experience =
    current === "true"
      ? profile.experience.filter((e) => e.current)
      : profile.experience;
  res.json(experience);
};
// ── Registrar visita única ─────────────────────────────────────────────────
const registerVisit = (req, res) => {
  let userId = req.body.userId;
  if (!userId || typeof userId !== "string") {
    return res.status(400).json({ error: "Falta userId" });
  }
  try {
    const current = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));
    if (!Array.isArray(current.userIds)) current.userIds = [];
    if (!current.userIds.includes(userId)) {
      current.userIds.push(userId);
      current.visits = (current.visits || 0) + 1;
      fs.writeFileSync(PROFILE_PATH, JSON.stringify(current, null, 2), "utf8");
      // Sincroniza el objeto en memoria
      profile.userIds = current.userIds;
      profile.visits = current.visits;
    }
    res.json({ registered: true });
  } catch {
    res.status(500).json({ error: "No se pudo registrar la visita." });
  }
};

const getVisitCount = (_req, res) => {
  try {
    const current = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));
    profile.visits = Number.isInteger(current.visits) ? current.visits : 0;
    profile.userIds = Array.isArray(current.userIds) ? current.userIds : [];
    res.json({ visits: profile.visits });
  } catch (error) {
    console.error("No se pudo consultar el contador de visitas:", error);
    res.status(500).json({ error: "No se pudo consultar el contador de visitas." });
  }
};
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const multer = require("multer");
const sharp = require("sharp");
const profile = require("../data/profile.json");

const PROFILE_PATH = path.join(__dirname, "../data/profile.json");
const UPLOADS_DIR = path.join(__dirname, "../../public/uploads");

const fileFilter = (_req, file, cb) => {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Solo se permiten imágenes"), false);
};

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

const getFullProfile = (req, res) => {
  const publicProfile = { ...profile };
  delete publicProfile.pdfCertifications;
  delete publicProfile.visits;
  delete publicProfile.userIds;
  res.json(publicProfile);
};

const getPersonal = (req, res) => {
  res.json({ personal: profile.personal, bio: profile.bio });
};

const getSkills = (req, res) => {
  const { category } = req.query;
  const skills = category
    ? profile.skills.filter((s) => s.category === category)
    : profile.skills;
  res.json(skills);
};

const getProjects = (req, res) => {
  let projects = profile.projects;
  const { featured, category } = req.query;
  if (featured === "true") projects = projects.filter((p) => p.featured);
  if (category) projects = projects.filter((p) => p.category === category);
  res.json(projects);
};

const getCertifications = (req, res) => {
  res.json({
    certifications: profile.certifications,
    achievements: profile.achievements,
  });
};

const getAcademic = (req, res) => {
  res.json(profile.academic);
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
  try {
    await fs.promises.writeFile(tempPath, optimizedAvatar, { flag: "wx" });
    await fs.promises.rename(tempPath, path.join(UPLOADS_DIR, "avatar.jpg"));
  } catch (error) {
    await fs.promises.rm(tempPath, { force: true });
    console.error("No se pudo guardar la imagen del avatar:", error);
    return res.status(500).json({ error: "No se pudo guardar la imagen del avatar." });
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const avatarUrl = `${baseUrl}/uploads/avatar.jpg?t=${Date.now()}`;
  profile.personal.avatar = avatarUrl;

  try {
    const current = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));
    current.personal.avatar = avatarUrl;
    fs.writeFileSync(PROFILE_PATH, JSON.stringify(current, null, 2), "utf8");
  } catch {
    return res.status(500).json({ error: "No se pudo actualizar el perfil." });
  }

  res.json({ avatar: avatarUrl });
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

const updateProfile = (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Payload inválido." });
  }

  try {
    const current = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));
    // Merge section by section para no perder el avatar actual
    const merged = { ...current, ...body };
    if (body.personal) {
      merged.personal = { ...current.personal, ...body.personal };
    }
    // Normalizar arrays con order y visible
    if (body.skills) merged.skills = normalizeArray(body.skills);
    if (body.experience) merged.experience = normalizeArray(body.experience);
    if (body.projects) merged.projects = normalizeArray(body.projects);
    if (body.certifications)
      merged.certifications = normalizeArray(body.certifications);
    if (body.academic) merged.academic = normalizeArray(body.academic);
    fs.writeFileSync(PROFILE_PATH, JSON.stringify(merged, null, 2), "utf8");
    // Sincroniza el objeto en memoria
    Object.assign(profile, merged);
    res.json(merged);
  } catch {
    res.status(500).json({ error: "No se pudo guardar el perfil." });
  }
};

// Métodos para agregar elementos a cada array (skills, experience, projects, certifications, academic)
function addItemToArray(arrayName) {
  return (req, res) => {
    const item = req.body;
    if (!item || typeof item !== "object") {
      return res.status(400).json({ error: "Elemento inválido." });
    }
    try {
      const current = JSON.parse(fs.readFileSync(PROFILE_PATH, "utf8"));
      if (!Array.isArray(current[arrayName])) current[arrayName] = [];
      const arr = current[arrayName];
      item.order = typeof item.order === "number" ? item.order : arr.length;
      item.visible = typeof item.visible === "boolean" ? item.visible : true;
      arr.push(item);
      current[arrayName] = arr;
      fs.writeFileSync(PROFILE_PATH, JSON.stringify(current, null, 2), "utf8");
      profile[arrayName] = arr;
      res.json(item);
    } catch {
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
  uploadAvatar,
  updateProfile,
  registerVisit,
  getVisitCount,
  addSkill,
  addExperience,
  addProject,
  addCertification,
  addAcademic,
};
