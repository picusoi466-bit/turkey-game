// The pure simulation: a turkey runs right to left across a farm at dusk, jumping fences,
// hay bales, pumpkins, ovens and knives, collecting corn and pie, while the farmer closes in
// from behind. No drawing and no input here, so the rules can be stepped headlessly.
//
// Feel rules: variable jump height (release early, hop low), coyote time and a jump buffer
// so jumps forgive a frame or two, squash and stretch on landing and takeoff, dust at the
// feet, feathers on a stumble and sparks on a pickup, and a screen shake on every hit.
// Difficulty opens gently: nothing before 150 m, only low fences and pumpkins to 500 m,
// then a steady ramp with no impossible obstacle pairs.

import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  MARKER_EVERY_METRES,
  OBSTACLE,
  PARTICLES,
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

const FEATHER_COLOURS = ['#8a5230', '#a0522d', '#d2691e', '#e8a33c', '#fff6e8'];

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
      /** Screen shake left, in pixels: set on a hit, decays to nothing. */
      shake: 0,
      player: {
        y: FIELD.groundY,
        vy: 0,
        jumps: 0,
        dashing: false,
        dashTimer: 0,
        dashCooldown: 0,
        invulnerable: 0,
        runCycle: 0,
        /** Seconds of coyote time left, and of buffered jump left. */
        coyote: 0,
        jumpBuffer: 0,
        /** Squash (below 1) and stretch (above 1) of the turkey's body. */
        squash: 1,
        /** Seconds since the last dust puff at the turkey's feet. */
        dustTimer: 0,
        wasAirborne: false,
      },
      obstacles: [],
      pickups: [],
      markers: [],
      nextMarker: MARKER_EVERY_METRES,
      particles: [],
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

  function spawnParticle(kind, x, y, vx, vy, life, size, colour) {
    state.particles.push({ kind, x, y, vx, vy, life, maxLife: life, size, colour });
  }

  function burstDust(x, y, count, spread) {
    for (let i = 0; i < count; i += 1) {
      spawnParticle('dust', x + (random() - 0.5) * 20, y - random() * 6,
        -40 - random() * 60, -20 - random() * 50, 0.4 + random() * 0.3,
        5 + random() * 6, '#c9a06a');
    }
  }

  function burstFeathers(x, y) {
    for (let i = 0; i < PARTICLES.featherBurst; i += 1) {
      spawnParticle('feather', x + (random() - 0.5) * 40, y - 40 - random() * 40,
        (random() - 0.5) * 220, -120 - random() * 160, 0.9 + random() * 0.6,
        6 + random() * 5, FEATHER_COLOURS[Math.floor(random() * FEATHER_COLOURS.length)]);
    }
  }

  function burstSparkles(x, y) {
    for (let i = 0; i < PARTICLES.sparkleBurst; i += 1) {
      const angle = random() * Math.PI * 2;
      spawnParticle('spark', x, y, Math.cos(angle) * 120, Math.sin(angle) * 120,
        0.35 + random() * 0.25, 3 + random() * 3, '#ffd23c');
    }
  }

  function spawnObstacle() {
    const distance = state.distance;
    const roll = random();
    let kind = KIND_FENCE;
    if (distance < OBSTACLE.easyUntilMetres) {
      // The opening stretch: only low fences and pumpkins, nothing tall to clear.
      kind = roll < 0.5 ? KIND_FENCE : KIND_PUMPKIN;
    } else if (distance > OBSTACLE.ovenFromMetres && roll < 0.22) kind = KIND_OVEN;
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
   * `jumpHeld` is true while the jump key is still down (a short hop when it is released
   * early); `attract` runs the title-screen backdrop: the turkey runs, nothing hurts it.
   * Returns EVENT_* flags.
   */
  function step(dt, jump, dash, attract, jumpHeld = false) {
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
      for (let i = 0; i < PARTICLES.dashStreaks; i += 1) {
        spawnParticle('streak', PLAYER.x - random() * 40, FIELD.groundY - 10 - random() * 60,
          -320 - random() * 200, 0, 0.25 + random() * 0.15, 2 + random() * 2, '#fff6e8');
      }
    }
    if (p.dashing) {
      p.dashTimer -= dt;
      if (p.dashTimer <= 0) p.dashing = false;
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;

    // Jump buffer: a press just before landing is remembered and fires on touchdown.
    if (jump && !attract) p.jumpBuffer = PLAYER.jumpBuffer;
    else if (p.jumpBuffer > 0) p.jumpBuffer -= dt;

    // Jump, flap, and coyote time: two jumps before the turkey has to touch down again,
    // and a jump still works for a blink after running off an edge.
    const onGround = p.y >= FIELD.groundY - 0.5;
    if (onGround) p.coyote = PLAYER.coyoteTime;
    else if (p.coyote > 0) p.coyote -= dt;
    if (p.jumpBuffer > 0 && !attract && (p.jumps === 0 ? (onGround || p.coyote > 0) : p.jumps < 2)) {
      p.vy = p.jumps === 0 ? -PLAYER.jumpVelocity : -PLAYER.flapVelocity;
      p.jumps += 1;
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.squash = 1.18; // Stretch on takeoff.
      burstDust(PLAYER.x + PLAYER.width / 2, FIELD.groundY, 4);
    }
    // Variable jump height: letting go of the jump key while still rising cuts the jump.
    if (!jumpHeld && p.vy < 0) p.vy += PLAYER.jumpCutGravity * dt;
    p.vy += PLAYER.gravity * dt;
    p.y += p.vy * dt;
    const wasAirborne = p.wasAirborne;
    if (p.y >= FIELD.groundY) {
      if (wasAirborne && p.vy > 500) {
        p.squash = 0.68; // Squash on a hard landing.
        burstDust(PLAYER.x + PLAYER.width / 2, FIELD.groundY, PARTICLES.landBurst);
      }
      p.y = FIELD.groundY;
      p.vy = 0;
      p.jumps = 0;
      p.wasAirborne = false;
    } else {
      p.wasAirborne = true;
    }
    // Squash and stretch ease back to normal.
    p.squash += (1 - p.squash) * Math.min(1, dt * 10);
    p.runCycle += dt * (p.y < FIELD.groundY ? 6 : speed * 1.6);
    if (p.invulnerable > 0) p.invulnerable -= dt;

    // Dust puffs at the turkey's feet while it runs on the ground.
    if (p.y >= FIELD.groundY - 0.5 && !attract) {
      p.dustTimer -= dt;
      if (p.dustTimer <= 0) {
        p.dustTimer = PARTICLES.dustEvery;
        burstDust(PLAYER.x + 14, FIELD.groundY, PARTICLES.dustCount);
      }
    }

    // The farmer: he gains while the turkey runs clean, and lunges closer on every stumble.
    if (!attract) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSecond * dt);
      if (state.farmerGap <= 0) {
        state.overReason = 'caught';
        return EVENT_OVER;
      }
    }

    // Distance markers: a wooden sign every 500 m.
    if (!attract && state.distance >= state.nextMarker) {
      state.markers.push({ x: FIELD.width + 80, metres: state.nextMarker });
      state.nextMarker += MARKER_EVERY_METRES;
    }

    // Spawning, by distance travelled rather than by time: the gap between obstacles
    // stays fair whatever the speed, and shrinks as the run gets further.
    if (!attract) {
      state.obstacleTimer += scroll;
      if (state.obstacleTimer >= state.obstacleSpacing && state.distance > OBSTACLE.firstFromMetres) {
        spawnObstacle();
        state.obstacleTimer = 0;
        // The gap stays well over a second of travel whatever the speed, so the turkey
        // can always land from one jump and take off again before the next obstacle
        // arrives; it tightens a little as the run goes on, and stays wider early.
        const travelGap = speedAt(state.distance) * PX_PER_METRE * 1.15;
        const early = state.distance < OBSTACLE.easyUntilMetres ? 120 : 0;
        state.obstacleSpacing = Math.max(360, travelGap - (state.distance / ESCAPE_DISTANCE) * 60) + early + random() * 140;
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
    for (const marker of state.markers) marker.x -= scroll;
    for (const particle of state.particles) {
      particle.x -= scroll;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'feather') {
        particle.vy = Math.min(particle.vy + 260 * dt, 90);
        particle.x += Math.sin(state.runTime * 9 + particle.maxLife * 40) * 30 * dt;
      } else if (particle.kind === 'dust') {
        particle.vy -= 30 * dt;
        particle.vx *= 1 - 2 * dt;
      }
      particle.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0 && pt.x > -60);
    if (state.gate) state.gate.x -= scroll;
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -40);
    state.pickups = state.pickups.filter((c) => !c.taken && c.x > -40);
    state.markers = state.markers.filter((m) => m.x > -80);

    // The forest gate appears near the end of the run; crossing it is the escape.
    if (!attract && !state.gate && state.distance > ESCAPE_DISTANCE - 60) {
      state.gate = { x: FIELD.width + 120 };
    }
    if (state.gate && state.gate.x < PLAYER.x + 40) {
      state.overReason = 'escaped';
      return EVENT_OVER;
    }

    // Screen shake decays.
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 34);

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
        state.shake = 11;
        p.invulnerable = PLAYER.invulnerable;
        burstFeathers(PLAYER.x + PLAYER.width / 2, p.y - 30);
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
        burstSparkles(pickup.x, pickup.y);
        events |= EVENT_PICKUP;
      }
    }

    return events;
  }

  return { state, reset, step };
}
