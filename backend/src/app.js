require("dotenv").config();
const path = require("path");
const express = require("express");
const corsMiddleware = require("./middlewares/cors.middleware");
const profileRoutes = require("./routes/profile.routes");
const aiRoutes = require("./routes/ai.routes");
const authRoutes = require("./routes/auth.routes");
const {
  closeProfileRepository,
  initializeProfileRepository,
  PROFILE_STORAGE,
} = require("./repositories/profile.repository");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares ─────────────────────────────────────────────────────
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(corsMiddleware);
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

// ── Rutas ─────────────────────────────────────────────────────────────────────
app.use("/api/profile", profileRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/auth", authRoutes);

// Health check
app.get("/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() }),
);

// 404
app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada" }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "Error interno del servidor" });
});

const startServer = async () => {
  try {
    await initializeProfileRepository();
  } catch (error) {
    console.error(`No se pudo inicializar el repositorio ${PROFILE_STORAGE}:`, error);
    try {
      await closeProfileRepository();
    } catch (closeError) {
      console.error("No se pudo cerrar el repositorio después del error de inicio:", closeError);
    }
    process.exitCode = 1;
    return;
  }

  const server = app.listen(PORT, () => {
    console.log(`API corriendo en http://localhost:${PORT}`);
    console.log(`   → Perfil:    http://localhost:${PORT}/api/profile`);
    console.log(`   → IA:        http://localhost:${PORT}/api/ai/ask?query=hola`);
    console.log(`   → Health:    http://localhost:${PORT}/health`);
  });

  const shutdown = () => {
    server.close(async (error) => {
      if (error) console.error("No se pudo cerrar el servidor HTTP:", error);
      try {
        await closeProfileRepository();
      } catch (closeError) {
        console.error("No se pudo cerrar el repositorio:", closeError);
        process.exitCode = 1;
      }
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
};

startServer();
