import express from "express";
import { getRepoDetails } from "../controllers/githubController.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { validateGithubParams } from "../validators/githubValidate.js";

const router = express.Router();

router.get("/repo", isAuthenticated, validateGithubParams, getRepoDetails);

export default router;
