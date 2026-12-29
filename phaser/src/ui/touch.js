// Botões de toque: esquerda, direita e pulo. Suporta dedos simultâneos.
// Só aparecem com ponteiro grosso (celular, tablet) ou depois do primeiro toque.
import { Phaser } from '../phaser.js';
import { C, DEPTH } from '../constants.js';

const BUTTONS = [
  { name: 'left', x: 52, y: 428, icon: 'icon-left', fill: C.paper },
  { name: 'right', x: 132, y: 428, icon: 'icon-right', fill: C.paper },
  { name: 'jump', x: 802, y: 424, icon: 'icon-jump', fill: C.gold }
];
const R = 36;

let touching = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
const listeners = new Set();
const enable = () => {
  if (touching) return;
  touching = true;
  listeners.forEach((fn) => fn());
};
globalThis.addEventListener?.('touchstart', enable, { capture: true, passive: true });

/** A criança está jogando com o dedo? */
export const isTouch = () => touching;

/** Chama `fn` quando o primeiro toque acontecer nesta cena. */
export function onTouch(scene, fn) {
  if (touching) return;
  listeners.add(fn);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => listeners.delete(fn));
}

export function createTouchControls(scene, input) {
  const releases = [];
  const boxes = BUTTONS.map(({ name, x, y, icon, fill }) => {
    const back = scene.add.graphics();
    const image = scene.add.image(0, 0, icon).setDisplaySize(40, 40);
    const box = scene.add.container(x, y, [back, image]).setSize(R * 2, R * 2).setScrollFactor(0).setDepth(DEPTH.TOUCH);
    const fingers = new Set();
    const paint = (down) => {
      back.clear();
      back.fillStyle(C.ink, 0.25).fillCircle(0, down ? 2 : 5, R);
      back.fillStyle(down ? C.coral : fill, down ? 0.95 : 0.8).fillCircle(0, 0, R);
      back.lineStyle(3, C.white, 0.6).strokeCircle(0, 0, R - 4);
      back.lineStyle(3, C.ink).strokeCircle(0, 0, R);
      box.setScale(down ? 0.93 : 1);
    };
    const apply = () => {
      paint(fingers.size > 0);
      input.setVirtual(name, fingers.size > 0);
    };
    const press = (pointer) => {
      fingers.add(pointer.id);
      apply();
    };
    const release = (pointer) => {
      if (fingers.delete(pointer.id)) apply();
    };
    // Área de toque um pouco maior que o desenho (raio 40).
    box.setInteractive(new Phaser.Geom.Circle(R, R, R + 4), Phaser.Geom.Circle.Contains);
    box.on('pointerdown', press);
    box.on('pointerover', (pointer) => { if (pointer.isDown) press(pointer); });
    box.on('pointerup', release);
    box.on('pointerout', release);
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
    releases.push(() => {
      fingers.clear();
      apply();
    });
    paint(false);
    scene.target?.(`touch.${name}`, box);
    return box;
  });

  const releaseAll = () => releases.forEach((fn) => fn());
  const { PAUSE, RESUME, SHUTDOWN } = Phaser.Scenes.Events;
  scene.events.on(PAUSE, releaseAll);
  scene.events.on(RESUME, releaseAll);
  scene.game.events.on(Phaser.Core.Events.BLUR, releaseAll);
  scene.events.once(SHUTDOWN, () => {
    scene.events.off(PAUSE, releaseAll);
    scene.events.off(RESUME, releaseAll);
    scene.game.events.off(Phaser.Core.Events.BLUR, releaseAll);
  });

  const setVisible = (value) => boxes.forEach((b) => b.setVisible(value));
  setVisible(touching);
  onTouch(scene, () => setVisible(true));
  return { setVisible };
}
