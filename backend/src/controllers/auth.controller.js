const { randomUUID } = require("crypto");

// Token en memoria — se invalida al reiniciar el servidor
let activeToken = null;

const login = (req, res) => {
  const { password } = req.body;

  if (!password || typeof password !== "string") {
    return res.status(400).json({ error: "Contraseña requerida." });
  }

  if (password.trim() !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Credenciales incorrectas." });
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
