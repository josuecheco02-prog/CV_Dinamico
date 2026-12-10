const { randomUUID, timingSafeEqual } = require("crypto");
const { writeAdminAudit } = require("../utils/admin-audit");

// Comparación en tiempo constante para evitar ataques de timing
// en la verificación de la contraseña de administrador.
const safeCompare = (a, b) => {
  try {
    return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch {
    // timingSafeEqual lanza si los buffers tienen distinto tamaño.
    return false;
  }
};

// Fábrica que encapsula el estado de sesión activa.
// Facilita el aislamiento en tests y deja la puerta abierta a
// implementaciones multi-instancia sin cambiar la API pública.
const createAuthController = () => {
  // Token en memoria — se invalida al reiniciar el servidor o al hacer logout.
  let activeToken = null;
  let activeExpiresAt = 0;
  const sessionTtlMs = Math.max(
    1_000,
    Number.parseInt(process.env.ADMIN_SESSION_TTL_MS || "", 10) || 30 * 60 * 1000,
  );

  const login = (req, res) => {
    const { password } = req.body;

    if (!password || typeof password !== "string") {
      writeAdminAudit("login", "rejected", "missing password");
      return res.status(400).json({ error: "Contraseña requerida." });
    }

    if (!safeCompare(password, process.env.ADMIN_PASSWORD ?? "")) {
      const resetTime = req.rateLimit?.resetTime;
      const resetAt = resetTime instanceof Date ? resetTime.getTime() : Date.now();
      writeAdminAudit("login", "denied", "invalid password");
      return res.status(401).json({
        error: "La contraseña es incorrecta.",
        remainingAttempts: req.rateLimit?.remaining ?? 0,
        retryAfterSeconds: Math.max(0, Math.ceil((resetAt - Date.now()) / 1000)),
      });
    }

    activeToken = randomUUID();
    activeExpiresAt = Date.now() + sessionTtlMs;
    writeAdminAudit("login", "success");
    res.json({ token: activeToken });
  };

  const logout = (req, res) => {
    activeToken = null;
    activeExpiresAt = 0;
    writeAdminAudit("logout", "success");
    res.json({ ok: true });
  };

  const validateToken = (token) => {
    if (!activeToken || token !== activeToken) {
      return false;
    }
    if (Date.now() >= activeExpiresAt) {
      activeToken = null;
      activeExpiresAt = 0;
      writeAdminAudit("session", "expired");
      return false;
    }
    activeExpiresAt = Date.now() + sessionTtlMs;
    return true;
  };

  return { login, logout, validateToken };
};

const authController = createAuthController();
authController.createAuthController = createAuthController;

module.exports = authController;
