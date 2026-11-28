// The run itself: the turkey's physics, the scrolling farm, the farmer closing in,
// the obstacles and pickups, and the three stages from farmyard to kitchen.
// Everything here runs on the seeded RNG, so a fixed seed always plays the same run.

import {
  ESCAPE_DISTANCE,
  FIELD,
  FARMER,
  LIVES,
  OBSTACLES,
  PALETTE,
  SCORE,
  SPEED,
  SPAWN,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_ESCAPED = 8;

/** Where the swinging knife's blade is right now, for the renderer and collisions. */
export function knifeBlade(obstacle) {
  const spec = OBSTACLES.knife;
  const pivotX = obstacle.x + obstacle.width / 2;
  const angle = 0.5 * Math.sin(obstacle.t * 2.4 + obstacle.phase);
  return {
    x: pivotX + spec.chain * Math.sin(angle),
    y: spec.pivotY + spec.chain * Math.cos(angle),
    angle,
    pivotX,
    pivotY: spec.pivotY,
  };
}

function stageIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

function obstacleTable(stageIndex) {
  // The kitchen is where the ovens live; knives start swinging in the barn.
  if (stageIndex === 0) return ['fence', 'fence', 'hay', 'pumpkin', 'pumpkin'];
  if (stageIndex === 1) return ['fence', 'hay', 'pumpkin', 'knife', 'knife', 'oven'];
  return ['oven', 'oven', 'knife', 'knife', 'hay', 'fence', 'pumpkin'];
}

export function createWorld(random) {
  let state = null;

  function reset() {
    state = {
      time: 0,
      distance: 0,
      score: 0,
      corn: 0,
      lives: LIVES,
      speed: SPEED.start,
      stageIndex: 0,
      turkey: {
        y: FIELD.groundY - TURKEY.height,
        vy: 0,
        grounded: true,
        sliding: false,
        slideTime: 0,
        invulnerable: 0,
        shield: false,
        runPhase: 0,
      },
      farmerGap: FARMER.gapStart,
      spawnTimer: 0.9,
      cornTimer: 1.2,
      featherTimer: 14,
      leafTimer: 0.2,
      obstacles: [],
      pickups: [],
      particles: [],
      leaves: [],
      over: null,
      flash: 0,
      escapedAt: 0,
    };
  }

  function spawnObstacle() {
    const stageIndex = state.stageIndex;
    const type = random.pick(obstacleTable(stageIndex));
    const spec = OBSTACLES[type];
    const obstacle = {
      type,
      x: FIELD.width + 80,
      width: spec.width,
      height: spec.height,
      passed: false,
      // Knives swing on their own clock so two of them never sync up.
      t: random.range(0, 6),
      phase: random.range(0, Math.PI * 2),
    };
    state.obstacles.push(obstacle);
    // A knife is often followed by corn at slide height, to reward staying low.
    if (type === 'knife' && random.chance(0.5)) {
      for (let index = 0; index < 3; index += 1) {
        state.pickups.push({
          kind: 'corn',
          x: obstacle.x + 90 + index * 44,
          y: FIELD.groundY - 30,
          taken: false,
        });
      }
    }
  }

  function spawnCornArc() {
    const golden = random.chance(SPAWN.goldenChance);
    const high = random.chance(0.5);
    const baseX = FIELD.width + 60;
    const count = golden ? 3 : random.int(3, 5);
    for (let index = 0; index < count; index += 1) {
      const arc = Math.sin((index / (count - 1)) * Math.PI);
      state.pickups.push({
        kind: golden ? 'golden' : 'corn',
        x: baseX + index * 42,
        y: FIELD.groundY - 34 - (high ? arc * 150 : arc * 40),
        taken: false,
      });
    }
  }

  function spawnFeather() {
    state.pickups.push({ kind: 'feather', x: FIELD.width + 60, y: FIELD.groundY - 120, taken: false });
  }

  function burst(x, y, color, count, speed) {
    for (let index = 0; index < count; index += 1) {
      state.particles.push({
        x,
        y,
        vx: random.range(-speed, speed),
        vy: random.range(-speed, speed * 0.7),
        life: random.range(0.35, 0.7),
        maxLife: 0.7,
        size: random.range(3, 8),
        color,
      });
    }
  }

  function hitObstacle(obstacle) {
    const turkey = state.turkey;
    if (turkey.invulnerable > 0) return EVENT_NONE;
    // On the title screen the turkey is only a backdrop: a hit flashes and the
    // run carries on, so the farmer never catches it there.
    if (state.attract) {
      turkey.invulnerable = 1;
      state.flash = 0.2;
      return EVENT_HIT;
    }
    if (turkey.shield) {
      turkey.shield = false;
      turkey.invulnerable = 1;
      obstacle.passed = true;
      burst(turkey.x + TURKEY.width / 2, turkey.y + 30, '#fff8ec', 14, 260);
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.farmerGap = Math.max(FARMER.gapMin, state.farmerGap - FARMER.hitDrag);
    turkey.invulnerable = TURKEY.invulnerable;
    state.flash = 0.35;
    burst(turkey.x + TURKEY.width / 2, turkey.y + 30, PALETTE.tail[0], 18, 320);
    if (state.lives <= 0) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, controls, attract) {
    if (state.over) return EVENT_NONE;
    state.attract = attract;
    const turkey = state.turkey;
    state.time += dt;

    // The run gets faster the further the turkey gets.
    state.speed = Math.min(SPEED.max, SPEED.start + state.distance * SPEED.perMetre);
    state.stageIndex = stageIndexFor(state.distance);
    const distanceStep = state.speed * dt * SPEED.metresPerPixel;
    state.distance += distanceStep;
    state.score += distanceStep * SCORE.perMetre;
    state.farmerGap = Math.min(FARMER.gapMax, state.farmerGap + FARMER.recoverPerSecond * dt);
    if (state.flash > 0) state.flash -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    // --- the turkey ---
    if (controls.jump && turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.sliding = false;
    }
    if (controls.slide && turkey.grounded) {
      turkey.sliding = true;
      turkey.slideTime += dt;
    } else {
      turkey.sliding = false;
      turkey.slideTime = 0;
    }
    if (!turkey.grounded) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - TURKEY.height) {
        turkey.y = FIELD.groundY - TURKEY.height;
        turkey.vy = 0;
        turkey.grounded = true;
      }
    }
    turkey.runPhase += dt * (state.speed / 40);

    // Kicking up dust while running on the ground.
    if (turkey.grounded && random.chance(dt * 14)) {
      state.particles.push({
        x: turkey.x + 8,
        y: FIELD.groundY - 4,
        vx: random.range(-60, -20),
        vy: random.range(-50, -10),
        life: 0.4,
        maxLife: 0.4,
        size: random.range(3, 6),
        color: 'rgba(214, 196, 160, 0.7)',
      });
    }

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const rightmost = state.obstacles[state.obstacles.length - 1];
      // Keep obstacles jumpable: at least one jump's travel between them, and a
      // swinging knife gets extra room so its blade never overlaps the next one.
      const minGap =
        rightmost && rightmost.type === 'knife' ? 560 : Math.max(340, state.speed * 1.0);
      if (!rightmost || rightmost.x < FIELD.width - minGap) spawnObstacle();
      const interval = Math.max(
        SPAWN.intervalMin,
        SPAWN.intervalStart - state.distance * SPAWN.intervalPerMetre,
      );
      state.spawnTimer = interval * random.range(0.85, 1.25);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      if (random.chance(SPAWN.cornChance)) spawnCornArc();
      state.cornTimer = SPAWN.cornInterval * random.range(0.8, 1.4);
    }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) {
      spawnFeather();
      state.featherTimer = random.range(16, 24);
    }

    // --- the world scrolls left ---
    const scroll = state.speed * dt;
    for (const obstacle of state.obstacles) {
      obstacle.x -= scroll;
      obstacle.t += dt;
    }
    for (const pickup of state.pickups) pickup.x -= scroll;
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
    state.leaves = state.leaves.filter((leaf) => leaf.x > -30);
    for (const leaf of state.leaves) {
      leaf.x -= (state.speed * 0.25 + leaf.drift) * dt;
      leaf.y += Math.sin(state.time * 2 + leaf.phase) * 12 * dt;
    }
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      state.leaves.push({
        x: FIELD.width + 20,
        y: random.range(40, 420),
        drift: random.range(20, 70),
        phase: random.range(0, Math.PI * 2),
        size: random.range(6, 12),
        color: random.pick(PALETTE.tail),
      });
      state.leafTimer = random.range(0.3, 0.9);
    }

    // --- collisions ---
    const turkeyBox = {
      x: TURKEY.x + 6,
      y: turkey.y + (turkey.sliding ? TURKEY.height - TURKEY.slideHeight : 0),
      width: TURKEY.width - 12,
      height: turkey.sliding ? TURKEY.slideHeight : TURKEY.height,
    };
    let events = EVENT_NONE;
    for (const obstacle of state.obstacles) {
      if (obstacle.x + obstacle.width < TURKEY.x - 10 || obstacle.x > TURKEY.x + TURKEY.width + 10) {
        if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
          obstacle.passed = true;
          state.score += SCORE.dodge;
        }
        continue;
      }
      if (obstacle.type === 'knife') {
        const blade = knifeBlade(obstacle);
        const closestX = Math.max(turkeyBox.x, Math.min(blade.x, turkeyBox.x + turkeyBox.width));
        const closestY = Math.max(turkeyBox.y, Math.min(blade.y, turkeyBox.y + turkeyBox.height));
        const hitX = blade.x - closestX;
        const hitY = blade.y - closestY;
        const radius = OBSTACLES.knife.radius + 6;
        if (hitX * hitX + hitY * hitY < radius * radius) {
          events |= hitObstacle(obstacle);
          if (events & EVENT_OVER) return events;
        }
        continue;
      }
      const box = {
        x: obstacle.x + 8,
        y: FIELD.groundY - obstacle.height + 6,
        width: obstacle.width - 16,
        height: obstacle.height - 6,
      };
      const overlap =
        box.x < turkeyBox.x + turkeyBox.width &&
        box.x + box.width > turkeyBox.x &&
        box.y < turkeyBox.y + turkeyBox.height &&
        box.y + box.height > turkeyBox.y;
      if (overlap) {
        events |= hitObstacle(obstacle);
        if (events & EVENT_OVER) return events;
      }
    }
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const dx = pickup.x - (turkeyBox.x + turkeyBox.width / 2);
      const dy = pickup.y - (turkeyBox.y + turkeyBox.height / 2);
      if (Math.abs(dx) < 46 && Math.abs(dy) < 56) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          state.score += SCORE.corn;
          state.corn += 1;
        } else if (pickup.kind === 'golden') {
          state.score += SCORE.goldenCorn;
          state.corn += 5;
        } else {
          turkey.shield = true;
        }
        burst(pickup.x, pickup.y, pickup.kind === 'feather' ? '#fff8ec' : PALETTE.corn, 8, 160);
        events |= EVENT_PICKUP;
      }
    }
    state.pickups = state.pickups.filter((pickup) => !pickup.taken && pickup.x > -40);
    state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.width > -80);

    // --- escape? ---
    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      state.escapedAt = state.time;
      return events | EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  reset();

  return {
    get state() {
      return state;
    },
    reset,
    step,
  };
}
