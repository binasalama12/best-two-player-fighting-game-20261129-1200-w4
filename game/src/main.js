// Cinder Bout — bootstrap: wire world, renderer, input and audio together.
import { STEP_MS } from "./config.js";
import { makeWorld, startMatch, stepWorld } from "./world.js";
import { makeRenderer } from "./render.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";
import { readShotParams, stageScene } from "./shots.js";

const canvas = document.getElementById("stage");
const renderer = makeRenderer(canvas);
const audio = makeAudio();
const shot = readShotParams();

if (shot) {
  // Screenshot mode: build the staged scene and paint its single frame.
  const staged = stageScene(shot.shot, shot.seed);
  renderer.render(staged);
} else {
  const input = makeInput();
  const world = makeWorld(20261129);
  let last = performance.now();
  let acc = 0;

  function playEvents() {
    for (const ev of world.events) {
      if (ev.type === "hit") audio.hit();
      else if (ev.type === "block") audio.block();
      else if (ev.type === "jump") audio.jump();
      else if (ev.type === "shoot") audio.shoot();
      else if (ev.type === "ko") audio.ko();
      else if (ev.type === "count") audio.count();
      else if (ev.type === "bell") audio.bell();
      else if (ev.type === "whiff") audio.whiff();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(100, now - last);
    last = now;
    let stepped = false;
    while (acc >= STEP_MS) {
      acc -= STEP_MS;
      stepped = true;
      if (input.mutePressed()) audio.toggleMute();
      if (input.startPressed()) {
        audio.unlock();
        if (world.screen === "title" || world.screen === "matchEnd") startMatch(world);
      }
      stepWorld(world, input.pads());
      playEvents();
      input.endStep();
    }
    renderer.render(world);
  }
  requestAnimationFrame(frame);
}
