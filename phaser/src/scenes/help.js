// Ajuda em uma tela: as quatro ideias do jogo e os controles.
import BaseScene from '../core/base-scene.js';
import { C, DEPTH, H, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

const IDEAS = [
  { icon: 'icon-crab', color: C.sand, title: 'Praia', body: 'Salve os caranguejos e ache as contas certas.' },
  { icon: 'icon-jump', color: C.dusk, title: 'Abismo', body: 'Pule na plataforma com a resposta certa.' },
  { icon: 'icon-turnr', color: C.sky, title: 'Rio', body: 'Monte os comandos e programe a canoa.' },
  { icon: 'icon-rotate', color: C.leafLight, title: 'Escadaria', body: 'Gire e encaixe as peças para montar a escada.' }
];

export default class Help extends BaseScene {
  constructor() {
    super('Help');
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.65).setOrigin(0).setInteractive();
    panel(this, 24, 14, W - 48, 452);
    text(this, W / 2, 50, 'Como jogar', { size: 34 });

    IDEAS.forEach((idea, i) => {
      const x = 44 + (i % 2) * 390;
      const y = 82 + Math.floor(i / 2) * 104;
      panel(this, x, y, 376, 92, { fill: idea.color, radius: 18 });
      this.add.image(x + 42, y + 46, idea.icon).setDisplaySize(52, 52).setDepth(DEPTH.HUD);
      text(this, x + 82, y + 22, idea.title, { size: 22, origin: [0, 0.5] });
      text(this, x + 82, y + 61, idea.body, { size: 18, origin: [0, 0.5], align: 'left', wrap: 282, bold: false });
    });

    const keys = [
      { icons: ['icon-left', 'icon-right'], label: 'Andar: setas ou A e D' },
      { icons: ['icon-jump'], label: 'Pular: espaço, seta para cima ou W' },
      { icons: ['icon-pause'], label: 'Pausar: P ou Esc' }
    ];
    [[60, 308], [380, 308], [60, 354]].forEach(([x, y], i) => {
      const { icons, label } = keys[i];
      icons.forEach((icon, k) => this.add.image(x + 14 + k * 34, y, icon).setDisplaySize(32, 32).setDepth(DEPTH.HUD));
      text(this, x + icons.length * 34 + 6, y, label, { size: 18, origin: [0, 0.5] });
    });
    this.add.image(394, 354, 'icon-bulb').setDisplaySize(32, 32).setDepth(DEPTH.HUD);
    text(this, 420, 354, 'Lâmpadas são ideias. Errar ensina!', { size: 18, origin: [0, 0.5] });

    const back = button(this, { x: W / 2, y: 418, w: 240, h: 60, label: 'Voltar', icon: 'icon-back', name: 'help.back', onTap: () => this.closeOverlay() });
    createFocus(this, [{ obj: back, activate: back.activate }]);
    this.input.keyboard.on('keydown-ESC', () => this.closeOverlay());
  }
}
