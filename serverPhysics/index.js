const { initWorld } = require("./world");
const { addPlayer, updateSensors, handleMovement } = require("./player");
const { performAttack } = require("./combat");

// Wrapper for init
function init(config) {
  return initWorld(config);
}

// Wrapper for addPlayer
function createPlayerBody(state, config, id) {
  return addPlayer(state.world, config, id);
}

// Main Physics Loop
function step(state, config) {
  // 1. Process every player
  for (const id in state.players) {
    const p = state.players[id];

    // Update Sensors (Grounded, Walls)
    updateSensors(state.world, config, p);

    // Apply Forces based on Input + Sensors
    handleMovement(p, config);
  }

  // 2. Step the Box2D World
  state.world.step(config.physics.timeStep);
}

module.exports = {
  init,
  addPlayer: createPlayerBody,
  performAttack,
  step,
};
