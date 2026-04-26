import express from "express";
import { processRepository } from "../controllers/repoProcessController.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { getRepoStatus } from "../controllers/repoProcessController.js";
import { getRepoHistory } from "../controllers/repoProcessController.js";
import { queryRepository } from "../controllers/repoProcessController.js";

const router = express.Router();

router.post("/repo/process", isAuthenticated, processRepository);
router.get("/repo/status", isAuthenticated, getRepoStatus);
router.get("/repo/history", isAuthenticated, getRepoHistory);
router.post("/repo/query", isAuthenticated, queryRepository);

export default router;
