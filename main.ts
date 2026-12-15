// Hand-in program for Mochi's Twin Windows (best-spot-the-difference-game).
// Copies game/ and the four named screenshots into the output directory,
// then writes dossier.json with the kit's buildDossier. Screenshots are
// copied by explicit name, never by folder, so a stale file left in
// screenshots/ can never push the entry over the four-image cap.

import {
  chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync,
  rmSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const SCREENSHOTS = [
  "1-blitz.jpg",
  "2-powerups.jpg",
  "3-stickers.jpg",
  "4-modes.jpg",
];

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function clearOutput(dir) {
  // Empty the output directory's contents only. The directory itself is a
  // mount point in the grader and must never be removed or renamed.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      copyTree(src, dst);
    } else if (entry.isFile()) {
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
    }
  }
}

function copyScreenshots(from, to) {
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  for (const name of SCREENSHOTS) {
    const src = join(from, name);
    if (!existsSync(src) || !statSync(src).isFile()) {
      throw new Error(`missing screenshot ${name}`);
    }
    const dst = join(to, name);
    copyFileSync(src, dst);
    chmodSync(dst, 0o644);
  }
}

clearOutput(outDir);
copyTree(join(here, "game"), join(outDir, "game"));
copyScreenshots(join(here, "screenshots"), join(outDir, "screenshots"));

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, "dossier.json"), dossier, { mode: 0o644 });
chmodSync(join(outDir, "dossier.json"), 0o644);
console.log(`dossier.json written (${dossier.length} bytes)`);
