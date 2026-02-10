const WebSocket = require("ws");
const physics = require("./serverPhysics");

function init(server, state, config) {
  const wss = new WebSocket.Server({ server });
  state.wss = wss;

  wss.on("connection", (ws) => {
    const tempId = state.nextId++;

    // Create Physics Body
    const body = physics.addPlayer(state, config, tempId);

    // Auto-balance Teams
    const all = Object.values(state.players);
    const red = all.filter((p) => p.team === 1).length;
    const blue = all.filter((p) => p.team === 2).length;
    const team = red <= blue ? 1 : 2;

    // Create Player Object in State
    const player = {
      id: tempId,
      ws: ws,
      body: body,
      team: team,
      role: "knight",
      inputs: { left: false, right: false, up: false },
      grounded: false,
      jumpCooldown: 0,
    };

    // Link Body <-> Player
    body.setUserData(player);
    state.players[tempId] = player;

    ws.on("message", (msg, isBinary) => {
      if (!isBinary) {
        try {
          const data = JSON.parse(msg.toString());
          if (data.type === "join") {
            player.role = data.role || "knight";
            ws.send(
              JSON.stringify({
                type: "init",
                id: tempId,
                map: state.mapData,
                tileSize: config.map.tileSize,
              }),
            );
          }
          if (data.type === "attack") {
            physics.performAttack(state, config, tempId);
          }
        } catch (e) {
          console.error(e);
        }
      } else {
        // Binary Inputs
        const inputs = new Uint8Array(msg)[0];
        player.inputs.left = !!(inputs & 1);
        player.inputs.right = !!(inputs & 2);
        player.inputs.up = !!(inputs & 4);
      }
    });

    ws.on("close", () => {
      state.world.destroyBody(body);
      delete state.players[tempId];
    });
  });
}

function broadcast(state, config) {
  const ids = Object.keys(state.players);
  const count = ids.length;
  if (count === 0) return;

  // Buffer: Header(2) + Players(count * 12)
  const size = 2 + count * 12;
  const buffer = Buffer.allocUnsafe(size);
  let offset = 0;

  buffer.writeUInt8(1, offset++);
  buffer.writeUInt8(count, offset++);

  const scale = config.map.physicsScale;

  for (const id of ids) {
    const p = state.players[id];
    const pos = p.body.getPosition();

    buffer.writeUInt16LE(p.id, offset);
    offset += 2;
    buffer.writeFloatLE(pos.x * scale, offset);
    offset += 4;
    buffer.writeFloatLE(pos.y * scale, offset);
    offset += 4;
    buffer.writeUInt8(p.team, offset++);
    buffer.writeUInt8(p.role === "knight" ? 0 : 1, offset++);
  }

  state.wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(buffer);
    }
  });
}

module.exports = { init, broadcast };
