
/* FRESNEL ABACUS — FINAL GAMEPLAY & TIMER FIX */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const introScreen = document.getElementById("introScreen");
const tutorialScreen = document.getElementById("tutorialScreen");
const gameArea = document.getElementById("gameArea");
const startButton = document.getElementById("startButton");
const howToPlayButton = document.getElementById("howToPlayButton");
const tutorialBackButton = document.getElementById("tutorialBackButton");

const levels = [
  { name:"THE FIRST BEACON", target:[2,4,3,5], time:90, sky:["#17445c","#0c3045","#071d30"], glow:"#f4d69a", sea:"#12475a" },
  { name:"THE COASTAL WATCH", target:[5,2,6,3], time:85, sky:["#704c49","#382f43","#111f35"], glow:"#ffc47d", sea:"#244052" },
  { name:"THE STORM APPROACHES", target:[7,4,2,6], time:80, sky:["#27394a","#172b3a","#071722"], glow:"#a9cbd7", sea:"#102e40" },
  { name:"THE FOGBOUND CHANNEL", target:[3,8,5,7], time:75, sky:["#71868b","#344d5a","#142b3a"], glow:"#e1e6d8", sea:"#294c59" },
  { name:"THE FINAL LENS", target:[8,3,9,5], time:70, sky:["#151e46","#101c38","#061522"], glow:"#f9e3a8", sea:"#102b48" }
];

let levelIndex = 0;
let values = [0,0,0,0];
let selectedColumn = 0;
let score = 0;
let timeLeft = 0;
let gameState = "intro";
let animationTime = 0;
let lastTime = 0;
let soundEnabled = true;
let audioContext = null;
let canvasWidth = 800;
let canvasHeight = 600;
let particles = [];

const RECORD_KEY = "fresnelAbacusRecords";
const ACHIEVEMENT_KEY = "fresnelAbacusAchievements";

let bestScore = 0;
let highestLevelReached = 1;
let unlockedAchievements = [];
let achievementToast = null;
let achievementToastTimer = 0;

const achievements = [
  {id:"firstBeacon", title:"FIRST BEACON", medal:"I", level:1},
  {id:"stormKeeper", title:"STORM KEEPER", medal:"III", level:3},
  {id:"masterNavigator", title:"MASTER NAVIGATOR", medal:"V", level:5}
];

function loadSavedData() {
  try {
    const record = JSON.parse(localStorage.getItem(RECORD_KEY));
    if (record) {
      bestScore = Number(record.bestScore) || 0;
      highestLevelReached = Math.min(5, Math.max(1, Number(record.highestLevelReached) || 1));
    }

    const medals = JSON.parse(localStorage.getItem(ACHIEVEMENT_KEY));
    if (Array.isArray(medals)) unlockedAchievements = medals;
  } catch(error) {}
}

function saveRecords() {
  try {
    localStorage.setItem(RECORD_KEY, JSON.stringify({
      bestScore,
      highestLevelReached
    }));
  } catch(error) {}
}

function updateRecords() {
  bestScore = Math.max(bestScore, score);
  highestLevelReached = Math.max(highestLevelReached, levelIndex + 1);
  saveRecords();
}

function unlockAchievement(level) {
  const medal = achievements.find(item => item.level === level);
  if (!medal || unlockedAchievements.includes(medal.id)) return;

  unlockedAchievements.push(medal.id);
  try {
    localStorage.setItem(ACHIEVEMENT_KEY, JSON.stringify(unlockedAchievements));
  } catch(error) {}

  achievementToast = medal;
  achievementToastTimer = 4.5;
  playTone(850, .18);
}

loadSavedData();

/* AUDIO */

function playTone(frequency = 520, duration = .1) {
  if (!soundEnabled) return;

  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === "suspended") audioContext.resume();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.07, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch(error) {}
}

function updateSoundButton() {
  const button = document.getElementById("soundButton");
  if (button) button.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
}

document.getElementById("soundButton").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  playTone(650, .08);
});

/* PAUSE BUTTON */

const pauseButton = document.createElement("button");
pauseButton.id = "pauseButton";
pauseButton.textContent = "Ⅱ PAUSE";
pauseButton.setAttribute("aria-label", "Pause game");

Object.assign(pauseButton.style, {
  position:"absolute",
  top:"12px",
  right:"12px",
  zIndex:"5",
  padding:"10px 16px",
  border:"1px solid #e9bd70",
  borderRadius:"9px",
  color:"#ffe4a9",
  background:"rgba(5,24,39,.95)",
  fontWeight:"bold",
  cursor:"pointer",
  display:"none",
  touchAction:"manipulation"
});

gameArea.appendChild(pauseButton);

function updatePauseButton() {
  pauseButton.style.display =
    gameState === "playing" || gameState === "paused" ? "block" : "none";

  pauseButton.textContent = gameState === "paused" ? "▶ RESUME" : "Ⅱ PAUSE";
}

function pauseGame() {
  if (gameState !== "playing") return;
  gameState = "paused";
  updatePauseButton();
  draw();
}

function resumeGame() {
  if (gameState !== "paused") return;
  gameState = "playing";
  lastTime = performance.now();
  updatePauseButton();
  draw();
}

function togglePause() {
  if (gameState === "playing") pauseGame();
  else if (gameState === "paused") resumeGame();
}

pauseButton.addEventListener("click", togglePause);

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

/* SCREENS */

function showTutorial() {
  introScreen.classList.add("hidden");
  tutorialScreen.classList.remove("hidden");
  playTone(580);
}

function hideTutorial() {
  tutorialScreen.classList.add("hidden");
  introScreen.classList.remove("hidden");
  playTone(480);
}

function startGame() {
  introScreen.classList.add("hidden");
  tutorialScreen.classList.add("hidden");
  gameArea.classList.remove("hidden");

  levelIndex = 0;
  score = 0;
  particles = [];

  beginLevel();
  resizeCanvas();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
  playTone(660, .2);
}

function beginLevel() {
  values = [0,0,0,0];
  selectedColumn = 0;
  timeLeft = levels[levelIndex].time;
  gameState = "playing";
  particles = [];

  updateRecords();
  updatePauseButton();
  draw();
}

/* TIMER AND GAME LOOP */

function gameLoop(timestamp) {
  const delta = Math.min((timestamp - lastTime) / 1000, .1);
  lastTime = timestamp;

  if (gameState === "playing") {
    timeLeft = Math.max(0, timeLeft - delta);

    if (timeLeft <= 0) {
      gameState = "failed";
      updateRecords();
      updatePauseButton();
      playTone(160, .5);
    }
  }

  animationTime += delta;

  if (achievementToastTimer > 0) {
    achievementToastTimer -= delta;
    if (achievementToastTimer <= 0) achievementToast = null;
  }

  updateParticles(delta);
  draw();

  if (gameState !== "intro") {
    requestAnimationFrame(gameLoop);
  }
}

/* GAMEPLAY */

function adjustColumn(amount) {
  if (gameState !== "playing") return;

  const next = Math.max(0, Math.min(12, values[selectedColumn] + amount));
  if (next === values[selectedColumn]) return;

  values[selectedColumn] = next;
  score += 2;
  updateRecords();
  playTone(amount > 0 ? 560 : 420, .06);

  if (values.every((value, index) => value === levels[levelIndex].target[index])) {
    score += Math.ceil(timeLeft) * 5;
    updateRecords();
    unlockAchievement(levelIndex + 1);
    gameState = "levelComplete";
    createParticles();
    updatePauseButton();
    playTone(850, .2);
  }

  draw();
}

function selectNext(direction) {
  if (gameState !== "playing") return;
  selectedColumn = (selectedColumn + direction + 4) % 4;
  draw();
}

function nextLevel() {
  if (levelIndex < 4) {
    levelIndex++;
    beginLevel();
    lastTime = performance.now();
    playTone(620, .15);
  } else {
    gameState = "complete";
    updateRecords();
    updatePauseButton();
    draw();
  }
}

function retryLevel() {
  if (gameState !== "failed") return;
  beginLevel();
  lastTime = performance.now();
}

function replayExpedition() {
  levelIndex = 0;
  score = 0;
  beginLevel();
  lastTime = performance.now();
}

function returnToIntro() {
  gameState = "intro";
  gameArea.classList.add("hidden");
  tutorialScreen.classList.add("hidden");
  introScreen.classList.remove("hidden");
  levelIndex = 0;
  score = 0;
  values = [0,0,0,0];
  updatePauseButton();
}

/* DRAWING HELPERS */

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

function drawBackground() {
  const theme = levels[levelIndex];
  const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);

  gradient.addColorStop(0, theme.sky[0]);
  gradient.addColorStop(.58, theme.sky[1]);
  gradient.addColorStop(1, theme.sky[2]);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const horizon = canvasHeight * .57;

  ctx.fillStyle = "rgba(4,15,25,.4)";
  ctx.fillRect(0, horizon, canvasWidth, canvasHeight - horizon);

  ctx.fillStyle = "rgba(5,19,29,.7)";
  ctx.beginPath();
  ctx.moveTo(0, horizon + 15);
  ctx.lineTo(canvasWidth * .2, horizon - 12);
  ctx.lineTo(canvasWidth * .35, horizon + 8);
  ctx.lineTo(canvasWidth * .55, horizon - 18);
  ctx.lineTo(canvasWidth * .75, horizon + 5);
  ctx.lineTo(canvasWidth, horizon - 8);
  ctx.lineTo(canvasWidth, canvasHeight);
  ctx.lineTo(0, canvasHeight);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = theme.sea;
  ctx.globalAlpha = .7;
  ctx.fillRect(0, horizon + 15, canvasWidth, canvasHeight - horizon);

  for (let i = 0; i < 9; i++) {
    const y = horizon + 25 + i * 22;
    const offset = Math.sin(animationTime + i) * 18;
    ctx.beginPath();
    ctx.moveTo(offset, y);
    ctx.bezierCurveTo(canvasWidth * .3 + offset, y - 7,
      canvasWidth * .6 - offset, y + 7, canvasWidth, y);
    ctx.strokeStyle = theme.glow;
    ctx.globalAlpha = .15;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 35; i++) {
    const x = (i * 137.5) % canvasWidth;
    const y = (i * 83.7) % (canvasHeight * .48);
    ctx.fillStyle = theme.glow;
    ctx.globalAlpha = .25 + Math.sin(animationTime * 2 + i) * .15;
    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const beaconX = canvasWidth * .82;
  const beaconY = canvasHeight * .45;

  const glow = ctx.createRadialGradient(beaconX, beaconY, 2, beaconX, beaconY, 100);
  glow.addColorStop(0, "rgba(255,231,180,.3)");
  glow.addColorStop(1, "rgba(255,231,180,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(beaconX - 100, beaconY - 100, 200, 200);

  ctx.fillStyle = "#101d27";
  ctx.fillRect(beaconX - 7, horizon - 70, 14, 70);
  ctx.fillRect(beaconX - 13, horizon - 77, 26, 8);

  ctx.fillStyle = theme.glow;
  ctx.beginPath();
  ctx.arc(beaconX, horizon - 78, 4 + Math.sin(animationTime * 3), 0, Math.PI * 2);
  ctx.fill();
}

function drawHeader() {
  const theme = levels[levelIndex];

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = "bold 13px Georgia";
  ctx.fillText("F R E S N E L   A B A C U S", canvasWidth / 2, 30);

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${canvasWidth < 420 ? 15 : 20}px Georgia`;
  ctx.fillText(theme.name, canvasWidth / 2, 60);

  ctx.fillStyle = "#d0dce0";
  ctx.font = "11px Arial";
  ctx.fillText(`LEVEL ${levelIndex + 1} OF 5`, canvasWidth / 2, 81);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = "bold 12px Arial";
  ctx.fillText(`SCORE ${score}`, 14, 30);
  ctx.fillStyle = "#c4d4d8";
  ctx.font = "10px Arial";
  ctx.fillText(`BEST ${bestScore}`, 14, 47);

  /* LARGE, PROMINENT COUNTDOWN TIMER */
  const timerWidth = canvasWidth < 420 ? 104 : 132;
  const timerX = canvasWidth - timerWidth - 12;
  const timerY = 12;
  const urgent = timeLeft <= 15;
  const timerColor = urgent ? "#ff6f61" : "#ffe4a9";

  roundedRect(timerX, timerY, timerWidth, 48, 11,
    urgent ? "rgba(91,22,28,.94)" : "rgba(5,27,42,.92)",
    timerColor);

  ctx.textAlign = "center";
  ctx.fillStyle = timerColor;
  ctx.font = "bold 10px Arial";
  ctx.fillText("TIME REMAINING", timerX + timerWidth / 2, timerY + 15);

  ctx.font = "bold 22px Arial";
  ctx.fillText(`${Math.ceil(timeLeft)}s`, timerX + timerWidth / 2, timerY + 39);

  /* TIMER BAR */
  const totalTime = levels[levelIndex].time;
  const ratio = Math.max(0, timeLeft / totalTime);
  const barWidth = Math.min(canvasWidth - 40, 340);
  const barX = (canvasWidth - barWidth) / 2;
  const barY = 101;

  roundedRect(barX, barY, barWidth, 8, 4, "rgba(0,0,0,.35)");
  if (ratio > 0) {
    roundedRect(barX, barY, barWidth * ratio, 8, 4,
      urgent ? "#ff6f61" : "#55d6c2");
  }

  /* LEVEL PROGRESS */
  const trackerWidth = Math.min(canvasWidth - 100, 280);
  const startX = (canvasWidth - trackerWidth) / 2;
  const lineY = 130;

  ctx.strokeStyle = "rgba(220,190,135,.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX, lineY);
  ctx.lineTo(startX + trackerWidth, lineY);
  ctx.stroke();

  ctx.strokeStyle = "#e8c98d";
  ctx.beginPath();
  ctx.moveTo(startX, lineY);
  ctx.lineTo(startX + (levelIndex / 4) * trackerWidth, lineY);
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    const x = startX + (trackerWidth / 4) * i;
    ctx.beginPath();
    ctx.arc(x, lineY, 6, 0, Math.PI * 2);
    ctx.fillStyle = i <= levelIndex ? "#ffe4a9" : "#294b5c";
    ctx.fill();
  }
}

function drawAbacus() {
  const boardWidth = Math.min(canvasWidth - 30, 620);
  const left = (canvasWidth - boardWidth) / 2;
  const top = 165;
  const gap = boardWidth / 4;
  const boardHeight = Math.min(245, canvasHeight * .39);
  const columnWidth = Math.min(90, gap - 10);

  roundedRect(left, top, boardWidth, boardHeight, 18,
    "rgba(4,17,26,.82)", "rgba(224,190,126,.75)");

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = "bold 11px Arial";
  ctx.fillText("TARGET VALUE", canvasWidth / 2, top - 13);

  for (let i = 0; i < 4; i++) {
    const centerX = left + gap * i + gap / 2;
    const selected = selectedColumn === i;

    if (selected) {
      roundedRect(centerX - columnWidth / 2 - 5, top + 10,
        columnWidth + 10, boardHeight - 20, 12,
        "rgba(226,187,112,.13)", "#ffe4a9");
    }

    ctx.fillStyle = "#b9cbd0";
    ctx.fillRect(centerX - 2, top + 45, 4, boardHeight - 85);

    ctx.fillStyle = "#ffe4a9";
    ctx.font = "bold 23px Georgia";
    ctx.fillText(levels[levelIndex].target[i], centerX, top + 36);

    for (let bead = 0; bead < values[i]; bead++) {
      const y = top + 88 + bead * 13;
      const beadGradient = ctx.createRadialGradient(centerX - 5, y - 4, 2, centerX, y, 14);
      beadGradient.addColorStop(0, "#fff0c6");
      beadGradient.addColorStop(.45, "#d8aa62");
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
  roundedRect(x - 17, y - 17, 34, 34, 9,
    active ? "#e6bd76" : "#294b5c",
    active ? "#ffe0a0" : "#64818b");

  ctx.fillStyle = active ? "#142b38" : "#ffffff";
  ctx.font = "bold 23px Arial";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 8);
}

function drawInstructions() {
  const y = canvasHeight - 67;

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = "bold 13px Arial";
  ctx.fillText("YOUR MISSION: MATCH ALL FOUR TARGETS", canvasWidth / 2, y);

  ctx.fillStyle = "#ffffff";
  ctx.font = "12px Arial";
  ctx.fillText("Select a column, then use + to increase or − to decrease its value.",
    canvasWidth / 2, y + 22);

  ctx.fillStyle = "#a9cbd7";
  ctx.font = "11px Arial";
  ctx.fillText("Match every number before the countdown reaches zero!",
    canvasWidth / 2, y + 41);
}

/* CELEBRATION */

function createParticles() {
  particles = [];
  const colors = ["#ffe7ae","#f2c879","#ffffff","#8ed8e5","#d9b878"];

  for (let i = 0; i < 85; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 200;

    particles.push({
      x: canvasWidth / 2,
      y: canvasHeight / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 4,
      life: 1,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function updateParticles(delta) {
  particles = particles.filter(p => {
    p.x += p.vx * delta;
    p.y += p.vy * delta;
    p.vy += 100 * delta;
    p.life -= delta * .65;
    return p.life > 0;
  });
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    ctx.fillRect(p.x, p.y, p.size, p.size * 1.7);
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawAchievementToast() {
  if (!achievementToast || achievementToastTimer <= 0) return;

  const width = Math.min(canvasWidth - 36, 310);
  const x = (canvasWidth - width) / 2;
  const y = canvasHeight - 125;

  roundedRect(x, y, width, 55, 12, "rgba(9,35,49,.96)", "#e8c98d");

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = "bold 12px Arial";
  ctx.fillText("🏅 ACHIEVEMENT UNLOCKED", canvasWidth / 2, y + 22);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 13px Georgia";
  ctx.fillText(achievementToast.title, canvasWidth / 2, y + 42);
}

/* OVERLAYS */

function drawOverlay(title, subtitle, buttonText) {
  ctx.fillStyle = "rgba(2,10,17,.8)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const width = Math.min(canvasWidth - 36, 430);
  const x = (canvasWidth - width) / 2;
  const y = (canvasHeight - 190) / 2;

  roundedRect(x, y, width, 190, 18, "#102e40", "#d7b273");

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = "bold 25px Georgia";
  ctx.fillText(title, canvasWidth / 2, y + 52);

  ctx.fillStyle = "#d4e0df";
  ctx.font = "14px Arial";
  ctx.fillText(subtitle, canvasWidth / 2, y + 88);

  roundedRect(canvasWidth / 2 - 105, y + 112, 210, 43, 10, "#d7b273");

  ctx.fillStyle = "#102b3a";
  ctx.font = "bold 14px Arial";
  ctx.fillText(buttonText, canvasWidth / 2, y + 139);
}

function drawEndScreen(title, subtitle, primary, secondary) {
  ctx.fillStyle = "rgba(2,10,17,.86)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const width = Math.min(canvasWidth - 36, 430);
  const x = (canvasWidth - width) / 2;
  const y = (canvasHeight - 225) / 2;

  roundedRect(x, y, width, 225, 20, "#102e40", "#e1c184");

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe4a9";
  ctx.font = `bold ${canvasWidth < 420 ? 21 : 26}px Georgia`;
  ctx.fillText(title, canvasWidth / 2, y + 53);

  ctx.fillStyle = "#d4e0df";
  ctx.font = "13px Arial";
  ctx.fillText(subtitle, canvasWidth / 2, y + 88);

  if (gameState === "complete") {
    ctx.fillStyle = "#e8c98d";
    ctx.font = "bold 11px Arial";
    ctx.fillText(`MEDALS UNLOCKED: ${unlockedAchievements.length}/3`,
      canvasWidth / 2, y + 117);
  }

  const buttonWidth = Math.min(165, (width - 45) / 2);
  const gap = 12;
  const startX = canvasWidth / 2 - buttonWidth - gap / 2;

  roundedRect(startX, y + 140, buttonWidth, 43, 9, "#d7b273");
  roundedRect(startX + buttonWidth + gap, y + 140, buttonWidth, 43, 9, "#294b5c");

  ctx.fillStyle = "#102b3a";
  ctx.font = "bold 11px Arial";
  ctx.fillText(primary, startX + buttonWidth / 2, y + 166);

  ctx.fillStyle = "#ffffff";
  ctx.fillText(secondary, startX + buttonWidth + gap + buttonWidth / 2, y + 166);

  ctx.fillStyle = "#8faab4";
  ctx.font = "11px Arial";
  ctx.fillText("ENTER to continue  •  ESC for menu", canvasWidth / 2, y + 210);
}

/* MAIN DRAW */

function draw() {
  drawBackground();

  if (gameState === "intro") return;

  drawHeader();
  drawAbacus();
  drawInstructions();

  if (gameState === "paused") {
    ctx.fillStyle = "rgba(2,10,17,.82)";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    roundedRect(canvasWidth / 2 - 165, canvasHeight / 2 - 85,
      330, 170, 18, "#102e40", "#e1c184");

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe4a9";
    ctx.font = "bold 26px Georgia";
    ctx.fillText("EXPEDITION PAUSED", canvasWidth / 2, canvasHeight / 2 - 20);

    ctx.fillStyle = "#ffffff";
    ctx.font = "14px Arial";
    ctx.fillText("Tap RESUME to continue", canvasWidth / 2, canvasHeight / 2 + 25);
  }

  if (gameState === "levelComplete") {
    drawOverlay("BEACON ALIGNED!",
      `Excellent work! Score: ${score}`,
      levelIndex === 4 ? "FINISH EXPEDITION" : "NEXT LEVEL");
    drawParticles();
  }

  if (gameState === "failed") {
    drawEndScreen("TIME HAS RUN OUT",
      `You reached Level ${levelIndex + 1}. Score: ${score}`,
      "RETRY LEVEL", "MAIN MENU");
  }

  if (gameState === "complete") {
    drawEndScreen("THE COAST IS SAFE!",
      `Final score: ${score}  •  Best: ${bestScore}`,
      "PLAY AGAIN", "MAIN MENU");
  }

  drawAchievementToast();
}

/* CANVAS TOUCH / MOUSE */

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {x:event.clientX - rect.left, y:event.clientY - rect.top};
}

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

  if (gameState === "failed") {
    const width = Math.min(canvasWidth - 36, 430);
    const x = (canvasWidth - width) / 2;
    const y = (canvasHeight - 225) / 2;

    if (point.y >= y + 140 && point.y <= y + 183) {
      if (point.x < canvasWidth / 2) retryLevel();
      else returnToIntro();
    }
    return;
  }

  if (gameState === "complete") {
    const width = Math.min(canvasWidth - 36, 430);
    const x = (canvasWidth - width) / 2;
    const y = (canvasHeight - 225) / 2;

    if (point.y >= y + 140 && point.y <= y + 183) {
      if (point.x < canvasWidth / 2) replayExpedition();
      else returnToIntro();
    }
    return;
  }

  if (gameState !== "playing") return;

  const boardWidth = Math.min(canvasWidth - 30, 620);
  const left = (canvasWidth - boardWidth) / 2;
  const gap = boardWidth / 4;
  const top = 165;
  const boardHeight = Math.min(245, canvasHeight * .39);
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

/* KEYBOARD */

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (key === "m") {
    soundEnabled = !soundEnabled;
    updateSoundButton();
    playTone(650, .08);
    return;
  }

  if (key === "p") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (gameState === "levelComplete" && event.key === "Enter") {
    nextLevel();
    return;
  }

  if (gameState === "failed") {
    if (event.key === "Enter" || key === "r") retryLevel();
    else if (event.key === "Escape") returnToIntro();
    return;
  }

  if (gameState === "complete") {
    if (event.key === "Enter" || key === "r") replayExpedition();
    else if (event.key === "Escape") returnToIntro();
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

/* MOBILE CONTROLS */

document.getElementById("mobileLeft").addEventListener("click", () => selectNext(-1));
document.getElementById("mobileRight").addEventListener("click", () => selectNext(1));
document.getElementById("mobileUp").addEventListener("click", () => adjustColumn(1));
document.getElementById("mobileDown").addEventListener("click", () => adjustColumn(-1));

/* BUTTONS */

howToPlayButton.addEventListener("click", showTutorial);
tutorialBackButton.addEventListener("click", hideTutorial);
startButton.addEventListener("click", startGame);

/* INITIAL SETUP */

resizeCanvas();
updatePauseButton();
updateSoundButton();
