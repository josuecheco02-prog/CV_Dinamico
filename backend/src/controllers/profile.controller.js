const path = require("path");
const fs = require("fs");
const multer = require("multer");
const profile = require("../data/profile.json");

const PROFILE_PATH = path.join(__dirname, "../data/profile.json");
const UPLOADS_DIR = path.join(__dirname, "../../public/uploads");

// ── Multer: almacenamiento en disco ──────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, _file, cb) => cb(null, "avatar.jpg"),
});

const fileFilter = (_req, file, cb) => {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Solo se permiten imágenes"), false);
};

const avatarUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
});

const getFullProfile = (req, res) => {
  res.json(profile);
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

const getExperience = (req, res) => {
  const { current } = req.query;
  const experience =
    current === "true"
      ? profile.experience.filter((e) => e.current)
      : profile.experience;
  res.json(experience);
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
const uploadAvatar = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No se recibió ningún archivo." });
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
    fs.writeFileSync(PROFILE_PATH, JSON.stringify(merged, null, 2), "utf8");
    // Sincroniza el objeto en memoria
    Object.assign(profile, merged);
    res.json(merged);
  } catch {
    res.status(500).json({ error: "No se pudo guardar el perfil." });
  }
};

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
};
