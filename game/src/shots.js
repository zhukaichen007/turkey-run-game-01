// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed stretch, steered by a simple autopilot
// (jump the fences, hay, pumpkins and ovens; slide under the swinging knife), so the
// frame is what a real game looks like and the same seed always gives the same frame.
// The end scene is steered by a careless pilot that never jumps or slides, so the
// farmer catches the turkey the way a hurried player gets caught.

import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const KITCHEN_DISTANCE = 720;
const END_LIMIT_SECONDS = 600;
const SAMPLE_LIMIT_SECONDS = 180;

/** The autopilot's jump timing: it jumps when the obstacle is close enough that it
    passes under the turkey near the apex of the jump — jumping too early lands
    the turkey on top of a wide oven. Wider obstacles get a slightly earlier jump. */
const JUMP_LEAD_SPEED = 0.15;
const JUMP_LEAD_WIDTH = 0.3;
/** How far ahead, in pixels, the pilot starts sliding for a knife. */
const KNIFE_SLIDE_RANGE = 300;

function nearestObstacle(state) {
  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < TURKEY.x - 20) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  return nearest;
}

/** Jump the low obstacles, slide under the knife, never jump into a blade. */
export function autopilot(state) {
  const turkey = state.turkey;
  const obstacle = nearestObstacle(state);
  if (!obstacle) return { jump: false, slide: false };
  const gap = obstacle.x - (TURKEY.x + TURKEY.width);
  if (obstacle.type === 'knife') {
    return { jump: false, slide: gap < KNIFE_SLIDE_RANGE && turkey.grounded };
  }
  const knifeNear = state.obstacles.some(
    (other) => other.type === 'knife' && other.x > TURKEY.x && other.x - TURKEY.x < 260,
  );
  if (knifeNear) return { jump: false, slide: false };
  const lead = JUMP_LEAD_SPEED * state.speed + JUMP_LEAD_WIDTH * obstacle.width;
  return { jump: gap < lead && gap > -20 && turkey.grounded, slide: false };
}

/** The careless pilot behind the end scene: it never jumps and never slides. */
function carelessPilot() {
  return { jump: false, slide: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the best
 * score to show, and whether the turkey was still alive when the scene was staged.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'kitchen' && name !== 'end' && name !== 'escape') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilot(state), true);
    }
    return { screen: SCREEN_TITLE, best: 0, alive: true, distance: state.distance };
  }
  if (name === 'end') {
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, carelessPilot(), false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: Math.floor(state.score), alive: false, distance: state.distance };
  }
  if (name === 'escape') {
    // The win screen: the autopilot runs until it reaches the woods.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(state), false) & EVENT_OVER) break;
    }
    const escaped = state.over === 'escaped';
    return { screen: SCREEN_OVER, best: Math.floor(state.score), alive: escaped, distance: state.distance };
  }
  const limit = name === 'kitchen' ? KITCHEN_DISTANCE : PLAY_SECONDS;
  for (let index = 0; index < SAMPLE_LIMIT_SECONDS / STEP; index += 1) {
    const done =
      name === 'kitchen' ? state.distance >= limit : state.time >= limit;
    if (done) break;
    if (world.step(STEP, autopilot(state), false) & EVENT_OVER) break;
  }
  const over = state.lives === 0 || state.over !== null;
  return {
    screen: over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.floor(state.score),
    alive: !over,
    distance: state.distance,
  };
}
