const config = {
  server: {
    port: 3000,
    tickRate: 30,
  },
  map: {
    rows: 30,
    cols: 40,
    // Visual size in pixels.
    // You had two definitions; I kept the one matching physicsScale as requested.
    tileSize: 20,
    physicsScale: 20.0, // 1 Box2D Meter = 20 Pixels
  },
  physics: {
    gravity: 260.0,
    timeStep: 1 / 60,
    linearDamping: 3.0,
  },
  player: {
    radius: 0.9, // in meters
    groundMoveForce: 1000.0,
    airMoveForce: 650.0,
    jumpImpulse: -120.0,
    maxVelocity: 25.0,
    jumpCooldownMs: 250,
    handFootMargin: 0.05,
    maxWallJump: 3,
    groundFriction: 0.85, // <--- Add this (0.0 = sticky, 1.0 = slippery)
    startPos: { x: 15, y: 10 },
    wallJumpImpulse: { x: 0.0, y: -80.0 },
    wallReleaseImpulse: { x: 90.0, y: -30.0 },
  },
  combat: {
    attackRange: 2.0,
    attackHeight: 1.5,
    knockbackForce: { x: 10, y: -5 },
  },
  // Client-side specific constants
  client: {
    lerpFactor: 0.2,
    teleportThreshold: 100,
    debug: {
      active: true,
      ip: "localhost",
      role: "knight",
    },
  },
};

// Export for Node.js
if (typeof module !== "undefined" && typeof module.exports !== "undefined") {
  module.exports = config;
}
// Export for Browser
else {
  window.GameConfig = config;
}
