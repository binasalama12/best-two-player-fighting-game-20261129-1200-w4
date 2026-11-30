// Cinder Bout — deterministic staging for screenshots.
// ?shot=start|play|special|end and ?seed=<n> pick a frozen, repeatable scene.
import { makeWorld, startMatch, stepWorld } from "./world.js";
import { SPECIAL_COST } from "./config.js";

export function readShotParams() {
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  if (!shot) return null;
  const seedRaw = Number.parseInt(params.get("seed") ?? "7", 10);
  return { shot, seed: Number.isFinite(seedRaw) ? seedRaw : 7 };
}

function pad(over) {
  const base = {
    left: false, right: false, block: false,
    pressed: { jump: false, jab: false, kick: false, special: false },
  };
  return Object.assign(base, over);
}

function scriptedPads(step) {
  // A little choreography: both smiths close in, trade blows, back off.
  const p1 = pad({});
  const p2 = pad({});
  if (step < 50) { p1.right = true; p2.left = true; }
  if (step === 55) p1.pressed.jab = true;
  if (step === 78) p2.pressed.kick = true;
  if (step > 95 && step < 120) { p1.left = true; p2.right = true; }
  if (step === 125) p2.pressed.jab = true;
  if (step === 140) p1.pressed.kick = true;
  if (step > 150 && step < 168) { p1.right = true; p2.left = true; }
  if (step === 172) p2.pressed.jab = true;
  if (step === 185) p1.block = true;
  return [p1, p2];
}

function runScript(world, steps) {
  for (let s = 0; s < steps; s++) stepWorld(world, scriptedPads(s));
  world.events = [];
}

export function stageScene(shot, seed) {
  const world = makeWorld(seed);
  if (shot === "start") return world; // title screen, untouched

  startMatch(world);
  if (shot === "play") {
    runScript(world, 190);
    world.banner = "";
    world.phaseT = 0;
    return world;
  }
  if (shot === "special") {
    runScript(world, 120);
    const caster = world.fighters[0];
    caster.state = "idle";
    caster.move = null;
    caster.meter = SPECIAL_COST + 25;
    const pads = [pad({ pressed: { jump: false, jab: false, kick: false, special: true } }), pad({})];
    stepWorld(world, pads);
    // Let the bolt travel into open view before freezing.
    for (let s = 0; s < 22; s++) stepWorld(world, [pad({}), pad({})]);
    world.banner = "";
    world.phaseT = 0;
    world.events = [];
    return world;
  }
  if (shot === "end") {
    runScript(world, 90);
    const loser = world.fighters[1];
    loser.health = 0;
    loser.state = "ko";
    loser.stateT = 9999;
    world.wins[0] = 2;
    world.winner = 0;
    world.screen = "matchEnd";
    world.banner = "K.O.!";
    world.phaseT = 90;
    world.events = [];
    return world;
  }
  return world;
}
