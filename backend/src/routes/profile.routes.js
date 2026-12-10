const { Router } = require("express");
const requireAuth = require("../middlewares/auth.middleware");
const requireAdminOrigin = require("../middlewares/admin-origin.middleware");
const asyncHandler = require("../middlewares/async-handler");
const {
  getPdfCertifications,
  parsePdfUpload,
  uploadPdfCertification,
  deletePdfCertification,
} = require("../controllers/pdf-certification.controller");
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
  getVisitCount,
  addSkill,
  addExperience,
  addProject,
  addCertification,
  addAcademic,
} = require("../controllers/profile.controller");

const router = Router();

// ── Lectura pública ───────────────────────────────────────────────────────────
router.get("/", asyncHandler(getFullProfile));
router.get("/personal", asyncHandler(getPersonal));
router.get("/skills", asyncHandler(getSkills));
router.get("/experience", asyncHandler(getExperience));
router.get("/projects", asyncHandler(getProjects));
router.get("/certifications", asyncHandler(getCertifications));
router.get("/academic", asyncHandler(getAcademic));
router.get("/pdf-certifications", asyncHandler(getPdfCertifications));

// ── Escritura protegida — perfil completo ─────────────────────────────────────
router.put("/", requireAdminOrigin, requireAuth, asyncHandler(updateProfile));

// ── Escritura protegida — agregar elementos individuales ──────────────────────
router.post("/skills", requireAdminOrigin, requireAuth, asyncHandler(addSkill));
router.post("/experience", requireAdminOrigin, requireAuth, asyncHandler(addExperience));
router.post("/projects", requireAdminOrigin, requireAuth, asyncHandler(addProject));
router.post("/certifications", requireAdminOrigin, requireAuth, asyncHandler(addCertification));
router.post("/academic", requireAdminOrigin, requireAuth, asyncHandler(addAcademic));

// ── Escritura protegida — avatar ──────────────────────────────────────────────
router.post("/avatar", requireAdminOrigin, requireAuth, avatarUpload.single("avatar"), asyncHandler(uploadAvatar));

// ── Escritura protegida — PDF certifications ──────────────────────────────────
router.post("/pdf-certifications", requireAdminOrigin, requireAuth, parsePdfUpload, asyncHandler(uploadPdfCertification));
router.delete("/pdf-certifications/:id", requireAdminOrigin, requireAuth, asyncHandler(deletePdfCertification));

// ── Visitas ───────────────────────────────────────────────────────────────────
router.get("/visits", requireAdminOrigin, requireAuth, asyncHandler(getVisitCount));
router.post("/visit", asyncHandler(registerVisit));

module.exports = router;
