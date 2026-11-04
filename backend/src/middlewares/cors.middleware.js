const cors = require("cors");

const configuredOrigins = process.env.FRONTEND_URL || "http://localhost:4200";
const allowedOrigins = [
  ...configuredOrigins.split(",").map((origin) => origin.trim()).filter(Boolean),
  "http://localhost:4200",
];

const corsOptions = {
  origin: (origin, callback) => {
    // Permite requests sin origin (e.g. Postman, curl) solo en development
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS bloqueado para el origen: ${origin}`));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-admin-token"],
};

module.exports = cors(corsOptions);
