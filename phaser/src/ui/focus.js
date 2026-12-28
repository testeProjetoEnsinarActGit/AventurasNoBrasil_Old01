// Navegação por teclado em menus, overlays e quebra-cabeças.
import { Phaser } from '../phaser.js';
import { C, DEPTH } from '../constants.js';
import { screenRect } from '../core/base-scene.js';

const DIRS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1]
};

export function createFocus(scene, items = []) {
  let list = items;
  let index = 0;
  let visible = false;
  const createdAt = performance.now();
  const ring = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.OVERLAY);

  const usable = (item) => item && item.obj.scene && item.obj.visible && item.obj.enabled !== false;
  const center = (item) => {
    const r = screenRect(scene, item.obj);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h };
  };

  const draw = () => {
    ring.clear();
    const item = list[index];
    if (!visible || !usable(item)) return;
    const { x, y, w, h } = center(item);
    const radius = Math.min(24, (h + 12) / 2);
    ring.lineStyle(8, C.ink).strokeRoundedRect(x - w / 2 - 7, y - h / 2 - 7, w + 14, h + 14, radius);
    ring.lineStyle(4, C.white).strokeRoundedRect(x - w / 2 - 7, y - h / 2 - 7, w + 14, h + 14, radius);
  };

  const step = (delta) => {
    for (let i = 1; i <= list.length; i++) {
      const next = (((index + delta * i) % list.length) + list.length) % list.length;
      if (usable(list[next])) {
        index = next;
        return;
      }
    }
  };

  const move = ([dx, dy]) => {
    if (!usable(list[index])) return step(1);
    const from = center(list[index]);
    let best = -1;
    let bestScore = Infinity;
    list.forEach((item, i) => {
      if (i === index || !usable(item)) return;
      const to = center(item);
      const along = (to.x - from.x) * dx + (to.y - from.y) * dy;
      if (along <= 4) return;
      const score = along + 2 * Math.abs((to.x - from.x) * dy - (to.y - from.y) * dx);
      if (score < bestScore) {
        best = i;
        bestScore = score;
      }
    });
    if (best >= 0) index = best;
  };

  const onKey = (event) => {
    if (scene.dialogOpen || scene._leaving || event === scene.uiEvent || event.timeStamp <= createdAt) return;
    if (event.code in DIRS) move(DIRS[event.code]);
    else if (event.code === 'Tab') step(event.shiftKey ? -1 : 1);
    else if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) {
      scene.uiEvent = event;
      if (usable(list[index])) list[index].activate();
      return;
    } else return;
    visible = true;
    draw();
  };

  const hide = () => {
    visible = false;
    draw();
  };

  scene.input.keyboard.addCapture('TAB,SPACE,UP,DOWN,LEFT,RIGHT');
  scene.input.keyboard.on('keydown', onKey);
  scene.input.on('pointerdown', hide);
  const { POST_UPDATE, SHUTDOWN } = Phaser.Scenes.Events;
  scene.events.on(POST_UPDATE, draw);
  scene.events.once(SHUTDOWN, () => scene.events.off(POST_UPDATE, draw));

  return {
    setItems(next) {
      list = next;
      index = 0;
      draw();
    },
    get index() {
      return index;
    }
  };
}
