// Cinder Bout — keyboard state for two players sharing one keyboard.
// Tracks both "held now" and "went down this step" (edge) information.

const P1_KEYS = {
  left: "KeyA", right: "KeyD", jump: "KeyW", block: "KeyS",
  jab: "KeyF", kick: "KeyG", special: "KeyH",
};
const P2_KEYS = {
  left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", block: "ArrowDown",
  jab: "Comma", kick: "Period", special: "Slash",
};

function blankPad(map) {
  const pad = {};
  for (const action of Object.keys(map)) pad[action] = false;
  return pad;
}

export function makeInput() {
  const held = new Set();
  const fresh = new Set();
  const codeToPad = new Map();
  for (const [code, action] of Object.entries(P1_KEYS)) codeToPad.set(code, ["p1", action]);
  for (const [code, action] of Object.entries(P2_KEYS)) codeToPad.set(code, ["p2", action]);

  window.addEventListener("keydown", (ev) => {
    if (ev.code.startsWith("Arrow")) ev.preventDefault();
    if (!ev.repeat) fresh.add(ev.code);
    held.add(ev.code);
  });
  window.addEventListener("keyup", (ev) => { held.delete(ev.code); });
  window.addEventListener("blur", () => { held.clear(); fresh.clear(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { held.clear(); fresh.clear(); }
  });

  function readPad(map) {
    const pad = blankPad(map);
    for (const [action, code] of Object.entries(map)) pad[action] = held.has(code);
    pad.pressed = {};
    for (const [action, code] of Object.entries(map)) pad.pressed[action] = fresh.has(code);
    return pad;
  }

  return {
    pads() { return [readPad(P1_KEYS), readPad(P2_KEYS)]; },
    startPressed() { return fresh.has("Enter"); },
    mutePressed() { return fresh.has("KeyM"); },
    endStep() { fresh.clear(); },
    codeToPad,
  };
}
