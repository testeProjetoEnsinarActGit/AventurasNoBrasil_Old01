// Festa final na Cidade do Ouro.
import BaseScene from '../core/base-scene.js';
import { C, DEPTH, H, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { store } from '../core/store.js';
import { audio } from '../audio/audio.js';
import { totalStars } from '../logic/save.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

const FRIENDS = [
  ['saci', 'saci-cheer', 86, 1.5, false], ['curupira', 'curupira-cheer', 196, 1.6, false], ['cirilo', 'cirilo-cheer', 362, 2.2, false],
  ['taina', 'taina-cheer', 486, 2, true], ['iara', 'iara-wave', 624, 1.4, true], ['mula', 'mula-trot', 758, 1.3, true]
];

export default class Victory extends BaseScene {
  constructor() {
    super('Victory');
  }

  create() {
    this.setupCamera();
    audio.playMusic('victory');
    const stars = totalStars(store.get());
    this.add.image(0, 0, 'sky-dusk').setOrigin(0);
    this.add.image(0, H - 345, 'city').setOrigin(0);
    this.add.rectangle(0, H - 49, W, 49, 0x1d4f48).setOrigin(0); // base da cidade
    FRIENDS.forEach(([tex, anim, x, scale, flip], i) => {
      const friend = this.add.sprite(x, 390, tex).setOrigin(0.5, 1).setScale(scale).setFlipX(flip).play(anim);
      this.tweens.add({ targets: friend, y: 374, yoyo: true, repeat: -1, delay: dur(i * 130), duration: dur(380), ease: 'Sine.out' });
    });
    const guide = this.add.sprite(758, 184, 'boitata').setOrigin(0.5, 1).setScale(0.6).play('boitata-idle');
    this.tweens.add({ targets: guide, y: 170, yoyo: true, repeat: -1, duration: dur(900), ease: 'Sine.inOut' });
    this.add.particles(0, -10, 'p-confetti', {
      x: { min: 0, max: W }, speedY: { min: 70, max: 150 }, speedX: { min: -30, max: 30 }, rotate: { min: 0, max: 360 },
      scale: { min: 0.7, max: 1.3 }, lifespan: 4500, frequency: 70, tint: [C.gold, C.coral, C.leafLight, C.sky, C.berry]
    }).setDepth(DEPTH.FX);

    text(this, W / 2, 58, 'Você conseguiu!', { size: 52, color: C.gold, stroke: C.ink, strokeW: 10 });
    panel(this, W / 2 - 230, 100, 460, 72, { radius: 36 });
    this.add.image(W / 2 - 184, 136, 'icon-star').setDisplaySize(48, 48).setDepth(DEPTH.HUD);
    this.add.image(W / 2 + 184, 136, 'icon-star').setDisplaySize(48, 48).setDepth(DEPTH.HUD);
    text(this, W / 2, 136, `${stars} de 12 estrelas`, { size: 28 });

    const menu = button(this, { x: W / 2 - 140, y: 436, w: 260, h: 64, label: 'Jogar de novo', icon: 'icon-retry', size: 24, name: 'victory.menu', onTap: () => this.go('Menu') });
    const map = button(this, { x: W / 2 + 140, y: 436, w: 260, h: 64, label: 'Mapa', icon: 'icon-home', color: C.paper, name: 'victory.map', onTap: () => this.go('WorldMap') });
    createFocus(this, [menu, map].map((obj) => ({ obj, activate: obj.activate })));
  }

  getTestState() {
    return { stars: totalStars(store.get()) };
  }
}
