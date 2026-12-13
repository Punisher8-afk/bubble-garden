const playfield = document.querySelector("#playfield");
const scoreLabel = document.querySelector("#score");
const timeLabel = document.querySelector("#time");
const statusLabel = document.querySelector("#game-status");
const welcomeScreen = document.querySelector("#welcome-screen");
const gameScreen = document.querySelector("#game-screen");
const resultsScreen = document.querySelector("#results-screen");
const welcomeButton = document.querySelector("#welcome-button");
const pauseButton = document.querySelector("#pause-button");
const endButton = document.querySelector("#end-button");
const replayButton = document.querySelector("#replay-button");
const exitButton = document.querySelector("#exit-button");
const finalScore = document.querySelector("#final-score");
const finalScoreLabel = document.querySelector("#final-score-label");

const SESSION_SECONDS = 60;
const MAX_BUBBLES = 18;
const bubbleColors = [
  "rgba(165, 146, 255, 0.8)",
  "rgba(111, 195, 224, 0.78)",
  "rgba(221, 151, 209, 0.76)",
  "rgba(247, 204, 129, 0.78)",
  "rgba(120, 209, 184, 0.8)",
];

let score = 0;
let secondsLeft = SESSION_SECONDS;
let phase = "welcome";
let spawnTimer;
let clockTimer;
let popAudioContext;

function showScreen(screen) {
  welcomeScreen.hidden = screen !== "welcome";
  gameScreen.hidden = screen !== "game";
  resultsScreen.hidden = screen !== "results";
}

function renderTime() {
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");
  timeLabel.textContent = `${minutes}:${seconds}`;
}

async function playPopSound() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    return;
  }

  try {
    if (!popAudioContext) {
      popAudioContext = new AudioContextConstructor();
    }

    if (popAudioContext.state === "suspended") {
      await popAudioContext.resume();
    }

    const now = popAudioContext.currentTime;
    const oscillator = popAudioContext.createOscillator();
    const volume = popAudioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(540, now);
    oscillator.frequency.exponentialRampToValueAtTime(190, now + 0.12);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.16, now + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    oscillator.connect(volume);
    volume.connect(popAudioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  } catch (error) {
    console.error("Could not play bubble pop sound.", error);
  }
}

function setPhase(nextPhase) {
  phase = nextPhase;
  playfield.classList.toggle("is-active", phase === "running");

  if (phase === "running") {
    pauseButton.textContent = "Take a pause";
    pauseButton.setAttribute("aria-label", "Pause the game");
    statusLabel.textContent = "Easy does it. Follow a bubble and let it go.";
  } else if (phase === "paused") {
    pauseButton.textContent = "Keep going";
    pauseButton.setAttribute("aria-label", "Resume the game");
    statusLabel.textContent = "Paused. Take a breath whenever you need.";
  }
}

function createBubble() {
  if (phase !== "running" || playfield.querySelectorAll(".bubble").length >= MAX_BUBBLES) {
    return;
  }

  const size = 48 + Math.floor(Math.random() * 48);
  const maxX = Math.max(0, playfield.clientWidth - size);
  const maxY = Math.max(0, playfield.clientHeight - size);
  const bubble = document.createElement("button");
  bubble.className = "bubble";
  bubble.type = "button";
  bubble.style.width = `${size}px`;
  bubble.style.height = `${size}px`;
  bubble.style.left = `${Math.floor(Math.random() * maxX)}px`;
  bubble.style.top = `${Math.floor(Math.random() * maxY)}px`;
  bubble.style.animationDelay = `0ms, ${Math.floor(Math.random() * 180)}ms`;
  bubble.style.animationDuration = `${5 + Math.random() * 3}s, 300ms`;
  bubble.style.setProperty("--bubble-color", bubbleColors[Math.floor(Math.random() * bubbleColors.length)]);
  bubble.setAttribute("aria-label", "Pop bubble");

  bubble.addEventListener("click", () => {
    if (phase !== "running" || bubble.classList.contains("is-popping")) {
      return;
    }

    score += 1;
    scoreLabel.textContent = String(score);
    playPopSound();
    bubble.classList.add("is-popping");
    window.setTimeout(() => bubble.remove(), 230);
  });

  playfield.append(bubble);
  playfield.classList.add("has-bubbles");
}

function startSession() {
  score = 0;
  secondsLeft = SESSION_SECONDS;
  scoreLabel.textContent = "0";
  renderTime();
  playfield.querySelectorAll(".bubble").forEach((bubble) => bubble.remove());
  playfield.classList.remove("has-bubbles");
  showScreen("game");
  startSessionClock();
  createBubble();
  pauseButton.focus();
}

function pauseSession() {
  window.clearInterval(clockTimer);
  window.clearInterval(spawnTimer);
  playfield.querySelectorAll(".bubble").forEach((bubble) => {
    bubble.style.animationPlayState = "paused";
  });
  setPhase("paused");
}

function finishSession() {
  window.clearInterval(clockTimer);
  window.clearInterval(spawnTimer);
  playfield.querySelectorAll(".bubble").forEach((bubble) => bubble.remove());
  playfield.classList.remove("has-bubbles");
  setPhase("finished");
  finalScore.textContent = String(score);
  finalScoreLabel.textContent = score === 1 ? " bubble popped" : " bubbles popped";
  showScreen("results");
  document.querySelector("#results-title").focus();
}

function resumeSession() {
  playfield.querySelectorAll(".bubble").forEach((bubble) => {
    bubble.style.animationPlayState = "";
  });
  startSessionClock();
}

function startSessionClock() {
  setPhase("running");
  spawnTimer = window.setInterval(createBubble, 650);
  clockTimer = window.setInterval(() => {
    secondsLeft -= 1;
    renderTime();

    if (secondsLeft <= 0) {
      finishSession();
    }
  }, 1000);
}

welcomeButton.addEventListener("click", startSession);

pauseButton.addEventListener("click", () => {
  if (phase === "running") {
    pauseSession();
  } else if (phase === "paused") {
    resumeSession();
  }
});

endButton.addEventListener("click", finishSession);
replayButton.addEventListener("click", startSession);
exitButton.addEventListener("click", () => {
  window.clearInterval(clockTimer);
  window.clearInterval(spawnTimer);
  playfield.querySelectorAll(".bubble").forEach((bubble) => bubble.remove());
  playfield.classList.remove("has-bubbles");
  phase = "welcome";
  showScreen("welcome");
  document.querySelector("#welcome-title").focus();
});

renderTime();
