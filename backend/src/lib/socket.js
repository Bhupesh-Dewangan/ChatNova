import { Server } from "socket.io";
import http from "http";
import express from "express";
import { ENV } from "./env.js";
import { socketAuthMiddleware } from "../middleware/socket.auth.middleware.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  path: "/socket.io", // 👈 EXPLICIT
  cors: {
    origin: ENV.CLIENT_URL,
    credentials: true,
  },
});

// apply authentication middleware to all socket connections
io.use(socketAuthMiddleware);

// this is for storing online users
const userSocketMap = {}; // { userId: socketId }

export function getReceiverSocketId(userId) {
  return userSocketMap[String(userId)];
}

function getOnlineUserIds() {
  return Object.keys(userSocketMap);
}

function broadcastOnlineUsers() {
  const onlineUserIds = getOnlineUserIds();
  io.emit("getOnlineUsers", onlineUserIds);
}

io.on("connection", (socket) => {
  console.log("A user connected", socket.user.fullName);

  const userId = socket.userId;
  userSocketMap[userId] = socket.id;

  // Send current online list to the connecting client immediately
  socket.emit("getOnlineUsers", getOnlineUserIds());
  broadcastOnlineUsers();

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.user.fullName);
    delete userSocketMap[userId];
    broadcastOnlineUsers();
  });
});

export { io, app, server };
