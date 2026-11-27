// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (jump when an
// obstacle is close enough that the turkey would hit it, flap again to clear tall ovens, dash
// when the farmer is nearly on top of it), so the frame is what a short game really looks like
// and the same seed always gives the same frame.

import { FIELD, PLAYER, PX_PER_METRE, STEP } from './config.js';
import { EVENT_OVER, speedAt } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;

/** Seconds before impact at which the autopilot starts a jump; the end scene reacts late. */
const JUMP_LEAD_PLAY = 0.3;
const JUMP_LEAD_END = 0.12;

/** The nearest obstacle ahead of the turkey, or null when the road is clear. */
function nearestObstacle(state) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < PLAYER.x) continue;
    if (best === null || obstacle.x < best.x) best = obstacle;
  }
  return best;
}

/**
 * One autopilot decision for this step: jump when the nearest obstacle will reach the turkey
 * in about a third of a second, flap again while falling toward a tall obstacle, and dash
 * when the farmer is almost on top of it. The end scene's pilot reacts late, so it stumbles
 * and is caught, as a hurried player is.
 */
function autopilot(state, jumpLead) {
  const p = state.player;
  const obstacle = nearestObstacle(state);
  const scrollPx = speedAt(state.distance) * PX_PER_METRE;
  let jump = false;
  let dash = false;
  if (obstacle) {
    const gap = obstacle.x - (PLAYER.x + PLAYER.width);
    const timeToImpact = gap / scrollPx;
    if (timeToImpact < jumpLead && p.y >= FIELD.groundY - 2) jump = true;
    // A tall obstacle needs the second flap while the turkey is falling toward its
    // top and the obstacle is close under it; flapping once the obstacle is well
    // past would only stretch the jump and land the turkey on the next one.
    if (p.jumps === 1 && p.vy > 0 && gap < 90 && gap > -40 && p.y > FIELD.groundY - obstacle.height - 20) jump = true;
  }
  if (state.farmerGap < 3.5 && p.dashCooldown <= 0) dash = true;
  return { jump, dash };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score and distance to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0, bestDistance: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const jumpLead = name === 'end' ? JUMP_LEAD_END : JUMP_LEAD_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const decision = autopilot(world.state, jumpLead);
    if (world.step(STEP, decision.jump, decision.dash, false) & EVENT_OVER) break;
  }
  const over = world.state.overReason !== null;
  return {
    screen: over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.floor(world.state.score),
    bestDistance: Math.floor(world.state.distance),
  };
}
