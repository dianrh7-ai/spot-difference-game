// Procedural twin-window scenes. drawScene paints one picture; the right
// picture passes a set of difference ids, and each id flips exactly one
// small detail. Everything else is drawn from the same seed, so the two
// panels are identical except where a difference says otherwise.

import { PANEL_W, PANEL_H } from "./data.js";

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, level, changed) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, level.sky[0]);
  grad.addColorStop(0.55, level.sky[1]);
  grad.addColorStop(1, level.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Stars: fixed field from the level seed. The "stars" difference removes
  // the bright cluster in the top-left corner.
  const rng = mulberry(level.seed * 977 + 13);
  for (let i = 0; i < 90; i++) {
    const x = rng() * PANEL_W;
    const y = rng() * 230;
    const r = 0.8 + rng() * 1.7;
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    circle(ctx, x, y, r, "#ffffff");
  }
  ctx.globalAlpha = 1;
  if (!changed.has("stars")) {
    const cluster = [[70, 44], [96, 62], [122, 40], [88, 84], [116, 78]];
    for (const [x, y] of cluster) {
      circle(ctx, x, y, 3.4, "#fff7cc");
      ctx.strokeStyle = "rgba(255,247,204,0.8)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y);
      ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8);
      ctx.stroke();
    }
  }

  // Crescent moon; the difference mirrors which way it faces.
  const flip = changed.has("moon") ? -1 : 1;
  ctx.save();
  ctx.translate(472, 74);
  ctx.scale(flip, 1);
  circle(ctx, 0, 0, 30, "#f7ead1");
  circle(ctx, 14, -8, 26, level.sky[0]);
  circle(ctx, -12, 12, 4, "rgba(190,160,110,0.55)");
  circle(ctx, -18, -4, 3, "rgba(190,160,110,0.55)");
  ctx.restore();

  // A diamond kite drifts left of the cloud; in the twin it has blown away.
  if (!changed.has("kite")) {
    ctx.save();
    ctx.translate(176, 118);
    ctx.rotate(0.18);
    ctx.fillStyle = "#00b8a9";
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(21, 0); ctx.lineTo(0, 34); ctx.lineTo(-21, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(21, 0); ctx.lineTo(0, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(253,246,227,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -30); ctx.lineTo(0, 34);
    ctx.moveTo(-21, 0); ctx.lineTo(21, 0);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "rgba(253,246,227,0.75)"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(182, 150);
    ctx.quadraticCurveTo(196, 172, 184, 194);
    ctx.stroke();
    for (const [bx, by, c] of [[190, 164, "#ff5d8f"], [188, 182, "#ffd166"]]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(bx, by); ctx.lineTo(bx + 11, by - 6); ctx.lineTo(bx + 11, by + 6);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx, by); ctx.lineTo(bx - 11, by - 6); ctx.lineTo(bx - 11, by + 6);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawCloud(ctx, x, y, s, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y + 6 * s, 30 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 32 * s, y + 6 * s, 32 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 2 * s, y - 12 * s, 28 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFarTowers(ctx, level, changed) {
  ctx.fillStyle = "rgba(16,18,40,0.55)";
  const towers = [
    [0, 150, 64, 210], [70, 118, 52, 242], [132, 168, 74, 192],
    [216, 132, 48, 228], [352, 142, 58, 218], [418, 172, 44, 188],
  ];
  for (const [x, y, w, h] of towers) ctx.fillRect(x, y, w, h);
  // Tiny far windows, same seed both panels.
  const rng = mulberry(level.seed * 331 + 7);
  for (let i = 0; i < 130; i++) {
    const x = rng() * 470;
    const y = 140 + rng() * 205;
    ctx.globalAlpha = 0.25 + rng() * 0.65;
    ctx.fillStyle = rng() > 0.3 ? "#ffd98a" : "#bcd7ff";
    ctx.fillRect(x, y, 4, 6);
  }
  ctx.globalAlpha = 1;

  // Clock tower on the right edge; its hands jump in the twin.
  ctx.fillStyle = level.wall;
  ctx.fillRect(484, 196, 58, 196);
  ctx.fillStyle = level.roof;
  ctx.beginPath();
  ctx.moveTo(476, 198); ctx.lineTo(513, 158); ctx.lineTo(550, 198);
  ctx.closePath(); ctx.fill();
  circle(ctx, 513, 212, 21, "#fdf6e3");
  ctx.strokeStyle = "#33415c"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(513, 212, 21, 0, Math.PI * 2); ctx.stroke();
  const hourAngle = changed.has("clock") ? -Math.PI / 6 : Math.PI / 3;
  ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(513, 212);
  ctx.lineTo(513 + Math.sin(hourAngle) * 11, 212 - Math.cos(hourAngle) * 11);
  ctx.moveTo(513, 212);
  ctx.lineTo(513 + 7, 212 - 13);
  ctx.stroke();
  circle(ctx, 513, 212, 2.6, "#33415c");

  // Pennant on the spire; the twin's flag flies the other way, in red.
  ctx.strokeStyle = "#fdf6e3"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(513, 160); ctx.lineTo(513, 118); ctx.stroke();
  circle(ctx, 513, 116, 4, level.accent);
  const flagDir = changed.has("flag") ? -1 : 1;
  ctx.fillStyle = changed.has("flag") ? "#ef476f" : "#00b8a9";
  ctx.beginPath();
  ctx.moveTo(513, 120);
  ctx.lineTo(513 + 34 * flagDir, 130);
  ctx.lineTo(513, 141);
  ctx.closePath(); ctx.fill();
}

function drawBuildings(ctx, level, changed) {
  // Left house with the window that can go dark.
  ctx.fillStyle = level.wall;
  ctx.fillRect(36, 238, 168, 176);
  ctx.fillStyle = level.roof;
  ctx.beginPath();
  ctx.moveTo(24, 242); ctx.lineTo(120, 196); ctx.lineTo(216, 242);
  ctx.closePath(); ctx.fill();
  // Centre house.
  ctx.fillStyle = shade(level.wall, 18);
  ctx.fillRect(232, 258, 150, 156);
  ctx.fillStyle = level.roof;
  ctx.beginPath();
  ctx.moveTo(222, 262); ctx.lineTo(307, 220); ctx.lineTo(392, 262);
  ctx.closePath(); ctx.fill();
  // Right house behind the lantern post.
  ctx.fillStyle = shade(level.wall, -14);
  ctx.fillRect(398, 248, 96, 166);
  ctx.fillStyle = level.roof;
  ctx.beginPath();
  ctx.moveTo(390, 252); ctx.lineTo(446, 214); ctx.lineTo(502, 252);
  ctx.closePath(); ctx.fill();

  // Chimney with drifting smoke puffs (the smoke can stop).
  ctx.fillStyle = "#6d4c41";
  ctx.fillRect(318, 196, 24, 44);
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(314, 190, 32, 10);
  if (!changed.has("smoke")) {
    const puffs = [[330, 172, 11], [342, 152, 14], [358, 130, 17], [378, 110, 20]];
    for (const [x, y, r] of puffs) {
      ctx.globalAlpha = 0.75;
      circle(ctx, x, y, r, "#e8e4f2");
    }
    ctx.globalAlpha = 1;
  }

  // Window grids. One special window (128,252) is the difference.
  const lit = "#ffd98a";
  const dark = "#26324d";
  const windows = [
    [64, 268], [96, 268], [160, 268], [64, 308], [160, 308], [96, 348], [160, 348],
    [258, 292], [330, 292], [258, 336], [330, 336],
    [422, 282], [458, 282], [422, 326], [458, 326],
  ];
  for (const [x, y] of windows) {
    ctx.fillStyle = lit;
    rr(ctx, x, y, 20, 26, 3); ctx.fill();
    ctx.strokeStyle = "rgba(20,16,40,0.65)"; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 20, 26);
    ctx.beginPath();
    ctx.moveTo(x + 10, y); ctx.lineTo(x + 10, y + 26);
    ctx.stroke();
  }
  ctx.fillStyle = changed.has("window") ? dark : lit;
  rr(ctx, 118, 240, 20, 26, 3); ctx.fill();
  ctx.strokeStyle = "rgba(20,16,40,0.65)"; ctx.lineWidth = 2;
  ctx.strokeRect(118, 240, 20, 26);
  ctx.beginPath(); ctx.moveTo(128, 240); ctx.lineTo(128, 266); ctx.stroke();
  // Flower boxes under two windows.
  for (const x of [60, 324]) {
    ctx.fillStyle = "#7a4a2b";
    ctx.fillRect(x, 296, 28, 8);
    for (let i = 0; i < 4; i++) circle(ctx, x + 5 + i * 7, 293, 3.4, i % 2 ? "#ff8fab" : "#ffd166");
  }

  // Centre house door with a festival wreath; the twin's door is bare.
  ctx.fillStyle = changed.has("wreath") ? "#546e7a" : "#8e44ad";
  rr(ctx, 290, 356, 34, 58, 6); ctx.fill();
  ctx.strokeStyle = "rgba(20,16,40,0.7)"; ctx.lineWidth = 2.4;
  rr(ctx, 290, 356, 34, 58, 6); ctx.stroke();
  circle(ctx, 318, 388, 3, "#ffd166");
  if (!changed.has("wreath")) {
    ctx.strokeStyle = "#2d6a4f"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(307, 382, 13, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      circle(ctx, 307 + Math.cos(a) * 13, 382 + Math.sin(a) * 13, 3.6,
        i % 2 ? "#ff5d8f" : "#ffd166");
    }
    circle(ctx, 307, 396, 4.4, "#ef476f");
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt);
  const g = clamp(((n >> 8) & 0xff) + amt);
  const b = clamp((n & 0xff) + amt);
  return `rgb(${r},${g},${b})`;
}

function drawLaundry(ctx, changed) {
  // Line strung between the left and centre houses.
  ctx.strokeStyle = "rgba(240,240,255,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(204, 252);
  ctx.quadraticCurveTo(300, 274, 396, 250);
  ctx.stroke();
  const shirts = [
    { x: 232, y: 258, c: "#4cc9f0" },
    { x: 282, y: 264, c: changed.has("laundry") ? "#f72585" : "#ffd166" },
    { x: 332, y: 260, c: "#80ed99" },
  ];
  for (const s of shirts) {
    ctx.fillStyle = s.c;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + 34, s.y);
    ctx.lineTo(s.x + 40, s.y + 12);
    ctx.lineTo(s.x + 30, s.y + 16);
    ctx.lineTo(s.x + 30, s.y + 40);
    ctx.lineTo(s.x + 4, s.y + 40);
    ctx.lineTo(s.x + 4, s.y + 16);
    ctx.lineTo(s.x - 6, s.y + 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f1fa8c";
    ctx.fillRect(s.x + 6, s.y - 5, 4, 7);
    ctx.fillRect(s.x + 24, s.y - 5, 4, 7);
  }
}

function drawShopAndLantern(ctx, level, changed) {
  // Fish-market awning and hanging sign on the left house.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#fdf6e3" : level.awning;
    ctx.beginPath();
    ctx.moveTo(52 + i * 26, 330);
    ctx.lineTo(78 + i * 26, 330);
    ctx.lineTo(84 + i * 26, 354);
    ctx.lineTo(46 + i * 26, 354);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#3a2a1e";
  ctx.fillRect(60, 356, 128, 58);
  ctx.fillStyle = "#ffe8c2";
  ctx.fillRect(68, 364, 112, 34);
  // Crates of fish under the awning.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(66 + i * 42, 402, 38, 14);
    ctx.fillStyle = "#a8dadc";
    ctx.beginPath();
    ctx.ellipse(85 + i * 42, 401, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The hanging fish sign; in the twin the fish has swum away.
  ctx.strokeStyle = "#2b2118"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(214, 318); ctx.lineTo(214, 338); ctx.stroke();
  ctx.fillStyle = "#5d4037";
  rr(ctx, 178, 338, 72, 38, 8); ctx.fill();
  ctx.strokeStyle = level.accent; ctx.lineWidth = 2.4;
  rr(ctx, 178, 338, 72, 38, 8); ctx.stroke();
  if (!changed.has("fishsign")) {
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.ellipse(208, 357, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(225, 357); ctx.lineTo(240, 346); ctx.lineTo(240, 368);
    ctx.closePath(); ctx.fill();
    circle(ctx, 197, 354, 2.6, "#3a2a1e");
  } else {
    ctx.fillStyle = "rgba(253,246,227,0.35)";
    ctx.font = "bold 15px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("FISH", 214, 362);
  }

  // Lantern post; the twin's lantern is dark.
  ctx.fillStyle = "#232946";
  ctx.fillRect(398, 306, 7, 110);
  ctx.beginPath();
  ctx.moveTo(401, 306); ctx.quadraticCurveTo(401, 284, 424, 284);
  ctx.lineWidth = 6; ctx.strokeStyle = "#232946"; ctx.stroke();
  const on = !changed.has("lantern");
  if (on) {
    const glow = ctx.createRadialGradient(424, 302, 4, 424, 302, 52);
    glow.addColorStop(0, "rgba(255,209,102,0.85)");
    glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(368, 246, 112, 112);
  }
  ctx.fillStyle = "#232946";
  ctx.fillRect(410, 282, 28, 7);
  ctx.fillStyle = on ? "#ffd166" : "#4a4e69";
  rr(ctx, 412, 289, 24, 30, 6); ctx.fill();
  ctx.strokeStyle = "#232946"; ctx.lineWidth = 2.4;
  rr(ctx, 412, 289, 24, 30, 6); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(418, 289); ctx.lineTo(418, 319);
  ctx.moveTo(430, 289); ctx.lineTo(430, 319);
  ctx.stroke();
}

function drawForeground(ctx, level, changed) {
  // Canal glimpse bottom-left with a little boat.
  ctx.fillStyle = level.water;
  ctx.fillRect(0, 446, 196, 74);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(10 + i * 8, 496 + i * 6);
    ctx.quadraticCurveTo(60, 490 + i * 6, 120 + i * 10, 496 + i * 6);
    ctx.stroke();
  }
  // Boat hull, mast and sail (the sail changes colour in the twin).
  ctx.fillStyle = "#7a4a2b";
  ctx.beginPath();
  ctx.moveTo(38, 478); ctx.lineTo(132, 478); ctx.lineTo(116, 498); ctx.lineTo(54, 498);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(82, 414, 5, 66);
  ctx.fillStyle = changed.has("sail") ? "#4cc9f0" : "#ef476f";
  ctx.beginPath();
  ctx.moveTo(90, 418); ctx.lineTo(90, 472); ctx.lineTo(128, 472);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fdf6e3";
  ctx.beginPath();
  ctx.moveTo(79, 424); ctx.lineTo(79, 472); ctx.lineTo(48, 472);
  ctx.closePath(); ctx.fill();
  circle(ctx, 84, 410, 5, level.accent);

  // Rooftop terrace the viewer stands on.
  ctx.fillStyle = level.roof;
  ctx.fillRect(196, 414, 364, 106);
  ctx.fillStyle = shade(level.roof, 22);
  ctx.fillRect(196, 414, 364, 12);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  for (let x = 216; x < 560; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, 426); ctx.lineTo(x, 520); ctx.stroke();
  }
  // String lights along the parapet.
  ctx.strokeStyle = "rgba(255,240,200,0.7)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(200, 432);
  ctx.quadraticCurveTo(380, 458, 556, 430);
  ctx.stroke();
  const bulbColours = ["#ffd166", "#ff8fab", "#8ecae6", "#95d5b2"];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = 200 + t * 356;
    const y = 432 + Math.sin(t * Math.PI) * 15 - t * 2;
    circle(ctx, x, y + 6, 4.4, bulbColours[i % 4]);
  }

  // Plant pot; its flower can be missing.
  ctx.fillStyle = "#b5651d";
  ctx.beginPath();
  ctx.moveTo(146, 470); ctx.lineTo(192, 470); ctx.lineTo(184, 506); ctx.lineTo(154, 506);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8d4e15";
  ctx.fillRect(142, 460, 54, 12);
  ctx.strokeStyle = "#2d6a4f"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(169, 462);
    ctx.quadraticCurveTo(169 + dx, 442, 169 + dx * 1.5, 430);
    ctx.stroke();
    ctx.fillStyle = "#40916c";
    ctx.beginPath();
    ctx.ellipse(169 + dx * 1.4, 440, 9, 5, dx * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!changed.has("flower")) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      circle(ctx, 169 + Math.cos(a) * 10, 428 + Math.sin(a) * 10, 7, "#ff5d8f");
    }
    circle(ctx, 169, 428, 6.5, "#ffd166");
  }

  // Tama the cat sits on the parapet; her tail curls the other way.
  drawSittingCat(ctx, 478, 448, "#95d5b2", "#eefaf2", changed.has("cattail") ? -1 : 1);
  // A second cat naps by the pot, wearing a bow the twin can steal.
  drawSittingCat(ctx, 262, 478, "#f4a259", "#fff3e2", 1);
  if (!changed.has("bow")) {
    ctx.fillStyle = "#ef476f";
    ctx.beginPath();
    ctx.moveTo(250, 442); ctx.lineTo(228, 430); ctx.lineTo(230, 454);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(250, 442); ctx.lineTo(272, 430); ctx.lineTo(270, 454);
    ctx.closePath(); ctx.fill();
    circle(ctx, 250, 442, 6.5, "#c9184a");
    circle(ctx, 250, 442, 2.6, "#ffd166");
  }
}

export function drawSittingCat(ctx, x, y, fur, patch, tailDir) {
  // Tail first, curling out to one side.
  ctx.strokeStyle = fur;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 16 * tailDir, y + 26);
  ctx.quadraticCurveTo(x + 44 * tailDir, y + 30, x + 40 * tailDir, y - 2);
  ctx.stroke();
  circle(ctx, x + 40 * tailDir, y - 4, 6, patch);
  // Body and chest.
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 24, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = patch;
  ctx.beginPath();
  ctx.ellipse(x, y + 22, 13, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Paws.
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(x - 12, y + 38, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 12, y + 38, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Head with ears.
  ctx.fillStyle = fur;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 18, y - 26);
    ctx.lineTo(x + s * 22, y - 46);
    ctx.lineTo(x + s * 4, y - 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffb3c6";
    ctx.beginPath();
    ctx.moveTo(x + s * 15, y - 30);
    ctx.lineTo(x + s * 18, y - 41);
    ctx.lineTo(x + s * 8, y - 33);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = fur;
  }
  circle(ctx, x, y - 20, 21, fur);
  ctx.fillStyle = patch;
  ctx.beginPath();
  ctx.ellipse(x, y - 12, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes, nose, whiskers.
  circle(ctx, x - 8, y - 23, 2.8, "#232946");
  circle(ctx, x + 8, y - 23, 2.8, "#232946");
  ctx.fillStyle = "#e56b8c";
  ctx.beginPath();
  ctx.moveTo(x - 3, y - 15); ctx.lineTo(x + 3, y - 15); ctx.lineTo(x, y - 11);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(35,41,70,0.55)";
  ctx.lineWidth = 1.4;
  for (const s of [-1, 1]) {
    for (const dy of [-2, 2]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 10, y - 14 + dy);
      ctx.lineTo(x + s * 24, y - 16 + dy * 2);
      ctx.stroke();
    }
  }
}

export function drawScene(ctx, level, changed) {
  drawSky(ctx, level, changed);
  drawCloud(ctx, 268, 88, 1, changed.has("cloud") ? "#ff9ecb" : "#eef1fb");
  drawCloud(ctx, 120, 140, 0.7, "rgba(238,241,251,0.85)");
  drawCloud(ctx, 420, 128, 0.6, "rgba(238,241,251,0.75)");
  drawFarTowers(ctx, level, changed);
  drawBuildings(ctx, level, changed);
  drawLaundry(ctx, changed);
  drawShopAndLantern(ctx, level, changed);
  drawForeground(ctx, level, changed);
  // Rain streaks only on the pier level, identical in both panels.
  if (level.name === "Rainy Pier") {
    const rng = mulberry(99);
    ctx.strokeStyle = "rgba(210,230,255,0.5)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const x = rng() * PANEL_W;
      const y = rng() * PANEL_H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); ctx.stroke();
    }
  }
  // Soft vignette so the pair reads as one framed picture.
  const v = ctx.createRadialGradient(280, 260, 240, 280, 260, 430);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(8,8,28,0.28)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
