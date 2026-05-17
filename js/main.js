const canvas = document.getElementById("ambientCanvas");
const ctx = canvas.getContext("2d", { alpha: true });
const app = document.getElementById("app");
const heartWrap = document.getElementById("heartWrap");
const revealBtn = document.getElementById("revealBtn");
const replayBtn = document.getElementById("replayBtn");

const CONFIG = {
  dprLimit: 2,
  orbitParticles: 112,
  motes: 78,
  petalsDesktop: 36,
  petalsMobile: 24,
  petalsRevealed: 22,
  burstParticles: 150,
  reducedMotionScale: 0.45,
  colors: {
    orbit: ["#fff9ff", "#decfff", "#b99cff", "#8f6cff"],
    petal: ["rgba(238,229,255,", "rgba(224,207,255,", "rgba(249,241,255,"],
    mote: "rgba(216, 202, 255,"
  }
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const motionScale = prefersReducedMotion ? CONFIG.reducedMotionScale : 1;

const state = {
  width: 0,
  height: 0,
  dpr: 1,
  revealed: false,
  lastTime: 0,
  petals: [],
  orbit: [],
  motes: [],
  bursts: []
};

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function resizeCanvas() {
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  state.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.dprLimit);
  canvas.width = Math.floor(state.width * state.dpr);
  canvas.height = Math.floor(state.height * state.dpr);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
}

function getHeartCenter() {
  const rect = heartWrap.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    size: Math.max(rect.width, rect.height)
  };
}

function createPetal(fromTop = false) {
  const mobile = state.width < 760;
  const size = random(mobile ? 7 : 8, mobile ? 16 : 20);

  return {
    x: random(-state.width * 0.1, state.width * 1.1),
    y: fromTop ? random(-state.height, -30) : random(-40, state.height + 40),
    size,
    vx: random(-0.32, 0.28) * motionScale,
    vy: random(0.34, 0.9) * motionScale,
    sway: random(16, 48),
    phase: random(0, Math.PI * 2),
    spin: random(-0.018, 0.018) * motionScale,
    angle: random(0, Math.PI * 2),
    alpha: random(0.42, 0.84),
    color: pick(CONFIG.colors.petal)
  };
}

function createMote() {
  return {
    x: random(0, state.width),
    y: random(0, state.height),
    size: random(0.7, 2.4),
    vx: random(-0.08, 0.08) * motionScale,
    vy: random(-0.04, 0.08) * motionScale,
    pulse: random(0, Math.PI * 2),
    alpha: random(0.18, 0.58)
  };
}

function createOrbitParticle(index) {
  const band = index % 3;
  return {
    angle: random(0, Math.PI * 2),
    speed: random(0.0028, 0.007) * (band === 1 ? -1 : 1) * motionScale,
    radiusRatio: random(1.05 + band * 0.16, 1.62 + band * 0.16),
    oval: random(0.52, 0.76),
    size: random(1, 2.8),
    alpha: random(0.34, 0.9),
    color: pick(CONFIG.colors.orbit),
    lift: random(-10, 12)
  };
}

function seedScene() {
  const petalCount = state.width < 760 ? CONFIG.petalsMobile : CONFIG.petalsDesktop;
  state.petals = Array.from({ length: petalCount }, () => createPetal(false));
  state.motes = Array.from({ length: CONFIG.motes }, createMote);
  state.orbit = Array.from({ length: CONFIG.orbitParticles }, (_, index) =>
    createOrbitParticle(index)
  );
}

function drawPetal(petal, dt) {
  petal.phase += 0.018 * dt * motionScale;
  petal.angle += petal.spin * dt;
  petal.x += (petal.vx + Math.sin(petal.phase) * 0.22) * dt;
  petal.y += petal.vy * dt;

  if (petal.y > state.height + 48 || petal.x < -90 || petal.x > state.width + 90) {
    Object.assign(petal, createPetal(true));
  }

  ctx.save();
  ctx.translate(petal.x + Math.sin(petal.phase) * petal.sway, petal.y);
  ctx.rotate(petal.angle);
  ctx.scale(1, 0.62 + Math.sin(petal.phase) * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, -petal.size * 0.62);
  ctx.bezierCurveTo(
    petal.size * 0.48,
    -petal.size * 0.52,
    petal.size * 0.62,
    petal.size * 0.24,
    0,
    petal.size * 0.72
  );
  ctx.bezierCurveTo(
    -petal.size * 0.66,
    petal.size * 0.24,
    -petal.size * 0.44,
    -petal.size * 0.52,
    0,
    -petal.size * 0.62
  );
  ctx.fillStyle = `${petal.color}${petal.alpha})`;
  ctx.shadowColor = "rgba(213, 192, 255, 0.42)";
  ctx.shadowBlur = 9;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -petal.size * 0.35);
  ctx.quadraticCurveTo(petal.size * 0.12, 0, 0, petal.size * 0.48);
  ctx.strokeStyle = `rgba(255, 255, 255, ${petal.alpha * 0.28})`;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}

function drawMote(mote, dt) {
  mote.x += mote.vx * dt;
  mote.y += mote.vy * dt;
  mote.pulse += 0.018 * dt;

  if (mote.x < -10) mote.x = state.width + 10;
  if (mote.x > state.width + 10) mote.x = -10;
  if (mote.y < -10) mote.y = state.height + 10;
  if (mote.y > state.height + 10) mote.y = -10;

  const alpha = mote.alpha * (0.62 + Math.sin(mote.pulse) * 0.32);
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
  ctx.fillStyle = `${CONFIG.colors.mote} ${alpha})`;
  ctx.fill();
}

function drawOrbitParticle(particle, center, dt) {
  particle.angle += particle.speed * dt;

  const revealLift = state.revealed ? 0.82 : 1;
  const radius = center.size * particle.radiusRatio * revealLift;
  const x = center.x + Math.cos(particle.angle) * radius;
  const y =
    center.y +
    Math.sin(particle.angle) * radius * particle.oval +
    Math.sin(particle.angle * 2) * 8 +
    particle.lift;
  const depth = 0.72 + Math.sin(particle.angle) * 0.28;
  const size = particle.size * (state.revealed ? 1.2 : 1) * depth;
  const alpha = Math.min(1, particle.alpha * (state.revealed ? 1.28 : 1) * depth);

  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = particle.color;
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgba(195, 164, 255, 0.75)";
  ctx.shadowBlur = state.revealed ? 14 : 9;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function spawnBurst() {
  const center = getHeartCenter();
  for (let i = 0; i < CONFIG.burstParticles; i += 1) {
    const angle = random(0, Math.PI * 2);
    const speed = random(1.4, 5.6) * motionScale;
    state.bursts.push({
      x: center.x,
      y: center.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: random(58, 96),
      maxLife: 96,
      size: random(1.2, 3.8),
      color: pick(CONFIG.colors.orbit)
    });
  }
}

function drawBurstParticle(particle, dt) {
  particle.life -= dt;
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 0.986;
  particle.vy *= 0.986;

  const alpha = Math.max(particle.life / particle.maxLife, 0);
  ctx.beginPath();
  ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
  ctx.fillStyle = particle.color;
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgba(230, 218, 255, 0.9)";
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function increasePetals() {
  for (let i = 0; i < CONFIG.petalsRevealed; i += 1) {
    state.petals.push(createPetal(true));
  }
}

function render(time = 0) {
  const dt = Math.min((time - state.lastTime) / 16.67 || 1, 2.2);
  state.lastTime = time;
  ctx.clearRect(0, 0, state.width, state.height);

  for (const mote of state.motes) drawMote(mote, dt);

  const center = getHeartCenter();
  for (const particle of state.orbit) drawOrbitParticle(particle, center, dt);
  for (const petal of state.petals) drawPetal(petal, dt);

  state.bursts = state.bursts.filter((particle) => particle.life > 0);
  for (const particle of state.bursts) drawBurstParticle(particle, dt);

  requestAnimationFrame(render);
}

function revealConfession() {
  if (state.revealed) return;
  state.revealed = true;
  app.classList.add("revealed");
  revealBtn.hidden = true;
  replayBtn.hidden = false;
  increasePetals();
  spawnBurst();
}

function replay() {
  state.revealed = false;
  app.classList.remove("revealed");
  revealBtn.hidden = false;
  replayBtn.hidden = true;
  state.bursts = [];
  seedScene();
}

function init() {
  resizeCanvas();
  seedScene();
  requestAnimationFrame(render);
}

window.addEventListener("resize", () => {
  resizeCanvas();
  seedScene();
});

revealBtn.addEventListener("click", revealConfession);
replayBtn.addEventListener("click", replay);

init();
