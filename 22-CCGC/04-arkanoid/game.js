const CANVAS = { width: 480, height: 640 };
const MAX_DELTA_SECONDS = 1 / 30;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'start',
  lives: 3,
  score: 0,
  paddle: { x: 192, y: 600, w: 96, h: 14, speed: 420 },
  ball: { x: 0, y: 0, size: 12, vx: 0, vy: 0, speed: 360 },
  blocks: [],
  explosions: [],
  particles: [],
  soundEnabled: true,
  keys: { left: false, right: false },
};

const POINTS_PER_BLOCK = 10;
const BLOCK_EXPLOSION_DURATION_MS = 300;
const PARTICLES_PER_BLOCK = 8;
const PARTICLE_LIFETIME_MS = 500;
const PARTICLE_SIZE = 3;
const PARTICLE_SPEED = { min: 60, max: 160 };
const PARTICLE_GRAVITY = 600;
const PARTICLE_COLORS = {
  red: '#e53935',
  yellow: '#fdd835',
  cyan: '#00bcd4',
  magenta: '#d500f9',
  hotpink: '#ff4081',
  green: '#43a047',
};
const BREAK_SOUND = new Audio('assets/sounds/break-sound.mp3');
const BLOCK = { width: 32, height: 16, columns: 15, top: 64 };
const ROW_COLORS = ['red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green'];

function createBlocks() {
  const blocks = [];
  ROW_COLORS.forEach((color, row) => {
    for (let column = 0; column < BLOCK.columns; column++) {
      blocks.push({
        x: column * BLOCK.width,
        y: BLOCK.top + row * BLOCK.height,
        w: BLOCK.width,
        h: BLOCK.height,
        color,
        alive: true,
      });
    }
  });
  return blocks;
}

state.blocks = createBlocks();

let lastTimestamp = 0;

const PAUSE_KEYS = ['KeyP', 'Escape'];
const SOUND_TOGGLE_KEY = 'KeyM';
const KEY_BINDINGS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

function setKey(event, pressed) {
  const direction = KEY_BINDINGS[event.code];
  if (!direction) return;
  state.keys[direction] = pressed;
  event.preventDefault();
}

window.addEventListener('keydown', (event) => {
  setKey(event, true);
  if (event.repeat) return;
  if (event.code === 'Space') {
    handleActionKey();
    event.preventDefault();
  } else if (PAUSE_KEYS.includes(event.code)) {
    togglePause();
    event.preventDefault();
  } else if (event.code === SOUND_TOGGLE_KEY) {
    toggleSound();
    event.preventDefault();
  }
});
window.addEventListener('keyup', (event) => setKey(event, false));
window.addEventListener('blur', () => {
  state.keys.left = false;
  state.keys.right = false;
});

function movePaddle(dt) {
  const { paddle, keys } = state;
  const direction = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  paddle.x += direction * paddle.speed * dt;
  paddle.x = Math.max(0, Math.min(CANVAS.width - paddle.w, paddle.x));
}

const LAUNCH_ANGLE_FROM_VERTICAL = Math.PI / 6;

function placeBallOnPaddle() {
  const { ball, paddle } = state;
  ball.x = paddle.x + (paddle.w - ball.size) / 2;
  ball.y = paddle.y - ball.size;
}

function launchBall() {
  const { ball } = state;
  ball.vx = ball.speed * Math.sin(LAUNCH_ANGLE_FROM_VERTICAL);
  ball.vy = -ball.speed * Math.cos(LAUNCH_ANGLE_FROM_VERTICAL);
}

function resetGame() {
  state.lives = 3;
  state.score = 0;
  state.blocks = createBlocks();
  state.explosions = [];
  state.particles = [];
  state.paddle.x = (CANVAS.width - state.paddle.w) / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.phase = 'ready';
  placeBallOnPaddle();
}

function togglePause() {
  if (state.phase === 'playing') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'playing';
}

function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
}

function handleActionKey() {
  if (state.phase === 'start') {
    state.phase = 'ready';
    placeBallOnPaddle();
  } else if (state.phase === 'ready') {
    state.phase = 'playing';
    launchBall();
  } else if (state.phase === 'gameover' || state.phase === 'won') {
    resetGame();
  }
}

function bounceBallOnPaddle(previousBottom) {
  const { ball, paddle } = state;
  const descending = ball.vy > 0;
  const crossedPaddleTop = previousBottom <= paddle.y && ball.y + ball.size >= paddle.y;
  const overlapsHorizontally = ball.x + ball.size > paddle.x && ball.x < paddle.x + paddle.w;
  if (descending && crossedPaddleTop && overlapsHorizontally) {
    ball.y = paddle.y - ball.size;
    ball.vy = -Math.abs(ball.vy);
  }
}

function overlapsBlock(ball, block) {
  return (
    ball.x < block.x + block.w &&
    ball.x + ball.size > block.x &&
    ball.y < block.y + block.h &&
    ball.y + ball.size > block.y
  );
}

function bounceBallOffBlock(ball, block) {
  const penetrationX = Math.min(ball.x + ball.size - block.x, block.x + block.w - ball.x);
  const penetrationY = Math.min(ball.y + ball.size - block.y, block.y + block.h - ball.y);
  const ballCenterX = ball.x + ball.size / 2;
  const ballCenterY = ball.y + ball.size / 2;
  const blockCenterX = block.x + block.w / 2;
  const blockCenterY = block.y + block.h / 2;

  if (penetrationX < penetrationY) {
    const direction = ballCenterX < blockCenterX ? -1 : 1;
    ball.x += direction * penetrationX;
    ball.vx = direction * Math.abs(ball.vx);
  } else {
    const direction = ballCenterY < blockCenterY ? -1 : 1;
    ball.y += direction * penetrationY;
    ball.vy = direction * Math.abs(ball.vy);
  }
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function spawnParticles(block) {
  const centerX = block.x + block.w / 2;
  const centerY = block.y + block.h / 2;
  for (let index = 0; index < PARTICLES_PER_BLOCK; index++) {
    const angle = randomBetween(0, Math.PI * 2);
    const speed = randomBetween(PARTICLE_SPEED.min, PARTICLE_SPEED.max);
    state.particles.push({
      x: centerX,
      y: centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: PARTICLE_COLORS[block.color],
      elapsedMs: 0,
    });
  }
}

function playBreakSound() {
  if (!state.soundEnabled) return;
  const sound = BREAK_SOUND.cloneNode();
  sound.play().catch(() => {});
}

function collideBallWithBlocks() {
  const { ball, blocks } = state;
  const hitBlock = blocks.find((block) => block.alive && overlapsBlock(ball, block));
  if (!hitBlock) return;
  hitBlock.alive = false;
  state.score += POINTS_PER_BLOCK;
  state.explosions.push({ x: hitBlock.x, y: hitBlock.y, color: hitBlock.color, elapsedMs: 0 });
  spawnParticles(hitBlock);
  playBreakSound();
  if (state.blocks.every((block) => !block.alive)) state.phase = 'won';
  bounceBallOffBlock(ball, hitBlock);
}

function loseLife() {
  state.lives = Math.max(0, state.lives - 1);
  state.ball.vx = 0;
  state.ball.vy = 0;
  if (state.lives === 0) {
    state.phase = 'gameover';
    return;
  }
  state.phase = 'ready';
  placeBallOnPaddle();
}

function moveBall(dt) {
  const { ball } = state;
  const previousBottom = ball.y + ball.size;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x < 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x + ball.size > CANVAS.width) {
    ball.x = CANVAS.width - ball.size;
    ball.vx = -Math.abs(ball.vx);
  }

  if (ball.y < 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
  }

  bounceBallOnPaddle(previousBottom);
  collideBallWithBlocks();

  if (ball.y > CANVAS.height) loseLife();
}

function advanceExplosions(dtMs) {
  state.explosions.forEach((explosion) => {
    explosion.elapsedMs += dtMs;
  });
  state.explosions = state.explosions.filter((explosion) => explosion.elapsedMs < BLOCK_EXPLOSION_DURATION_MS);
}

function advanceParticles(dt, dtMs) {
  state.particles.forEach((particle) => {
    particle.vy += PARTICLE_GRAVITY * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.elapsedMs += dtMs;
  });
  state.particles = state.particles.filter((particle) => particle.elapsedMs < PARTICLE_LIFETIME_MS);
}

function advanceEffects(dt) {
  const dtMs = dt * 1000;
  advanceExplosions(dtMs);
  advanceParticles(dt, dtMs);
}

function update(dt) {
  if (state.phase !== 'paused') advanceEffects(dt);
  const paddleCanMove = state.phase === 'start' || state.phase === 'ready' || state.phase === 'playing';
  if (paddleCanMove) movePaddle(dt);
  if (state.phase === 'ready') placeBallOnPaddle();
  if (state.phase === 'playing') moveBall(dt);
}

function drawPaddle() {
  const { paddle } = state;
  drawSprite(ctx, 'paddle', paddle.x, paddle.y, paddle.w, paddle.h);
}

function drawHud() {
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`PUNTOS ${state.score}`, 12, 24);
  ctx.textAlign = 'right';
  ctx.fillText(`VIDAS ${state.lives}`, CANVAS.width - 12, 24);
  if (!state.soundEnabled) {
    ctx.textAlign = 'center';
    ctx.fillText('SILENCIO', CANVAS.width / 2, 24);
  }
}

const OVERLAY_MESSAGES = {
  start: () => ['ARKANOID', 'Espacio para empezar', 'M: sonido'],
  paused: () => ['PAUSA', 'P o Esc para continuar'],
  gameover: () => ['GAME OVER', `Puntuación: ${state.score}`, 'Espacio para reiniciar'],
  won: () => ['¡VICTORIA!', `Puntuación: ${state.score}`, 'Espacio para reiniciar'],
};

function drawOverlay() {
  const buildMessage = OVERLAY_MESSAGES[state.phase];
  if (!buildMessage) return;
  const [title, ...details] = buildMessage();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px monospace';
  ctx.fillText(title, CANVAS.width / 2, CANVAS.height / 2 - 30);
  ctx.font = '18px monospace';
  details.forEach((line, index) => {
    ctx.fillText(line, CANVAS.width / 2, CANVAS.height / 2 + 20 + index * 28);
  });
}

function drawBlocks() {
  state.blocks.forEach((block) => {
    if (!block.alive) return;
    drawSprite(ctx, `block_${block.color}`, block.x, block.y, block.w, block.h);
  });
}

function drawExplosions() {
  state.explosions.forEach((explosion) => {
    const frames = EXPLOSION_FRAMES[explosion.color];
    const progress = explosion.elapsedMs / BLOCK_EXPLOSION_DURATION_MS;
    const frameIndex = Math.min(frames.length - 1, Math.floor(progress * frames.length));
    drawFrame(ctx, frames[frameIndex], explosion.x, explosion.y, BLOCK.width, BLOCK.height);
  });
}

function drawParticles() {
  ctx.save();
  state.particles.forEach((particle) => {
    ctx.globalAlpha = 1 - particle.elapsedMs / PARTICLE_LIFETIME_MS;
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - PARTICLE_SIZE / 2, particle.y - PARTICLE_SIZE / 2, PARTICLE_SIZE, PARTICLE_SIZE);
  });
  ctx.restore();
}

function drawBall() {
  const { ball } = state;
  drawSprite(ctx, 'ball', ball.x, ball.y, ball.size, ball.size);
}

function draw() {
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  drawHud();
  drawBlocks();
  drawExplosions();
  drawParticles();
  drawPaddle();
  if (state.phase !== 'start') drawBall();
  drawOverlay();
}

function frame(timestamp) {
  const dt = Math.min((timestamp - lastTimestamp) / 1000, MAX_DELTA_SECONDS);
  lastTimestamp = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function startLoop() {
  lastTimestamp = performance.now();
  requestAnimationFrame(frame);
}

loadSpritesheet(startLoop);
