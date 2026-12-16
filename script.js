/* FRESNEL ABACUS — COMMIT 20: HIGH SCORE & SAVED PROGRESS */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const introScreen = document.getElementById("introScreen");
const tutorialScreen = document.getElementById("tutorialScreen");
const gameArea = document.getElementById("gameArea");
const startButton = document.getElementById("startButton");
const howToPlayButton = document.getElementById("howToPlayButton");
const tutorialBackButton = document.getElementById("tutorialBackButton");

const levels = [
  {
    name: "THE FIRST BEACON",
    target: [2, 4, 3, 5],
    time: 90,
    sky: ["#17445c", "#0c3045", "#071d30"],
    glow: "#f4d69a",
    sea: "#12475a",
    weather: "calm"
  },
  {
    name: "THE COASTAL WATCH",
    target: [5, 2, 6, 3],
    time: 85,
    sky: ["#704c49", "#382f43", "#111f35"],
    glow: "#ffc47d",
    sea: "#244052",
    weather: "sunset"
  },
  {
    name: "THE STORM APPROACHES",
    target: [7, 4, 2, 6],
    time: 80,
    sky: ["#27394a", "#172b3a", "#071722"],
    glow: "#a9cbd7",
    sea: "#102e40",
    weather: "storm"
  },
  {
    name: "THE FOGBOUND CHANNEL",
    target: [3, 8, 5, 7],
    time: 75,
    sky: ["#71868b", "#344d5a", "#142b3a"],
    glow: "#e1e6d8",
    sea: "#294c59",
    weather: "fog"
  },
  {
    name: "THE FINAL LENS",
    target: [8, 3, 9, 5],
    time: 70,
    sky: ["#151e46", "#101c38", "#061522"],
    glow: "#f9e3a8",
    sea: "#102b48",
    weather: "night"
  }
];

let levelIndex = 0;
let values = [];
let selectedColumn = 0;
let score = 0;
let timeLeft = 0;
let lastTime = 0;
let gameState = "intro";
let animationTime = 0;
let soundEnabled = true;
let audioContext = null;
let canvasWidth = 800;
let canvasHeight = 600;

/* COMMIT 20: SAVED RECORD SYSTEM */

const RECORD_KEY = "fresnelAbacusRecords";

let bestScore = 0;
let highestLevelReached = 1;

function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECORD_KEY));

    if (saved && typeof saved === "object") {
      bestScore = Math.max(0, Number(saved.bestScore) || 0);
      highestLevelReached = Math.min(
        5,
        Math.max(1, Number(saved.highestLevelReached) || 1)
      );
    }
  } catch (error) {
    bestScore = 0;
    highestLevelReached = 1;
  }
}

function saveRecords() {
  try {
    localStorage.setItem(RECORD_KEY, JSON.stringify({
      bestScore,
      highestLevelReached
    }));
  } catch (error) {
    // The game continues if browser storage is unavailable.
  }
}

function updateRecords() {
  let changed = false;

  if (score > bestScore) {
    bestScore = score;
    changed = true;
  }

  if (levelIndex + 1 > highestLevelReached) {
    highestLevelReached = levelIndex + 1;
    changed = true;
  }

  if (changed) saveRecords();
}

loadRecords();

/* CELEBRATION PARTICLES */

let celebrationParticles = [];

function createCelebrationBurst() {
  celebrationParticles = [];

  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2;

  const colors = [
    "#ffe7ae", "#f2c879", "#ffffff",
    "#8ed8e5", "#d9b878", "#b5e5df"
  ];

  for (let i = 0; i < 100; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 230;

    celebrationParticles.push({
      x: centerX + (Math.random() - 0.5) * 100,
      y: centerY + (Math.random() - 0.5) * 60,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 45,
      size: 2 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
      decay: 0.45 + Math.random() * 0.45,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 7
    });
  }
}

function updateCelebrationParticles(delta) {
  celebrationParticles = celebrationParticles.filter(particle => {
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vy += 115 * delta;
    particle.vx *= 0.985;
    particle.rotation += particle.spin * delta;
    particle.life -= particle.decay * delta;
    return particle.life > 0;
  });
}

function drawCelebrationParticles() {
  ctx.save();

  celebrationParticles.forEach(particle => {
    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 12;

    ctx.fillRect(
      -particle.size / 2,
      -particle.size / 2,
      particle.size,
      particle.size * 1.8
    );

    ctx.restore();
  });

  ctx.restore();
}

/* PAUSE BUTTON */

const pauseButton = document.createElement("button");
pauseButton.id = "pauseButton";
pauseButton.textContent = "Ⅱ  PAUSE";
pauseButton.setAttribute("aria-label", "Pause game");

Object.assign(pauseButton.style, {
  position: "absolute",
  top: "12px",
  right: "12px",
  zIndex: "5",
  padding: "10px 16px",
  border: "1px solid rgba(242,217,165,.75)",
  borderRadius: "8px",
  color: "#f2d9a5",
  background: "rgba(7,28,43,.94)",
  fontSize: "11px",
  fontWeight: "700",
  letterSpacing: "1px",
  cursor: "pointer",
  display: "none",
  touchAction: "manipulation"
});

gameArea.appendChild(pauseButton);

function updatePauseButton() {
  if (gameState === "playing") {
    pauseButton.style.display = "block";
    pauseButton.textContent = "Ⅱ  PAUSE";
    pauseButton.setAttribute("aria-label", "Pause game");
  } else if (gameState === "paused") {
    pauseButton.style.display = "block";
    pauseButton.textContent = "▶  RESUME";
    pauseButton.setAttribute("aria-label", "Resume game");
  } else {
    pauseButton.style.display = "none";
  }
}

/* CANVAS SIZE */

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(320, rect.width || 800);
  const height = Math.max(420, rect.height || 600);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  canvasWidth = width;
  canvasHeight = height;
  draw();
}

window.addEventListener("resize", resizeCanvas);

/* SOUND */

function playTone(frequency = 520, duration = 0.09) {
  if (!soundEnabled) return;

  try {
    audioContext = audioContext ||
      new (window.AudioContext || window.webkitAudioContext)();

    if (audioContext.state === "suspended") audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.07, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {}
}

function playCelebrationSound() {
  playTone(660, 0.18);
  setTimeout(() => playTone(820, 0.18), 140);
  setTimeout(() => playTone(1040, 0.28), 280);
}

/* TUTORIAL */

function showTutorial() {
  if (gameState !== "intro") return;
  introScreen.classList.add("hidden");
  tutorialScreen.classList.remove("hidden");
  playTone(580, 0.1);
}

function hideTutorial() {
  tutorialScreen.classList.add("hidden");
  introScreen.classList.remove("hidden");
  playTone(480, 0.1);
}

/* START AND RESET */

function startGame() {
  tutorialScreen.classList.add("hidden");
  introScreen.classList.add("hidden");
  gameArea.classList.remove("hidden");

  levelIndex = 0;
  score = 0;
  celebrationParticles = [];

  beginLevel();

  resizeCanvas();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
  playTone(660, 0.2);
}

function beginLevel() {
  values = [0, 0, 0, 0];
  selectedColumn = 0;
  timeLeft = levels[levelIndex].time;
  gameState = "playing";
  celebrationParticles = [];

  updateRecords();
  updatePauseButton();
  draw();
}

/* PAUSE AND RESUME */

function pauseGame() {
  if (gameState !== "playing") return;
  gameState = "paused";
  updatePauseButton();
  playTone(380, 0.12);
  draw();
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = "playing";
  lastTime = performance.now();
  updatePauseButton();
  playTone(620, 0.12);
  draw();
}

function togglePause() {
  if (gameState === "playing") pauseGame();
  else if (gameState === "paused") resumeGame();
}

pauseButton.addEventListener("click", togglePause);

/* GAME LOOP */

function gameLoop(timestamp) {
  const delta = Math.min((timestamp - lastTime) / 1000, 0.1);

  if (gameState === "playing") {
    timeLeft -= delta;
    animationTime += delta;

    if (timeLeft <= 0) {
      timeLeft = 0;
      gameState = "failed";
      updateRecords();
      updatePauseButton();
      playTone(160, 0.5);
    }
  } else {
    animationTime += delta;
  }

  updateCelebrationParticles(delta);
  draw();

  lastTime = timestamp;

  if (gameState !== "intro") {
    requestAnimationFrame(gameLoop);
  }
}

/* COLUMN ADJUSTMENTS */

function adjustColumn(amount) {
  if (gameState !== "playing") return;

  const next = Math.max(
    0,
    Math.min(12, values[selectedColumn] + amount)
  );

  if (next === values[selectedColumn]) return;

  values[selectedColumn] = next;
  score += 2;

  updateRecords();
  playTone(amount > 0 ? 560 : 420, 0.06);

  if (values.every((value, index) =>
    value === levels[levelIndex].target[index]
  )) {
    score += Math.ceil(timeLeft) * 5;

    updateRecords();

    gameState = "levelComplete";
    createCelebrationBurst();
    updatePauseButton();
    playCelebrationSound();
  }

  draw();
}

/* LEVEL PROGRESSION */

function nextLevel() {
  if (levelIndex < levels.length - 1) {
    levelIndex++;
    beginLevel();
    playTone(620, 0.15);
  } else {
    gameState = "complete";
    updateRecords();
    celebrationParticles = [];
    updatePauseButton();
    draw();
  }
}

function retryLevel() {
  if (gameState !== "failed") return;
  beginLevel();
  lastTime = performance.now();
  playTone(620, 0.18);
}

function replayExpedition() {
  levelIndex = 0;
  score = 0;
  celebrationParticles = [];

  gameArea.classList.remove("hidden");
  introScreen.classList.add("hidden");
  tutorialScreen.classList.add("hidden");

  beginLevel();
  lastTime = performance.now();
  updatePauseButton();
  playTone(660, 0.2);
}

function returnToIntro() {
  gameState = "intro";
  celebrationParticles = [];

  gameArea.classList.add("hidden");
  tutorialScreen.classList.add("hidden");
  introScreen.classList.remove("hidden");

  levelIndex = 0;
  score = 0;
  values = [];

  updatePauseButton();
  draw();
}

function handleEndAction(action) {
  if (action === "retry") retryLevel();
  else if (action === "replay") replayExpedition();
  else if (action === "menu") returnToIntro();
}

/* DRAWING UTILITIES */

function roundedRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);

  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }

  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/* UNIQUE LEVEL ENVIRONMENTS */

function drawBackground() {
  const theme = levels[levelIndex] || levels[0];

  const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  gradient.addColorStop(0, theme.sky[0]);
  gradient.addColorStop(0.58, theme.sky[1]);
  gradient.addColorStop(1, theme.sky[2]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  drawHorizon(theme);
  drawDistantLand(theme);
  drawSea(theme);
  drawAtmosphere(theme);
  drawBeaconGlow(theme);
}

function drawHorizon(theme) {
  const y = canvasHeight * 0.57;

  ctx.fillStyle = "rgba(4,15,25,.35)";
  ctx.fillRect(0, y, canvasWidth, canvasHeight - y);

  ctx.strokeStyle = theme.glow;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(canvasWidth, y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawDistantLand(theme) {
  const y = canvasHeight * 0.57;

  ctx.fillStyle = "rgba(4,19,29,.65)";
  ctx.beginPath();
  ctx.moveTo(0, y + 12);
  ctx.lineTo(canvasWidth * 0.12, y - 8);
  ctx.lineTo(canvasWidth * 0.22, y + 5);
  ctx.lineTo(canvasWidth * 0.35, y - 18);
  ctx.lineTo(canvasWidth * 0.47, y + 7);
  ctx.lineTo(canvasWidth * 0.62, y - 12);
  ctx.lineTo(canvasWidth * 0.76, y + 8);
  ctx.lineTo(canvasWidth * 0.9, y - 6);
  ctx.lineTo(canvasWidth, y + 10);
  ctx.lineTo(canvasWidth, canvasHeight);
  ctx.lineTo(0, canvasHeight);
  ctx.closePath();
  ctx.fill();

  const towerX = canvasWidth * 0.82;

  ctx.fillStyle = "rgba(5,17,26,.8)";
  ctx.fillRect(towerX, y - 65, 13, 65);
  ctx.fillRect(towerX - 5, y - 70, 23, 7);
  ctx.fillRect(towerX - 3, y - 78, 19, 9);

  ctx.fillStyle = theme.glow;
  ctx.globalAlpha = 0.7 + Math.sin(animationTime * 2) * 0.2;
  ctx.beginPath();
  ctx.arc(towerX + 6, y - 74, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawSea(theme) {
  const horizon = canvasHeight * 0.58;

  ctx.fillStyle = theme.sea;
  ctx.globalAlpha = 0.52;
  ctx.fillRect(0, horizon, canvasWidth, canvasHeight - horizon);
  ctx.globalAlpha = 1;

  for (let i = 0; i < 9; i++) {
    const y = horizon + 18 + i * 22;
    const offset = Math.sin(animationTime * 0.8 + i) * 18;

    ctx.beginPath();
    ctx.moveTo(-20 + offset, y);
    ctx.bezierCurveTo(
      canvasWidth * 0.25 + offset, y - 8,
      canvasWidth * 0.55 - offset, y + 8,
      canvasWidth + 20 + offset, y
    );

    ctx.strokeStyle = theme.glow;
    ctx.globalAlpha = 0.07 + i * 0.008;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}

function drawAtmosphere(theme) {
  const weather = theme.weather;

  for (let i = 0; i < 45; i++) {
    const x = (i * 137.5) % canvasWidth;
    const y = (i * 83.7) % (canvasHeight * 0.53);
    const twinkle = 0.25 + Math.sin(animationTime * 1.5 + i) * 0.2;

    ctx.fillStyle = theme.glow;
    ctx.globalAlpha = Math.max(0.04, twinkle);
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;

  if (weather === "sunset") {
    const sunX = canvasWidth * 0.22;
    const sunY = canvasHeight * 0.35;
    const sun = ctx.createRadialGradient(
      sunX, sunY, 5, sunX, sunY, 95
    );

    sun.addColorStop(0, "rgba(255,213,151,.75)");
    sun.addColorStop(0.35, "rgba(255,164,111,.2)");
    sun.addColorStop(1, "rgba(255,164,111,0)");

    ctx.fillStyle = sun;
    ctx.fillRect(sunX - 100, sunY - 100, 200, 200);

    ctx.fillStyle = "#ffd6a0";
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (weather === "storm") {
    ctx.strokeStyle = "rgba(190,218,230,.25)";
    ctx.lineWidth = 1;

    for (let i = 0; i < 65; i++) {
      const x = (i * 71 + animationTime * 110) % canvasWidth;
      const y = (i * 53 + animationTime * 180) % canvasHeight;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 17);
      ctx.stroke();
    }

    const flash = Math.max(0, Math.sin(animationTime * 1.7) - 0.94);

    if (flash > 0) {
      ctx.fillStyle = `rgba(190,220,240,${flash * 0.25})`;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
  }

  if (weather === "fog") {
    for (let i = 0; i < 5; i++) {
      const x = (
        (animationTime * 13 + i * 190) % (canvasWidth + 260)
      ) - 130;

      const y = canvasHeight * (0.25 + i * 0.12);

      const fog = ctx.createRadialGradient(
        x, y, 5, x, y, canvasWidth * 0.28
      );

      fog.addColorStop(0, "rgba(220,232,224,.12)");
      fog.addColorStop(1, "rgba(220,232,224,0)");

      ctx.fillStyle = fog;
      ctx.fillRect(x - 200, y - 70, 400, 140);
    }
  }

  if (weather === "night") {
    const moonX = canvasWidth * 0.78;
    const moonY = canvasHeight * 0.27;

    const halo = ctx.createRadialGradient(
      moonX, moonY, 3, moonX, moonY, 100
    );

    halo.addColorStop(0, "rgba(249,227,168,.35)");
    halo.addColorStop(1, "rgba(249,227,168,0)");

    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 100, moonY - 100, 200, 200);

    ctx.fillStyle = "#f3e6c4";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeaconGlow(theme) {
  const x = canvasWidth * 0.82;
  const y = canvasHeight * 0.45;
  const pulse = 0.6 + Math.sin(animationTime * 1.8) * 0.12;

  const glow = ctx.createRadialGradient(x, y, 2, x, y, 115);
  glow.addColorStop(0, `rgba(255,231,180,${pulse * 0.28})`);
  glow.addColorStop(1, "rgba(255,231,180,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(x - 115, y - 115, 230, 230);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(animationTime * 0.35) * 0.12);

  const beam = ctx.createLinearGradient(
    0, 0, -canvasWidth * 0.55, 0
  );

  beam.addColorStop(0, "rgba(255,235,185,.2)");
  beam.addColorStop(1, "rgba(255,235,185,0)");

  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-canvasWidth * 0.55, -38);
  ctx.lineTo(-canvasWidth * 0.55, 38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* FIVE-LEVEL TRACKER */

function drawProgressTracker() {
  const centerX = canvasWidth / 2;
  const trackerWidth = Math.min(canvasWidth - 100, 360);
  const startX = centerX - trackerWidth / 2;
  const lineY = 119;
  const spacing = trackerWidth / 4;

  ctx.textAlign = "center";
  ctx.font = "10px Arial";
  ctx.fillStyle = "#d0dce0";
  ctx.fillText("EXPEDITION PROGRESS", centerX, 105);

  ctx.strokeStyle = "rgba(220,190,135,0.3)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX, lineY);
  ctx.lineTo(startX + trackerWidth, lineY);
  ctx.stroke();

  ctx.strokeStyle = "#d8b878";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX, lineY);
  ctx.lineTo(startX + levelIndex / 4 * trackerWidth, lineY);
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    const x = startX + spacing * i;
    const completed = i < levelIndex;
    const current = i === levelIndex;

    ctx.beginPath();
    ctx.arc(x, lineY, current ? 8 : 6, 0, Math.PI * 2);

    ctx.fillStyle = completed ? "#e8c98d" :
      current ? "#fff0c6" : "#294b5c";

    ctx.fill();

    if (current) {
      ctx.strokeStyle = "rgba(255,224,160,0.8)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = current || completed ? "#e8c98d" : "#8ca7b1";
    ctx.font = current ? "bold 11px Arial" : "10px Arial";
    ctx.fillText(`${i + 1}`, x, lineY + 24);
  }
}

/* HEADER WITH SAVED RECORDS */

function drawHeader() {
  ctx.textAlign = "center";
  ctx.fillStyle = "#e8c98d";
  ctx.font = "bold 13px Georgia";
  ctx.fillText(
    "F R E S N E L   A B A C U S",
    canvasWidth / 2,
    32
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${canvasWidth < 420 ? 16 : 21}px Georgia`;
  ctx.fillText(
    levels[levelIndex].name,
    canvasWidth / 2,
    67
  );

  ctx.font = "13px Arial";
  ctx.fillStyle = "#d0dce0";
  ctx.fillText(
    `LEVEL ${levelIndex + 1} OF 5`,
    canvasWidth / 2,
    91
  );

  ctx.textAlign = "left";
  ctx.fillStyle = "#e8c98d";
  ctx.font = "bold 13px Arial";
  ctx.fillText(`SCORE ${score}`, 18, 35);

  ctx.fillStyle = "#c4d4d8";
  ctx.font = "10px Arial";
  ctx.fillText(`BEST ${bestScore}`, 18, 53);

  ctx.textAlign = "right";
  ctx.fillStyle = timeLeft < 15 ? "#ff8a78" : "#ffffff";
  ctx.font = "bold 13px Arial";
  ctx.fillText(`TIME ${Math.ceil(timeLeft)}s`, canvasWidth - 18, 35);

  ctx.fillStyle = "#c4d4d8";
  ctx.font = "10px Arial";
  ctx.fillText(
    `RECORD LEVEL ${highestLevelReached}/5`,
    canvasWidth - 18,
    53
  );

  drawProgressTracker();
}

/* ABACUS BOARD */

function drawAbacus() {
  const boardWidth = Math.min(canvasWidth - 36, 620);
  const left = (canvasWidth - boardWidth) / 2;
  const top = 160;
  const columnGap = boardWidth / 4;
  const columnWidth = Math.min(90, columnGap - 12);
  const boardHeight = Math.min(250, canvasHeight * 0.40);

  roundedRect(
    left, top, boardWidth, boardHeight, 18,
    "rgba(4,17,26,0.78)",
    "rgba(224,190,126,0.65)"
  );

  ctx.fillStyle = "#d8b878";
  ctx.font = "12px Arial";
  ctx.textAlign = "center";
  ctx.fillText("TARGET", left + 35, top - 12);

  for (let i = 0; i < 4; i++) {
    const centerX = left + columnGap * i + columnGap / 2;
    const selected = selectedColumn === i;

    if (selected) {
      roundedRect(
        centerX - columnWidth / 2 - 5,
        top + 12,
        columnWidth + 10,
        boardHeight - 24,
        12,
        "rgba(226,187,112,0.10)",
        "rgba(226,187,112,0.8)"
      );
    }

    ctx.fillStyle = "#b9cbd0";
    ctx.fillRect(centerX - 2, top + 45, 4, boardHeight - 85);

    ctx.fillStyle = "#e8c98d";
    ctx.font = "bold 22px Georgia";
    ctx.fillText(levels[levelIndex].target[i], centerX, top + 37);

    for (let bead = 0; bead < values[i]; bead++) {
      const y = top + 88 + bead * 13;

      const beadGradient = ctx.createRadialGradient(
        centerX - 5, y - 4, 2, centerX, y, 14
      );

      beadGradient.addColorStop(0, "#fff0c6");
      beadGradient.addColorStop(0.45, "#d8aa62");
      beadGradient.addColorStop(1, "#87552d");

      ctx.fillStyle = beadGradient;
      ctx.beginPath();
      ctx.ellipse(centerX, y, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Georgia";
    ctx.fillText(values[i], centerX, top + boardHeight - 35);

    const buttonY = top + boardHeight + 18;
    drawControl(centerX - 23, buttonY, "−", selected);
    drawControl(centerX + 23, buttonY, "+", selected);
  }
}

function drawControl(x, y, label, active) {
  roundedRect(
    x - 17, y - 17, 34, 34, 9,
    active ? "#d7b273" : "#294b5c",
    active ? "#ffe0a0" : "#64818b"
  );

  ctx.fillStyle = active ? "#142b38" : "#ffffff";
  ctx.font = "bold 23px Arial";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 8);
}

function drawInstructions() {
  const y = canvasHeight - 65;

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8c98d";
  ctx.font = "bold 13px Arial";
  ctx.fillText("BALANCE ALL FOUR COLUMNS", canvasWidth / 2, y);

  ctx.fillStyle = "#d0dce0";
  ctx.font = "12px Arial";
  ctx.fillText(
    "Select a column • Use + / − to adjust",
    canvasWidth / 2,
    y + 23
  );
}

/* GENERAL OVERLAY */

function drawOverlay(title, subtitle, buttonText) {
  ctx.fillStyle = "rgba(2,10,17,0.78)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const width = Math.min(canvasWidth - 36, 430);
  const height = 190;
  const x = (canvasWidth - width) / 2;
  const y = (canvasHeight - height) / 2;

  roundedRect(x, y, width, height, 18, "#102e40", "#d7b273");

  ctx.textAlign = "center";
  ctx.fillStyle = "#f0d39c";
  ctx.font = "bold 25px Georgia";
  ctx.fillText(title, canvasWidth / 2, y + 52);

  ctx.fillStyle = "#d4e0df";
  ctx.font = "14px Arial";
  ctx.fillText(subtitle, canvasWidth / 2, y + 88);

  roundedRect(
    canvasWidth / 2 - 105, y + 112, 210, 43, 10, "#d7b273"
  );

  ctx.fillStyle = "#102b3a";
  ctx.font = "bold 14px Arial";
  ctx.fillText(buttonText, canvasWidth / 2, y + 139);
}

/* PAUSE OVERLAY */

function drawPauseOverlay() {
  ctx.fillStyle = "rgba(2,10,17,0.82)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const width = Math.min(canvasWidth - 36, 420);
  const height = 205;
  const x = (canvasWidth - width) / 2;
  const y = (canvasHeight - height) / 2;

  roundedRect(x, y, width, height, 20, "#102e40", "#e1c184");

  ctx.textAlign = "center";
  ctx.fillStyle = "#f2d9a5";
  ctx.font = "bold 29px Georgia";
  ctx.fillText("EXPEDITION PAUSED", canvasWidth / 2, y + 58);

  ctx.fillStyle = "#c0d0d4";
  ctx.font = "14px Arial";
  ctx.fillText("Take a moment, Keeper.", canvasWidth / 2, y + 94);

  roundedRect(
    canvasWidth / 2 - 105, y + 118, 210, 45, 10,
    "#d7b273", "#f2d9a5"
  );

  ctx.fillStyle = "#102b3a";
  ctx.font = "bold 14px Arial";
  ctx.fillText("▶  RESUME GAME", canvasWidth / 2, y + 146);

  ctx.fillStyle = "#8faab4";
  ctx.font = "11px Arial";
  ctx.fillText("Press P or tap Resume to continue", canvasWidth / 2, y + 185);
}

/* END SCREENS */

function getEndButtons() {
  const width = Math.min(canvasWidth - 36, 440);
  const height = 230;
  const x = (canvasWidth - width) / 2;
  const y = (canvasHeight - height) / 2;
  const gap = 12;
  const buttonWidth = Math.min(175, (width - 48) / 2);
  const totalWidth = buttonWidth * 2 + gap;
  const startX = canvasWidth / 2 - totalWidth / 2;

  return {
    panel: { x, y, width, height },
    primary: {
      x: startX, y: y + 145,
      width: buttonWidth, height: 46
    },
    secondary: {
      x: startX + buttonWidth + gap, y: y + 145,
      width: buttonWidth, height: 46
    }
  };
}

function drawEndScreen(title, subtitle, primaryText, secondaryText) {
  ctx.fillStyle = "rgba(2,10,17,0.84)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const buttons = getEndButtons();
  const panel = buttons.panel;

  roundedRect(
    panel.x, panel.y, panel.width, panel.height,
    20, "#102e40", "#e1c184"
  );

  ctx.textAlign = "center";
  ctx.fillStyle = "#f2d9a5";
  ctx.font = `bold ${canvasWidth < 420 ? 22 : 27}px Georgia`;
  ctx.fillText(title, canvasWidth / 2, panel.y + 55);

  ctx.fillStyle = "#d4e0df";
  ctx.font = "13px Arial";
  ctx.fillText(subtitle, canvasWidth / 2, panel.y + 91);

  drawEndButton(buttons.primary, primaryText, true);
  drawEndButton(buttons.secondary, secondaryText, false);

  ctx.fillStyle = "#8faab4";
  ctx.font = "11px Arial";
  ctx.fillText(
    "Press ENTER to continue  •  ESC for menu",
    canvasWidth / 2,
    panel.y + 214
  );
}

function drawEndButton(rect, label, primary) {
  roundedRect(
    rect.x, rect.y, rect.width, rect.height, 9,
    primary ? "#d7b273" : "#294b5c",
    primary ? "#ffe0a0" : "#7896a1"
  );

  ctx.fillStyle = primary ? "#102b3a" : "#f2d9a5";
  ctx.font = "bold 11px Arial";
  ctx.textAlign = "center";
  ctx.fillText(label, rect.x + rect.width / 2, rect.y + 28);
}

/* MAIN DRAW */

function draw() {
  drawBackground();

  if (gameState === "intro") return;

  drawHeader();
  drawAbacus();
  drawInstructions();

  if (gameState === "paused") {
    drawPauseOverlay();
  }

  if (gameState === "levelComplete") {
    drawOverlay(
      "BEACON ALIGNED!",
      `Excellent work. Your score: ${score}`,
      levelIndex === 4 ? "FINISH EXPEDITION" : "NEXT LEVEL"
    );

    drawCelebrationParticles();
  }

  if (gameState === "failed") {
    drawEndScreen(
      "THE LIGHT HAS FADED",
      `You reached Level ${levelIndex + 1}. Score: ${score}`,
      "RETRY LEVEL",
      "MAIN MENU"
    );
  }

  if (gameState === "complete") {
    drawEndScreen(
      "THE COAST IS SAFE!",
      `Final score: ${score}  •  Best: ${bestScore}`,
      "PLAY AGAIN",
      "MAIN MENU"
    );
  }
}

/* COLUMN SELECTION */

function selectNext(direction) {
  selectedColumn = (selectedColumn + direction + 4) % 4;
  draw();
}

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

function pointInside(point, rect) {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

/* CANVAS INTERACTION */

canvas.addEventListener("pointerdown", event => {
  event.preventDefault();
  const point = getCanvasPosition(event);

  if (gameState === "paused") {
    resumeGame();
    return;
  }

  if (gameState === "levelComplete") {
    nextLevel();
    return;
  }

  if (gameState === "failed" || gameState === "complete") {
    const buttons = getEndButtons();

    if (pointInside(point, buttons.primary)) {
      handleEndAction(gameState === "failed" ? "retry" : "replay");
    } else if (pointInside(point, buttons.secondary)) {
      handleEndAction("menu");
    }

    return;
  }

  if (gameState !== "playing") return;

  const boardWidth = Math.min(canvasWidth - 36, 620);
  const left = (canvasWidth - boardWidth) / 2;
  const gap = boardWidth / 4;
  const top = 160;
  const boardHeight = Math.min(250, canvasHeight * 0.40);
  const buttonY = top + boardHeight + 18;

  if (point.y >= buttonY - 25 && point.y <= buttonY + 25) {
    for (let i = 0; i < 4; i++) {
      const center = left + gap * i + gap / 2;

      if (Math.abs(point.x - (center - 23)) < 19) {
        selectedColumn = i;
        adjustColumn(-1);
        return;
      }

      if (Math.abs(point.x - (center + 23)) < 19) {
        selectedColumn = i;
        adjustColumn(1);
        return;
      }
    }
  }

  if (point.y >= top && point.y <= top + boardHeight) {
    const column = Math.floor((point.x - left) / gap);

    if (column >= 0 && column < 4) {
      selectedColumn = column;
      draw();
    }
  }
});

/* KEYBOARD CONTROLS */

window.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "m") {
    soundEnabled = !soundEnabled;
    updateSoundButton();
    playTone(650, 0.08);
    return;
  }

  if (event.key.toLowerCase() === "p") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (gameState === "levelComplete" && event.key === "Enter") {
    nextLevel();
    return;
  }

  if (gameState === "failed") {
    if (event.key === "Enter" || event.key.toLowerCase() === "r") {
      retryLevel();
    } else if (event.key === "Escape") {
      returnToIntro();
    }
    return;
  }

  if (gameState === "complete") {
    if (event.key === "Enter" || event.key.toLowerCase() === "r") {
      replayExpedition();
    } else if (event.key === "Escape") {
      returnToIntro();
    }
    return;
  }

  if (gameState !== "playing") return;

  if (event.key === "ArrowRight") {
    event.preventDefault();
    selectNext(1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    selectNext(-1);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    adjustColumn(1);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    adjustColumn(-1);
  }
});

/* SOUND BUTTON */

function updateSoundButton() {
  const button = document.getElementById("soundButton");

  if (button) {
    button.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
  }
}

/* MOBILE CONTROLS */

document.getElementById("mobileLeft").addEventListener("click", () => {
  if (gameState === "playing") selectNext(-1);
});

document.getElementById("mobileRight").addEventListener("click", () => {
  if (gameState === "playing") selectNext(1);
});

document.getElementById("mobileUp").addEventListener("click", () => {
  adjustColumn(1);
});

document.getElementById("mobileDown").addEventListener("click", () => {
  adjustColumn(-1);
});

document.getElementById("soundButton").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  playTone(650, 0.08);
});

/* BUTTON CONNECTIONS */

howToPlayButton.addEventListener("click", showTutorial);
tutorialBackButton.addEventListener("click", hideTutorial);
startButton.addEventListener("click", startGame);

/* INITIAL SETUP */

resizeCanvas();
updatePauseButton();
updateSoundButton();
