const planck = require("planck-js");
const { queryPoint } = require("./world");

function addPlayer(world, config, id) {
  const pConf = config.player;
  const body = world.createBody({
    type: "dynamic",
    position: planck.Vec2(pConf.startPos.x, pConf.startPos.y),
    fixedRotation: true,
    linearDamping: config.physics.linearDamping,
  });

  body.createFixture({
    shape: planck.Circle(pConf.radius),
    density: 1.0,
    friction: 0.0,
    restitution: 0.0,
  });

  // Return the body
  return body;
}

// Previously "updatePhysicsState"
function updateSensors(world, config, p) {
  p.grounded = false;
  p.leftHandOnWall = false;
  p.rightHandOnWall = false;

  if (!p.body) return;

  const center = p.body.getPosition();
  const radius = config.player.radius;
  const margin = config.player.handFootMargin || 0.1;

  // 1. Ground Check
  const footPoint = planck.Vec2(center.x, center.y + radius + margin);
  queryPoint(world, footPoint, (fixture) => {
    if (fixture.getBody() === p.body || fixture.isSensor()) return true;
    p.wallJumps = config.player.maxWallJump || 1; // Reset jumps
    p.grounded = true;
    return false;
  });

  // 2. Wall Checks (Only if airborne)
  if (!p.grounded) {
    const leftPoint = planck.Vec2(center.x - radius - margin, center.y);
    queryPoint(world, leftPoint, (fixture) => {
      if (fixture.getBody() === p.body || fixture.isSensor()) return true;
      p.leftHandOnWall = true;
      return false;
    });

    const rightPoint = planck.Vec2(center.x + radius + margin, center.y);
    queryPoint(world, rightPoint, (fixture) => {
      if (fixture.getBody() === p.body || fixture.isSensor()) return true;
      p.rightHandOnWall = true;
      return false;
    });
  }
}

function handleMovement(p, config) {
  const b = p.body;
  const vel = b.getLinearVelocity();
  const pConf = config.player;

  if (p.grounded) {
    // --- GROUND LOGIC ---
    if (p.inputs.up && Date.now() > p.jumpCooldown) {
      b.applyLinearImpulse(
        planck.Vec2(0, pConf.jumpImpulse),
        b.getWorldCenter(),
      );
      p.jumpCooldown = Date.now() + pConf.jumpCooldownMs;
    } else {
      // Horizontal Move
      if (p.inputs.left && vel.x > -pConf.maxVelocity) {
        b.applyForceToCenter(planck.Vec2(-pConf.groundMoveForce, 0));
      }
      if (p.inputs.right && vel.x < pConf.maxVelocity) {
        b.applyForceToCenter(planck.Vec2(pConf.groundMoveForce, 0));
      }
      // Friction
      vel.x *= pConf.groundFriction;
      b.setLinearVelocity(vel);
    }
  } else {
    // --- AIR LOGIC ---
    let actionTaken = false;

    // 1. Wall Jumps (Vertical)
    if (p.wallJumps > 0 && p.inputs.up && Date.now() > p.jumpCooldown) {
      if (p.leftHandOnWall && p.inputs.left) {
        b.setLinearVelocity(planck.Vec2(0, 0));
        b.applyLinearImpulse(
          planck.Vec2(pConf.wallJumpImpulse.x, pConf.wallJumpImpulse.y),
          b.getWorldCenter(),
        );
        p.jumpCooldown = Date.now() + pConf.jumpCooldownMs;
        p.wallJumps--;
        actionTaken = true;
      } else if (p.rightHandOnWall && p.inputs.right) {
        b.setLinearVelocity(planck.Vec2(0, 0));
        b.applyLinearImpulse(
          planck.Vec2(-pConf.wallJumpImpulse.x, pConf.wallJumpImpulse.y),
          b.getWorldCenter(),
        );
        p.jumpCooldown = Date.now() + pConf.jumpCooldownMs;
        p.wallJumps--;
        actionTaken = true;
      }
    }

    if (p.leftHandOnWall && p.inputs.right) {
      b.applyLinearImpulse(
        planck.Vec2(pConf.wallReleaseImpulse.x, pConf.wallReleaseImpulse.y),
        b.getWorldCenter(),
      );
      actionTaken = true;
    } else if (p.rightHandOnWall && p.inputs.left) {
      b.applyLinearImpulse(
        planck.Vec2(-pConf.wallReleaseImpulse.x, pConf.wallReleaseImpulse.y),
        b.getWorldCenter(),
      );
      actionTaken = true;
    }

    // 3. Standard Air Drift
    if (!actionTaken) {
      if (p.inputs.left && vel.x > -pConf.maxVelocity) {
        b.applyForceToCenter(planck.Vec2(-pConf.airMoveForce, 0));
      }
      if (p.inputs.right && vel.x < pConf.maxVelocity) {
        b.applyForceToCenter(planck.Vec2(pConf.airMoveForce, 0));
      }
    }
  }
}

module.exports = { addPlayer, updateSensors, handleMovement };
