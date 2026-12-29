// Menu principal animado (design.md §12).
import BaseScene from '../core/base-scene.js';
import { C, DEPTH, H, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { store } from '../core/store.js';
import { audio } from '../audio/audio.js';
import { waveOffset } from '../logic/motion.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

const TITLE_COLORS = [C.gold, C.coral, C.leafLight, C.white, C.dusk];

export default class Menu extends BaseScene {
  constructor() {
    super('Menu');
  }

  create() {
    this.setupCamera();
    audio.playMusic('menu');
    this.add.image(0, 0, 'sky-day').setOrigin(0);
    this.clouds = this.add.tileSprite(0, 40, W, 140, 'clouds').setOrigin(0);
    this.add.image(0, 220, 'sea-far').setOrigin(0);
    this.waves = [
      this.add.tileSprite(0, 318, W, 40, 'wave').setOrigin(0),
      this.add.tileSprite(0, 344, W, 40, 'wave').setOrigin(0)
    ];
    this.add.image(0, 0, 'deck').setOrigin(0);
    this.add.sprite(200, H - 40, 'cirilo').setOrigin(0.5, 1).setScale(2.8).play('cirilo-idle');
    this.bubble();

    this.title('AVENTURAS NO BRASIL', 76);

    const save = store.get();
    this.playLabel = save.done.length || save.introSeen ? 'CONTINUAR' : 'JOGAR';
    const play = button(this, {
      x: 590, y: 208, w: 310, h: 86, label: this.playLabel, icon: 'icon-play', size: 36, name: 'menu.play',
      onTap: () => (store.get().introSeen ? this.go('WorldMap') : this.go('Story', { id: 'intro' }))
    });
    const help = button(this, { x: 590, y: 312, w: 280, h: 68, label: 'AJUDA', icon: 'icon-help', color: C.sky, size: 28, name: 'menu.help', onTap: () => this.openOverlay('Help') });
    const gear = button(this, { x: 590, y: 396, w: 280, h: 68, label: 'AJUSTES', icon: 'icon-gear', color: C.paper, size: 28, name: 'menu.settings', onTap: () => this.openOverlay('Settings') });
    createFocus(this, [play, help, gear].map((obj) => ({ obj, activate: obj.activate })));
  }

  /** Letras coloridas que balançam, sobre uma faixa escura para dar contraste. */
  title(str, y) {
    panel(this, 60, y - 46, W - 120, 92, { fill: C.night, radius: 46, alpha: 0.85 });
    const letters = [...str].map((ch, i) => text(this, 0, y, ch, { size: 54, color: TITLE_COLORS[i % TITLE_COLORS.length], stroke: C.ink, strokeW: 8, origin: [0, 0.5] }));
    const widths = letters.map((l, i) => (str[i] === ' ' ? 20 : l.width - 6));
    const total = widths.reduce((a, b) => a + b, 0);
    const scale = Math.min(1, (W - 160) / total);
    let x = (W - total * scale) / 2;
    letters.forEach((l, i) => {
      l.setScale(scale).setPosition(x, y);
      x += widths[i] * scale;
      this.tweens.add({ targets: l, y: y - 5, yoyo: true, repeat: -1, delay: dur(i * 80), duration: dur(700), ease: 'Sine.inOut' });
    });
  }

  bubble() {
    panel(this, 66, 136, 268, 58, { radius: 24 }).setDepth(DEPTH.HUD);
    text(this, 200, 165, 'Olá! Vamos explorar?', { size: 22 });
  }

  update(time, delta) {
    this.clouds.tilePositionX += delta * 0.008;
    this.waves[0].tilePositionX = waveOffset(time, 4000, 24);
    this.waves[1].tilePositionX = waveOffset(time + 1300, 5200, 18);
  }

  getTestState() {
    return { playLabel: this.playLabel };
  }
}
