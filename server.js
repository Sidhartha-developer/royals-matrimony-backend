// ─────────────────────────────────────────────────────────────────────────────
//  Matrimony Backend — server.js (FINAL FIXED)
// ─────────────────────────────────────────────────────────────────────────────
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");
const { notFound, globalErrorHandler } = require("./middleware/errorHandler");

// ── Route imports ─────────────────────────────────────────────────────────────
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const packageRoutes = require("./routes/packageRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const storyRoutes = require("./routes/storyRoutes");
const blogRoutes = require("./routes/blogRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const searchRoutes = require("./routes/searchRoutes");
const otpRoutes = require("./routes/otpRoutes");
const interestRoutes = require("./routes/interestRoutes");
const happyStoryRoutes = require("./routes/happyStoryRoutes");
const shortlistRoutes = require("./routes/shortlistRoutes");

const app = express();

// ─────────────────────────────────────────────────────────────────────────────
//  Security Middleware
// ─────────────────────────────────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
  : ["http://localhost:3000", "http://localhost:5173"];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      callback(new Error(`CORS: Origin '${origin}' not allowed`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─────────────────────────────────────────────────────────────────────────────
//  Rate Limiting
// ─────────────────────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: "Too many auth attempts. Try again in 15 minutes.",
  },
});

app.use(globalLimiter);

// ─────────────────────────────────────────────────────────────────────────────
//  Body Parsing & Logging
// ─────────────────────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// ─────────────────────────────────────────────────────────────────────────────
//  Health Check
// ─────────────────────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "OK",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  API Routes
// ─────────────────────────────────────────────────────────────────────────────
const API = "/api";

app.use(`${API}/auth`, authLimiter, authRoutes);
app.use(`${API}/users`, userRoutes);
app.use(`${API}/admin`, adminRoutes);
app.use(`${API}/packages`, packageRoutes);
app.use(`${API}/payments`, paymentRoutes);
app.use(`${API}/stories`, storyRoutes);
app.use(`${API}/blogs`, blogRoutes);
app.use(`${API}/reviews`, reviewRoutes);
app.use(`${API}/search`, searchRoutes);
app.use(`${API}/otp`, otpRoutes);
app.use(`${API}/interests`, interestRoutes);
app.use(`${API}/happy-stories`, happyStoryRoutes);
app.use(`${API}/shortlist`, shortlistRoutes);

// ─────────────────────────────────────────────────────────────────────────────
//  Root
// ─────────────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    message: "💍 Matrimony API is running",
    version: "1.0.0",
    docs: `${req.protocol}://${req.get("host")}/health`,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
//  Error Handling
// ─────────────────────────────────────────────────────────────────────────────
app.use(notFound);
app.use(globalErrorHandler);

// ─────────────────────────────────────────────────────────────────────────────
//  START SERVER ONLY AFTER DB CONNECTS
// ─────────────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // ✅ WAIT for MongoDB connection
    await connectDB();

    // ✅ Start cron AFTER DB is ready
    require("./utils/cron");

    const server = app.listen(PORT, () => {
      console.log("─────────────────────────────────────────────");
      console.log(`💍  Matrimony API`);
      console.log(`🚀  Server running on port ${PORT}`);
      console.log(`🌍  Environment: ${process.env.NODE_ENV || "development"}`);
      console.log("─────────────────────────────────────────────");
    });

    // ── Graceful shutdown
    const shutdown = (signal) => {
      console.log(`\n⚠️  ${signal} received. Shutting down gracefully...`);
      server.close(() => {
        console.log("✅  HTTP server closed.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    process.on("unhandledRejection", (err) => {
      console.error("❌ UNHANDLED REJECTION:", err.message);
      server.close(() => process.exit(1));
    });

    process.on("uncaughtException", (err) => {
      console.error("❌ UNCAUGHT EXCEPTION:", err.message);
      process.exit(1);
    });

  } catch (error) {
    console.error("❌ DB Connection Failed:", error);
    process.exit(1);
  }
};

startServer();

// For testing
module.exports = app;