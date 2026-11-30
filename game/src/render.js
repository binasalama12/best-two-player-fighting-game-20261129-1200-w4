// Cinder Bout — canvas painter: the forge, the fighters, and the HUD.
import { VIEW_W, VIEW_H, FLOOR_Y, FIGHTERS, MOVES, ROUNDS_TO_WIN } from "./config.js";
import { BODY_W, BODY_H } from "./fighter.js";

export function makeRenderer(canvas) {
  const ctx = canvas.getContext("2d");

  function drawForge(w) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, "#241407");
    sky.addColorStop(0.55, "#3a2110");
    sky.addColorStop(1, "#191008");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Back wall planks.
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 3;
    for (let x = 80; x < VIEW_W; x += 160) {
      ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, FLOOR_Y); ctx.stroke();
    }
    ctx.fillStyle = "#2c1a0c";
    ctx.fillRect(0, 52, VIEW_W, 14);

    drawFurnace(w);
    drawAnvil();
    drawToolRack();

    // Floor boards and the glowing seam of the forge pit.
    ctx.fillStyle = "#4a2f18";
    ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
    ctx.fillStyle = "#5d3b1e";
    ctx.fillRect(0, FLOOR_Y, VIEW_W, 8);
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = 2;
    for (let x = 40; x < VIEW_W; x += 120) {
      ctx.beginPath(); ctx.moveTo(x, FLOOR_Y + 12); ctx.lineTo(x - 24, VIEW_H); ctx.stroke();
    }
    // Ambient embers drifting up from the pit.
    for (const e of w.embers) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(e.phase * 2);
      ctx.fillStyle = "#ffb35c";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFurnace(w) {
    const fx = 86, fy = FLOOR_Y - 300;
    ctx.fillStyle = "#33241a";
    ctx.fillRect(fx, fy, 210, 300);
    ctx.fillStyle = "#241811";
    ctx.fillRect(fx - 14, fy - 26, 238, 30);
    // Chimney.
    ctx.fillStyle = "#2b1d13";
    ctx.fillRect(fx + 78, 66, 54, fy - 66);
    // Firebox mouth with a living flame.
    const flick = Math.sin(w.tick * 0.3) * 6 + Math.sin(w.tick * 0.11) * 4;
    const grad = ctx.createRadialGradient(fx + 105, fy + 236, 8, fx + 105, fy + 236, 92 + flick);
    grad.addColorStop(0, "#fff3b0");
    grad.addColorStop(0.35, "#ffb03a");
    grad.addColorStop(0.75, "#e05e12");
    grad.addColorStop(1, "rgba(120,30,0,0)");
    ctx.fillStyle = "#160d06";
    ctx.fillRect(fx + 28, fy + 168, 154, 118);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(fx + 105, fy + 238, 66 + flick, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.moveTo(fx + 105, fy + 286);
    ctx.quadraticCurveTo(fx + 76, fy + 226, fx + 105, fy + 188 - flick);
    ctx.quadraticCurveTo(fx + 134, fy + 226, fx + 105, fy + 286);
    ctx.fill();
    // Grate bars.
    ctx.fillStyle = "#0d0805";
    for (let i = 0; i < 5; i++) ctx.fillRect(fx + 40 + i * 30, fy + 176, 7, 104);
  }

  function drawAnvil() {
    const ax = 1030, ay = FLOOR_Y;
    ctx.fillStyle = "#151312";
    ctx.fillRect(ax - 16, ay - 58, 118, 16);            // face
    ctx.beginPath();                                     // horn
    ctx.moveTo(ax + 102, ay - 58);
    ctx.lineTo(ax + 150, ay - 50);
    ctx.lineTo(ax + 102, ay - 42);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(ax + 12, ay - 42, 62, 18);               // waist
    ctx.fillRect(ax - 4, ay - 24, 94, 24);                // base
    ctx.fillStyle = "rgba(255,179,92,0.5)";
    ctx.fillRect(ax - 16, ay - 58, 118, 3);
  }

  function drawToolRack() {
    const rx = 560;
    ctx.fillStyle = "#20150c";
    ctx.fillRect(rx, 150, 190, 12);
    ctx.fillRect(rx, 268, 190, 12);
    ctx.strokeStyle = "#0f0b08";
    ctx.lineWidth = 7;
    // Hammer silhouettes hanging from pegs.
    for (const off of [26, 84, 142]) {
      ctx.beginPath(); ctx.moveTo(rx + off, 162); ctx.lineTo(rx + off, 236); ctx.stroke();
      ctx.fillStyle = "#0f0b08";
      ctx.fillRect(rx + off - 17, 150, 34, 16);
    }
    // Tongs.
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(rx + 58, 280); ctx.lineTo(rx + 44, 344); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx + 58, 280); ctx.lineTo(rx + 74, 344); ctx.stroke();
  }

  function drawFighter(f) {
    const d = f.def;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    if (f.state === "ko") {
      ctx.rotate(-f.facing * 0.0); // lying flat handled below via pose
      drawLying(f, d);
      ctx.restore();
      return;
    }
    const air = f.y < FLOOR_Y - 2;
    const bob = f.state === "walk" ? Math.sin(f.walkPhase * 6) * 3 : Math.sin(f.walkPhase + 1) * 1.2;
    const crouch = f.blocking ? 10 : 0;
    const hipY = -86 + bob + crouch;
    const chestY = hipY - 44;

    // Legs.
    ctx.strokeStyle = d.clothDark;
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    const stride = f.state === "walk" ? Math.sin(f.walkPhase * 6) * 17 : 7;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(-stride - 4, air ? -34 : -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(stride + 8, air ? -44 : -2); ctx.stroke();
    // Boots.
    ctx.fillStyle = "#241611";
    ctx.fillRect(-stride - 13, -8, 20, 8);
    ctx.fillRect(stride + 1, -8, 20, 8);

    // Torso.
    ctx.fillStyle = d.cloth;
    ctx.beginPath();
    ctx.moveTo(-19, hipY + 4);
    ctx.lineTo(19, hipY + 4);
    ctx.lineTo(15, chestY);
    ctx.lineTo(-15, chestY);
    ctx.closePath(); ctx.fill();
    // Apron strap and belt.
    ctx.fillStyle = d.clothDark;
    ctx.fillRect(-19, hipY - 4, 38, 8);
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-13, chestY + 4); ctx.lineTo(11, hipY - 6); ctx.stroke();

    drawArms(f, d, chestY);
    drawHead(f, d, chestY);
    ctx.restore();

    if (f.flashT > 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(f.x - BODY_W / 2 - 4, f.y - BODY_H, BODY_W + 8, BODY_H);
      ctx.restore();
    }
  }

  function drawLying(f, d) {
    ctx.fillStyle = d.cloth;
    ctx.fillRect(-58, -26, 92, 24);
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(52, -18, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(52, -24, 15, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = d.clothDark;
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-52, -12); ctx.lineTo(-84, -4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-52, -12); ctx.lineTo(-78, -22); ctx.stroke();
  }

  function drawArms(f, d, chestY) {
    ctx.strokeStyle = d.skin;
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    const shoulderY = chestY + 8;
    if (f.state === "attack" && f.move) {
      const mv = MOVES[f.move];
      const t = f.moveT;
      const out = t < mv.startup ? (t / mv.startup) * 0.4
        : t < mv.startup + mv.active ? 1
        : Math.max(0, 1 - (t - mv.startup - mv.active) / mv.recovery);
      if (f.move === "jab") {
        limb(8, shoulderY, 14 + 52 * out, shoulderY - 4, d, out);
        limb(-8, shoulderY, -16, shoulderY + 26, d, 0);
      } else if (f.move === "kick") {
        // Kicks draw with the leg: punch the front leg out instead.
        ctx.strokeStyle = d.clothDark;
        ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(2, -84); ctx.lineTo(16 + 66 * out, -64); ctx.stroke();
        ctx.fillStyle = "#241611";
        ctx.fillRect(70 * out + 4, -72, 22, 9);
        limb(8, shoulderY, 18, shoulderY + 24, d, 0);
        limb(-8, shoulderY, -18, shoulderY + 20, d, 0);
      } else {
        // Special: both palms forward, gathering the bolt.
        limb(8, shoulderY, 16 + 34 * out, shoulderY - 2, d, out);
        limb(-8, shoulderY, 12 + 30 * out, shoulderY + 12, d, out);
      }
      return;
    }
    if (f.blocking) {
      // Forearms crossed in front of the chest: the block that reads.
      limb(8, shoulderY, 22, shoulderY + 18, d, 0);
      limb(-8, shoulderY, 20, shoulderY - 6, d, 0);
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(26, shoulderY + 6, 24, -1.1, 1.1); ctx.stroke();
      return;
    }
    const sway = Math.sin(f.walkPhase * 3) * 4;
    limb(9, shoulderY, 20, shoulderY + 30 + sway, d, 0);
    limb(-9, shoulderY, -14, shoulderY + 32 - sway, d, 0);
  }

  function limb(x0, y0, x1, y1, d, glow) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    if (glow > 0.6) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = d.accent;
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = d.skin;
      ctx.lineWidth = 12;
    }
  }

  function drawHead(f, d, chestY) {
    const headY = chestY - 22;
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(2, headY, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(2, headY - 3, 17, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-15, headY - 12, 34, 5); // headband
    ctx.fillStyle = "#1c1310";
    ctx.beginPath(); ctx.arc(10, headY + 1, 2.6, 0, Math.PI * 2); ctx.fill(); // eye
    if (f.state === "hitstun") {
      ctx.strokeStyle = "#1c1310";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6, headY + 9); ctx.lineTo(15, headY + 12); ctx.stroke();
    }
  }

  function drawBolts(w) {
    for (const bolt of w.bolts) {
      const grad = ctx.createRadialGradient(bolt.x, bolt.y, 2, bolt.x, bolt.y, 30);
      grad.addColorStop(0, "#fff6c8");
      grad.addColorStop(0.4, "#ffb03a");
      grad.addColorStop(1, "rgba(224,94,18,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(bolt.x, bolt.y, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffe98a";
      ctx.beginPath(); ctx.arc(bolt.x, bolt.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,150,50,0.5)";
      ctx.beginPath(); ctx.arc(bolt.x - bolt.dir * 22, bolt.y + 3, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawSparks(w) {
    for (const s of w.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.hot ? "#ffcf5e" : "#cfd6dd";
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function bar(x, y, width, frac, color, flip) {
    ctx.fillStyle = "#0d0906";
    ctx.fillRect(x - 3, y - 3, width + 6, 26);
    ctx.fillStyle = "#3a2c1c";
    ctx.fillRect(x, y, width, 20);
    const wFill = Math.max(0, width * frac);
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + width - wFill, y, wFill, 20);
    else ctx.fillRect(x, y, wFill, 20);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x, y, width, 6);
  }

  function drawHud(w) {
    const [a, b] = w.fighters;
    bar(48, 34, 470, a.health / a.def.maxHealth, "#e2571e", false);
    bar(VIEW_W - 48 - 470, 34, 470, b.health / b.def.maxHealth, "#7d8590", true);
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillStyle = "#ffe9d2";
    ctx.textAlign = "left";
    ctx.fillText(a.name.toUpperCase(), 48, 92);
    ctx.textAlign = "right";
    ctx.fillText(b.name.toUpperCase(), VIEW_W - 48, 92);
    // Meter bars under the names.
    meterBar(48, 102, 300, a.meter / 100, "#ffd23e", false);
    meterBar(VIEW_W - 48 - 300, 102, 300, b.meter / 100, "#bfe3ff", true);
    // Round pips.
    pips(48, 132, w.wins[0], false);
    pips(VIEW_W - 48, 132, w.wins[1], true);
    // Timer medallion.
    ctx.fillStyle = "#160d06";
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 56, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d96c2c";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 56, 40, 0, Math.PI * 2); ctx.stroke();
    const secs = Math.max(0, Math.ceil(w.timerSteps / 60));
    ctx.fillStyle = secs <= 5 && w.screen === "fight" ? "#ff5f45" : "#ffe9d2";
    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(secs), VIEW_W / 2, 70);
    ctx.font = "bold 17px system-ui, sans-serif";
    ctx.fillStyle = "#c9a37e";
    ctx.fillText("ROUND " + w.round, VIEW_W / 2, 122);
  }

  function meterBar(x, y, width, frac, color, flip) {
    ctx.fillStyle = "#0d0906";
    ctx.fillRect(x - 2, y - 2, width + 4, 14);
    ctx.fillStyle = "#2c2115";
    ctx.fillRect(x, y, width, 10);
    const wFill = Math.max(0, width * frac);
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + width - wFill, y, wFill, 10);
    else ctx.fillRect(x, y, wFill, 10);
    // Cost notch at halfway.
    ctx.fillStyle = "#0d0906";
    ctx.fillRect(x + width / 2 - 1, y - 2, 2, 14);
  }

  function pips(x, y, count, flip) {
    for (let i = 0; i < ROUNDS_TO_WIN; i++) {
      const px = flip ? x - 14 - i * 30 : x + 10 + i * 30;
      ctx.beginPath(); ctx.arc(px, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < count ? "#ffd23e" : "rgba(255,255,255,0.16)";
      ctx.fill();
      ctx.strokeStyle = "#0d0906";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function centerText(text, y, size, color) {
    ctx.font = "bold " + size + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.fillText(text, VIEW_W / 2, y);
  }

  function drawTitle(w) {
    ctx.fillStyle = "rgba(10,5,2,0.55)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    centerText("CINDER BOUT", 218, 96, "#ffb03a");
    centerText("a forge-yard grudge, settled bare-handed", 262, 24, "#ffe9d2");
    centerText("ENTER untuk mulai", 330, 30, "#ffd23e");
    ctx.font = "21px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e8d5bd";
    ctx.fillText("CINDER  —  A/D gerak · W lompat · S blok · F jab · G kick · H special", VIEW_W / 2, 420);
    ctx.fillText("FLINT  —  ←/→ gerak · ↑ lompat · ↓ blok · , jab · . kick · / special", VIEW_W / 2, 454);
    ctx.fillStyle = "#c9a37e";
    ctx.fillText("Special costs 50 meter · first to 2 rounds · M mutes", VIEW_W / 2, 500);
  }

  function drawOverlays(w) {
    if (w.screen === "title") { drawTitle(w); return; }
    if (w.screen === "fight" && w.phaseT > 8) {
      centerText(w.banner, 268, 64, "#ffe9d2");
      if (w.phaseT < 40) centerText("FIGHT!", 340, 44, "#ffd23e");
    }
    if (w.screen === "roundEnd" || w.screen === "matchEnd") {
      ctx.fillStyle = "rgba(10,5,2,0.45)";
      ctx.fillRect(0, 150, VIEW_W, 250);
      centerText(w.banner, 262, 84, "#ff5f45");
      const champ = w.fighters[w.winner];
      centerText(champ.name + " takes the round", 318, 32, "#ffe9d2");
      if (w.screen === "matchEnd") {
        centerText(champ.name.toUpperCase() + " WINS THE BOUT", 372, 40, "#ffd23e");
        centerText("ENTER untuk rematch", 428, 24, "#e8d5bd");
      }
    }
  }

  function render(w) {
    ctx.save();
    if (w.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
    }
    drawForge(w);
    // Shadows first so feet read against the floor.
    for (const f of w.fighters) {
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(f.x, FLOOR_Y + 14, 40, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFighter(w.fighters[0]);
    drawFighter(w.fighters[1]);
    drawBolts(w);
    drawSparks(w);
    ctx.restore();
    drawHud(w);
    drawOverlays(w);
  }

  return { render };
}
