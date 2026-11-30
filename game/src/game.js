// Ember Clash — game.js
// One clear job: the match itself — states (menu, round intro, fight,
// round end, match end), the round timer, round wins, hitstop handling,
// and the fixed screenshot scenes (?shot=). It owns the loop.

window.EC = window.EC || {};

EC.createGame = function createGame(canvas, sound) {
  const cfg = EC.CONFIG;
  const ctx = canvas.getContext('2d');
  const renderer = EC.createRenderer(ctx);
  const input = EC.createInput(canvas);
  const combat = EC.createCombat();

  const fighters = [
    EC.createFighter(EC.FIGHTERS[0], 0, 380),
    EC.createFighter(EC.FIGHTERS[1], 1, 900),
  ];

  const game = {
    fighters,
    combat,
    state: 'menu',       // menu | intro | fight | roundEnd | matchEnd
    stateTimer: 0,
    round: 1,
    timer: cfg.roundTime,
    timerAcc: 0,
    matchWinner: null,
    roundWinner: null,
    cpuEnabled: false,
    frame: 0,
    time: 0,
    shotMode: null,      // fixed scene name when ?shot= is present
    banner: null,        // { text, sub, color, t }

    startMatch() {
      for (const f of fighters) f.resetMatch(f.playerIndex === 0 ? 380 : 900);
      combat.reset();
      this.round = 1;
      this.matchWinner = null;
      this.roundWinner = null;
      this.startRound();
    },

    startRound() {
      fighters[0].resetRound(380);
      fighters[1].resetRound(900);
      combat.reset();
      this.timer = cfg.roundTime;
      this.timerAcc = 0;
      this.state = 'intro';
      this.stateTimer = 0;
      this.banner = { text: 'ROUND ' + this.round, sub: 'First to ' + cfg.roundsToWin + ' rounds', color: '#ffd23e' };
      sound.play('bell');
    },

    endRound(winner) {
      this.roundWinner = winner;
      winner.roundsWon++;
      this.state = 'roundEnd';
      this.stateTimer = 0;
      if (winner.roundsWon >= cfg.roundsToWin) {
        this.matchWinner = winner;
        this.state = 'matchEnd';
        this.banner = null;
        sound.play('roundWin');
      } else {
        this.banner = { text: winner.def.name + ' TAKES ROUND ' + this.round, sub: '', color: winner.def.accent };
        sound.play('roundWin');
      }
    },

    endRoundByTimeout() {
      const a = fighters[0], b = fighters[1];
      if (a.health === b.health) {
        // A draw replays the round with no round win.
        this.banner = { text: 'DRAW', sub: 'Round replayed', color: '#fff' };
        this.state = 'roundEnd';
        this.stateTimer = 0;
        this.roundWinner = null;
        return;
      }
      this.endRound(a.health > b.health ? a : b);
    },

    // Keep the fighters from walking through each other.
    separateFighters() {
      const a = fighters[0], b = fighters[1];
      const minGap = cfg.fighterWidth - 8;
      const gap = b.x - a.x;
      if (Math.abs(gap) < minGap && a.state !== 'ko' && b.state !== 'ko') {
        const push = (minGap - Math.abs(gap)) / 2;
        const dir = gap >= 0 ? 1 : -1;
        a.x -= push * dir;
        b.x += push * dir;
      }
    },

    update() {
      this.frame++;
      this.time++;

      if (this.state === 'menu') {
        if (input.keyPressed('Enter') || input.startClicked()) {
          sound.unlock();
          this.startMatch();
        }
        if (input.keyPressed('KeyC')) this.cpuEnabled = !this.cpuEnabled;
        return;
      }

      if (this.state === 'matchEnd') {
        if (input.keyPressed('KeyR') || input.mouseClicked()) this.startMatch();
        return;
      }

      if (this.state === 'intro') {
        this.stateTimer++;
        if (this.stateTimer > 90) {
          this.state = 'fight';
          this.banner = { text: 'FIGHT!', sub: '', color: '#ff5a2a' };
          this.stateTimer = 0;
        }
        return;
      }

      if (this.state === 'roundEnd') {
        this.stateTimer++;
        combat.updateShake();
        if (this.stateTimer > 120) {
          if (this.matchWinner) {
            this.state = 'matchEnd';
          } else if (this.roundWinner) {
            this.round++;
            this.startRound();
          } else {
            this.startRound(); // draw: replay the same round
          }
        }
        return;
      }

      // state === 'fight'
      this.stateTimer++; // drives the FIGHT! banner fading out
      // Hitstop freezes everything for a few frames after a heavy hit.
      if (combat.hitstop > 0) {
        combat.hitstop--;
        return;
      }

      // Round timer, one second at a time.
      this.timerAcc++;
      if (this.timerAcc >= 60) {
        this.timerAcc = 0;
        this.timer--;
        if (this.timer <= 0) {
          this.endRoundByTimeout();
          return;
        }
      }

      const inA = input.playerInput(EC.CONTROLS.p1);
      const inB = this.cpuEnabled
        ? input.cpuInput(fighters[1], fighters[0], this.frame)
        : input.playerInput(EC.CONTROLS.p2);

      const prevHealthA = fighters[0].health;
      const prevHealthB = fighters[1].health;

      fighters[0].update(fighters[1], inA);
      fighters[1].update(fighters[0], inB);
      this.separateFighters();
      combat.resolve(fighters[0], fighters[1], sound);
      combat.updateShake();

      // Jump sound on a fresh jump.
      if (fighters[0].state === 'jump' && fighters[0].vy < -12) sound.play('jump');

      // A fighter at 0 health ends the round.
      if (fighters[0].health <= 0 || fighters[1].health <= 0) {
        const winner = fighters[0].health > 0 ? fighters[0] : fighters[1];
        if (fighters[0].health <= 0 && fighters[1].health <= 0) {
          this.endRoundByTimeout(); // double KO: higher health wins (both 0: draw)
        } else {
          sound.play('ko');
          this.banner = { text: 'K.O.!', sub: winner.def.name + ' wins the round', color: '#ff3b30' };
          this.endRound(winner);
        }
      }
    },

    render() {
      ctx.save();
      const off = combat.shakeOffset();
      ctx.translate(off.x, off.y);
      renderer.drawArena(this.time);
      renderer.drawProjectiles(combat);
      renderer.drawFighter(fighters[0], this.time);
      renderer.drawFighter(fighters[1], this.time);
      renderer.drawParticles(combat);
      ctx.restore();

      if (this.state !== 'menu') renderer.drawHUD(this);

      if (this.state === 'intro' && this.stateTimer < 90) {
        renderer.drawBanner(this.banner.text, this.banner.sub, this.banner.color);
      } else if (this.state === 'fight' && this.stateTimer < 45 && this.banner && this.banner.text === 'FIGHT!') {
        renderer.drawBanner('FIGHT!', '', '#ff5a2a');
      } else if (this.state === 'roundEnd' && this.banner) {
        renderer.drawBanner(this.banner.text, this.banner.sub, this.banner.color);
      } else if (this.state === 'matchEnd') {
        renderer.drawMatchEnd(this);
      }

      if (this.state === 'menu') renderer.drawMenu(this);
    },

    // Fixed scenes for screenshots (?shot=menu|fight|special|ko).
    // The scene is set up once and never simulated, so the frame is exact.
    applyShot(name) {
      this.shotMode = name;
      this.state = 'fight';
      this.time = 0;
      combat.reset();
      const a = fighters[0], b = fighters[1];
      a.resetMatch(380); b.resetMatch(900);
      if (name === 'menu') {
        this.state = 'menu';
        return;
      }
      if (name === 'fight') {
        a.x = 560; b.x = 700;
        a.health = 72; b.health = 58;
        a.meter = 64; b.meter = 30;
        this.timer = 47;
        a.attack = { type: 'punch', t: 5 }; // active window: fist out
        a.state = 'attack';
        b.state = 'hit'; b.hitTimer = 12;
        combat.spawnSparks(660, 525, a.def.accent, 10, 4);
        return;
      }
      if (name === 'special') {
        a.x = 420; b.x = 860;
        a.health = 88; b.health = 80;
        a.meter = 20; b.meter = 55;
        this.timer = 38;
        a.attack = { type: 'special', t: 12 };
        a.state = 'attack';
        b.state = 'block'; b.blocking = true;
        combat.spawnProjectile(a);
        combat.projectiles[0].x = 640;
        return;
      }
      if (name === 'ko') {
        a.x = 600; b.x = 760;
        a.health = 34; b.health = 0;
        b.state = 'ko'; b.koTimer = 30;
        a.roundsWon = 1; b.roundsWon = 0;
        this.timer = 12;
        this.state = 'roundEnd';
        this.banner = { text: 'K.O.!', sub: 'EMBER wins the round', color: '#ff3b30' };
        combat.spawnSparks(760, 560, '#ffd23e', 16, 5);
        return;
      }
    },

    loop() {
      if (this.shotMode) {
        // Frozen scene: render the same frame every time.
        this.render();
      } else {
        this.update();
        this.render();
        if (input.keyPressed('KeyM')) {
          const muted = sound.toggleMute();
          document.title = muted ? 'Ember Clash (muted)' : 'Ember Clash';
        }
      }
      input.endFrame();
      requestAnimationFrame(() => this.loop());
    },

    start() {
      const params = new URLSearchParams(window.location.search);
      const shot = params.get('shot');
      if (shot) this.applyShot(shot);
      this.loop();
    },
  };

  return game;
};
