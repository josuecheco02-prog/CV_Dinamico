const { validateToken } = require("../controllers/auth.controller");
const { writeAdminAudit } = require("../utils/admin-audit");

const requireAuth = (req, res, next) => {
  const token = req.headers["x-admin-token"];
  if (!token || !validateToken(token)) {
    writeAdminAudit(`${req.method} ${req.originalUrl || req.url}`, "denied", "invalid or expired session");
    return res.status(401).json({ error: "No autorizado." });
  }
  res.once("finish", () => {
    const operation = `${req.method} ${req.originalUrl || req.url}`;
    const success = res.statusCode >= 200 && res.statusCode < 400;
    writeAdminAudit(operation, success ? "success" : "failure", success ? undefined : `http ${res.statusCode}`);
  });
  next();
};

module.exports = requireAuth;
