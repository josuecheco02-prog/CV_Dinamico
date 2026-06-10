const { Router } = require("express");
const requireAuth = require("../middlewares/auth.middleware");
const {
  getFullProfile,
  getPersonal,
  getSkills,
  getExperience,
  getProjects,
  getCertifications,
  getAcademic,
  uploadAvatar,
  avatarUpload,
  updateProfile,
  registerVisit,
} = require("../controllers/profile.controller");

const router = Router();

router.get("/", getFullProfile);
router.get("/personal", getPersonal);
router.get("/skills", getSkills);
router.get("/experience", getExperience);
router.get("/projects", getProjects);
router.get("/certifications", getCertifications);
router.get("/academic", getAcademic);
router.post(
  "/avatar",
  requireAuth,
  avatarUpload.single("avatar"),
  uploadAvatar,
);

router.put("/", requireAuth, updateProfile);
// Endpoints para agregar elementos a cada array

// Ruta para registrar visita única
router.post("/visit", registerVisit);

module.exports = router;
