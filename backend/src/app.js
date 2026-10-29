require("dotenv").config();
const path = require("path");
const express = require("express");
const corsMiddleware = require("./middlewares/cors.middleware");
const profileRoutes = require("./routes/profile.routes");
const aiRoutes = require("./routes/ai.routes");
const authRoutes = require("./routes/auth.routes");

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

app.listen(PORT, () => {
  console.log(`🚀 API corriendo en http://localhost:${PORT}`);
  console.log(`   → Perfil:    http://localhost:${PORT}/api/profile`);
  console.log(`   → IA:        http://localhost:${PORT}/api/ai/ask?query=hola`);
  console.log(`   → Health:    http://localhost:${PORT}/health`);
});
