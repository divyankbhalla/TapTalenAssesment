import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import urlRoutes from "./routes/url.routes";
import { redirect } from "./controllers/url.controller";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "URL Shortener API is running",
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/urls", urlRoutes);
app.get("/:shortCode", redirect);

export default app;