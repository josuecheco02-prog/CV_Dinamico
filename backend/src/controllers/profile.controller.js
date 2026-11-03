const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const multer = require("multer");
const sharp = require("sharp");
const { profileRepository } = require("../repositories/profile.repository");

const UPLOADS_DIR = path.join(__dirname, "../../public/uploads");

const getExperience = async (req, res) => {
  const { current } = req.query;
  const experiences = (await profileRepository.read()).experience;
  res.json(current === "true" ? experiences.filter((item) => item.current) : experiences);
};

const registerVisit = async (req, res) => {
  const userId = req.body?.userId;
  if (!userId || typeof userId !== "string") {
    return res.status(400).json({ error: "Falta userId" });
  }

  try {
    await profileRepository.update((profile) => {
      if (!Array.isArray(profile.userIds)) profile.userIds = [];
      if (!profile.userIds.includes(userId)) {
        profile.userIds.push(userId);
        profile.visits = (profile.visits || 0) + 1;
      }
      return profile;
    });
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

const getFullProfile = async (req, res) => {
  const profile = await profileRepository.read();
  const publicProfile = { ...profile };
  delete publicProfile.pdfCertifications;
  delete publicProfile.visits;
  delete publicProfile.userIds;
  res.json(publicProfile);
};

const getPersonal = async (req, res) => {
  const profile = await profileRepository.read();
  res.json({ personal: profile.personal, bio: profile.bio });
};

const getSkills = async (req, res) => {
  const profile = await profileRepository.read();
  const { category } = req.query;
  const skills = category
    ? profile.skills.filter((s) => s.category === category)
    : profile.skills;
  res.json(skills);
};

const getProjects = async (req, res) => {
  const profile = await profileRepository.read();
  let projects = profile.projects;
  const { featured, category } = req.query;
  if (featured === "true") projects = projects.filter((p) => p.featured);
  if (category) projects = projects.filter((p) => p.category === category);
  res.json(projects);
};

const getCertifications = async (req, res) => {
  const profile = await profileRepository.read();
  res.json({
    certifications: profile.certifications,
    achievements: profile.achievements,
  });
};

const getAcademic = async (req, res) => {
  const profile = await profileRepository.read();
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
  const avatarPath = `/uploads/avatar.jpg?t=${Date.now()}`;

  try {
    await profileRepository.update((current) => {
      current.personal.avatar = avatarPath;
      return current;
    });
  } catch (error) {
    console.error("No se pudo actualizar el perfil:", error);
    return res.status(500).json({ error: "No se pudo actualizar el perfil." });
  }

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

  try {
    const merged = await profileRepository.update((current) => {
      const updatedProfile = { ...current, ...body };
      if (body.personal) {
        updatedProfile.personal = { ...current.personal, ...body.personal };
      }
      if (body.skills) updatedProfile.skills = normalizeArray(body.skills);
      if (body.experience) updatedProfile.experience = normalizeArray(body.experience);
      if (body.projects) updatedProfile.projects = normalizeArray(body.projects);
      if (body.certifications) {
        updatedProfile.certifications = normalizeArray(body.certifications);
      }
      if (body.academic) updatedProfile.academic = normalizeArray(body.academic);
      return updatedProfile;
    });
    res.json(merged);
  } catch (error) {
    console.error("No se pudo guardar el perfil:", error);
    res.status(500).json({ error: "No se pudo guardar el perfil." });
  }
};

// Métodos para agregar elementos a cada array (skills, experience, projects, certifications, academic)
function addItemToArray(arrayName) {
  return async (req, res) => {
    const item = req.body;
    if (!item || typeof item !== "object") {
      return res.status(400).json({ error: "Elemento inválido." });
    }
    try {
      await profileRepository.update((current) => {
        if (!Array.isArray(current[arrayName])) current[arrayName] = [];
        const arr = current[arrayName];
        item.order = typeof item.order === "number" ? item.order : arr.length;
        item.visible = typeof item.visible === "boolean" ? item.visible : true;
        arr.push(item);
        return current;
      });
      res.json(item);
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
