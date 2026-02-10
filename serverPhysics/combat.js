const planck = require("planck-js");

function performAttack(state, config, attackerId) {
  const attacker = state.players[attackerId];
  if (!attacker || !attacker.body) return;

  const { attackRange, knockbackForce } = config.combat;
  const pos = attacker.body.getPosition();
  const vel = attacker.body.getLinearVelocity();
  const facingRight = vel.x >= -0.1;

  const slashRadius = 1.2;
  const attackX = facingRight ? pos.x + 1.0 : pos.x - 1.0;

  // Define AABB for query
  const lower = planck.Vec2(attackX - slashRadius, pos.y - slashRadius);
  const upper = planck.Vec2(attackX + slashRadius, pos.y + slashRadius);

  state.world.queryAABB(planck.AABB(lower, upper), (fixture) => {
    const body = fixture.getBody();
    const userData = body.getUserData(); // Assuming you set UserData on bodies!

    // Simple check: Is this a player and NOT me?
    // Note: You need to ensure body.setUserData({ id, team }) is called when creating players
    if (userData && userData.id !== attackerId) {
      if (attacker.team !== userData.team) {
        // Distance Check
        const vPos = body.getPosition();
        const dx = vPos.x - attackX;
        const dy = vPos.y - pos.y;
        if (dx * dx + dy * dy <= (slashRadius + config.player.radius) ** 2) {
          // Apply Knockback
          body.applyLinearImpulse(
            planck.Vec2(
              facingRight ? knockbackForce.x : -knockbackForce.x,
              knockbackForce.y,
            ),
            body.getWorldCenter(),
          );
        }
      }
    }
    return true;
  });
}

module.exports = { performAttack };
