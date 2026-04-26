import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connectDB } from "./database/db.js";
import userRoute from "./routes/userRoute.js";
import githubRoute from "./routes/githubRoute.js";
import repoProcessRoute from "./routes/repoProcessRoute.js";
import chatRoutes from "./routes/chatRoutes.js";

dotenv.config();

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));

app.use(express.json());

app.use("/api/auth", userRoute);
app.use("/api", githubRoute);
app.use("/api", repoProcessRoute);
app.use("/api", chatRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
