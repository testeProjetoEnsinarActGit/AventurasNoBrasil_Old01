// Kit de interface: texto, painel, botão, aviso e partículas.
import { Phaser } from '../phaser.js';
import { C, css, DEPTH, FONT, RENDER_SCALE, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';

export function text(scene, x, y, str, { size = 22, color = C.ink, bold = true, origin = [0.5, 0.5], stroke, strokeW, wrap, align = 'center' } = {}) {
  const style = {
    fontFamily: FONT,
    fontSize: `${size}px`,
    fontStyle: bold ? 'bold' : 'normal',
    color: css(color),
    align,
    resolution: RENDER_SCALE,
    padding: { x: 2, y: 3 }
  };
  if (stroke !== undefined) {
    style.stroke = css(stroke);
    style.strokeThickness = strokeW ?? Math.max(3, Math.round(size / 6));
  }
  if (wrap) style.wordWrap = { width: wrap };
  return scene.add.text(x, y, str, style).setOrigin(...origin).setScrollFactor(0).setDepth(DEPTH.HUD);
}

export function panel(scene, x, y, w, h, { fill = C.paper, stroke = C.ink, radius = 18, alpha = 1 } = {}) {
  const g = scene.add.graphics({ x, y }).setScrollFactor(0).setDepth(DEPTH.HUD);
  const r = Math.min(radius, w / 2, h / 2);
  g.fillStyle(C.ink, 0.25 * alpha).fillRoundedRect(0, 6, w, h, r);
  g.fillStyle(fill, alpha).fillRoundedRect(0, 0, w, h, r);
  g.lineStyle(3, C.white, 0.55 * alpha).strokeRoundedRect(4, 4, w - 8, h - 8, Math.max(2, r - 4));
  g.lineStyle(3, stroke, 1).strokeRoundedRect(0, 0, w, h, r);
  return g;
}

const channels = (color) => [(color >> 16) & 255, (color >> 8) & 255, color & 255];
const shade = (color, f) => channels(color).reduce((acc, v) => (acc << 8) | Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0);
const isDark = (color) => {
  const [r, g, b] = channels(color);
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
};

/** x,y = centro. Devolve Container com setEnabled, setLabel, setColor e activate. */
export function button(scene, { x, y, w = 200, h = 60, label, icon, color = C.gold, size = 26, name, onTap }) {
  const radius = Math.min(20, h / 2);
  const shadow = scene.add.graphics();
  const back = scene.add.graphics();
  const face = scene.add.container(0, 0, [back]);
  const box = scene.add.container(x, y, [shadow, face]).setSize(w, h).setScrollFactor(0).setDepth(DEPTH.HUD);
  const image = icon ? scene.add.image(0, 0, icon) : null;
  if (image) face.add(image);
  let caption = null;
  let value = '';
  let current = color;
  let downId = null;
  box.enabled = true;

  const paint = () => {
    const fill = box.enabled ? current : 0xb9b4c4;
    shadow.clear().fillStyle(C.ink, 0.3).fillRoundedRect(-w / 2, -h / 2 + 7, w, h, radius);
    back.clear();
    back.fillStyle(shade(fill, -0.28)).fillRoundedRect(-w / 2, -h / 2, w, h, radius);
    back.fillStyle(fill).fillRoundedRect(-w / 2, -h / 2, w, h - 6, radius);
    back.fillStyle(C.white, 0.35).fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, h * 0.24, Math.min(radius - 6, h * 0.12));
    back.lineStyle(3, C.ink).strokeRoundedRect(-w / 2, -h / 2, w, h, radius);
    face.setAlpha(box.enabled ? 1 : 0.75);
  };

  const layout = () => {
    const iconSize = image ? Math.min(40, h - 16) : 0;
    image?.setDisplaySize(iconSize, iconSize);
    const gap = image && caption ? 8 : 0;
    if (caption) {
      caption.setScale(1);
      const room = w - 24 - iconSize - gap;
      caption.setFontSize(size).setWordWrapWidth(null).setText(value);
      // Rótulo longo: duas linhas ficam mais legíveis do que letra miúda.
      if (caption.width > room * 1.2 && h >= 56 && value.includes(' ')) caption.setFontSize(Math.min(size, 21)).setWordWrapWidth(room).setText(value);
      if (caption.width > room) caption.setScale(room / caption.width);
    }
    const textW = caption ? caption.displayWidth : 0;
    const total = iconSize + gap + textW;
    image?.setPosition(-total / 2 + iconSize / 2, -3);
    caption?.setPosition(total / 2 - textW / 2, -3);
  };

  const makeCaption = (str) => {
    value = str;
    const dark = isDark(current);
    caption = text(scene, 0, 0, value, { size, color: dark ? C.white : C.ink, stroke: dark ? C.ink : undefined, strokeW: 4 });
    caption.setLineSpacing(-4);
    face.add(caption.setScrollFactor(1)); // quem fixa o botão é o container
  };

  const press = (down) => {
    face.y = down ? 4 : 0;
    box.setScale(down ? 0.97 : 1);
    shadow.setVisible(!down);
  };

  box.setEnabled = (value) => {
    box.enabled = !!value;
    downId = null;
    press(false);
    paint();
    return box;
  };
  box.setLabel = (str) => {
    if (caption) value = str;
    else makeCaption(str);
    layout();
    return box;
  };
  box.setColor = (next) => {
    current = next;
    if (caption) {
      caption.destroy();
      makeCaption(value); // o texto é o mesmo; só o contraste muda com a cor
    }
    paint();
    layout();
    return box;
  };
  box.activate = () => {
    if (!box.enabled) return;
    audio.playSfx('click');
    onTap?.();
  };

  box.setInteractive({ useHandCursor: true });
  box.on('pointerover', () => { if (box.enabled && downId === null) box.setScale(1.04); });
  box.on('pointerout', () => { downId = null; press(false); });
  box.on('pointerdown', (pointer) => {
    if (!box.enabled) return;
    downId = pointer.id;
    press(true);
  });
  box.on('pointerup', (pointer) => {
    if (downId !== pointer.id) return;
    downId = null;
    press(false);
    box.activate();
  });

  if (label !== undefined) makeCaption(label);
  paint();
  layout();
  if (name) scene.target?.(name, box);
  return box;
}

export function toast(scene, msg, { color = C.ink, ms = 1600, y = 90 } = {}) {
  scene.activeToast?.destroy();
  const label = text(scene, 0, 0, msg, { size: 22, color, wrap: 560 });
  const w = label.width + 44;
  const h = label.height + 18;
  const back = panel(scene, -w / 2, -h / 2, w, h);
  const box = scene.add.container(W / 2, y, [back, label]).setScrollFactor(0).setDepth(DEPTH.DIALOG).setAlpha(0).setScale(0.8);
  scene.activeToast = box;
  scene.tweens.add({ targets: box, alpha: 1, scale: 1, duration: dur(180), ease: 'Back.out' });
  scene.tweens.add({ targets: box, alpha: 0, delay: dur(ms), duration: dur(250), onComplete: () => box.destroy() });
  return box;
}

/** Coordenadas de tela. Para o mundo, chame .setScrollFactor(1) no retorno. */
export function burst(scene, x, y, tex = 'p-star', n = 14) {
  const config = {
    speed: { min: 60, max: 230 },
    angle: { min: 0, max: 360 },
    rotate: { min: 0, max: 360 },
    scale: { start: 1.2, end: 0.2 },
    gravityY: 320,
    lifespan: 700,
    emitting: false
  };
  if (tex === 'p-confetti' || tex === 'p-star') config.tint = [C.gold, C.coral, C.leafLight, C.sky, C.berry];
  const emitter = scene.add.particles(x, y, tex, config).setScrollFactor(0).setDepth(DEPTH.FX);
  emitter.explode(n);
  scene.time.delayedCall(900, () => emitter.destroy());
  return emitter;
}
