// Ember Clash — render.js
// One clear job: everything the eye sees — the arena, the two fighters
// (distinct silhouettes and colours), health bars, round timer, meter,
// hit sparks, banners and the menu. No game logic lives here.

window.EC = window.EC || {};

EC.createRenderer = function createRenderer(ctx) {
  const cfg = EC.CONFIG;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawArena(time) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, cfg.groundY);
    sky.addColorStop(0, '#1b1035');
    sky.addColorStop(0.55, '#4a1e52');
    sky.addColorStop(1, '#8a3b2e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cfg.canvasWidth, cfg.groundY);

    // Low sun and drifting clouds.
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(640, 300, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
    ctx.beginPath();
    ctx.arc(640, 300, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 + time * 0.02) % 1500) - 110;
      ctx.beginPath();
      ctx.ellipse(cx, 90 + i * 42, 90, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mountain silhouettes.
    ctx.fillStyle = '#2a1740';
    ctx.beginPath();
    ctx.moveTo(0, cfg.groundY);
    ctx.lineTo(180, 380); ctx.lineTo(360, cfg.groundY);
    ctx.lineTo(520, 420); ctx.lineTo(760, cfg.groundY);
    ctx.lineTo(940, 360); ctx.lineTo(1130, cfg.groundY);
    ctx.lineTo(cfg.canvasWidth, 430); ctx.lineTo(cfg.canvasWidth, cfg.groundY);
    ctx.closePath();
    ctx.fill();

    // Torch posts at both ends, flames flickering.
    for (const tx of [70, cfg.canvasWidth - 70]) {
      ctx.fillStyle = '#3a2417';
      ctx.fillRect(tx - 5, cfg.groundY - 110, 10, 110);
      const flick = Math.sin(time * 0.3 + tx) * 4;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.ellipse(tx, cfg.groundY - 122 + flick, 12, 18 + flick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.ellipse(tx, cfg.groundY - 118 + flick, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden floor with planks and a centre mark.
    const floor = ctx.createLinearGradient(0, cfg.groundY, 0, cfg.canvasHeight);
    floor.addColorStop(0, '#6b4423');
    floor.addColorStop(1, '#3d2412');
    ctx.fillStyle = floor;
    ctx.fillRect(0, cfg.groundY, cfg.canvasWidth, cfg.canvasHeight - cfg.groundY);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < cfg.canvasWidth; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, cfg.groundY);
      ctx.lineTo(x - 30, cfg.canvasHeight);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(640, cfg.groundY + 6);
    ctx.lineTo(640, cfg.canvasHeight - 8);
    ctx.stroke();
  }

  // Draw one fighter. Pose comes from state + attack window; the two
  // fighters differ in silhouette (Ember slim with flame hair, Frost
  // broad with a hood and pauldrons) and in colour.
  function drawFighter(f, time) {
    const def = f.def;
    const dir = f.facing;
    const h = cfg.fighterHeight;
    const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.playerIndex * 2) * 2 : 0;
    const crouchDrop = f.state === 'crouch' ? 26 : 0;
    const baseY = f.y - crouchDrop;
    const topY = baseY - h + bob;
    const cx = f.x;

    ctx.save();
    if (f.state === 'ko') {
      // Knocked out: lying on the floor.
      ctx.translate(cx, cfg.groundY - 18);
      ctx.rotate(dir * 0.06);
      ctx.fillStyle = def.body;
      roundRect(-70, -16, 140, 32, 14);
      ctx.fill();
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.arc(-78, -8, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(-78, -8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cfg.groundY + 8, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const legSpread = f.state === 'walk'
      ? Math.sin(f.walkCycle) * 14
      : (f.state === 'crouch' ? 18 : 8);
    const jumpLift = f.state === 'jump' ? 0 : 0;

    // Legs.
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6, baseY - 62);
    ctx.lineTo(cx - 6 - legSpread, baseY);
    ctx.moveTo(cx + 6, baseY - 62);
    ctx.lineTo(cx + 6 + legSpread, baseY);
    ctx.stroke();

    // Torso.
    ctx.fillStyle = def.body;
    const torsoH = f.state === 'crouch' ? 58 : 74;
    roundRect(cx - 26, topY + 52 - (f.state === 'crouch' ? 0 : 0), 52, torsoH, 12);
    ctx.fill();
    // Belt / sash.
    ctx.fillStyle = def.accent;
    ctx.fillRect(cx - 26, topY + 52 + torsoH - 14, 52, 8);

    // Head.
    const headY = topY + 26;
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(cx + dir * 2, headY, 19, 0, Math.PI * 2);
    ctx.fill();
    // Eyes (facing the opponent).
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(cx + dir * 9, headY - 2, 3, 0, Math.PI * 2);
    ctx.fill();

    if (f.def.id === 'ember') {
      // Flame hair + headband.
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(cx - 16, headY - 10);
      ctx.quadraticCurveTo(cx - 22, headY - 34, cx - 6, headY - 22);
      ctx.quadraticCurveTo(cx, headY - 40, cx + 8, headY - 22);
      ctx.quadraticCurveTo(cx + 20, headY - 30, cx + 16, headY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(cx - 19, headY - 12, 38, 5);
    } else {
      // Hood + pauldrons.
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.arc(cx + dir * 2, headY - 2, 23, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(cx - 26, topY + 56, 12, 0, Math.PI * 2);
      ctx.arc(cx + 26, topY + 56, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Arms: pose by state.
    const windowName = f.attackWindow();
    const shoulderY = topY + 62;
    ctx.strokeStyle = def.body;
    ctx.lineWidth = 11;
    if (f.state === 'block') {
      // Both forearms up in front: the block reads.
      ctx.beginPath();
      ctx.moveTo(cx, shoulderY);
      ctx.lineTo(cx + dir * 30, shoulderY - 26);
      ctx.moveTo(cx, shoulderY + 8);
      ctx.lineTo(cx + dir * 32, shoulderY - 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(207, 232, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx + dir * 34, shoulderY - 16, 22, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    } else if (f.attack && f.attack.type === 'punch' && windowName !== 'startup') {
      // Jab extended toward the opponent.
      ctx.beginPath();
      ctx.moveTo(cx, shoulderY);
      ctx.lineTo(cx + dir * 62, shoulderY - 4);
      ctx.moveTo(cx, shoulderY + 10);
      ctx.lineTo(cx + dir * 12, shoulderY + 26);
      ctx.stroke();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(cx + dir * 64, shoulderY - 4, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.attack && f.attack.type === 'kick' && windowName !== 'startup') {
      // Heavy kick: leg extended, body leaning back.
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 62);
      ctx.lineTo(cx + dir * 78, baseY - 78);
      ctx.stroke();
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.arc(cx + dir * 80, baseY - 78, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = def.body;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(cx, shoulderY);
      ctx.lineTo(cx - dir * 14, shoulderY + 24);
      ctx.moveTo(cx, shoulderY + 8);
      ctx.lineTo(cx + dir * 10, shoulderY + 28);
      ctx.stroke();
    } else if (f.attack && f.attack.type === 'special') {
      // Both palms forward, charging the bolt.
      ctx.beginPath();
      ctx.moveTo(cx, shoulderY);
      ctx.lineTo(cx + dir * 34, shoulderY - 6);
      ctx.moveTo(cx, shoulderY + 8);
      ctx.lineTo(cx + dir * 34, shoulderY + 8);
      ctx.stroke();
      if (windowName === 'startup' || windowName === 'active') {
        ctx.fillStyle = f.def.specialGlow;
        ctx.beginPath();
        ctx.arc(cx + dir * 44, shoulderY, 10 + Math.sin(time * 0.5) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.state === 'hit') {
      // Reeling back, arms flailing.
      ctx.beginPath();
      ctx.moveTo(cx, shoulderY);
      ctx.lineTo(cx - dir * 22, shoulderY - 30);
      ctx.moveTo(cx, shoulderY + 8);
      ctx.lineTo(cx - dir * 18, shoulderY + 30);
      ctx.stroke();
    } else {
      // Guard: fists up.
      const guardBob = Math.sin(time * 0.1 + f.playerIndex) * 2;
      ctx.beginPath();
      ctx.moveTo(cx, shoulderY);
      ctx.lineTo(cx + dir * 24, shoulderY - 12 + guardBob);
      ctx.moveTo(cx, shoulderY + 8);
      ctx.lineTo(cx + dir * 20, shoulderY + 18 + guardBob);
      ctx.stroke();
      ctx.fillStyle = def.skin;
      ctx.beginPath();
      ctx.arc(cx + dir * 26, shoulderY - 12 + guardBob, 7, 0, Math.PI * 2);
      ctx.arc(cx + dir * 22, shoulderY + 18 + guardBob, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHealthBar(x, y, w, h, frac, color, flip) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    roundRect(x - 3, y - 3, w + 6, h + 6, 6);
    ctx.fill();
    // Damage flash: the empty part stays dark red.
    ctx.fillStyle = '#5a0f0f';
    roundRect(x, y, w, h, 4);
    ctx.fill();
    const fillW = Math.max(0, w * frac);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffe08a');
    ctx.fillStyle = grad;
    if (flip) {
      roundRect(x + w - fillW, y, fillW, h, 4);
    } else {
      roundRect(x, y, fillW, h, 4);
    }
    ctx.fill();
  }

  function drawHUD(game) {
    const barW = 480, barH = 26, barY = 28;
    // Player 1 (left) and Player 2 (right) health bars.
    drawHealthBar(40, barY, barW, barH, game.fighters[0].health / 100, '#ff5a2a', false);
    drawHealthBar(cfg.canvasWidth - 40 - barW, barY, barW, barH, game.fighters[1].health / 100, '#2f9be8', true);

    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText('EMBER  P1', 44, barY + barH + 28);
    ctx.textAlign = 'right';
    ctx.fillText('P2  FROST', cfg.canvasWidth - 44, barY + barH + 28);

    // Round pips under each name.
    for (let i = 0; i < cfg.roundsToWin; i++) {
      ctx.fillStyle = i < game.fighters[0].roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(58 + i * 26, barY + barH + 52, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < game.fighters[1].roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(cfg.canvasWidth - 58 - i * 26, barY + barH + 52, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timer in the middle.
    ctx.fillStyle = '#1b1035';
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 640, 63);

    // Special meter under each health bar.
    for (let i = 0; i < 2; i++) {
      const f = game.fighters[i];
      const mx = i === 0 ? 40 : cfg.canvasWidth - 40 - 200;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      roundRect(mx - 2, barY + barH + 66, 204, 12, 5);
      ctx.fill();
      ctx.fillStyle = f.meter >= cfg.specialMeterCost ? f.def.specialGlow : f.def.specialColor;
      roundRect(mx, barY + barH + 68, Math.max(0, 200 * f.meter / 100), 8, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(f.def.specialName.toUpperCase() + (f.meter >= cfg.specialMeterCost ? ' READY' : ''), mx, barY + barH + 96);
    }
  }

  function drawProjectiles(combat) {
    for (const p of combat.projectiles) {
      const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius + 10);
      grad.addColorStop(0, p.glow);
      grad.addColorStop(0.5, p.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(combat) {
    for (const pt of combat.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(text, sub, color) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 250, cfg.canvasWidth, 130);
    ctx.fillStyle = color || '#ffd23e';
    ctx.font = 'bold 84px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText(text, 640, 330);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(sub, 640, 368);
    }
    ctx.restore();
  }

  function drawMenu(game) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.72)';
    ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 96px sans-serif';
    ctx.shadowColor = 'rgba(255, 122, 26, 0.8)';
    ctx.shadowBlur = 30;
    ctx.fillText('EMBER CLASH', 640, 170);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('A two-player fighting game — first to 2 rounds wins', 640, 220);

    // Two fighter cards.
    for (let i = 0; i < 2; i++) {
      const def = EC.FIGHTERS[i];
      const cx = i === 0 ? 400 : 880;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(cx - 150, 260, 300, 210, 14);
      ctx.fill();
      ctx.strokeStyle = def.body;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = def.body;
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(def.name, cx, 320);
      ctx.fillStyle = '#ddd';
      ctx.font = '20px sans-serif';
      ctx.fillText(def.title, cx, 352);
      ctx.fillStyle = def.accent;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('Special: ' + def.specialName, cx, 388);
    }

    // Controls table, both players.
    ctx.font = '17px monospace';
    ctx.textAlign = 'left';
    const rows = [
      ['P1 — EMBER', 'A/D move · W jump · S crouch · F punch · G kick · H special'],
      ['P2 — FROST', '←/→ move · ↑ jump · ↓ crouch · N punch · M kick · , special'],
    ];
    rows.forEach((r, i) => {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(r[0], 330, 512 + i * 30);
      ctx.fillStyle = '#fff';
      ctx.font = '17px monospace';
      ctx.fillText(r[1], 500, 512 + i * 30);
    });

    // Start button (also clickable with the mouse).
    ctx.fillStyle = '#ff5a2a';
    roundRect(490, 580, 300, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FIGHT  (Enter)', 640, 622);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ccc';
    ctx.fillText('Press C to toggle P2 CPU opponent: ' + (game.cpuEnabled ? 'ON' : 'OFF') + '   ·   M mute', 640, 668);
  }

  function drawMatchEnd(game) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.6)';
    ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    const winner = game.matchWinner;
    ctx.textAlign = 'center';
    ctx.fillStyle = winner.def.accent;
    ctx.font = 'bold 88px sans-serif';
    ctx.fillText(winner.def.name + ' WINS!', 640, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Match ' + game.fighters[0].roundsWon + ' – ' + game.fighters[1].roundsWon +
      '  ·  Press R or click to fight again', 640, 360);
  }

  return {
    drawArena, drawFighter, drawHUD, drawProjectiles, drawParticles,
    drawBanner, drawMenu, drawMatchEnd,
  };
};
