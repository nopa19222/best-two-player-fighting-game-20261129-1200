// Ember Clash — input.js
// One clear job: turn keyboard and mouse into per-player intents.
// Each player gets { held, pressed }: held stays true while a key is
// down, pressed is true for exactly the frame the key went down.
// Also holds the simple CPU driver used when P2 is set to CPU.

window.EC = window.EC || {};

EC.createInput = function createInput(canvas) {
  const keysDown = new Set();
  const justPressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false };

  function onKeyDown(e) {
    if (e.repeat) return;
    if (!keysDown.has(e.code)) justPressed.add(e.code);
    keysDown.add(e.code);
    // Keep the page from scrolling on arrows / space.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  }
  function onKeyUp(e) { keysDown.delete(e.code); }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onClick(e) {
    onMouseMove(e);
    mouse.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  function playerInput(bindings) {
    const held = {
      left: keysDown.has(bindings.left),
      right: keysDown.has(bindings.right),
      crouch: keysDown.has(bindings.crouch),
    };
    const pressed = {
      jump: justPressed.has(bindings.jump),
      punch: justPressed.has(bindings.punch),
      kick: justPressed.has(bindings.kick),
      special: justPressed.has(bindings.special),
    };
    return { held, pressed };
  }

  // A simple CPU for P2: walk toward the opponent, attack in range,
  // sometimes block, sometimes jump. Good enough to play against alone.
  function cpuInput(me, opponent, frame) {
    const held = { left: false, right: false, crouch: false };
    const pressed = { jump: false, punch: false, kick: false, special: false };
    if (me.state === 'hit' || me.state === 'ko' || me.attack) return { held, pressed };
    const dist = Math.abs(opponent.x - me.x);
    const toward = opponent.x > me.x ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';
    // Block sometimes when the opponent is attacking.
    if (opponent.attack && Math.random() < 0.35) {
      held[away] = true;
      return { held, pressed };
    }
    if (dist > 120) {
      held[toward] = true;
      if (Math.random() < 0.01) pressed.jump = true;
    } else if (dist > 70) {
      held[toward] = true;
      if (frame % 47 === 0) pressed.punch = true;
    } else {
      const r = Math.random();
      if (r < 0.3) pressed.punch = true;
      else if (r < 0.45) pressed.kick = true;
      else if (r < 0.5 && me.meter >= EC.CONFIG.specialMeterCost) pressed.special = true;
      else if (r < 0.55) held[away] = true;
    }
    return { held, pressed };
  }

  return {
    playerInput,
    cpuInput,
    // True when the Start button (menu) was clicked this frame.
    startClicked() {
      const hit = mouse.clicked &&
        mouse.x >= 490 && mouse.x <= 790 && mouse.y >= 580 && mouse.y <= 644;
      return hit;
    },
    mouseClicked() { return mouse.clicked; },
    keyPressed(code) { return justPressed.has(code); },
    // Call at the end of every frame: pressed keys last one frame only.
    endFrame() {
      justPressed.clear();
      mouse.clicked = false;
    },
  };
};
