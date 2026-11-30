// Ember Clash — main.js
// One clear job: boot the game — canvas, sound, game object, first frame.

window.EC = window.EC || {};

(function bootEmberClash() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const sound = EC.createSoundEngine();
  const game = EC.createGame(canvas, sound);
  window.__emberClash = game; // for headless playtests to drive
  game.start();
})();
