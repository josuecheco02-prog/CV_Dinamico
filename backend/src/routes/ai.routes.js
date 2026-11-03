const { Router } = require("express");
const asyncHandler = require("../middlewares/async-handler");
const { askAI } = require("../controllers/ai.controller");

const router = Router();

router.get("/ask", asyncHandler(askAI));

module.exports = router;
