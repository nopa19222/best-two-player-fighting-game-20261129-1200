// Ember Clash — fighter.js
// One clear job: one fighter's body, state machine and moves.
// A fighter is idle, walking, jumping, crouching, attacking, blocking,
// reeling from a hit, or knocked out. Combat resolution lives in combat.js.

window.EC = window.EC || {};

EC.createFighter = function createFighter(def, playerIndex, startX) {
  const cfg = EC.CONFIG;
  const moves = EC.MOVES;

  const fighter = {
    def,
    playerIndex,
    x: startX,
    y: cfg.groundY,   // feet on the ground
    vx: 0,
    vy: 0,
    facing: playerIndex === 0 ? 1 : -1,
    state: 'idle',    // idle | walk | jump | crouch | attack | block | hit | ko
    attack: null,     // { type, t } while an attack is running
    attackHasHit: false,
    hitTimer: 0,
    koTimer: 0,
    health: 100,
    meter: 0,
    roundsWon: 0,
    onGround: true,
    blocking: false,
    walkCycle: 0,
    specialCooldown: 0,

    resetRound(x) {
      this.x = x;
      this.y = cfg.groundY;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.playerIndex === 0 ? 1 : -1;
      this.state = 'idle';
      this.attack = null;
      this.attackHasHit = false;
      this.hitTimer = 0;
      this.koTimer = 0;
      this.health = 100;
      this.meter = Math.min(this.meter, 100);
      this.onGround = true;
      this.blocking = false;
      this.specialCooldown = 0;
    },

    resetMatch(x) {
      this.resetRound(x);
      this.meter = 0;
      this.roundsWon = 0;
    },

    // Can this fighter start a new action right now?
    canAct() {
      return this.state === 'idle' || this.state === 'walk' ||
             this.state === 'crouch' || this.state === 'block';
    },

    startAttack(type) {
      if (!this.canAct() || !this.onGround) return false;
      if (type === 'special') {
        if (this.meter < cfg.specialMeterCost || this.specialCooldown > 0) return false;
        this.meter -= cfg.specialMeterCost;
        this.specialCooldown = 90;
      }
      this.attack = { type, t: 0 };
      this.state = 'attack';
      this.attackHasHit = false;
      this.vx = 0;
      return true;
    },

    startJump() {
      if (!this.canAct() || !this.onGround) return false;
      this.vy = cfg.jumpVelocity;
      this.onGround = false;
      this.state = 'jump';
      return true;
    },

    // The attack's current window: 'startup' | 'active' | 'recover' | null.
    attackWindow() {
      if (!this.attack) return null;
      const move = moves[this.attack.type];
      const t = this.attack.t;
      if (t < move.startup) return 'startup';
      if (t < move.startup + move.active) return 'active';
      return 'recover';
    },

    // Reach of the current attack in pixels, 0 when it cannot hit.
    attackReach() {
      if (!this.attack || this.attackWindow() !== 'active') return 0;
      const move = moves[this.attack.type];
      if (this.attack.type === 'special') return 0; // a projectile does the hitting
      const dmg = this.attack.type === 'punch' ? this.def.punchDamage : this.def.kickDamage;
      return { reach: move.reach, damage: dmg, knockback: move.knockback, stun: move.stun };
    },

    takeHit(damage, knockback, stun, blocked) {
      if (this.state === 'ko') return;
      if (blocked) {
        this.health = Math.max(0, this.health - 1); // a block still chips
        this.meter = Math.min(100, this.meter + 3);
        this.x += knockback * 0.4 * this.facing * -1;
        return;
      }
      this.health = Math.max(0, this.health - damage);
      this.meter = Math.min(100, this.meter + cfg.meterPerHitTaken);
      this.attack = null;
      this.hitTimer = stun;
      this.state = this.health <= 0 ? 'ko' : 'hit';
      if (this.health <= 0) this.koTimer = 0;
      this.x += knockback * this.facing * -1;
    },

    update(opponent, input) {
      if (this.state === 'ko') { this.koTimer++; return; }
      if (this.hitTimer > 0) {
        this.hitTimer--;
        if (this.hitTimer === 0 && this.state === 'hit') this.state = 'idle';
      }
      if (this.specialCooldown > 0) this.specialCooldown--;

      // Face the opponent at all times.
      this.facing = opponent.x >= this.x ? 1 : -1;

      // Attack timing runs its course even while hitstop freezes the world.
      if (this.attack) {
        const move = moves[this.attack.type];
        this.attack.t++;
        const total = move.startup + move.active + move.recover;
        if (this.attack.t >= total) {
          this.attack = null;
          if (this.state === 'attack') this.state = 'idle';
        }
      }

      if (this.state === 'hit') return; // reeling: no control

      const held = input.held;
      const pressed = input.pressed;

      // Blocking: hold away from the opponent while standing on the ground.
      const awayHeld = (this.facing === 1 && held.left) || (this.facing === -1 && held.right);
      this.blocking = this.onGround && awayHeld && !this.attack;

      if (this.attack) return; // mid-attack: committed, no steering

      if (pressed.jump) {
        if (this.startJump()) return;
      }
      if (pressed.punch) { if (this.startAttack('punch')) return; }
      if (pressed.kick) { if (this.startAttack('kick')) return; }
      if (pressed.special) { if (this.startAttack('special')) return; }

      // Movement.
      let moveDir = 0;
      if (held.left) moveDir -= 1;
      if (held.right) moveDir += 1;
      if (this.blocking) moveDir = 0;

      if (!this.onGround) {
        this.state = 'jump';
      } else if (held.crouch) {
        this.state = 'crouch';
        moveDir = 0;
      } else if (moveDir !== 0) {
        this.state = 'walk';
        this.walkCycle += 0.25;
      } else {
        this.state = 'idle';
      }

      this.vx = moveDir * this.def.speed;

      // Gravity and ground.
      this.vy += cfg.gravity;
      this.x += this.vx;
      this.y += this.vy;
      if (this.y >= cfg.groundY) {
        this.y = cfg.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.state = 'idle';
      } else {
        this.onGround = false;
      }

      // Stay inside the arena.
      const half = cfg.fighterWidth / 2;
      if (this.x < half + 20) this.x = half + 20;
      if (this.x > cfg.canvasWidth - half - 20) this.x = cfg.canvasWidth - half - 20;
    },
  };

  return fighter;
};
