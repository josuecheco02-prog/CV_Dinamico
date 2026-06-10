const { Router } = require("express");
const { askAI } = require("../controllers/ai.controller");

const router = Router();

router.get("/ask", askAI);

module.exports = router;
