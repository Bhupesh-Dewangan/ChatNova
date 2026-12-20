import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import mongoose from "mongoose";

import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import { connectDB } from "./lib/db.js";
import { ENV } from "./lib/env.js";
import { app, server } from "./lib/socket.js";

const PORT = ENV.PORT || 3000;

app.use(express.json({ limit: "5mb" }));
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

//  health check only (mounted outside Arcjet protection)
app.get("/", (req, res) => {
  res.send("ChatNova backend running 🚀");
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "chatnova-backend",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health/db", async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      res.status(503).json({
        status: "error",
        db: "disconnected",
        timestamp: new Date().toISOString(),
      });
      return;
    }
    await mongoose.connection.db.admin().ping();
    res.status(200).json({
      status: "ok",
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[DB Health Check Failed]", err.message);
    res.status(503).json({
      status: "error",
      db: "error",
      timestamp: new Date().toISOString(),
    });
  }
});

server.listen(PORT, async () => {
  console.log("Server running on port:", PORT);
  await connectDB();
});
