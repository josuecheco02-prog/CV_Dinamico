const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const multer = require("multer");
const { profileRepository } = require("../repositories/profile.repository");
const {
  removeFileAndPersist,
  replaceFileAndPersist,
} = require("../services/transactional-file.service");

const PDF_DIRECTORY = path.join(__dirname, "../../public/uploads/certifications");
const MAX_PDF_SIZE = 7_500_000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (
      !["application/pdf", "application/octet-stream"].includes(file.mimetype) ||
      path.extname(file.originalname).toLowerCase() !== ".pdf"
    ) {
      return callback(new Error("Solo se permiten archivos PDF."));
    }
    callback(null, true);
  },
});

const parsePdfUpload = (req, res, next) => {
  pdfUpload.single("pdf")(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "El PDF no puede superar los 7.5 MB." });
    }
    return res.status(400).json({ error: error.message });
  });
};

const getPdfCertifications = async (_req, res) => {
  const profile = await profileRepository.read();
  const certificates = Array.isArray(profile.pdfCertifications) ? profile.pdfCertifications : [];
  res.json(
    certificates
      .filter((certificate) => certificate.visible !== false)
      .sort((a, b) => a.order - b.order)
      .map(({ id, name, issuer, date }) => ({
        id,
        name,
        issuer,
        date,
      })),
  );
};

const uploadPdfCertification = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Selecciona un archivo PDF." });
  }
  if (!req.file.buffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
    return res.status(400).json({ error: "El archivo no contiene un PDF válido." });
  }

  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const issuer = typeof req.body.issuer === "string" ? req.body.issuer.trim() : "";
  const date = typeof req.body.date === "string" ? req.body.date.trim() : "";
  if (!name || name.length > 120 || issuer.length > 120 || date.length > 40) {
    return res.status(400).json({
      error: "Revisa los datos: el nombre es obligatorio y los campos exceden el límite permitido.",
    });
  }

  const id = randomUUID();
  const filePath = path.join(PDF_DIRECTORY, `${id}.pdf`);
  const temporaryPath = path.join(PDF_DIRECTORY, `.${id}.tmp`);
  let certificate;

  try {
    await fs.promises.mkdir(PDF_DIRECTORY, { recursive: true });
    await fs.promises.writeFile(temporaryPath, req.file.buffer, { flag: "wx" });
    await replaceFileAndPersist({
      temporaryPath,
      targetPath: filePath,
      fileSystem: fs.promises,
      persist: () =>
        profileRepository.update((profile) => {
          const certificates = Array.isArray(profile.pdfCertifications)
            ? profile.pdfCertifications
            : [];
          certificate = {
            id,
            name,
            issuer,
            date,
            order: certificates.length,
            visible: true,
          };
          profile.pdfCertifications = [...certificates, certificate];
          return profile;
        }),
    });
  } catch (error) {
    try {
      await fs.promises.rm(temporaryPath, { force: true });
    } catch (cleanupError) {
      console.error("No se pudo limpiar el PDF temporal:", cleanupError);
    }
    console.error("No se pudo guardar la certificación PDF:", error);
    return res.status(500).json({ error: "No se pudo guardar la certificación PDF." });
  }

  res.status(201).json(certificate);
};

const deletePdfCertification = async (req, res) => {
  const { id } = req.params;
  if (!UUID_PATTERN.test(id)) {
    return res.status(400).json({ error: "Identificador de certificado inválido." });
  }

  let profile;
  try {
    profile = await profileRepository.read();
  } catch (error) {
    console.error("No se pudo leer el perfil para eliminar la certificación PDF:", error);
    return res.status(500).json({ error: "No se pudo eliminar la certificación PDF." });
  }
  const certificates = Array.isArray(profile.pdfCertifications) ? profile.pdfCertifications : [];
  if (!certificates.some((certificate) => certificate.id === id)) {
    return res.status(404).json({ error: "No se encontró la certificación PDF." });
  }

  try {
    await removeFileAndPersist({
      targetPath: path.join(PDF_DIRECTORY, `${id}.pdf`),
      fileSystem: fs.promises,
      persist: () =>
        profileRepository.update((current) => {
          current.pdfCertifications = (current.pdfCertifications ?? [])
            .filter((certificate) => certificate.id !== id)
            .map((certificate, order) => ({ ...certificate, order }));
          return current;
        }),
    });
  } catch (error) {
    console.error("No se pudo sincronizar la eliminación del certificado PDF:", error);
    return res.status(500).json({ error: "No se pudo eliminar la certificación PDF." });
  }

  res.json({ ok: true });
};

module.exports = {
  getPdfCertifications,
  parsePdfUpload,
  uploadPdfCertification,
  deletePdfCertification,
};
