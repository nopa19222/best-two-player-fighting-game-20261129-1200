// Ember Clash — combat.js
// One clear job: everything that happens when fists meet — hit
// detection with distinct reaches, projectiles, hitstop, screen shake,
// sparks and the particles they throw off.

window.EC = window.EC || {};

EC.createCombat = function createCombat() {
  const cfg = EC.CONFIG;

  const combat = {
    projectiles: [],  // { x, y, vx, owner, color, glow, damage, knockback, stun, radius }
    particles: [],    // { x, y, vx, vy, life, maxLife, color, size }
    hitstop: 0,       // frozen frames: hits stop the action for a frame
    shake: 0,         // remaining shake frames
    shakeMag: 0,

    reset() {
      this.projectiles = [];
      this.particles = [];
      this.hitstop = 0;
      this.shake = 0;
      this.shakeMag = 0;
    },

    spawnProjectile(fighter) {
      const move = EC.MOVES.special;
      this.projectiles.push({
        x: fighter.x + fighter.facing * 55,
        y: fighter.y - 95,
        vx: fighter.facing * cfg.projectileSpeed,
        owner: fighter,
        color: fighter.def.specialColor,
        glow: fighter.def.specialGlow,
        damage: cfg.projectileDamage,
        knockback: move.knockback,
        stun: move.stun,
        radius: 14,
      });
    },

    spawnSparks(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.8);
        this.particles.push({
          x, y,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v - 1.5,
          life: 14 + Math.floor(Math.random() * 10),
          maxLife: 24,
          color,
          size: 2 + Math.random() * 3,
        });
      }
    },

    spawnBlockSpark(x, y) {
      this.spawnSparks(x, y, '#cfe8ff', 8, 3);
    },

    // Resolve one frame of combat between two fighters.
    // Returns 'punch' | 'kick' | 'special' | 'block' | null: what landed.
    resolve(fighterA, fighterB, sound) {
      let landed = null;

      for (const [attacker, defender] of [[fighterA, fighterB], [fighterB, fighterA]]) {
        // A special's startup fires its projectile once.
        if (attacker.attack && attacker.attack.type === 'special' &&
            attacker.attackWindow() === 'active' && !attacker.attackHasHit) {
          attacker.attackHasHit = true;
          this.spawnProjectile(attacker);
          if (sound) sound.play('special');
          landed = landed || 'special';
        }

        const reach = attacker.attackReach();
        if (!reach || attacker.attackHasHit) continue;
        if (defender.state === 'ko') continue;

        // A punch or kick lands when the defender's body is inside its reach
        // in front of the attacker, at roughly the same height.
        const gap = Math.abs(defender.x - attacker.x) - EC.CONFIG.fighterWidth / 2;
        const inFront = (defender.x - attacker.x) * attacker.facing > 0;
        const heightOk = Math.abs(defender.y - attacker.y) < 110;
        if (!inFront || gap > reach.reach || !heightOk) continue;

        attacker.attackHasHit = true;
        const blocked = defender.blocking && defender.onGround;
        const hitX = defender.x - defender.facing * 30;
        const hitY = defender.y - 95;

        if (blocked) {
          defender.takeHit(reach.damage, reach.knockback, 0, true);
          this.spawnBlockSpark(hitX, hitY);
          if (sound) sound.play('block');
          landed = landed || 'block';
        } else {
          defender.takeHit(reach.damage, reach.knockback, reach.stun, false);
          attacker.meter = Math.min(100, attacker.meter + cfg.meterPerHitDealt);
          this.spawnSparks(hitX, hitY, attacker.def.accent, 14, 5);
          this.hitstop = attacker.attack.type === 'kick' ? cfg.hitstopKick : cfg.hitstopPunch;
          this.shake = attacker.attack.type === 'kick' ? 8 : 4;
          this.shakeMag = attacker.attack.type === 'kick' ? cfg.shakeKick : cfg.shakePunch;
          if (sound) sound.play(attacker.attack.type === 'kick' ? 'kick' : 'punch');
          landed = landed || attacker.attack.type;
        }
      }

      // Projectiles fly, and die on a body, a block, or the arena wall.
      for (const p of this.projectiles) {
        p.x += p.vx;
        const target = p.owner === fighterA ? fighterB : fighterA;
        const dx = Math.abs(target.x - p.x);
        const heightOk = Math.abs(target.y - 95 - p.y) < 90;
        if (target.state !== 'ko' && dx < 46 && heightOk) {
          const blocked = target.blocking && target.onGround;
          if (blocked) {
            target.takeHit(p.damage, p.knockback, 0, true);
            this.spawnBlockSpark(p.x, p.y);
            if (sound) sound.play('block');
          } else {
            target.takeHit(p.damage, p.knockback, p.stun, false);
            this.spawnSparks(p.x, p.y, p.glow, 16, 5);
            this.hitstop = cfg.hitstopSpecial;
            this.shake = 6;
            this.shakeMag = 6;
            if (sound) sound.play('kick');
          }
          p.dead = true;
        }
        if (p.x < 0 || p.x > EC.CONFIG.canvasWidth) p.dead = true;
      }
      this.projectiles = this.projectiles.filter((p) => !p.dead);

      // Particles fall and fade.
      for (const pt of this.particles) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.25;
        pt.life--;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);

      return landed;
    },

    updateShake() {
      if (this.shake > 0) this.shake--;
    },

    shakeOffset() {
      if (this.shake <= 0) return { x: 0, y: 0 };
      return {
        x: (Math.random() * 2 - 1) * this.shakeMag,
        y: (Math.random() * 2 - 1) * this.shakeMag * 0.6,
      };
    },
  };

  return combat;
};
