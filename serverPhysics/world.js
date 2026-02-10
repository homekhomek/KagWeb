const planck = require("planck-js");

// --- HELPER: Broad Phase -> Narrow Phase ---
function queryPoint(world, point, callback) {
  const epsilon = 0.001;
  const aabb = planck.AABB(
    planck.Vec2(point.x - epsilon, point.y - epsilon),
    planck.Vec2(point.x + epsilon, point.y + epsilon),
  );

  world.queryAABB(aabb, (fixture) => {
    if (fixture.testPoint(point)) {
      const result = callback(fixture);
      if (result === false) return false;
    }
    return true;
  });
}

// --- MAP CREATION ---
function createMapBody(world, x, y) {
  const px = x + 0.5;
  const py = y + 0.5;
  const wall = world.createBody({
    type: "static",
    position: planck.Vec2(px, py),
  });
  wall.createFixture(planck.Box(0.5, 0.5));
}

function initWorld(config) {
  const world = planck.World(planck.Vec2(0, config.physics.gravity));
  const mapData = [];
  const { rows, cols } = config.map;

  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) {
      let tile = 0;
      // Borders and a simple platform
      if (y === 0 || y === rows - 1 || x === 0 || x === cols - 1) tile = 1;
      else if (y > 27 && y < 29 && x > 10 && x < 30) tile = 1;

      row.push(tile);
      if (tile === 1) createMapBody(world, x, y);
    }
    mapData.push(row);
  }

  return { world, mapData };
}

module.exports = { initWorld, queryPoint };
