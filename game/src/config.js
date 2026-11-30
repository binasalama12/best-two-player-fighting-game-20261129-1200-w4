// Cinder Bout — every tunable number for the arena and its fighters.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;          // top surface of the forge floor
export const WALL_PAD = 46;          // how close a fighter may hug the edge
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;      // best of three
export const METER_MAX = 100;
export const SPECIAL_COST = 50;
export const CHIP_FRACTION = 0.15;   // share of damage that leaks through a block

export const GRAVITY = 0.85;
export const STEP_MS = 1000 / 60;    // fixed simulation step

// Move table: frames are counted at 60 steps per second.
// startup = wind-up, active = frames that can hit, recovery = vulnerable tail.
export const MOVES = {
  jab:     { damage: 5,  reach: 62,  startup: 5,  active: 4, recovery: 9,  knockback: 3.2, meterGain: 6,  height: 118 },
  kick:    { damage: 9,  reach: 84,  startup: 11, active: 5, recovery: 16, knockback: 6.0, meterGain: 9,  height: 62 },
  special: { damage: 12, reach: 0,   startup: 14, active: 1, recovery: 22, knockback: 7.5, meterGain: 0,  height: 108 },
};

export const PROJECTILE = { speed: 9.5, radius: 13, life: 130 };

export const FIGHTERS = [
  {
    name: "Cinder",
    skin: "#e8a06a",
    cloth: "#d96c2c",
    clothDark: "#9c4416",
    accent: "#ffd23e",
    hair: "#3a1c0d",
    startX: 380,
    walkSpeed: 4.45,
    jumpPower: 15.5,
    maxHealth: 100,
  },
  {
    name: "Flint",
    skin: "#c9b8a3",
    cloth: "#8a8f98",
    clothDark: "#565b63",
    accent: "#bfe3ff",
    hair: "#22252a",
    startX: 900,
    walkSpeed: 4.2,
    jumpPower: 16.2,
    maxHealth: 100,
  },
];
