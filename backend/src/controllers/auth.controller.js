const { randomUUID } = require("crypto");

// Token en memoria — se invalida al reiniciar el servidor
let activeToken = null;

const login = (req, res) => {
  const { password } = req.body;

  if (!password || typeof password !== "string") {
    return res.status(400).json({ error: "Contraseña requerida." });
  }

  if (password.trim() !== process.env.ADMIN_PASSWORD) {
    const resetTime = req.rateLimit?.resetTime;
    const resetAt = resetTime instanceof Date ? resetTime.getTime() : Date.now();
    return res.status(401).json({
      error: "La contraseña es incorrecta.",
      remainingAttempts: req.rateLimit?.remaining ?? 0,
      retryAfterSeconds: Math.max(0, Math.ceil((resetAt - Date.now()) / 1000)),
    });
  }

  activeToken = randomUUID();
  res.json({ token: activeToken });
};

const logout = (req, res) => {
  activeToken = null;
  res.json({ ok: true });
};

const validateToken = (token) => activeToken !== null && token === activeToken;

module.exports = { login, logout, validateToken };
