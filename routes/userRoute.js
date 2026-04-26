import express from "express";
import { registerUser, loginUser, getCurrentUser } from "../controllers/userController.js";
import { validateRegister, validateLogin } from "../validators/userValidate.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";

const router = express.Router();

router.post("/register", validateRegister, registerUser);
router.post("/login", validateLogin, loginUser);
router.get("/me", isAuthenticated, getCurrentUser);

export default router;
