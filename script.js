
/* FRESNEL ABACUS — COMMIT 3: COMPLETE GAME ENGINE */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const introScreen = document.getElementById("introScreen");
const gameArea = document.getElementById("gameArea");
const startButton = document.getElementById("startButton");

const levels = [
  { name: "THE FIRST BEACON", target: [2, 4, 3, 5], time: 90, moves: 0 },
  { name: "THE COASTAL WATCH", target: [5, 2, 6, 3], time: 85, moves: 0 },
  { name: "THE STORM APPROACHES", target: [7, 4, 2, 6], time: 80, moves: 0 },
  { name: "THE FOGBOUND CHANNEL", target: [3, 8, 5, 7], time: 75, moves: 0 },
  { name: "THE FINAL LENS", target: [8, 3, 9, 5], time: 70, moves: 0 }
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

function playTone(frequency = 520, duration = 0.09) {
  if (!soundEnabled) return;

  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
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
  } catch (error) {
    // Sound is optional; the game continues without it.
  }
}

function startGame() {
  levelIndex = 0;
  score = 0;
  beginLevel();

  introScreen.classList.add("hidden");
  gameArea.classList.remove("hidden");

  resizeCanvas();
  gameState = "playing";
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
  playTone(660, 0.2);
}

function beginLevel() {
  const level = levels[levelIndex];

  values = level.target.map(() => 0);
  selectedColumn = 0;
  timeLeft = level.time;
  level.moves = 0;
  gameState = "playing";
  draw();
}

function gameLoop(timestamp) {
  if (gameState === "playing") {
    const delta = Math.min((timestamp - lastTime) / 1000, 0.1);
    timeLeft -= delta;
    animationTime += delta;

    if (timeLeft <= 0) {
      timeLeft = 0;
      gameState = "failed";
      playTone(160, 0.5);
    }

    draw();
  } else {
    animationTime += 0.016;
    draw();
  }

  lastTime = timestamp;

  if (gameState !== "intro") {
    requestAnimationFrame(gameLoop);
  }
}

function adjustColumn(amount) {
  if (gameState !== "playing") return;

  const current = values[selectedColumn];
  const next = Math.max(0, Math.min(12, current + amount));

  if (next === current) return;

  values[selectedColumn] = next;
  levels[levelIndex].moves++;
  score += 2;

  playTone(amount > 0 ? 560 : 420, 0.06);

  if (values.every((value, index) => value === levels[levelIndex].target[index])) {
    score += Math.ceil(timeLeft) * 5;
    gameState = "levelComplete";
    playTone(780, 0.25);
  }

  draw();
}

function nextLevel() {
  if (gameState === "failed" || gameState === "complete") {
    returnToIntro();
    return;
  }

  if (levelIndex < levels.length - 1) {
    levelIndex++;
    beginLevel();
    playTone(620, 0.15);
  } else {
    gameState = "complete";
    draw();
    playTone(880, 0.4);
  }
}

function returnToIntro() {
  gameState = "intro";
  gameArea.classList.add("hidden");
  introScreen.classList.remove("hidden");
  levelIndex = 0;
  draw();
}

function roundedRect(x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);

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
  const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  gradient.addColorStop(0, "#102f43");
  gradient.addColorStop(0.65, "#092435");
  gradient.addColorStop(1, "#061722");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  for (let i = 0; i < 45; i++) {
    const x = (i * 137) % canvasWidth;
    const y = (i * 83) % canvasHeight;
    const alpha = 0.2 + Math.sin(animationTime * 1.5 + i) * 0.12;

    ctx.fillStyle = `rgba(230, 218, 177, ${Math.max(0.04, alpha)})`;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const glow = ctx.createRadialGradient(
    canvasWidth * 0.5, 110, 5,
    canvasWidth * 0.5, 110, canvasWidth * 0.65
  );
  glow.addColorStop(0, "rgba(238, 190, 103, 0.13)");
  glow.addColorStop(1, "rgba(238, 190, 103, 0)");

  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
}

function drawHeader() {
  const level = levels[levelIndex];

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8c98d";
  ctx.font = "bold 13px Georgia";
  ctx.fillText("F R E S N E L   A B A C U S", canvasWidth / 2, 32);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 21px Georgia";
  ctx.fillText(level.name, canvasWidth / 2, 67);

  ctx.font = "13px Arial";
  ctx.fillStyle = "#a9c4cf";
  ctx.fillText(`LEVEL ${levelIndex + 1} OF 5`, canvasWidth / 2, 91);

  ctx.textAlign = "left";
  ctx.fillStyle = "#e8c98d";
  ctx.font = "bold 14px Arial";
  ctx.fillText(`SCORE  ${score}`, 22, 35);

  ctx.textAlign = "right";
  ctx.fillStyle = timeLeft < 15 ? "#ff8a78" : "#ffffff";
  ctx.fillText(`TIME  ${Math.ceil(timeLeft)}s`, canvasWidth - 22, 35);
}

function drawAbacus() {
  const count = 4;
  const boardWidth = Math.min(canvasWidth - 36, 620);
  const left = (canvasWidth - boardWidth) / 2;
  const top = 145;
  const columnGap = boardWidth / count;
  const columnWidth = Math.min(90, columnGap - 12);
  const boardHeight = Math.min(270, canvasHeight * 0.43);

  roundedRect(
    left,
    top,
    boardWidth,
    boardHeight,
    18,
    "rgba(4, 17, 26, 0.72)",
    "rgba(224, 190, 126, 0.48)"
  );

  ctx.fillStyle = "#d8b878";
  ctx.font = "12px Arial";
  ctx.textAlign = "center";
  ctx.fillText("TARGET", left + 35, top - 12);

  for (let i = 0; i < count; i++) {
    const centerX = left + columnGap * i + columnGap / 2;
    const selected = selectedColumn === i;
    const beadY = top + 88;

    if (selected) {
      roundedRect(
        centerX - columnWidth / 2 - 5,
        top + 12,
        columnWidth + 10,
        boardHeight - 24,
        12,
        "rgba(226, 187, 112, 0.10)",
        "rgba(226, 187, 112, 0.8)"
      );
    }

    ctx.fillStyle = "#b9cbd0";
    ctx.fillRect(centerX - 2, top + 45, 4, boardHeight - 85);

    ctx.fillStyle = "#e8c98d";
    ctx.font = "bold 22px Georgia";
    ctx.fillText(levels[levelIndex].target[i], centerX, top + 37);

    for (let bead = 0; bead < values[i]; bead++) {
      const y = beadY + bead * 15;
      const beadGradient = ctx.createRadialGradient(
        centerX - 5, y - 4, 2,
        centerX, y, 14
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
    ctx.fillText(values[i], centerX, top + boardHeight - 43);

    const buttonY = top + boardHeight + 18;
    drawControl(centerX - 23, buttonY, "−", i, -1);
    drawControl(centerX + 23, buttonY, "+", i, 1);
  }
}

function drawControl(x, y, label, column, amount) {
  const active = selectedColumn === column;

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
  const y = canvasHeight - 75;

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8c98d";
  ctx.font = "bold 13px Arial";
  ctx.fillText("BALANCE ALL FOUR COLUMNS TO MATCH THE TARGETS", canvasWidth / 2, y);

  ctx.fillStyle = "#b3c8ce";
  ctx.font = "12px Arial";
  ctx.fillText(
    "Select a column, then use + / −  •  Keyboard: ← → select, ↑ ↓ adjust",
    canvasWidth / 2,
    y + 23
  );

  ctx.fillStyle = "#9db5bf";
  ctx.fillText(
    `SOUND: ${soundEnabled ? "ON" : "OFF"}  (press M to toggle)`,
    canvasWidth / 2,
    y + 43
  );
}

function drawOverlay(title, subtitle, buttonText) {
  ctx.fillStyle = "rgba(2, 10, 17, 0.78)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const panelWidth = Math.min(canvasWidth - 36, 430);
  const panelHeight = 190;
  const x = (canvasWidth - panelWidth) / 2;
  const y = (canvasHeight - panelHeight) / 2;

  roundedRect(
    x, y, panelWidth, panelHeight, 18,
    "#102e40",
    "#d7b273"
  );

  ctx.textAlign = "center";
  ctx.fillStyle = "#f0d39c";
  ctx.font = "bold 25px Georgia";
  ctx.fillText(title, canvasWidth / 2, y + 52);

  ctx.fillStyle = "#d4e0df";
  ctx.font = "14px Arial";
  ctx.fillText(subtitle, canvasWidth / 2, y + 88);

  roundedRect(
    canvasWidth / 2 - 105,
    y + 112,
    210,
    43,
    10,
    "#d7b273"
  );

  ctx.fillStyle = "#102b3a";
  ctx.font = "bold 14px Arial";
  ctx.fillText(buttonText, canvasWidth / 2, y + 139);
}

function draw() {
  if (!ctx || !canvasWidth || !canvasHeight) return;

  drawBackground();

  if (gameState === "intro") return;

  drawHeader();
  drawAbacus();
  drawInstructions();

  if (gameState === "levelComplete") {
    drawOverlay(
      "BEACON ALIGNED!",
      `Excellent work. Your score: ${score}`,
      levelIndex === 4 ? "FINISH EXPEDITION" : "NEXT LEVEL"
    );
  }

  if (gameState === "failed") {
    drawOverlay(
      "THE LIGHT HAS FADED",
      "Time ran out. The lighthouse needs another attempt.",
      "TRY AGAIN"
    );
  }

  if (gameState === "complete") {
    drawOverlay(
      "THE COAST IS SAFE!",
      `All five levels complete. Final score: ${score}`,
      "PLAY AGAIN"
    );
  }
}

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();

  const point = getCanvasPosition(event);

  if (gameState === "levelComplete") {
    if (levelIndex === 4) {
      gameState = "complete";
      draw();
    } else {
      nextLevel();
    }
    return;
  }

  if (gameState === "failed" || gameState === "complete") {
    returnToIntro();
    return;
  }

  if (gameState !== "playing") return;

  const boardWidth = Math.min(canvasWidth - 36, 620);
  const left = (canvasWidth - boardWidth) / 2;
  const columnGap = boardWidth / 4;
  const top = 145;
  const boardHeight = Math.min(270, canvasHeight * 0.43);
  const buttonY = top + boardHeight + 18;

  if (point.y >= buttonY - 25 && point.y <= buttonY + 25) {
    for (let i = 0; i < 4; i++) {
      const centerX = left + columnGap * i + columnGap / 2;

      if (Math.abs(point.x - (centerX - 23)) < 19) {
        selectedColumn = i;
        adjustColumn(-1);
        return;
      }

      if (Math.abs(point.x - (centerX + 23)) < 19) {
        selectedColumn = i;
        adjustColumn(1);
        return;
      }
    }
  }

  if (point.y >= top && point.y <= top + boardHeight) {
    const column = Math.floor((point.x - left) / columnGap);

    if (column >= 0 && column < 4) {
      selectedColumn = column;
      playTone(480, 0.05);
      draw();
    }
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "m") {
    soundEnabled = !soundEnabled;
    playTone(soundEnabled ? 650 : 300, 0.08);
    draw();
    return;
  }

  if (gameState === "levelComplete" && event.key === "Enter") {
    if (levelIndex === 4) {
      gameState = "complete";
      draw();
    } else {
      nextLevel();
    }
    return;
  }

  if (
    (gameState === "failed" || gameState === "complete") &&
    event.key === "Enter"
  ) {
    returnToIntro();
    return;
  }

  if (gameState !== "playing") return;

  if (event.key === "ArrowRight") {
    event.preventDefault();
    selectedColumn = (selectedColumn + 1) % 4;
    draw();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    selectedColumn = (selectedColumn + 3) % 4;
    draw();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    adjustColumn(1);
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    adjustColumn(-1);
  }
});

startButton.addEventListener("click", startGame);

resizeCanvas();
