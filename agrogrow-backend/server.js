require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./src/routes/authRoutes");
const farmRoutes = require("./src/routes/farmRoutes");
const expenseRoutes = require("./src/routes/expenseRoutes");
const marketRoutes = require("./src/routes/marketRoutes");
const tipRoutes = require("./src/routes/tipRoutes");
const weatherRoutes = require("./src/routes/weatherRoutes");

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://127.0.0.1:5500,http://localhost:5500")
  .split(",").map((origin) => origin.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Permit server-to-server requests and configured browser origins.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("This website origin is not allowed by AgroGrow API CORS settings."));
  }
}));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: true, legacyHeaders: false }));

app.get("/", (req, res) => res.json({ name: "AgroGrow API", status: "running" }));
app.get("/api/health", (req, res) => res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));

app.use("/api/auth", authRoutes);
app.use("/api/farm", farmRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/market", marketRoutes);
app.use("/api/tips", tipRoutes);
app.use("/api/weather", weatherRoutes);

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err);
  if (err.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.message && err.message.includes("CORS")) return res.status(403).json({ message: err.message });
  return res.status(err.status || 500).json({ message: err.status ? err.message : "Internal server error" });
});

const PORT = Number(process.env.PORT) || 5000;
async function start() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing. Create a .env file first.");
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set and contain at least 32 characters.");
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");
  app.listen(PORT, "0.0.0.0", () => console.log(`AgroGrow API listening on port ${PORT}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Unable to start AgroGrow API:", error.message);
    process.exit(1);
  });
}

module.exports = { app, start };
