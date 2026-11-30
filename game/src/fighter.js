// Cinder Bout — one fighter: body, physics, move phases and taking hits.
import { FLOOR_Y, GRAVITY, WALL_PAD, VIEW_W, MOVES, CHIP_FRACTION, METER_MAX, SPECIAL_COST } from "./config.js";

export const BODY_W = 54;
export const BODY_H = 168;

export function makeFighter(def, facing) {
  return {
    name: def.name,
    def,
    x: def.startX,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    health: def.maxHealth,
    meter: 0,
    state: "idle",        // idle | walk | jump | attack | hitstun | blockstun | ko
    stateT: 0,
    move: null,           // key into MOVES while attacking
    moveT: 0,
    hasHit: false,
    blocking: false,
    onGround: true,
    walkPhase: 0,
    flashT: 0,
  };
}

export function resetFighter(f, def) {
  f.x = def.startX;
  f.y = FLOOR_Y;
  f.vx = 0; f.vy = 0;
  f.health = def.maxHealth;
  f.state = "idle";
  f.stateT = 0;
  f.move = null;
  f.moveT = 0;
  f.hasHit = false;
  f.blocking = false;
  f.onGround = true;
  f.flashT = 0;
}

function busy(f) {
  return f.state === "attack" || f.state === "hitstun" || f.state === "blockstun" || f.state === "ko";
}

export function startMove(f, moveName) {
  f.state = "attack";
  f.move = moveName;
  f.moveT = 0;
  f.hasHit = false;
  f.vx = 0;
}

// The striking limb's reach box while a move is in its active frames.
export function attackBox(f) {
  if (f.state !== "attack" || !f.move) return null;
  const mv = MOVES[f.move];
  if (f.move === "special") return null; // special throws a projectile instead
  if (f.moveT < mv.startup || f.moveT >= mv.startup + mv.active) return null;
  const front = f.x + f.facing * (BODY_W / 2);
  return {
    x0: Math.min(front, front + f.facing * mv.reach),
    x1: Math.max(front, front + f.facing * mv.reach),
    y0: f.y - mv.height - 26,
    y1: f.y - mv.height + 26,
    move: f.move,
  };
}

export function bodyBox(f) {
  return { x0: f.x - BODY_W / 2, x1: f.x + BODY_W / 2, y0: f.y - BODY_H, y1: f.y };
}

export function boxesOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

// Apply one landed blow. Returns "hit", "block" or "ko" for effects.
export function takeHit(f, moveName, attackerFacing) {
  const mv = MOVES[moveName];
  const guarded = f.blocking && f.onGround && f.state !== "attack";
  if (guarded) {
    const chip = Math.max(1, Math.round(mv.damage * CHIP_FRACTION));
    f.health = Math.max(0, f.health - chip);
    f.state = "blockstun";
    f.stateT = 7;
    f.vx = attackerFacing * mv.knockback * 0.55;
    f.meter = Math.min(METER_MAX, f.meter + 4);
    return f.health <= 0 ? "ko" : "block";
  }
  f.health = Math.max(0, f.health - mv.damage);
  f.vx = attackerFacing * mv.knockback;
  if (!f.onGround) f.vy = Math.min(f.vy, -3);
  f.flashT = 6;
  f.meter = Math.min(METER_MAX, f.meter + 5);
  if (f.health <= 0) {
    f.state = "ko";
    f.stateT = 9999;
    return "ko";
  }
  f.state = "hitstun";
  f.stateT = moveName === "kick" || moveName === "special" ? 15 : 10;
  return "hit";
}

export function updateFighter(f, pad, foe, events) {
  if (f.state === "ko") { settlePhysics(f); return; }
  f.stateT = Math.max(0, f.stateT - 1);
  f.flashT = Math.max(0, f.flashT - 1);
  f.facing = foe.x >= f.x ? 1 : -1;
  f.blocking = pad.block && f.onGround && !busy(f);

  if (f.state === "hitstun" || f.state === "blockstun") {
    if (f.stateT === 0) f.state = "idle";
    settlePhysics(f);
    return;
  }

  if (f.state === "attack") {
    const mv = MOVES[f.move];
    f.moveT += 1;
    if (f.move === "special" && f.moveT === mv.startup) events.push({ type: "spawnBolt", from: f });
    if (f.moveT === mv.startup) events.push({ type: "whiff", from: f });
    if (f.moveT >= mv.startup + mv.active + mv.recovery) {
      f.state = "idle";
      f.move = null;
      f.moveT = 0;
    }
    settlePhysics(f);
    return;
  }

  // Free to act: attacks first, then jump, then walking.
  if (pad.pressed.jab) { startMove(f, "jab"); settlePhysics(f); return; }
  if (pad.pressed.kick) { startMove(f, "kick"); settlePhysics(f); return; }
  if (pad.pressed.special && f.meter >= SPECIAL_COST) {
    f.meter -= SPECIAL_COST;
    startMove(f, "special");
    settlePhysics(f);
    return;
  }
  if (pad.pressed.jump && f.onGround) {
    f.vy = -f.def.jumpPower;
    f.onGround = false;
    f.state = "jump";
    events.push({ type: "jump", from: f });
  }
  let dir = 0;
  if (pad.left) dir -= 1;
  if (pad.right) dir += 1;
  if (!f.blocking) {
    f.vx = dir * f.def.walkSpeed;
    if (dir !== 0 && f.onGround) { f.state = "walk"; f.walkPhase += 0.22; }
    else if (f.onGround) f.state = "idle";
  } else {
    f.vx = 0;
  }
  settlePhysics(f);
}

function settlePhysics(f) {
  f.x += f.vx;
  if (f.state !== "attack" && f.state !== "hitstun" && f.state !== "blockstun") {
    // ground friction for anyone not being shoved
    if (f.onGround && f.state !== "walk") f.vx = 0;
  } else {
    f.vx *= 0.82;
  }
  f.x = Math.max(WALL_PAD + BODY_W / 2, Math.min(VIEW_W - WALL_PAD - BODY_W / 2, f.x));
  f.vy += GRAVITY;
  f.y += f.vy;
  if (f.y >= FLOOR_Y) {
    f.y = FLOOR_Y;
    f.vy = 0;
    f.onGround = true;
    if (f.state === "jump") f.state = "idle";
  } else {
    f.onGround = false;
  }
}
