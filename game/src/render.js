// Every picture the game shows, drawn with canvas paths: the turkey, the farmer,
// the oven, the swinging knife, the farm and the kitchen, the HUD and the menus.
// Nothing here loads an image; the art is all code.

import { FIELD, FARMER, OBSTACLES, PALETTE, STAGES, TURKEY } from './config.js';
import { knifeBlade } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
  }

  function fit() {
    resize();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    return scale;
  }

  function drawBackground(state) {
    const stage = STAGES[state.stageIndex];
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);

    // Sun and slow clouds.
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, 1080, 110, 46, 46);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    for (const [baseX, baseY, speed] of [[220, 90, 6], [640, 140, 10], [980, 70, 8]]) {
      const x = ((baseX + state.time * speed) % (FIELD.width + 320)) - 160;
      ellipse(ctx, x, baseY, 58, 20);
      ellipse(ctx, x + 40, baseY + 6, 44, 16);
      ellipse(ctx, x - 42, baseY + 8, 38, 14);
    }

    // Distant hills, then the farm's barn (or the kitchen wall in the last stage).
    ctx.fillStyle = 'rgba(122, 90, 52, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, FIELD.groundY - 90 - Math.sin(x * 0.006 + 1) * 46);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    if (state.stageIndex < 2) {
      drawBarn(state);
    } else {
      drawKitchenWall(state);
    }

    // Ground and a scrolling fence line.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    const fenceOffset = (state.time * state.speed * 0.5) % 140;
    ctx.fillStyle = PALETTE.fence;
    for (let x = -fenceOffset; x < FIELD.width; x += 140) {
      ctx.fillRect(x, FIELD.groundY - 34, 8, 34);
      ctx.fillRect(x + 70, FIELD.groundY - 34, 8, 34);
    }
    ctx.fillRect(0, FIELD.groundY - 30, FIELD.width, 5);
    ctx.fillRect(0, FIELD.groundY - 16, FIELD.width, 5);
    // Grass tufts scrolling with the world.
    ctx.strokeStyle = stage.grass;
    ctx.lineWidth = 3;
    const tuftOffset = (state.time * state.speed) % 90;
    for (let x = -tuftOffset; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 26);
      ctx.lineTo(x + 4, FIELD.groundY + 14);
      ctx.moveTo(x + 10, FIELD.groundY + 26);
      ctx.lineTo(x + 12, FIELD.groundY + 16);
      ctx.stroke();
    }
  }

  function drawBarn(state) {
    const x = 960 - ((state.time * state.speed * 0.12) % (FIELD.width + 500));
    ctx.fillStyle = '#9c4a34';
    ctx.fillRect(x, FIELD.groundY - 190, 220, 190);
    ctx.beginPath();
    ctx.moveTo(x - 16, FIELD.groundY - 190);
    ctx.lineTo(x + 110, FIELD.groundY - 268);
    ctx.lineTo(x + 236, FIELD.groundY - 190);
    ctx.closePath();
    ctx.fillStyle = '#7e3a28';
    ctx.fill();
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(x + 84, FIELD.groundY - 120, 52, 120);
    ctx.strokeStyle = '#7e3a28';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 84, FIELD.groundY - 120);
    ctx.lineTo(x + 136, FIELD.groundY);
    ctx.moveTo(x + 136, FIELD.groundY - 120);
    ctx.lineTo(x + 84, FIELD.groundY);
    ctx.stroke();
    // A windmill turning slowly on the horizon.
    const wx = 180 - ((state.time * state.speed * 0.08) % (FIELD.width + 300));
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wx, FIELD.groundY);
    ctx.lineTo(wx, FIELD.groundY - 150);
    ctx.stroke();
    const bladeAngle = state.time * 0.7;
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      const a = bladeAngle + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(wx, FIELD.groundY - 150);
      ctx.lineTo(wx + Math.cos(a) * 52, FIELD.groundY - 150 + Math.sin(a) * 52);
      ctx.stroke();
    }
  }

  function drawKitchenWall(state) {
    // Big chequered tiles and a hanging pan: the run is indoors now.
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ctx.strokeStyle = 'rgba(160, 120, 90, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < FIELD.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FIELD.groundY);
      ctx.stroke();
    }
    for (let y = 0; y < FIELD.groundY; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    const panX = 300 - ((state.time * state.speed * 0.1) % (FIELD.width + 200));
    ctx.strokeStyle = '#4a4a52';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(panX, 150, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4a4a52';
    ctx.fillRect(panX - 4, 92, 8, 26);
    // A window with the woods beyond: freedom, just out of reach.
    ctx.fillStyle = '#9ec97a';
    ctx.fillRect(880, 90, 220, 150);
    ctx.fillStyle = '#7da05c';
    ctx.beginPath();
    ctx.moveTo(880, 240);
    ctx.lineTo(940, 150);
    ctx.lineTo(1000, 240);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(980, 240);
    ctx.lineTo(1040, 140);
    ctx.lineTo(1100, 240);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 8;
    ctx.strokeRect(880, 90, 220, 150);
    ctx.beginPath();
    ctx.moveTo(990, 90);
    ctx.lineTo(990, 240);
    ctx.stroke();
  }

  function drawLeaves(state) {
    for (const leaf of state.leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(Math.sin(state.time * 3 + leaf.phase) * 0.6);
      ctx.fillStyle = leaf.color;
      ellipse(ctx, 0, 0, leaf.size, leaf.size * 0.55);
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ellipse(ctx, particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawCorn(pickup, state) {
    const bob = Math.sin(state.time * 4 + pickup.x * 0.05) * 3;
    const y = pickup.y + bob;
    if (pickup.kind === 'feather') {
      ctx.save();
      ctx.translate(pickup.x, y);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#fff8ec';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9b896';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 22);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 248, 236, 0.5)';
      ellipse(ctx, pickup.x, y, 26, 26);
      return;
    }
    const golden = pickup.kind === 'golden';
    ctx.fillStyle = golden ? '#ffd94d' : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(pickup.x, y, 13, 20, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = golden ? '#fff3b0' : '#d9a92f';
    for (let row = -1; row <= 1; row += 1) {
      for (let col = -1; col <= 1; col += 1) {
        ellipse(ctx, pickup.x + col * 6, y + row * 9, 2.4, 2.4);
      }
    }
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(pickup.x - 8, y + 14);
    ctx.lineTo(pickup.x - 20, y + 30);
    ctx.lineTo(pickup.x - 2, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(pickup.x + 8, y + 14);
    ctx.lineTo(pickup.x + 20, y + 30);
    ctx.lineTo(pickup.x + 2, y + 22);
    ctx.closePath();
    ctx.fill();
    if (golden) {
      ctx.fillStyle = '#fff8ec';
      const twinkle = 0.5 + 0.5 * Math.sin(state.time * 6 + pickup.x);
      ctx.globalAlpha = twinkle;
      ellipse(ctx, pickup.x + 16, y - 18, 3, 3);
      ellipse(ctx, pickup.x - 18, y - 10, 2.4, 2.4);
      ctx.globalAlpha = 1;
    }
  }

  function drawFence(obstacle) {
    const x = obstacle.x;
    const base = FIELD.groundY;
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(x, base - 56, 10, 56);
    ctx.fillRect(x + 38, base - 56, 10, 56);
    ctx.fillRect(x - 4, base - 48, 56, 8);
    ctx.fillRect(x - 4, base - 26, 56, 8);
  }

  function drawHay(obstacle) {
    const x = obstacle.x + obstacle.width / 2;
    const base = FIELD.groundY;
    ctx.fillStyle = PALETTE.hay;
    ellipse(ctx, x, base - 44, 38, 44);
    ctx.fillStyle = '#c98f2e';
    ctx.beginPath();
    ctx.ellipse(x, base - 44, 38, 44, 0, 0.4, Math.PI - 0.4);
    ctx.fill();
    ctx.strokeStyle = '#a8761f';
    ctx.lineWidth = 3;
    for (const offset of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.ellipse(x, base - 44, 38 - Math.abs(offset) * 0.4, 44, 0, -1.1, 1.1);
      ctx.stroke();
    }
  }

  function drawPumpkin(obstacle) {
    const x = obstacle.x + obstacle.width / 2;
    const base = FIELD.groundY;
    ctx.fillStyle = PALETTE.pumpkin;
    ellipse(ctx, x, base - 19, 24, 19);
    ctx.strokeStyle = '#b85a1e';
    ctx.lineWidth = 3;
    for (const offset of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(x + offset * 0.5, base - 19, 12, 19, 0, -1.2, 1.2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5f7a48';
    ctx.fillRect(x - 3, base - 42, 6, 10);
  }

  function drawOven(obstacle, state) {
    const x = obstacle.x;
    const base = FIELD.groundY;
    const w = obstacle.width;
    const h = obstacle.height;
    // Chimney smoke.
    ctx.fillStyle = 'rgba(220, 220, 220, 0.55)';
    for (let i = 0; i < 3; i += 1) {
      const age = ((state.time * 0.7 + i * 0.33) % 1);
      ellipse(ctx, x + w - 18 + Math.sin(age * 5) * 8, base - h - 26 - age * 46, 8 + age * 10, 8 + age * 10);
    }
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, x, base - h, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#3c4048';
    ctx.fillRect(x + w - 26, base - h - 18, 16, 20);
    // Glowing door: the oven is ON, and the turkey is the main course.
    const glow = 0.7 + 0.3 * Math.sin(state.time * 5 + x);
    ctx.fillStyle = `rgba(255, 154, 60, ${glow})`;
    roundRect(ctx, x + 14, base - h + 30, w - 28, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#7a2e12';
    ctx.fillRect(x + 14, base - h + 30, w - 28, 8);
    // Knobs and a little "HOT" dial.
    ctx.fillStyle = '#dfe5ec';
    for (const knobX of [x + 24, x + 44, x + 64]) {
      ellipse(ctx, knobX, base - h + 16, 5, 5);
    }
    // Flames licking over the top.
    ctx.fillStyle = '#ff9a3c';
    for (let i = 0; i < 4; i += 1) {
      const flameX = x + 12 + i * 26;
      const flameH = 12 + Math.sin(state.time * 9 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(flameX, base - h);
      ctx.quadraticCurveTo(flameX + 6, base - h - flameH, flameX + 12, base - h);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawKnife(obstacle) {
    const blade = knifeBlade(obstacle);
    // Chain from the top of the screen to the blade.
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(blade.pivotX, 0);
    ctx.lineTo(blade.x, blade.y);
    ctx.stroke();
    ctx.save();
    ctx.translate(blade.x, blade.y);
    ctx.rotate(blade.angle + Math.PI / 2);
    // Handle above, blade below, swinging like a pendulum.
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -7, -58, 14, 30, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-16, -28);
    ctx.lineTo(16, -28);
    ctx.lineTo(0, 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.lineTo(2, -26);
    ctx.lineTo(-5, 28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawObstacle(obstacle, state) {
    if (obstacle.type === 'fence') drawFence(obstacle);
    else if (obstacle.type === 'hay') drawHay(obstacle);
    else if (obstacle.type === 'pumpkin') drawPumpkin(obstacle);
    else if (obstacle.type === 'oven') drawOven(obstacle, state);
    else if (obstacle.type === 'knife') drawKnife(obstacle);
  }

  function drawTurkey(state, screen) {
    const turkey = state.turkey;
    const flashing = turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (flashing && screen === SCREEN_PLAY) return;
    const x = TURKEY.x + TURKEY.width / 2;
    const y = turkey.y + TURKEY.height;
    const running = turkey.grounded && screen !== SCREEN_OVER;
    const legSwing = running ? Math.sin(turkey.runPhase * 2) * 14 : 0;
    const bodyBob = running ? Math.abs(Math.sin(turkey.runPhase * 2)) * 3 : 0;
    ctx.save();
    ctx.translate(x, y - bodyBob);
    if (turkey.sliding) {
      // Low and flat, scooting under the blade.
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(ctx, 0, -16, 40, 15);
      ctx.fillStyle = PALETTE.tail[1];
      for (let i = 0; i < 3; i += 1) {
        ctx.save();
        ctx.translate(-34, -18);
        ctx.rotate(-0.7 - i * 0.35);
        ellipse(ctx, -14, 0, 18, 6);
        ctx.restore();
      }
      ctx.fillStyle = PALETTE.head;
      ellipse(ctx, 34, -20, 12, 10);
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(44, -22);
      ctx.lineTo(56, -18);
      ctx.lineTo(44, -15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#222';
      ellipse(ctx, 36, -23, 2.4, 2.4);
    } else {
      const airTilt = turkey.grounded ? 0 : -0.18;
      ctx.rotate(airTilt);
      // Tail fan, fanned out behind.
      for (let i = 0; i < 5; i += 1) {
        const angle = -2.2 + i * 0.32 + Math.sin(state.time * 3 + i) * 0.04;
        ctx.save();
        ctx.translate(-26, -34);
        ctx.rotate(angle);
        ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
        ellipse(ctx, -26, 0, 30, 9);
        ctx.restore();
      }
      // Legs.
      ctx.strokeStyle = '#e8a33c';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      if (turkey.grounded) {
        ctx.beginPath();
        ctx.moveTo(-6, -18);
        ctx.lineTo(-6 + legSwing, 0);
        ctx.moveTo(8, -18);
        ctx.lineTo(8 - legSwing, 0);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-6, -18);
        ctx.lineTo(-14, -4);
        ctx.moveTo(8, -18);
        ctx.lineTo(16, -6);
        ctx.stroke();
      }
      // Body.
      ctx.fillStyle = PALETTE.turkeyBody;
      ellipse(ctx, 0, -38, 34, 30);
      ctx.fillStyle = PALETTE.turkeyLight;
      ellipse(ctx, 6, -30, 22, 18);
      // Wing, flapping with the run.
      const flap = running ? Math.sin(turkey.runPhase * 2) * 0.25 : 0;
      ctx.save();
      ctx.translate(-4, -40);
      ctx.rotate(-0.5 - flap);
      ctx.fillStyle = PALETTE.turkeyDark;
      ellipse(ctx, 0, 0, 22, 11);
      ctx.restore();
      // Head, beak, wattle, eye.
      ctx.fillStyle = PALETTE.head;
      ellipse(ctx, 26, -66, 14, 13);
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(38, -70);
      ctx.lineTo(52, -64);
      ctx.lineTo(38, -60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.wattle;
      ctx.beginPath();
      ctx.moveTo(34, -58);
      ctx.quadraticCurveTo(40, -46, 34, -44);
      ctx.quadraticCurveTo(30, -50, 34, -58);
      ctx.fill();
      ctx.fillStyle = '#222';
      ellipse(ctx, 30, -70, 2.6, 2.6);
      ctx.fillStyle = '#fff';
      ellipse(ctx, 31, -71, 1, 1);
    }
    ctx.restore();
    // Shield ring.
    if (turkey.shield) {
      ctx.strokeStyle = 'rgba(255, 248, 236, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 44, 52 + Math.sin(state.time * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFarmer(state) {
    const turkey = state.turkey;
    const gap = state.farmerGap;
    const x = TURKEY.x - gap - 40;
    if (x < -90) return;
    const y = FIELD.groundY;
    const legSwing = Math.sin(turkey.runPhase * 2 + 0.6) * 16;
    const caught = state.over === 'caught';
    ctx.save();
    ctx.translate(x, y);
    if (caught) ctx.rotate(0.08);
    // Legs and boots.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -46);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(10, -46);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();
    // Overalls over a red shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -24, -104, 48, 52, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-20, -62, 40, 18);
    ctx.fillRect(-20, -62, 8, 44);
    ctx.fillRect(12, -62, 8, 44);
    // Arms: one pumping, one waving a pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-20, -96);
    ctx.lineTo(-34, -70 + legSwing * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, -96);
    ctx.lineTo(44, -140);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (const prong of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(44 + prong, -140);
      ctx.lineTo(44 + prong, -158);
      ctx.stroke();
    }
    // Head with a straw hat and a very determined moustache.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 0, -118, 16, 15);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 0, -130, 24, 7);
    ctx.fillRect(-12, -146, 24, 16);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-12, -134, 24, 4);
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.moveTo(-10, -112);
    ctx.lineTo(0, -108);
    ctx.lineTo(10, -112);
    ctx.lineTo(10, -108);
    ctx.lineTo(0, -104);
    ctx.lineTo(-10, -108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#222';
    ellipse(ctx, -6, -120, 2.2, 2.2);
    ellipse(ctx, 6, -120, 2.2, 2.2);
    // Angry brows.
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -126);
    ctx.lineTo(-2, -123);
    ctx.moveTo(10, -126);
    ctx.lineTo(2, -123);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(state, best, muted) {
    ctx.textBaseline = 'alphabetic';
    // Score panel, top left.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 20, 18, 250, 74, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('SCORE', 36, 42);
    ctx.font = `800 30px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText(String(Math.floor(state.score)), 36, 76);
    ctx.font = `600 14px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillStyle = 'rgba(255, 248, 236, 0.75)';
    ctx.fillText(`BEST ${Math.floor(Math.max(best, state.score))}`, 170, 42);
    ctx.fillText(`CORN ${state.corn}`, 170, 66);

    // Distance bar, top centre, with the woods at the end.
    const barX = 430;
    const barWidth = 420;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, barX - 14, 18, barWidth + 28, 74, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${'Trebuchet MS'}, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(STAGES[state.stageIndex].name, barX + barWidth / 2, 42);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 248, 236, 0.3)';
    roundRect(ctx, barX, 54, barWidth, 12, 6);
    ctx.fill();
    const progress = Math.min(1, state.distance / 1000);
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, barX, 54, barWidth * progress, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#5f9e4d';
    ctx.beginPath();
    ctx.moveTo(barX + barWidth - 2, 48);
    ctx.lineTo(barX + barWidth - 12, 66);
    ctx.lineTo(barX + barWidth + 8, 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(barX + barWidth - 5, 66, 6, 6);
    ctx.font = `700 14px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${Math.floor(state.distance)} m to the woods`, barX + 4, 86);

    // Hearts, top right.
    const heartX = FIELD.width - 30;
    for (let i = 0; i < 3; i += 1) {
      const x = heartX - i * 44;
      const filled = i < state.lives;
      ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
      ctx.beginPath();
      ctx.moveTo(x, 52);
      ctx.bezierCurveTo(x - 16, 36, x - 26, 48, x, 66);
      ctx.bezierCurveTo(x + 26, 48, x + 16, 36, x, 52);
      ctx.fill();
    }
    if (state.turkey.shield) {
      // A little feather shield beside the hearts.
      ctx.fillStyle = '#fff8ec';
      ctx.beginPath();
      ctx.moveTo(FIELD.width - 158, 40);
      ctx.lineTo(FIELD.width - 138, 40);
      ctx.lineTo(FIELD.width - 138, 54);
      ctx.quadraticCurveTo(FIELD.width - 148, 68, FIELD.width - 158, 54);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8a33c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(FIELD.width - 148, 44);
      ctx.lineTo(FIELD.width - 148, 58);
      ctx.stroke();
    }

    // Farmer meter, bottom left: how close the farmer is.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 20, FIELD.height - 52, 250, 34, 10);
    ctx.fill();
    const closeness = 1 - (state.farmerGap - 34) / (170 - 34);
    ctx.fillStyle = closeness > 0.66 ? '#e5534b' : closeness > 0.33 ? '#f2a65a' : '#7da05c';
    roundRect(ctx, 108, FIELD.height - 42, 140 * closeness, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('FARMER', 32, FIELD.height - 30);
    // A tiny straw hat at the end of the bar: the farmer himself.
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 256, FIELD.height - 32, 12, 4);
    ctx.fillRect(250, FIELD.height - 40, 12, 7);

    // Hints, bottom right.
    ctx.fillStyle = 'rgba(58, 36, 21, 0.6)';
    ctx.font = `600 13px ${'Trebuchet MS'}, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(`P pause · M ${muted ? 'unmute' : 'mute'}`, FIELD.width - 20, FIELD.height - 24);
    ctx.textAlign = 'left';

    // Early-run control hint.
    if (state.time < 7 && state.distance < 60) {
      ctx.fillStyle = 'rgba(58, 36, 21, 0.75)';
      const hint = 'SPACE / CLICK — jump · ↓ — slide under the knife';
      ctx.font = `700 17px ${'Trebuchet MS'}, sans-serif`;
      const width = ctx.measureText(hint).width;
      roundRect(ctx, (FIELD.width - width) / 2 - 14, 108, width + 28, 36, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(hint, FIELD.width / 2, 132);
      ctx.textAlign = 'left';
    }
  }

  function drawPanel(x, y, width, height) {
    ctx.fillStyle = 'rgba(30, 18, 10, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, width, height, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    drawPanel(340, 108, 600, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = `800 64px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('GOBBLE RUN', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('— A TURKEY ESCAPE —', FIELD.width / 2, 228);
    ctx.font = `600 18px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    ctx.fillText('Thanksgiving is coming. The farmer is hungry.', FIELD.width / 2, 272);
    ctx.fillText('Outrun him through the farmyard, the barn', FIELD.width / 2, 300);
    ctx.fillText('and the kitchen — and reach the woods!', FIELD.width / 2, 328);
    ctx.font = `700 17px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('SPACE / CLICK — jump · ↓ — slide under the knife', FIELD.width / 2, 378);
    ctx.fillText('Grab corn for points · a feather blocks one hit', FIELD.width / 2, 404);
    const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 24px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 462);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.font = `600 16px ${'Trebuchet MS'}, sans-serif`;
      ctx.fillStyle = 'rgba(255, 248, 236, 0.75)';
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 512);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    drawPanel(440, 250, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.font = `600 18px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    ctx.fillText('Press P or click to keep running', FIELD.width / 2, 378);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    const escaped = state.over === 'escaped';
    drawPanel(340, 120, 600, 430);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#8fd97a' : '#ff8a7a';
    ctx.font = `800 58px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 200);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 19px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText(
      escaped
        ? 'You made it to the woods. Thanksgiving is cancelled — for you.'
        : 'The farmer got you… dinner is served. Gobble gobble.',
      FIELD.width / 2,
      244,
    );
    ctx.font = `700 22px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText(`SCORE  ${Math.floor(state.score)}`, FIELD.width / 2, 300);
    ctx.font = `600 18px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillStyle = 'rgba(255, 248, 236, 0.85)';
    ctx.fillText(`Distance  ${Math.floor(state.distance)} m  ·  Corn  ${state.corn}`, FIELD.width / 2, 336);
    ctx.fillText(`Best score  ${Math.floor(Math.max(best, state.score))}`, FIELD.width / 2, 366);
    const blink = 0.6 + 0.4 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 22px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 428);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255, 248, 236, 0.6)';
    ctx.font = `600 15px ${'Trebuchet MS'}, sans-serif`;
    ctx.fillText(escaped ? 'The woods are safe. Run it back for a better score!' : 'Tip: slide under the swinging knife, jump the oven.', FIELD.width / 2, 500);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, muted) {
    fit();
    // The page is dark around the letterbox; paint the field's own backdrop first.
    ctx.fillStyle = '#241708';
    ctx.fillRect(-200, -200, FIELD.width + 400, FIELD.height + 400);
    drawBackground(state);
    drawLeaves(state);
    for (const pickup of state.pickups) drawCorn(pickup, state);
    for (const obstacle of state.obstacles) drawObstacle(obstacle, state);
    drawParticles(state);
    drawFarmer(state);
    drawTurkey(state, screen);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best, muted);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(229, 83, 75, ${Math.min(0.35, state.flash)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize };
}
