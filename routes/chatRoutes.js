import express from "express";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { validateGithubParams } from "../validators/githubValidate.js";
import { getChat } from "../controllers/chatController.js";

const router = express.Router();

router.get("/chat", isAuthenticated, validateGithubParams, getChat);

export default router;
