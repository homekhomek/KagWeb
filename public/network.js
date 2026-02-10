// network.js
import { startInputLoop } from "./input.js";

export function connect(state, ip, port, role) {
  state.ws = new WebSocket(`ws://${ip}:${port}`);
  state.ws.binaryType = "arraybuffer";

  state.ws.onopen = () => {
    console.log("Connected");
    state.ws.send(JSON.stringify({ type: "join", role: role }));
    state.ui.joinScreen.classList.add("hidden");
    state.ui.gameUi.classList.remove("hidden");
    startInputLoop(state);
  };

  state.ws.onmessage = (event) => {
    const data = event.data;
    if (typeof data === "string") {
      const msg = JSON.parse(data);
      if (msg.type === "init") {
        state.myId = msg.id;
        state.mapData = msg.map;
        state.tileSize = msg.tileSize;
      }
    } else {
      parseWorldState(state, data);
    }
  };
}

function parseWorldState(state, buffer) {
  const view = new DataView(buffer);
  let offset = 0;
  const type = view.getUint8(offset++);

  if (type === 1) {
    // World Update
    const count = view.getUint8(offset++);
    const receivedIds = new Set();

    for (let i = 0; i < count; i++) {
      const id = view.getUint16(offset, true);
      offset += 2;
      const tX = view.getFloat32(offset, true);
      offset += 4;
      const tY = view.getFloat32(offset, true);
      offset += 4;
      const team = view.getUint8(offset++);
      const roleIdx = view.getUint8(offset++);

      receivedIds.add(id);

      if (state.players[id]) {
        // EXISTING PLAYER:
        // 1. The old target becomes the new start (interpolate from Last Frame -> New Frame)
        state.players[id].startX = state.players[id].targetX;
        state.players[id].startY = state.players[id].targetY;

        // 2. Set new target
        state.players[id].targetX = tX;
        state.players[id].targetY = tY;

        // 3. Reset the interpolation timer
        state.players[id].lerpTimer = 0;
      } else {
        // NEW PLAYER: Snap immediately
        state.players[id] = {
          id,
          x: tX,
          y: tY,
          // Initialize start/target to the same value
          startX: tX,
          startY: tY,
          targetX: tX,
          targetY: tY,
          lerpTimer: 0,
          team,
          role: roleIdx === 0 ? "knight" : "archer",
        };
      }
    }

    for (const id in state.players) {
      if (!receivedIds.has(parseInt(id))) {
        delete state.players[id];
      }
    }
  }
}
