// Cinder Bout — match state: fighters, bolts, sparks, rounds and screens.
import {
  FIGHTERS, MOVES, PROJECTILE, ROUND_SECONDS, ROUNDS_TO_WIN, METER_MAX, FLOOR_Y,
} from "./config.js";
import {
  makeFighter, resetFighter, updateFighter, attackBox, bodyBox, boxesOverlap, takeHit,
} from "./fighter.js";
import { makeRng } from "./rng.js";

export function makeWorld(seed) {
  const world = {
    rng: makeRng(seed),
    screen: "title",       // title | fight | roundEnd | matchEnd
    fighters: [makeFighter(FIGHTERS[0], 1), makeFighter(FIGHTERS[1], -1)],
    bolts: [],
    sparks: [],
    shake: 0,
    hitstop: 0,
    round: 1,
    wins: [0, 0],
    timerSteps: ROUND_SECONDS * 60,
    phaseT: 0,
    banner: "",
    winner: -1,
    lastCount: ROUND_SECONDS,
    tick: 0,
    events: [],
  };
  seedEmbers(world);
  return world;
}

function seedEmbers(world) {
  world.embers = [];
  for (let i = 0; i < 34; i++) {
    world.embers.push({
      x: world.rng.range(30, 1250),
      y: world.rng.range(120, 700),
      r: world.rng.range(1, 3.2),
      drift: world.rng.range(-0.25, 0.25),
      rise: world.rng.range(0.25, 0.9),
      phase: world.rng.range(0, Math.PI * 2),
    });
  }
}

export function startMatch(world) {
  world.wins = [0, 0];
  world.round = 1;
  world.winner = -1;
  startRound(world);
}

export function startRound(world) {
  resetFighter(world.fighters[0], FIGHTERS[0]);
  resetFighter(world.fighters[1], FIGHTERS[1]);
  world.fighters[0].meter = 0;
  world.fighters[1].meter = 0;
  world.bolts = [];
  world.sparks = [];
  world.timerSteps = ROUND_SECONDS * 60;
  world.lastCount = ROUND_SECONDS;
  world.screen = "fight";
  world.banner = "ROUND " + world.round;
  world.phaseT = 70;
  world.events.push({ type: "bell" });
}

function spawnSparks(world, x, y, n, hot) {
  for (let i = 0; i < n; i++) {
    world.sparks.push({
      x, y,
      vx: world.rng.range(-4.5, 4.5),
      vy: world.rng.range(-5.5, 1.5),
      life: world.rng.int(10, 26),
      maxLife: 26,
      size: world.rng.range(2, 5),
      hot,
    });
  }
}

function endRound(world, winnerIdx, byKo) {
  world.winner = winnerIdx;
  world.wins[winnerIdx] += 1;
  world.banner = byKo ? "K.O.!" : "TIME UP";
  world.phaseT = 130;
  if (world.wins[winnerIdx] >= ROUNDS_TO_WIN) {
    world.screen = "matchEnd";
  } else {
    world.screen = "roundEnd";
  }
  world.events.push({ type: "ko" });
}

function stepBolts(world) {
  const kept = [];
  for (const bolt of world.bolts) {
    bolt.x += bolt.vx;
    bolt.life -= 1;
    bolt.trail += 1;
    const foe = world.fighters[1 - bolt.owner];
    const fb = bodyBox(foe);
    const hits = bolt.x + PROJECTILE.radius > fb.x0 && bolt.x - PROJECTILE.radius < fb.x1
      && bolt.y > fb.y0 && bolt.y < fb.y1 && foe.state !== "ko";
    if (hits) {
      const result = takeHit(foe, "special", bolt.dir);
      spawnSparks(world, bolt.x, bolt.y, 18, true);
      world.shake = Math.max(world.shake, 7);
      world.hitstop = 4;
      world.events.push({ type: result === "block" ? "block" : "hit", heavy: true });
      if (result === "ko") endRound(world, bolt.owner, true);
      continue;
    }
    if (bolt.life > 0 && bolt.x > 10 && bolt.x < 1270) kept.push(bolt);
  }
  world.bolts = kept;
}

function stepMelee(world) {
  for (let i = 0; i < 2; i++) {
    const atk = world.fighters[i];
    const def = world.fighters[1 - i];
    if (atk.hasHit || def.state === "ko") continue;
    const box = attackBox(atk);
    if (!box) continue;
    if (!boxesOverlap(box, bodyBox(def))) continue;
    atk.hasHit = true;
    const result = takeHit(def, box.move, atk.facing);
    atk.meter = Math.min(METER_MAX, atk.meter + MOVES[box.move].meterGain);
    const midX = (Math.max(box.x0, bodyBox(def).x0) + Math.min(box.x1, bodyBox(def).x1)) / 2;
    spawnSparks(world, midX, MOVES[box.move].height ? def.y - MOVES[box.move].height : def.y - 90, box.move === "kick" ? 13 : 9, result !== "block");
    world.shake = Math.max(world.shake, box.move === "kick" ? 5 : 3);
    world.hitstop = box.move === "kick" ? 4 : 3;
    world.events.push({ type: result === "block" ? "block" : "hit", heavy: box.move === "kick" });
    if (result === "ko") endRound(world, i, true);
  }
}

function stepSparks(world) {
  const kept = [];
  for (const s of world.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.35;
    s.life -= 1;
    if (s.life > 0) kept.push(s);
  }
  world.sparks = kept;
  for (const e of world.embers) {
    e.y -= e.rise;
    e.x += e.drift + Math.sin(e.phase += 0.02) * 0.15;
    if (e.y < 90) { e.y = 700; e.x = world.rng.range(30, 1250); }
  }
}

const IDLE_PAD = {
  left: false, right: false, jump: false, block: false,
  jab: false, kick: false, special: false,
  pressed: { jump: false, jab: false, kick: false, special: false },
};

// One fixed simulation step. pads = [padP1, padP2] from input.js.
export function stepWorld(world, pads) {
  world.events = [];
  world.tick += 1;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.7);
  stepSparks(world);

  if (world.screen !== "fight") {
    if (world.phaseT > 0) world.phaseT -= 1;
    if (world.screen === "roundEnd" && world.phaseT === 0) {
      world.round += 1;
      startRound(world);
    }
    // Bodies still settle during slow moments and on the end screens.
    updateFighter(world.fighters[0], IDLE_PAD, world.fighters[1], world.events);
    updateFighter(world.fighters[1], IDLE_PAD, world.fighters[0], world.events);
    world.events = world.events.filter((e) => e.type === "bell");
    return;
  }

  if (world.phaseT > 0) world.phaseT -= 1;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return;
  }

  updateFighter(world.fighters[0], pads[0], world.fighters[1], world.events);
  updateFighter(world.fighters[1], pads[1], world.fighters[0], world.events);

  // Keep the two bodies from passing through each other.
  const [a, b] = world.fighters;
  const minGap = 50;
  if (Math.abs(a.x - b.x) < minGap && a.y > FLOOR_Y - 40 && b.y > FLOOR_Y - 40) {
    const push = (minGap - Math.abs(a.x - b.x)) / 2;
    const dir = a.x <= b.x ? -1 : 1;
    a.x += dir * push;
    b.x -= dir * push;
  }

  for (const ev of world.events) {
    if (ev.type === "spawnBolt") {
      world.bolts.push({
        owner: world.fighters.indexOf(ev.from),
        x: ev.from.x + ev.from.facing * 52,
        y: ev.from.y - 108,
        vx: ev.from.facing * PROJECTILE.speed,
        dir: ev.from.facing,
        life: PROJECTILE.life,
        trail: 0,
      });
      world.events.push({ type: "shoot" });
    }
  }

  stepMelee(world);
  if (world.screen === "fight") stepBolts(world);

  world.timerSteps -= 1;
  const seconds = Math.ceil(world.timerSteps / 60);
  if (seconds !== world.lastCount && seconds <= 5 && seconds > 0) {
    world.events.push({ type: "count" });
  }
  world.lastCount = seconds;
  if (world.timerSteps <= 0 && world.screen === "fight") {
    const [fa, fb] = world.fighters;
    const winner = fa.health === fb.health ? (fa.health >= fb.health ? 0 : 1) : (fa.health > fb.health ? 0 : 1);
    endRound(world, winner, false);
  }
}
