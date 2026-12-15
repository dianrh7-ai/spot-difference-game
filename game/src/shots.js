// Screenshot staging: ?shot=play|feature|clear|title drives the real game
// code into a representative moment, so the four hand-in screenshots are
// honest renders of play, never mock-ups. v2 shows Blitz mode with the
// fever burning, the freeze/reveal/shield power-ups on the final scene,
// the sticker gallery, and the mode picker.

function findSome(game, api, count) {
  const hidden = game.active.filter((d) => !d.found);
  hidden.slice(0, count).forEach((d, i) => {
    api.clickPanel(i % 2 ? "right" : "left", d.x, d.y);
  });
  // Scripted finds land in one instant; keep only the last find's floater
  // pair, as a real player's screen would show.
  game.floaters = game.floaters.slice(-2);
}

export function stageShot(game, name, api) {
  if (name === "play") {
    // Cover shot: BLITZ on Starlight Festival (14 differences), six rings
    // up, fever ignited by the fast streak, double points flowing.
    game.score = 0;
    game.stars = [3, 3, 2, 2, 3, 2];
    game.stickers = [true, true, true, true, true, true];
    api.startLevel(6, "blitz");
    findSome(game, api, 6);
    game.timeLeft = 31;
    api.say("FEVER! Double points while it burns!");
    api.toast("BLITZ x2 · FEVER x2 · 8 still hiding!");
  } else if (name === "feature") {
    // Grand Twin Gala, all sixteen tricks: five found, clock frozen,
    // shield armed, and a free Reveal ring glowing on the next lie.
    game.score = 8600;
    game.stars = [3, 3, 2, 2, 3, 2, 3];
    game.stickers = [true, true, true, true, true, true, true];
    game.power = { freeze: 2, reveal: 2, shield: 2 };
    api.startLevel(7, "classic");
    findSome(game, api, 5);
    game.timeLeft = 44;
    api.usePower("freeze");
    api.usePower("shield");
    api.usePower("reveal");
    // Aim the reveal ring at a central hidden difference so it reads
    // clearly in the render instead of clipping at the frame edge.
    const central = game.active.find((d) => !d.found && d.x > 150 && d.x < 420);
    if (central) game.hintId = central.id;
    api.say("Frozen clock, shield up — there it glows…");
    api.toast("FREEZE + SHIELD + REVEAL · 11 still hiding!");
  } else if (name === "clear") {
    // A clean solve: three stars, the sticker earned, gallery filling up.
    game.score = 4200;
    game.stars = [3, 3, 2, 2];
    game.stickers = [true, true, true, true];
    api.startLevel(4, "classic");
    game.timeLeft = 38;
    findSome(game, api, game.active.length);
  } else {
    game.selectedMode = "blitz";
    game.mode = "blitz";
    api.showTitle();
  }
  api.updateHud();
}
