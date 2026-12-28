// Lâmpadas, título e botão de pausa.
import { C, DEPTH, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { button, panel, text } from './widgets.js';

export function createHud(scene, { title = '', bulbs = 3, onPause }) {
  panel(scene, 8, 8, 122, 48, { radius: 24 });
  const icons = [32, 68, 104].map((x) => scene.add.image(x, 32, 'icon-bulb').setScrollFactor(0).setDepth(DEPTH.HUD).setDisplaySize(36, 36));
  let back = null;
  const label = text(scene, W / 2, 32, title, { size: 22 });
  let shown = bulbs;

  const setTitle = (value) => {
    label.setScale(1).setText(value);
    if (label.width > 480) label.setScale(480 / label.width);
    back?.destroy();
    const w = Math.max(160, label.displayWidth + 40);
    back = value ? panel(scene, W / 2 - w / 2, 10, w, 44, { radius: 22 }) : null;
    label.setVisible(!!value);
    scene.children.bringToTop(label);
  };

  const setBulbs = (n) => {
    icons.forEach((icon, i) => {
      icon.setTexture(i < n ? 'icon-bulb' : 'icon-bulb-off').setDisplaySize(36, 36);
      if (i < Math.max(n, shown) && i >= Math.min(n, shown)) {
        const base = icon.scale;
        scene.tweens.add({ targets: icon, scale: base * 1.5, yoyo: true, duration: dur(180) });
      }
    });
    shown = n;
  };

  setTitle(title);
  setBulbs(bulbs);
  button(scene, { x: 822, y: 32, w: 56, h: 56, icon: 'icon-pause', color: C.paper, name: 'hud.pause', onTap: onPause });
  return { setBulbs, setTitle };
}
