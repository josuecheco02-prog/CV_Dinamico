const configuredOrigins =
  process.env.ADMIN_FRONTEND_URL ||
  "http://localhost:8081,http://localhost:4200,https://rjpacheco.tail972651.ts.net:8443";

const allowedAdminOrigins = configuredOrigins
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const requireAdminOrigin = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !allowedAdminOrigins.includes(origin)) {
    return res.status(403).json({ error: "Origen administrativo no permitido." });
  }
  next();
};

module.exports = requireAdminOrigin;
