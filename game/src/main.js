// Mochi's Twin Windows — game state, input, HUD and screens.
// Two near-identical pictures hang side by side; the twin quietly changes a
// handful of details. Click a difference in either picture to ring it on
// both. Six scenes, rising difference counts, a shrinking clock, combo
// streaks for fast finds, and three hints per scene when the eye gives up.

import { LEVELS, DIFFERENCES, CATS, LINES, PANEL_W, PANEL_H } from "./data.js";
import { drawScene, drawSittingCat, mulberry } from "./scene.js";
import { stageShot } from "./shots.js";
import {
  playFound, playWrong, playHint, playTick, playClear, playLose, playClick,
  setMuted, isMuted,
} from "./sound.js";

const $ = (id) => document.getElementById(id);
const leftCanvas = $("panel-left");
const rightCanvas = $("panel-right");
const overlay = $("overlay");

const game = {
  phase: "title", // title | play | paused | clear | over | final
  levelIdx: 0,
  active: [], // differences in play: { ...def, found }
  score: 0,
  scoreAtLevelStart: 0,
  streak: 0,
  lastFindAt: -Infinity,
  timeLeft: 0,
  hints: 3,
  hintsUsed: 0,
  mistakes: 0,
  stars: [],
  hintId: null,
  hintUntil: 0,
  floaters: [],
  wrongMarks: [],
  shakeUntil: 0,
  lastTickSecond: -1,
  startedAt: performance.now(),
};

// Pre-rendered pictures for the current level; markers draw over them.
let leftArt = null;
let rightArt = null;

function pickDifferences(level) {
  const rng = mulberry(level.seed * 7919 + 5);
  const pool = [...DIFFERENCES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, level.diffs).map((d) => ({ ...d, found: false, foundAt: 0 }));
}

function renderPictures() {
  const level = LEVELS[game.levelIdx];
  const changed = new Set(game.active.map((d) => d.id));
  leftArt = document.createElement("canvas");
  leftArt.width = PANEL_W; leftArt.height = PANEL_H;
  drawScene(leftArt.getContext("2d"), level, new Set());
  rightArt = document.createElement("canvas");
  rightArt.width = PANEL_W; rightArt.height = PANEL_H;
  drawScene(rightArt.getContext("2d"), level, changed);
}

export function startLevel(idx) {
  game.levelIdx = idx;
  const level = LEVELS[idx];
  game.active = pickDifferences(level);
  game.timeLeft = level.seconds;
  game.hints = 3;
  game.hintsUsed = 0;
  game.mistakes = 0;
  game.streak = 0;
  game.hintId = null;
  game.floaters = [];
  game.wrongMarks = [];
  game.scoreAtLevelStart = game.score;
  game.phase = "play";
  renderPictures();
  hideOverlay();
  say(LINES.start);
  toast(`Level ${idx + 1}: ${level.name} — find ${level.diffs} differences!`);
  drawMascot();
  updateHud();
}

function foundCount() {
  return game.active.filter((d) => d.found).length;
}

function remaining() {
  return game.active.length - foundCount();
}

function multiplier() {
  return 1 + Math.min(Math.max(game.streak - 1, 0), 3);
}

function say(text) {
  $("speech").textContent = text;
}

function toast(text) {
  $("toast").textContent = text;
}

function drawMascot() {
  const cat = CATS[game.levelIdx % CATS.length];
  $("mascot-name").textContent = cat.name;
  const ctx = $("mascot").getContext("2d");
  ctx.clearRect(0, 0, 96, 150);
  ctx.save();
  ctx.translate(42, 66);
  ctx.scale(1.18, 1.18);
  drawSittingCat(ctx, 0, 0, cat.fur, cat.patch, 1);
  ctx.restore();
}

function updateHud() {
  const level = LEVELS[game.levelIdx];
  $("level-name").textContent = `Level ${game.levelIdx + 1} · ${level.name}`;
  $("found-count").textContent = foundCount();
  $("found-total").textContent = game.active.length || level.diffs;
  $("remain-count").textContent = remaining();
  $("score-text").textContent = game.score;
  $("hint-count").textContent = game.hints;
  $("hint-btn").disabled = game.phase !== "play" || game.hints <= 0 || remaining() === 0;

  const pips = $("pips");
  pips.innerHTML = "";
  for (const d of game.active) {
    const pip = document.createElement("div");
    pip.className = "pip" + (d.found ? " on" : "");
    pips.appendChild(pip);
  }

  const chip = $("combo-chip");
  const mult = multiplier();
  chip.textContent = game.streak >= 2 ? `COMBO x${mult} · streak ${game.streak}` : "COMBO x1";
  chip.className = mult >= 4 ? "blazing" : mult >= 2 ? "hot" : "";
  chip.id = "combo-chip";

  const dots = $("level-dots");
  dots.innerHTML = "";
  LEVELS.forEach((_, i) => {
    const dot = document.createElement("div");
    dot.className = "level-dot" + (i < game.levelIdx || game.stars[i] ? " done" : i === game.levelIdx ? " now" : "");
    dots.appendChild(dot);
  });

  const secs = Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, "0");
  $("timer-text").textContent = `${mm}:${ss}`;
  $("timer-text").className = "hud-big" + (game.timeLeft <= 15 && game.phase === "play" ? " low" : "");
  const fill = $("timer-fill");
  fill.style.width = `${Math.max(0, Math.min(100, (game.timeLeft / level.seconds) * 100))}%`;
  fill.className = game.timeLeft <= 15 ? "low" : "";
  fill.id = "timer-fill";
}

// ---------- Finding, missing, hinting ----------

export function clickPanel(panel, x, y) {
  if (game.phase !== "play") return;
  const now = performance.now();
  let best = null;
  let bestDist = Infinity;
  for (const d of game.active) {
    if (d.found) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r + 12 && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  if (best) {
    best.found = true;
    best.foundAt = now;
    game.streak = now - game.lastFindAt < 6000 ? game.streak + 1 : 1;
    game.lastFindAt = now;
    const points = 100 * multiplier();
    game.score += points;
    if (game.hintId === best.id) game.hintId = null;
    game.floaters.push({ panel, x: best.x, y: best.y - 34, text: `+${points}`, color: "#95d5b2", until: now + 1300 });
    if (multiplier() >= 2) {
      game.floaters.push({ panel, x: best.x, y: best.y - 62, text: `COMBO x${multiplier()}`, color: "#ffd166", until: now + 1300 });
    }
    playFound(game.streak);
    say(best.label);
    toast(`${best.label} ${remaining()} still hiding.`);
    updateHud();
    if (remaining() === 0) levelCleared();
  } else {
    game.mistakes += 1;
    game.streak = 0;
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.score = Math.max(0, game.score - 50);
    game.shakeUntil = now + 320;
    game.wrongMarks.push({ panel, x, y, until: now + 900 });
    game.floaters.push({ panel, x, y: y - 26, text: "-5s", color: "#ff8fab", until: now + 1100 });
    playWrong();
    say(LINES.wrong[game.mistakes % LINES.wrong.length]);
    toast("That detail matches in both pictures. −5 seconds!");
    updateHud();
    if (game.timeLeft <= 0) timeOut();
  }
}

export function useHint() {
  if (game.phase !== "play" || game.hints <= 0) return;
  const hidden = game.active.filter((d) => !d.found);
  if (!hidden.length) return;
  const target = hidden[Math.floor(Math.random() * hidden.length)];
  game.hints -= 1;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - 150);
  game.hintId = target.id;
  game.hintUntil = performance.now() + 2800;
  playHint();
  say(LINES.hint);
  toast("Hint: watch the glowing ring on both pictures (−150).");
  updateHud();
}

function starRating() {
  if (game.mistakes === 0 && game.hintsUsed === 0) return 3;
  if (game.mistakes <= 2 && game.hintsUsed <= 1) return 2;
  return 1;
}

function levelCleared() {
  const bonus = Math.ceil(game.timeLeft) * 10;
  game.score += bonus;
  const stars = starRating();
  game.stars[game.levelIdx] = stars;
  game.phase = game.levelIdx === LEVELS.length - 1 ? "final" : "clear";
  playClear();
  say(LINES.clear);
  updateHud();
  if (game.phase === "final") showFinal(bonus);
  else showClear(bonus, stars);
}

function timeOut() {
  game.phase = "over";
  playLose();
  say(LINES.timeout);
  updateHud();
  showOver();
}

// ---------- Overlay screens ----------

function showOverlay(html) {
  overlay.innerHTML = `<div class="card">${html}</div>`;
  overlay.classList.add("show");
}

function hideOverlay() {
  overlay.classList.remove("show");
  overlay.innerHTML = "";
}

function starsHtml(n) {
  return `<div class="stars">${"★".repeat(n)}<span class="dim">${"★".repeat(3 - n)}</span></div>`;
}

export function showTitle() {
  game.phase = "title";
  const rows = LEVELS.map((l, i) =>
    `<div class="lv"><b>${i + 1}. ${l.name}</b><span>${l.diffs} differences · ${l.seconds}s</span></div>`).join("");
  showOverlay(`
    <h1>Mochi's Twin Windows</h1>
    <p>Two pictures hang side by side — but the twin is lying. Small details
    have changed: a moon flipped, a lantern dark, a fish gone from its sign.
    Click every difference, in either picture, before the clock runs out.</p>
    <div class="level-list">${rows}</div>
    <div class="how">
      <span><b>Click</b> a difference to ring it</span>
      <span><b>Fast finds</b> build a combo x4</span>
      <span><b>H</b> hint · wrong click <b>−5s</b></span>
    </div>
    <button class="big-btn" id="start-btn" type="button">Start hunting</button>`);
  $("start-btn").addEventListener("click", () => {
    playClick();
    game.score = 0;
    game.stars = [];
    startLevel(0);
  });
  updateHud();
}

function showClear(bonus, stars) {
  const level = LEVELS[game.levelIdx];
  showOverlay(`
    <h2>${level.name} — solved!</h2>
    ${starsHtml(stars)}
    <p>${LINES.clear}</p>
    <div class="score-line">Time bonus <b>+${bonus}</b> · Score <b>${game.score}</b></div>
    <div class="score-line">Mistakes ${game.mistakes} · Hints used ${game.hintsUsed}</div>
    <button class="big-btn" id="next-btn" type="button">Next: ${LEVELS[game.levelIdx + 1].name}</button>`);
  $("next-btn").addEventListener("click", () => {
    playClick();
    startLevel(game.levelIdx + 1);
  });
}

function showOver() {
  const level = LEVELS[game.levelIdx];
  showOverlay(`
    <h2>Time's up on ${level.name}</h2>
    <p>${foundCount()} of ${game.active.length} differences found —
    ${remaining()} stayed hidden. The cats believe in you. Mostly.</p>
    <div class="score-line">Score <b>${game.score}</b></div>
    <button class="big-btn" id="retry-btn" type="button">Try this level again</button>`);
  $("retry-btn").addEventListener("click", () => {
    playClick();
    game.score = game.scoreAtLevelStart;
    startLevel(game.levelIdx);
  });
}

function showFinal(bonus) {
  const totalStars = game.stars.reduce((a, b) => a + (b || 0), 0);
  const grade = totalStars >= 16 ? "Grand Window Watcher"
    : totalStars >= 12 ? "Sharp-Eyed Sleuth"
    : totalStars >= 8 ? "Keen Kitten" : "Casual Glancer";
  showOverlay(`
    <h2>All six windows solved!</h2>
    ${starsHtml(Math.round(totalStars / LEVELS.length))}
    <p>Every twin exposed, from Rooftop Dawn to Moonlit Towers.</p>
    <div class="score-line">Final time bonus <b>+${bonus}</b></div>
    <div class="score-line">Total score <b>${game.score}</b> · Stars <b>${totalStars} / 18</b></div>
    <div class="grade">${grade}</div>
    <button class="big-btn" id="again-btn" type="button">Play again</button>`);
  $("again-btn").addEventListener("click", () => {
    playClick();
    game.score = 0;
    game.stars = [];
    startLevel(0);
  });
}

function togglePause() {
  if (game.phase === "play") {
    game.phase = "paused";
    showOverlay(`
      <h2>Paused</h2>
      <p>The twins wait, patiently, lying still.</p>
      <button class="big-btn" id="resume-btn" type="button">Keep hunting</button>`);
    $("resume-btn").addEventListener("click", togglePause);
  } else if (game.phase === "paused") {
    game.phase = "play";
    hideOverlay();
  }
  updateHud();
}

// ---------- Drawing the panels with markers ----------

function drawPanel(canvas, art, panel, now) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, PANEL_W, PANEL_H);
  const shaking = now < game.shakeUntil;
  const dx = shaking ? Math.sin(now / 18) * 4 : 0;
  ctx.save();
  ctx.translate(dx, 0);
  if (art) ctx.drawImage(art, 0, 0);

  // Hint ring pulses around the hidden difference on both pictures.
  if (game.hintId && now < game.hintUntil) {
    const d = game.active.find((a) => a.id === game.hintId);
    if (d && !d.found) {
      const pulse = 62 + Math.sin(now / 160) * 10;
      ctx.strokeStyle = "rgba(255,209,102,0.95)";
      ctx.lineWidth = 5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(d.x, d.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 17px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HINT", d.x, d.y - pulse - 10);
    }
  }

  // Found differences get a green ring and a tick on both pictures.
  for (const d of game.active) {
    if (!d.found) continue;
    const age = now - d.foundAt;
    const pop = age < 350 ? 1 + (1 - age / 350) * 0.45 : 1;
    ctx.strokeStyle = "#2ee66b";
    ctx.lineWidth = 5;
    ctx.shadowColor = "rgba(46,230,107,0.8)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(d.x, d.y, (d.r - 6) * pop, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    const bx = d.x + (d.r - 6) * 0.72;
    const by = d.y - (d.r - 6) * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = "#2ee66b";
    ctx.fill();
    ctx.strokeStyle = "#0c3b1e";
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bx - 6, by);
    ctx.lineTo(bx - 1.5, by + 5);
    ctx.lineTo(bx + 7, by - 5);
    ctx.stroke();
  }

  // Wrong clicks flash a red cross where the player clicked.
  for (const m of game.wrongMarks) {
    if (m.panel !== panel || now > m.until) continue;
    ctx.strokeStyle = "#ef476f";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(m.x - 16, m.y - 16); ctx.lineTo(m.x + 16, m.y + 16);
    ctx.moveTo(m.x + 16, m.y - 16); ctx.lineTo(m.x - 16, m.y + 16);
    ctx.stroke();
  }

  // Floating score text rises and fades.
  for (const f of game.floaters) {
    if (f.panel !== panel || now > f.until) continue;
    const rise = (f.until - now) / 1300;
    ctx.globalAlpha = Math.min(1, rise * 1.6);
    ctx.font = "bold 26px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(10,12,30,0.85)";
    const y = f.y - (1 - rise) * 34;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---------- Input ----------

function panelClick(panel) {
  return (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * PANEL_W;
    const y = ((event.clientY - rect.top) / rect.height) * PANEL_H;
    clickPanel(panel, x, y);
  };
}

leftCanvas.addEventListener("click", panelClick("left"));
rightCanvas.addEventListener("click", panelClick("right"));
$("hint-btn").addEventListener("click", useHint);
$("pause-btn").addEventListener("click", togglePause);
$("mute-btn").addEventListener("click", () => {
  setMuted(!isMuted());
  $("mute-btn").textContent = isMuted() ? "Sound off" : "Sound on";
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "h") useHint();
  else if (key === "p" || key === "escape") togglePause();
  else if (key === "m") $("mute-btn").click();
  else if (key === "enter" || key === " ") {
    const btn = overlay.querySelector(".big-btn");
    if (btn && overlay.classList.contains("show")) {
      event.preventDefault();
      btn.click();
    }
  }
});

// ---------- Main loop ----------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.phase === "play") {
    game.timeLeft -= dt;
    const secs = Math.ceil(game.timeLeft);
    if (secs !== game.lastTickSecond) {
      game.lastTickSecond = secs;
      if (secs <= 10 && secs > 0) playTick();
      updateHud();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      updateHud();
      timeOut();
    }
  }
  drawPanel(leftCanvas, leftArt, "left", now);
  drawPanel(rightCanvas, rightArt, "right", now);
  requestAnimationFrame(frame);
}

// Boot: show level 1 behind the title, or stage a screenshot scene.
game.active = pickDifferences(LEVELS[0]);
game.timeLeft = LEVELS[0].seconds;
renderPictures();
drawMascot();
const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  stageShot(game, shot, { startLevel, clickPanel, useHint, showTitle, updateHud, say, toast });
} else {
  showTitle();
}
updateHud();
requestAnimationFrame(frame);

// Exposed for the playtest harness; harmless in normal play.
window.__game = game;
window.__api = { startLevel, clickPanel, useHint, showTitle };
