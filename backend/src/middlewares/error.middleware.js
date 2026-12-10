const errorMiddleware = (err, req, res, next) => {
  console.error(err.message);
  if (res.headersSent) return next(err);
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "JSON inválido." });
  }
  res.status(500).json({ error: "Error interno del servidor" });
};

module.exports = errorMiddleware;
