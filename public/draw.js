// draw.js

function lerp(start, end, t) {
  return start + (end - start) * t;
}

export function startRenderLoop(state) {
  let cfg = window.GameConfig;
  let lastTime = performance.now();

  function render(currentTime) {
    const dt = currentTime - lastTime;
    lastTime = currentTime;

    const { ctx, canvas, mapData, players, myId } = state;
    const tileSize = window.GameConfig.map.tileSize;
    const tickRate = window.GameConfig.server.tickRate;
    const tickDuration = 1000 / tickRate;

    // --- 1. UPDATE STATE (First Pass) ---
    // We must update the timers for EVERY player before we calculate the camera
    // or draw anything. This ensures the camera and the player exist in the
    // exact same moment in time.
    for (const id in players) {
      const p = players[id];
      p.lerpTimer += dt;

      // Pre-calculate position for this frame
      let t = p.lerpTimer / tickDuration;
      if (t > 1.0) t = 1.0;

      p.currentX = lerp(p.startX, p.targetX, t);
      p.currentY = lerp(p.startY, p.targetY, t);
    }

    // --- 2. CALCULATE CAMERA ---
    let camX = 0;
    let camY = 0;

    const myPlayer = players[myId];
    if (myPlayer) {
      // Math.round is crucial! It snaps the camera to integer pixels.
      // Without it, lines look blurry and sprites "shimmer".
      camX = Math.round(canvas.width / 2 - myPlayer.currentX);
      camY = Math.round(canvas.height / 2 - myPlayer.currentY);
    }

    // --- 3. RENDER (Second Pass) ---
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(camX, camY);

    // Map Bounds
    const mapWidth = mapData.length > 0 ? mapData[0].length * tileSize : 2000;
    const mapHeight = mapData.length > 0 ? mapData.length * tileSize : 2000;

    // Grid
    ctx.strokeStyle = "rgba(255, 255, 255, .15)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    for (let x = 0; x <= mapWidth; x += tileSize) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, mapHeight);
    }
    for (let y = 0; y <= mapHeight; y += tileSize) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(mapWidth, y + 0.5);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Map Tiles
    ctx.fillStyle = "#666";
    if (mapData.length > 0) {
      for (let y = 0; y < mapData.length; y++) {
        for (let x = 0; x < mapData[y].length; x++) {
          if (mapData[y][x] === 1) {
            ctx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
          }
        }
      }
    }

    // Players
    for (const id in players) {
      const p = players[id];

      ctx.fillStyle = p.team === 1 ? "#ff4444" : "#4444ff";
      if (p.id === myId) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffff00";
      } else {
        ctx.lineWidth = 1;
        ctx.strokeStyle = "#000";
      }

      ctx.beginPath();
      // Use the .currentX/Y we calculated in Step 1
      ctx.arc(
        p.currentX,
        p.currentY,
        cfg.map.physicsScale * cfg.player.radius,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "white";
      ctx.font = "10px Arial";
      ctx.textAlign = "center";
      ctx.fillText(p.role === "knight" ? "K" : "A", p.currentX, p.currentY + 4);
    }

    ctx.restore();
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
}
