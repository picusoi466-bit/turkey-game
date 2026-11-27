// The pure simulation: a turkey runs right to left across a farm at dusk, jumping fences,
// hay bales, pumpkins, ovens and knives, collecting corn and pie, while the farmer closes in
// from behind. No drawing and no input here, so the rules can be stepped headlessly.

import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLE,
  PICKUP,
  PLAYER,
  PX_PER_METRE,
  SPEED,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';

const OBSTACLE_SIZES = {
  [KIND_FENCE]: { width: 52, height: 72 },
  [KIND_HAY]: { width: 76, height: 74 },
  [KIND_PUMPKIN]: { width: 48, height: 42 },
  [KIND_OVEN]: { width: 100, height: 118 },
  [KIND_KNIFE]: { width: 24, height: 58 },
};

/** Metres per second at this distance: faster the further the turkey has run. */
export function speedAt(distance) {
  return Math.min(SPEED.max, SPEED.start + SPEED.perHundredMetres * Math.floor(distance / 100));
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      distance: 0,
      score: 0,
      lives: LIVES,
      farmerGap: FARMER.startGap,
      scrollX: 0,
      runTime: 0,
      player: {
        y: FIELD.groundY,
        vy: 0,
        jumps: 0,
        dashing: false,
        dashTimer: 0,
        dashCooldown: 0,
        invulnerable: 0,
        runCycle: 0,
      },
      obstacles: [],
      pickups: [],
      gate: null,
      overReason: null,
      obstacleTimer: 0,
      obstacleSpacing: 420,
      pickupTimer: 0.5,
    };
  }

  function reset() {
    Object.assign(state, freshState());
  }

  function spawnObstacle() {
    const distance = state.distance;
    const roll = random();
    let kind = KIND_FENCE;
    if (distance > OBSTACLE.ovenFromMetres && roll < 0.22) kind = KIND_OVEN;
    else if (roll < 0.38) kind = KIND_HAY;
    else if (roll < 0.55) kind = KIND_PUMPKIN;
    else if (roll < 0.72) kind = KIND_KNIFE;
    else kind = KIND_FENCE;
    const size = OBSTACLE_SIZES[kind];
    state.obstacles.push({
      kind,
      x: FIELD.width + 80,
      width: size.width,
      height: size.height,
      passed: false,
    });
    // Later in the run, sometimes a second low obstacle follows behind, far enough
    // apart that the turkey can land between the two and jump again.
    if (distance > OBSTACLE.doubleFromMetres && random() < 0.35) {
      const second = random() < 0.5 ? KIND_PUMPKIN : KIND_FENCE;
      const secondSize = OBSTACLE_SIZES[second];
      state.obstacles.push({
        kind: second,
        x: FIELD.width + 80 + size.width + 220 + random() * 80,
        width: secondSize.width,
        height: secondSize.height,
        passed: false,
      });
    }
  }

  function spawnPickup() {
    const roll = random();
    const baseX = FIELD.width + 80;
    if (roll < 0.18) {
      // A pie slice floats high: only a flap reaches it.
      state.pickups.push({ kind: KIND_PIE, x: baseX, y: FIELD.groundY - 210, taken: false });
      return;
    }
    // A row of corn: on the ground, or arcing over a jump.
    const arc = random() < 0.5;
    for (let i = 0; i < 3; i += 1) {
      const y = arc
        ? FIELD.groundY - 40 - Math.sin((i / 2) * Math.PI) * 130
        : FIELD.groundY - 40;
      state.pickups.push({ kind: KIND_CORN, x: baseX + i * 52, y, taken: false });
    }
  }

  function playerBox() {
    const p = state.player;
    return {
      left: PLAYER.x + 10,
      right: PLAYER.x + PLAYER.width - 8,
      top: p.y - PLAYER.height + 10,
      bottom: p.y,
    };
  }

  /**
   * Advance the world one fixed step. `jump` and `dash` are one-shot edges for this step;
   * `attract` runs the title-screen backdrop: the turkey runs, nothing hurts it.
   * Returns EVENT_* flags.
   */
  function step(dt, jump, dash, attract) {
    const p = state.player;
    let events = 0;
    if (state.overReason) return events;
    state.runTime += dt;

    const speed = attract ? 4 : speedAt(state.distance) * (p.dashing ? 1.6 : 1);
    const scroll = speed * PX_PER_METRE * dt;
    state.scrollX += scroll;
    if (!attract) state.distance += speed * dt;
    if (!attract) state.score += speed * dt;

    // Dash: a short burst that also puts a little air between the turkey and the farmer.
    if (dash && !attract && p.dashCooldown <= 0 && !p.dashing) {
      p.dashing = true;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.dashPush);
    }
    if (p.dashing) {
      p.dashTimer -= dt;
      if (p.dashTimer <= 0) p.dashing = false;
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;

    // Jump and flap: two jumps before the turkey has to touch down again.
    if (jump && !attract && p.jumps < 2) {
      p.vy = p.jumps === 0 ? -PLAYER.jumpVelocity : -PLAYER.flapVelocity;
      p.jumps += 1;
    }
    p.vy += PLAYER.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= FIELD.groundY) {
      p.y = FIELD.groundY;
      p.vy = 0;
      p.jumps = 0;
    }
    p.runCycle += dt * (p.y < FIELD.groundY ? 6 : speed * 1.6);
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // The farmer: he gains while the turkey runs clean, and lunges closer on every stumble.
    if (!attract) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSecond * dt);
      if (state.farmerGap <= 0) {
        state.overReason = 'caught';
        return EVENT_OVER;
      }
    }

    // Spawning, by distance travelled rather than by time: the gap between obstacles
    // stays fair whatever the speed, and shrinks as the run gets further.
    if (!attract) {
      state.obstacleTimer += scroll;
      if (state.obstacleTimer >= state.obstacleSpacing) {
        spawnObstacle();
        state.obstacleTimer = 0;
        // The gap stays well over a second of travel whatever the speed, so the turkey
        // can always land from one jump and take off again before the next obstacle
        // arrives; it tightens a little as the run goes on.
        const travelGap = speedAt(state.distance) * PX_PER_METRE * 1.15;
        state.obstacleSpacing = Math.max(360, travelGap - (state.distance / ESCAPE_DISTANCE) * 60) + random() * 140;
      }
      state.pickupTimer -= dt;
      if (state.pickupTimer <= 0) {
        spawnPickup();
        state.pickupTimer = PICKUP.interval + random() * PICKUP.intervalJitter;
      }
    }

    // Move everything left with the world.
    for (const obstacle of state.obstacles) obstacle.x -= scroll;
    for (const pickup of state.pickups) pickup.x -= scroll;
    if (state.gate) state.gate.x -= scroll;
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -40);
    state.pickups = state.pickups.filter((c) => !c.taken && c.x > -40);

    // The forest gate appears near the end of the run; crossing it is the escape.
    if (!attract && !state.gate && state.distance > ESCAPE_DISTANCE - 60) {
      state.gate = { x: FIELD.width + 120 };
    }
    if (state.gate && state.gate.x < PLAYER.x + 40) {
      state.overReason = 'escaped';
      return EVENT_OVER;
    }

    if (attract) return events;

    // Collisions with obstacles.
    const box = playerBox();
    for (const obstacle of state.obstacles) {
      const top = FIELD.groundY - obstacle.height;
      if (p.invulnerable <= 0 && !p.dashing
        && box.right > obstacle.x + 6 && box.left < obstacle.x + obstacle.width - 6
        && box.bottom > top + 8 && box.top < FIELD.groundY) {
        state.lives -= 1;
        state.farmerGap -= FARMER.stumbleCost;
        p.invulnerable = PLAYER.invulnerable;
        events |= EVENT_HIT;
        if (state.lives <= 0 || state.farmerGap <= 0) {
          state.overReason = 'caught';
          return events | EVENT_OVER;
        }
        break;
      }
    }

    // Pickups.
    for (const pickup of state.pickups) {
      if (!pickup.taken
        && box.right > pickup.x - 18 && box.left < pickup.x + 18
        && box.bottom > pickup.y - 18 && box.top < pickup.y + 18) {
        pickup.taken = true;
        state.score += pickup.kind === KIND_PIE ? PICKUP.piePoints : PICKUP.cornPoints;
        events |= EVENT_PICKUP;
      }
    }

    return events;
  }

  return { state, reset, step };
}
