const { Router } = require("express");
const requireAuth = require("../middlewares/auth.middleware");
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
} = require("../controllers/profile.controller");

const router = Router();

router.get("/", getFullProfile);
router.get("/personal", getPersonal);
router.get("/skills", getSkills);
router.get("/experience", getExperience);
router.get("/projects", getProjects);
router.get("/certifications", getCertifications);
router.get("/academic", getAcademic);
router.get("/pdf-certifications", getPdfCertifications);
router.post(
  "/pdf-certifications",
  requireAuth,
  parsePdfUpload,
  uploadPdfCertification,
);
router.delete("/pdf-certifications/:id", requireAuth, deletePdfCertification);
router.post(
  "/avatar",
  requireAuth,
  avatarUpload.single("avatar"),
  uploadAvatar,
);

router.put("/", requireAuth, updateProfile);
// Endpoints para agregar elementos a cada array

router.get("/visits", requireAuth, getVisitCount);
router.post("/visit", registerVisit);

module.exports = router;
