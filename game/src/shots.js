// Screenshot staging: ?shot=play|feature|clear|title drives the real game
// code into a representative moment, so the four hand-in screenshots are
// honest renders of play, never mock-ups.

function findSome(game, api, count) {
  const hidden = game.active.filter((d) => !d.found);
  hidden.slice(0, count).forEach((d, i) => {
    api.clickPanel(i % 2 ? "right" : "left", d.x, d.y);
  });
}

export function stageShot(game, name, api) {
  if (name === "play") {
    // Cover shot: Fish Market mid-hunt, three rings up, three still hiding,
    // combo hot, clock visibly running.
    game.score = 0;
    api.startLevel(1);
    findSome(game, api, 3);
    game.timeLeft = 64;
    api.say("Sharp eyes! Three more are hiding…");
    api.toast("The fish left its sign! 3 still hiding.");
  } else if (name === "feature") {
    // Late game: Cat Café with eleven differences, five found and a hint
    // ring glowing around the next one.
    game.score = 2400;
    game.stars = [3, 3, 2, 2];
    api.startLevel(4);
    findSome(game, api, 5);
    game.timeLeft = 47;
    api.useHint();
    api.say("Look inside the glowing ring…");
  } else if (name === "clear") {
    // A clean solve: three stars and the time bonus.
    game.score = 1800;
    game.stars = [3, 2];
    api.startLevel(2);
    game.timeLeft = 38;
    findSome(game, api, game.active.length);
  } else {
    api.showTitle();
  }
  api.updateHud();
}
