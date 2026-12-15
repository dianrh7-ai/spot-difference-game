// Mochi's Twin Windows — level facts, palettes and the difference catalogue.
// Every difference is one small change drawn into the right-hand "twin"
// picture only. Coordinates are in panel space: each picture is 560x520.

export const PANEL_W = 560;
export const PANEL_H = 520;

// The twelve possible differences. `label` is what Mochi announces when the
// player finds it, so a find always teaches the eye what changed.
export const DIFFERENCES = [
  { id: "moon",    x: 472, y: 74,  r: 40, label: "The crescent moon flipped!" },
  { id: "stars",   x: 96,  y: 62,  r: 38, label: "A star cluster vanished!" },
  { id: "cloud",   x: 268, y: 88,  r: 44, label: "That cloud turned pink!" },
  { id: "window",  x: 128, y: 252, r: 34, label: "A lit window went dark!" },
  { id: "lantern", x: 424, y: 304, r: 36, label: "The lantern burned out!" },
  { id: "fishsign",x: 214, y: 356, r: 42, label: "The fish left its sign!" },
  { id: "cattail", x: 500, y: 440, r: 40, label: "Tama's tail curled the other way!" },
  { id: "sail",    x: 84,  y: 442, r: 42, label: "The boat's sail changed colour!" },
  { id: "smoke",   x: 330, y: 168, r: 40, label: "The chimney stopped smoking!" },
  { id: "laundry", x: 300, y: 262, r: 38, label: "A shirt on the line changed colour!" },
  { id: "flower",  x: 169, y: 440, r: 36, label: "The pot lost its flower!" },
  { id: "clock",   x: 512, y: 212, r: 36, label: "The tower clock jumped an hour!" },
];

// Six named scenes. Difficulty rises two ways at once: more differences to
// hunt, and less time on the clock to hunt them in.
export const LEVELS = [
  {
    name: "Rooftop Dawn", diffs: 5, seconds: 95, seed: 11,
    sky: ["#2b3a67", "#7f6aa8", "#f2a65a"], roof: "#3d2c4e", wall: "#5b4470",
    accent: "#ffd166", awning: "#e4572e", water: "#35507a",
    blurb: "First light over the rooftops. Five things are not as they were.",
  },
  {
    name: "Fish Market", diffs: 6, seconds: 90, seed: 23,
    sky: ["#173f5f", "#20639b", "#7fc8bc"], roof: "#274156", wall: "#3d6e8f",
    accent: "#f6d743", awning: "#ee6c4d", water: "#1d5c74",
    blurb: "The morning catch is in. Someone has been moving the stock.",
  },
  {
    name: "Lantern Alley", diffs: 8, seconds: 88, seed: 37,
    sky: ["#1d1b4b", "#4a2a72", "#b565a7"], roof: "#2e2148", wall: "#4c3568",
    accent: "#ffb703", awning: "#9d4edd", water: "#2a3a6e",
    blurb: "A hundred lanterns, and a few of them are lying to you.",
  },
  {
    name: "Rainy Pier", diffs: 9, seconds: 85, seed: 41,
    sky: ["#263238", "#455a64", "#90a4ae"], roof: "#37474f", wall: "#546e7a",
    accent: "#ffe082", awning: "#26a69a", water: "#31556b",
    blurb: "Rain on the harbour. The twins drip in different places.",
  },
  {
    name: "Cat Café", diffs: 11, seconds: 82, seed: 53,
    sky: ["#4a2c2a", "#8d5a4a", "#e8b06a"], roof: "#5d3a33", wall: "#7d5245",
    accent: "#ffd166", awning: "#c1666b", water: "#5c4a6e",
    blurb: "Mochi's own café. The regulars swear nothing has moved.",
  },
  {
    name: "Moonlit Towers", diffs: 12, seconds: 80, seed: 67,
    sky: ["#0b1026", "#1d2a5e", "#4a5fa5"], roof: "#1c2340", wall: "#2e3a63",
    accent: "#f4f1de", awning: "#e07a5f", water: "#1d3557",
    blurb: "The final pair of windows. Every trick in the book, at once.",
  },
];

// The four cats who keep watch between the windows.
export const CATS = [
  { name: "Mochi", fur: "#f4a259", patch: "#fff3e2" },
  { name: "Kiko",  fur: "#8ecae6", patch: "#eaf6fb" },
  { name: "Suki",  fur: "#e8b4d8", patch: "#fdf0f8" },
  { name: "Tama",  fur: "#95d5b2", patch: "#eefaf2" },
];

export const LINES = {
  start: "Two windows, one liar. Click anything that differs!",
  found: ["Sharp eyes!", "Found it!", "Mochi approves.", "One less lie."],
  wrong: ["Nope — that matches.", "Same in both!", "Careful, time is ticking."],
  hint: "Look inside the glowing ring…",
  clear: "Every difference found. The windows agree again!",
  timeout: "Time! The twins keep their secrets… this time.",
};
