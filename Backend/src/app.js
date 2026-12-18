
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { NODE_ENV } from "./config/env.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import { rateLimitMiddleware } from "./middlewares/rateLimit.middleware.js";
import requestLogger from "./middlewares/requestLogger.middleware.js";

import authRoutes from "./modules/auth/auth.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import healthRoutes from "./routes/health.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust proxy
app.set("trust proxy", 1);

// Allowed frontend origins
const allowedOrigins = [
  "https://rts.nagarkaryavalinewuat.com",
  "http://localhost:5173",
];

// Security & parsing
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);
app.use(cookieParser());
app.use(helmet({ contentSecurityPolicy: false }));

// Logging
if (NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Static PDF files
app.use("/pdf", express.static(path.join(__dirname, "../public/pdf")));

// Health routes
app.use("/api", healthRoutes);

// Global rate limiter
app.use(rateLimitMiddleware());

// Root
app.get("/", (req, res) => {
  res.send("API Running ✅");
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

// Error handler (must remain last)
app.use(errorMiddleware);

export default app;
