const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");
const asyncHandler = require("../middlewares/async-handler");
const { askAI } = require("../controllers/ai.controller");

const router = Router();

// Rate limit para el endpoint de IA: 30 consultas por minuto por IP.
// Previene abuso del endpoint público sin afectar el uso normal.
const aiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas consultas. Intenta de nuevo en un momento." },
});

router.get("/ask", aiRateLimit, asyncHandler(askAI));

module.exports = router;
