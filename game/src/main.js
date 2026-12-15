// Mochi's Twin Windows — game state, input, HUD and screens.
// Two near-identical pictures hang side by side; the twin quietly changes a
// handful of details. Click a difference in either picture to ring it on
// both. Eight scenes, three modes (Classic, Blitz, Zen), combo streaks that
// ignite a double-points fever, freeze/reveal/shield power-ups, a sticker
// for every solved scene, and three hints per scene when the eye gives up.

import { LEVELS, DIFFERENCES, CATS, LINES, MODES, STICKERS, PANEL_W, PANEL_H } from "./data.js";
import { drawScene, drawSittingCat, mulberry } from "./scene.js";
import { stageShot } from "./shots.js";
import {
  playFound, playWrong, playHint, playTick, playClear, playLose, playClick,
  playPower, playFever, playShield, setMuted, isMuted,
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
  mode: "classic",
  selectedMode: "classic",
  elapsed: 0,
  feverUntil: 0,
  feverGauge: 0,
  power: { freeze: 1, reveal: 1, shield: 1 },
  frozenUntil: 0,
  shieldOn: false,
  revealRing: false,
  stickers: [],
  lastEarned: "",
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

export function startLevel(idx, mode) {
  if (mode && MODES[mode]) {
    game.mode = mode;
    game.selectedMode = mode;
  }
  game.levelIdx = idx;
  const level = LEVELS[idx];
  const rules = MODES[game.mode];
  game.active = pickDifferences(level);
  game.timeLeft = rules.timeScale === 0 ? 0 : Math.round(level.seconds * rules.timeScale);
  game.elapsed = 0;
  game.hints = 3;
  game.hintsUsed = 0;
  game.mistakes = 0;
  game.streak = 0;
  game.hintId = null;
  game.revealRing = false;
  game.feverUntil = 0;
  game.feverGauge = 0;
  game.frozenUntil = 0;
  game.shieldOn = false;
  for (const kind of Object.keys(game.power)) {
    game.power[kind] = Math.max(1, game.power[kind]);
  }
  game.floaters = [];
  game.wrongMarks = [];
  game.scoreAtLevelStart = game.score;
  game.phase = "play";
  renderPictures();
  hideOverlay();
  say(LINES.start);
  toast(`${rules.name} · Level ${idx + 1}: ${level.name} — find ${level.diffs} differences!`);
  drawMascot();
  updateHud();
}

export function feverActive(now = performance.now()) {
  return now < game.feverUntil;
}

function feverMult() {
  return feverActive() ? 2 : 1;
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
  const fever = feverActive();
  chip.textContent = fever
    ? `FEVER x2 · COMBO x${mult} · streak ${game.streak}`
    : game.streak >= 2 ? `COMBO x${mult} · streak ${game.streak}` : "COMBO x1";
  chip.className = fever || mult >= 4 ? "blazing" : mult >= 2 ? "hot" : "";
  chip.id = "combo-chip";
  $("mode-chip").textContent = MODES[game.mode].name
    + (MODES[game.mode].scoreMult > 1 ? " x2 PTS" : "");
  const feverPct = fever
    ? Math.max(0, Math.min(100, ((game.feverUntil - performance.now()) / 8000) * 100))
    : game.feverGauge;
  $("fever-fill").style.width = `${feverPct}%`;
  $("fever-label").textContent = fever ? "FEVER x2 BURNING!" : `FEVER ${Math.round(game.feverGauge)}%`;
  $("fever-track").className = fever ? "burning" : "";
  $("fever-track").id = "fever-track";
  document.body.classList.toggle("fever", fever);
  document.body.classList.toggle("frozen", performance.now() < game.frozenUntil);

  for (const kind of ["freeze", "reveal", "shield"]) {
    $(`count-${kind}`).textContent = game.power[kind];
    const btn = $(`power-${kind}`);
    btn.disabled = game.phase !== "play" || game.power[kind] <= 0
      || (kind === "shield" && game.shieldOn)
      || (kind === "freeze" && game.mode === "zen");
    btn.className = kind === "shield" && game.shieldOn ? "armed" : "";
  }
  const stickerRow = $("stickers");
  stickerRow.innerHTML = "";
  STICKERS.forEach((glyph, i) => {
    const cell = document.createElement("div");
    cell.className = "sticker" + (game.stickers[i] ? " got" : "");
    cell.textContent = game.stickers[i] ? glyph : "?";
    cell.title = LEVELS[i].name;
    stickerRow.appendChild(cell);
  });

  const dots = $("level-dots");
  dots.innerHTML = "";
  LEVELS.forEach((_, i) => {
    const dot = document.createElement("div");
    dot.className = "level-dot" + (i < game.levelIdx || game.stars[i] ? " done" : i === game.levelIdx ? " now" : "");
    dots.appendChild(dot);
  });

  const zen = game.mode === "zen";
  const frozen = performance.now() < game.frozenUntil;
  const secs = zen ? Math.floor(game.elapsed) : Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, "0");
  $("timer-text").textContent = zen ? `∞ ${mm}:${ss}` : frozen ? `❄ ${mm}:${ss}` : `${mm}:${ss}`;
  $("timer-text").className = "hud-big"
    + (!zen && game.timeLeft <= 15 && game.phase === "play" ? " low" : "");
  const total = Math.round(level.seconds * (MODES[game.mode].timeScale || 1));
  const fill = $("timer-fill");
  fill.style.width = zen ? "100%"
    : `${Math.max(0, Math.min(100, (game.timeLeft / total) * 100))}%`;
  fill.className = !zen && game.timeLeft <= 15 ? "low" : "";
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
    // A hot streak ignites the fever: double points for eight seconds.
    let ignited = false;
    if (!feverActive(now)) {
      game.feverGauge = Math.min(100,
        (game.streak / MODES[game.mode].feverStreak) * 100);
      if (game.streak >= MODES[game.mode].feverStreak) {
        game.feverUntil = now + 8000;
        game.feverGauge = 100;
        ignited = true;
      }
    }
    const points = 100 * multiplier() * feverMult() * MODES[game.mode].scoreMult;
    game.score += points;
    if (game.hintId === best.id) game.hintId = null;
    game.floaters.push({ panel, x: best.x, y: best.y - 34, text: `+${points}`, color: "#95d5b2", until: now + 1300 });
    if (ignited) {
      game.floaters.push({ panel, x: best.x, y: best.y - 62, text: "FEVER x2!", color: "#ef476f", until: now + 1600 });
    } else if (multiplier() >= 2) {
      game.floaters.push({ panel, x: best.x, y: best.y - 62, text: `COMBO x${multiplier()}`, color: "#ffd166", until: now + 1300 });
    }
    playFound(game.streak);
    if (ignited) playFever();
    say(ignited ? LINES.fever : best.label);
    toast(ignited
      ? `${best.label} FEVER x2 for 8s! ${remaining()} still hiding.`
      : `${best.label} ${remaining()} still hiding.`);
    updateHud();
    if (remaining() === 0) levelCleared();
  } else if (game.shieldOn) {
    // The shield eats the mistake: no time, no score, combo survives.
    game.shieldOn = false;
    game.wrongMarks.push({ panel, x, y, until: now + 900 });
    game.floaters.push({ panel, x, y: y - 26, text: "SHIELD!", color: "#95d5b2", until: now + 1300 });
    playShield();
    say(LINES.shieldUsed);
    toast("Shield blocked the penalty — combo kept!");
    updateHud();
  } else {
    const penalty = MODES[game.mode].wrongSeconds;
    game.mistakes += 1;
    game.streak = 0;
    game.feverGauge = 0;
    if (penalty > 0) game.timeLeft = Math.max(0, game.timeLeft - penalty);
    game.score = Math.max(0, game.score - 50);
    game.shakeUntil = now + 320;
    game.wrongMarks.push({ panel, x, y, until: now + 900 });
    game.floaters.push({ panel, x, y: y - 26, text: penalty ? `-${penalty}s` : "same!", color: "#ff8fab", until: now + 1100 });
    playWrong();
    say(LINES.wrong[game.mistakes % LINES.wrong.length]);
    toast(penalty
      ? `That detail matches in both pictures. −${penalty} seconds!`
      : "That detail matches in both pictures. Zen forgives.");
    updateHud();
    if (game.mode !== "zen" && game.timeLeft <= 0) timeOut();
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
  game.revealRing = false;
  game.hintUntil = performance.now() + 2800;
  playHint();
  say(LINES.hint);
  toast("Hint: watch the glowing ring on both pictures (−150).");
  updateHud();
}

// Freeze stops the clock, Reveal rings one difference for free, Shield
// forgives the next wrong click. One of each per scene, more are earned.
export function usePower(kind) {
  if (game.phase !== "play" || !(kind in game.power) || game.power[kind] <= 0) return false;
  const now = performance.now();
  if (kind === "freeze") {
    if (game.mode === "zen") return false;
    game.power.freeze -= 1;
    game.frozenUntil = Math.max(game.frozenUntil, now) + 6000;
    playPower();
    say(LINES.freeze);
    toast("FREEZE: the clock stops for 6 seconds!");
  } else if (kind === "reveal") {
    const hidden = game.active.filter((d) => !d.found);
    if (!hidden.length) return false;
    const target = hidden[Math.floor(Math.random() * hidden.length)];
    game.power.reveal -= 1;
    game.hintId = target.id;
    game.revealRing = true;
    game.hintUntil = now + 3200;
    playPower();
    say(LINES.reveal);
    toast("REVEAL: one difference rings free — click it!");
  } else if (kind === "shield") {
    if (game.shieldOn) return false;
    game.power.shield -= 1;
    game.shieldOn = true;
    playShield();
    say(LINES.shield);
    toast("SHIELD up: the next wrong click costs nothing.");
  }
  updateHud();
  return true;
}

function starRating() {
  if (game.mistakes === 0 && game.hintsUsed === 0) return 3;
  if (game.mistakes <= 2 && game.hintsUsed <= 1) return 2;
  return 1;
}

function galleryHtml() {
  const cells = STICKERS.map((glyph, i) =>
    `<div class="sticker${game.stickers[i] ? " got" : ""}" title="${LEVELS[i].name}">${game.stickers[i] ? glyph : "?"}</div>`).join("");
  return `<div class="gallery">${cells}</div>`;
}

function levelCleared() {
  const bonus = game.mode === "zen" ? 200
    : Math.ceil(game.timeLeft) * 10 * MODES[game.mode].scoreMult;
  game.score += bonus;
  const stars = starRating();
  game.stars[game.levelIdx] = stars;
  game.stickers[game.levelIdx] = true;
  const earnedKind = ["reveal", "freeze", "shield"][game.levelIdx % 3];
  game.power[earnedKind] += 1;
  game.lastEarned = `Sticker earned ${STICKERS[game.levelIdx]} · +1 ${earnedKind.toUpperCase()} power-up!`;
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
  const modeBtns = Object.entries(MODES).map(([key, m]) =>
    `<button class="mode-btn${game.selectedMode === key ? " sel" : ""}" data-mode="${key}" type="button">
       <b>${m.name}</b><span>${m.blurb}</span></button>`).join("");
  showOverlay(`
    <h1>Mochi's Twin Windows</h1>
    <p>Two pictures hang side by side — but the twin is lying: a moon flipped,
    a kite gone, a wreath stolen. Click every difference, in either picture.
    Fast streaks ignite <b>FEVER x2</b>; freeze, reveal and shield power-ups
    save you; every solved scene earns a sticker.</p>
    <div class="mode-row">${modeBtns}</div>
    <div class="level-list">${rows}</div>
    <div class="how">
      <span><b>Click</b> a difference to ring it</span>
      <span><b>Combo x4</b> + streak fever</span>
      <span><b>F</b> freeze · <b>R</b> reveal · <b>S</b> shield · <b>H</b> hint</span>
    </div>
    <button class="big-btn" id="start-btn" type="button">Start hunting</button>`);
  overlay.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClick();
      game.selectedMode = btn.dataset.mode;
      game.mode = btn.dataset.mode;
      showTitle();
    });
  });
  $("start-btn").addEventListener("click", () => {
    playClick();
    game.score = 0;
    game.stars = [];
    game.stickers = [];
    game.power = { freeze: 1, reveal: 1, shield: 1 };
    startLevel(0, game.selectedMode);
  });
  updateHud();
}

function showClear(bonus, stars) {
  const level = LEVELS[game.levelIdx];
  showOverlay(`
    <h2>${level.name} — solved!</h2>
    ${starsHtml(stars)}
    <p>${LINES.clear}</p>
    <div class="score-line">${game.mode === "zen" ? "Zen bonus" : "Time bonus"} <b>+${bonus}</b> · Score <b>${game.score}</b></div>
    <div class="score-line">Mistakes ${game.mistakes} · Hints used ${game.hintsUsed} · ${MODES[game.mode].name} mode</div>
    <div class="earned">${game.lastEarned}</div>
    ${galleryHtml()}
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
  const grade = totalStars >= 21 ? "Grand Window Watcher"
    : totalStars >= 16 ? "Sharp-Eyed Sleuth"
    : totalStars >= 10 ? "Keen Kitten" : "Casual Glancer";
  showOverlay(`
    <h2>All eight windows solved!</h2>
    ${starsHtml(Math.round(totalStars / LEVELS.length))}
    <p>Every twin exposed, from Rooftop Dawn to the Grand Twin Gala
    in ${MODES[game.mode].name} mode.</p>
    <div class="score-line">Final bonus <b>+${bonus}</b></div>
    <div class="score-line">Total score <b>${game.score}</b> · Stars <b>${totalStars} / 24</b></div>
    <div class="earned">${game.lastEarned} Sticker gallery complete!</div>
    ${galleryHtml()}
    <div class="grade">${grade}</div>
    <button class="big-btn" id="again-btn" type="button">Play again</button>`);
  $("again-btn").addEventListener("click", () => {
    playClick();
    game.score = 0;
    game.stars = [];
    game.stickers = [];
    game.power = { freeze: 1, reveal: 1, shield: 1 };
    startLevel(0, game.mode);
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
      ctx.fillText(game.revealRing ? "REVEAL!" : "HINT", d.x, d.y - pulse - 10);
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
$("power-freeze").addEventListener("click", () => usePower("freeze"));
$("power-reveal").addEventListener("click", () => usePower("reveal"));
$("power-shield").addEventListener("click", () => usePower("shield"));
$("pause-btn").addEventListener("click", togglePause);
$("mute-btn").addEventListener("click", () => {
  setMuted(!isMuted());
  $("mute-btn").textContent = isMuted() ? "Sound off" : "Sound on";
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "h") useHint();
  else if (key === "f") usePower("freeze");
  else if (key === "r") usePower("reveal");
  else if (key === "s") usePower("shield");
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
    if (game.mode === "zen") {
      game.elapsed += dt;
    } else if (now >= game.frozenUntil) {
      game.timeLeft -= dt;
    }
    const secs = game.mode === "zen" ? Math.floor(game.elapsed) : Math.ceil(game.timeLeft);
    if (secs !== game.lastTickSecond) {
      game.lastTickSecond = secs;
      if (game.mode !== "zen" && secs <= 10 && secs > 0) playTick();
      updateHud();
    }
    if (feverActive(now)) {
      // Drain the fever gauge smoothly without rebuilding the whole HUD.
      $("fever-fill").style.width =
        `${Math.max(0, Math.min(100, ((game.feverUntil - now) / 8000) * 100))}%`;
    } else if (document.body.classList.contains("fever")) {
      game.feverGauge = 0;
      updateHud();
    }
    if (game.mode !== "zen" && game.timeLeft <= 0) {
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
  stageShot(game, shot, { startLevel, clickPanel, useHint, usePower, showTitle, updateHud, say, toast });
} else {
  showTitle();
}
updateHud();
requestAnimationFrame(frame);

// Exposed for the playtest harness; harmless in normal play.
window.__game = game;
window.__api = { startLevel, clickPanel, useHint, usePower, showTitle, feverActive };
