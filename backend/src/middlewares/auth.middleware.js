const { validateToken } = require("../controllers/auth.controller");

const requireAuth = (req, res, next) => {
  const token = req.headers["x-admin-token"];
  if (!token || !validateToken(token)) {
    return res.status(401).json({ error: "No autorizado." });
  }
  next();
};

module.exports = requireAuth;
