const express = require("express");
const http = require("http");
const path = require("path");

// Shared Configuration
const config = require("./shared/config");

// Modules
// Node automatically looks for "./physics/index.js" if "./physics" is a folder
const physics = require("./serverPhysics");
const network = require("./network");

// --- SETUP EXPRESS ---
const app = express();
const server = http.createServer(app);

// 1. Serve Public folder (index.html, client.js, assets)
app.use(express.static(path.join(__dirname, "public")));

// 2. Serve Shared folder so the browser can access config.js
app.use("/shared", express.static(path.join(__dirname, "shared")));

// --- SERVER STATE ---
// This is the "Single Source of Truth" passed to functions
const serverState = {
  players: {}, // Map of active players
  mapData: [], // Map layout (0s and 1s)
  world: null, // Box2D World Instance
  wss: null, // WebSocket Server instance (set by network.init)
  nextId: 1, // ID Counter
};

// --- INITIALIZATION ---

// 1. Init Physics
// This now calls the 'init' function exported from server/physics/index.js
const physicsData = physics.init(config);
serverState.world = physicsData.world;
serverState.mapData = physicsData.mapData;

// 2. Init Networking
// (Passes serverState so network.js can add players to it)
network.init(server, serverState, config);

// --- GAME LOOP ---
setInterval(() => {
  // 1. Update Physics
  // CHANGED: We now call 'step' instead of 'update' to match the new module structure
  physics.step(serverState, config);

  // 2. Broadcast State
  // (Packs binary data and sends to all clients)
  network.broadcast(serverState, config);
}, 1000 / config.server.tickRate);

// --- START SERVER ---
server.listen(config.server.port, () => {
  console.log(`Server running on http://localhost:${config.server.port}`);
});
