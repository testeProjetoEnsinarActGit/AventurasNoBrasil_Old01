// Entrada de plataforma: teclado (setas, WASD, espaço) e botões virtuais.
import { Phaser } from '../phaser.js';
import { PHYS } from '../constants.js';

const JUMP_CODES = [32, 38, 87]; // espaço, seta para cima, W

export function createInput(scene) {
  const keyboard = scene.input.keyboard;
  const keys = keyboard.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE');
  const virtual = { left: false, right: false, jump: false };
  let locked = false;
  // Pulo pedido: vale por BUFFER_MS, mas nunca expira sem ter passado por um tick.
  // O evento chega com o relógio do quadro anterior, e um quadro lento pode durar mais que o buffer.
  let bufferUntil = -1;
  let sampled = false;

  const blocked = () => locked || scene.dialogOpen;
  const bufferJump = () => {
    if (blocked()) return;
    bufferUntil = scene.time.now + PHYS.BUFFER_MS;
    sampled = false;
  };

  // O pulo entra por evento, para não perder toques rápidos.
  keyboard.on('keydown', (event) => {
    if (!event.repeat && event !== scene.uiEvent && JUMP_CODES.includes(event.keyCode)) bufferJump();
  });

  const reset = () => {
    Object.values(keys).forEach((k) => k.reset());
    virtual.left = virtual.right = virtual.jump = false;
    bufferUntil = -1;
  };
  const { PAUSE, RESUME, SHUTDOWN } = Phaser.Scenes.Events;
  scene.events.on(PAUSE, reset);
  scene.events.on(RESUME, reset);
  scene.game.events.on(Phaser.Core.Events.BLUR, reset);
  scene.events.once(SHUTDOWN, () => {
    scene.events.off(PAUSE, reset);
    scene.events.off(RESUME, reset);
    scene.game.events.off(Phaser.Core.Events.BLUR, reset);
  });

  return {
    get left() { return !blocked() && (keys.LEFT.isDown || keys.A.isDown || virtual.left); },
    get right() { return !blocked() && (keys.RIGHT.isDown || keys.D.isDown || virtual.right); },
    get jumpHeld() { return !blocked() && (keys.SPACE.isDown || keys.UP.isDown || keys.W.isDown || virtual.jump); },
    consumeJump() {
      if (blocked() || bufferUntil < 0 || (sampled && scene.time.now > bufferUntil)) return false;
      bufferUntil = -1;
      return true;
    },
    /** O jogador chama no fim de cada tick: só daqui em diante o pedido pode expirar. */
    endTick() {
      sampled = true;
      if (scene.time.now > bufferUntil) bufferUntil = -1;
    },
    setVirtual(name, down) {
      if (name === 'jump' && down && !virtual.jump) bufferJump();
      virtual[name] = down;
    },
    lock(value) {
      locked = value;
      if (value) bufferUntil = -1;
    }
  };
}
