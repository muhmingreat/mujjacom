
import { io } from "socket.io-client";

const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV
    ? "http://localhost:5000/api"
    : "https://mujjacom-server.vercel.app/api")
).replace(/\/api\/?$/, "").replace(/\/+$/, "");

let socket = null;
let activeToken = null;

export function connectSocket(token) {
  if (!token) {
    disconnectSocket();
    return null;
  }

  // Reuse an existing connection for the same session.
  if (socket && activeToken === token) {
    if (!socket.connected) {
      socket.connect();
    }

    return socket;
  }

  // Disconnect a previous user's session.
  disconnectSocket();

  activeToken = token;

  socket = io(SOCKET_URL, {
    autoConnect: false,
    auth: {
      token
    },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000
  });

  socket.on("connect", () => {
    console.info("AMANAH chat connected.");
  });

  socket.on("connect_error", (error) => {
    console.error("AMANAH chat connection error:", error.message);
  });

  socket.on("disconnect", (reason) => {
    console.info("AMANAH chat disconnected:", reason);
  });

  socket.connect();

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  activeToken = null;
}

