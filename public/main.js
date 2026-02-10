import { initInput } from "./input.js";
import { connect } from "./network.js";
import { startRenderLoop } from "./draw.js";

// 1. Initialize Global Client State
const clientState = {
  // DOM Elements
  canvas: document.getElementById("gameCanvas"),
  ctx: document.getElementById("gameCanvas").getContext("2d"),
  ui: {
    joinScreen: document.getElementById("join-screen"),
    gameUi: document.getElementById("game-ui"),
  },

  // Network Data
  ws: null,
  myId: null,

  // Game Data
  players: {}, // Map { [id]: { x, y, targetX, targetY, team, role } }
  mapData: [],
  tileSize: 40, // Will be updated by server init

  // Input State
  inputs: { left: false, right: false, up: false },
};

// 2. Setup Input Listeners
initInput(clientState);

// 3. UI Interactions
document.getElementById("join-btn").addEventListener("click", () => {
  const ip = document.getElementById("ip-input").value;
  const role = document.getElementById("role-select").value;
  const port = window.GameConfig.server.port;

  connect(clientState, ip, port, role);
});

// 4. Debug / Auto-Connect
if (window.GameConfig.client.debug.active) {
  console.log("Debug mode: Auto-connecting...");
  const { ip, role } = window.GameConfig.client.debug;
  const port = window.GameConfig.server.port;

  connect(clientState, ip, port, role);
}

// 5. Start Rendering
startRenderLoop(clientState);
