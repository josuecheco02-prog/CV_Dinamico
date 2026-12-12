const cors = require("cors");

const configuredOrigins = process.env.FRONTEND_URL || "http://localhost:4200";
const allowedOrigins = [
  ...configuredOrigins.split(",").map((origin) => origin.trim()).filter(Boolean),
  "http://localhost:4200",
];

const corsOptions = {
  origin: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-admin-token", "x-profile-version"],
};

const corsMiddleware = cors(corsOptions);

module.exports = (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: "Origen no permitido." });
  }
  return corsMiddleware(req, res, next);
};
