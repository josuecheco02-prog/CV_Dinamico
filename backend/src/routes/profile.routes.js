const { Router } = require("express");
const requireAuth = require("../middlewares/auth.middleware");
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
} = require("../controllers/profile.controller");

const router = Router();

router.get("/", asyncHandler(getFullProfile));
router.get("/personal", asyncHandler(getPersonal));
router.get("/skills", asyncHandler(getSkills));
router.get("/experience", asyncHandler(getExperience));
router.get("/projects", asyncHandler(getProjects));
router.get("/certifications", asyncHandler(getCertifications));
router.get("/academic", asyncHandler(getAcademic));
router.get("/pdf-certifications", asyncHandler(getPdfCertifications));
router.post(
  "/pdf-certifications",
  requireAuth,
  parsePdfUpload,
  asyncHandler(uploadPdfCertification),
);
router.delete("/pdf-certifications/:id", requireAuth, asyncHandler(deletePdfCertification));
router.post(
  "/avatar",
  requireAuth,
  avatarUpload.single("avatar"),
  asyncHandler(uploadAvatar),
);

router.put("/", requireAuth, asyncHandler(updateProfile));
// Endpoints para agregar elementos a cada array

router.get("/visits", requireAuth, asyncHandler(getVisitCount));
router.post("/visit", asyncHandler(registerVisit));

module.exports = router;
