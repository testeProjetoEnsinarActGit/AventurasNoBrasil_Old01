// Pausa sobre qualquer fase, inclusive sobre os lenhadores.
import BaseScene from '../core/base-scene.js';
import { C, H, LEVEL_SCENE, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Pause extends BaseScene {
  constructor() {
    super('Pause');
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.65).setOrigin(0).setInteractive();
    panel(this, W / 2 - 180, 22, 360, 436);
    text(this, W / 2, 66, 'Pausa', { size: 36 });
    const { levelKey, levelId } = this.sys.settings.data;
    const level = LEVEL_SCENE[levelId] ?? levelKey; // Recomeçar volta à fase, não ao desafio por cima dela
    const item = (y, label, icon, name, onTap, color) => button(this, { x: W / 2, y, w: 290, h: 66, label, icon, name, onTap, color });
    const buttons = [
      item(142, 'Continuar', 'icon-play', 'pause.resume', () => this.closeOverlay()),
      item(226, 'Recomeçar', 'icon-retry', 'pause.retry', () => this.go(level, { skipIntro: true }), C.sky),
      item(310, 'Ajustes', 'icon-gear', 'pause.settings', () => this.openOverlay('Settings'), C.paper),
      item(394, 'Mapa', 'icon-home', 'pause.map', () => this.go('WorldMap'), C.paper)
    ];
    // Ao voltar de Ajustes, a tecla que fechou a tela não vale aqui.
    let since = performance.now();
    const onResume = () => { since = performance.now(); };
    this.events.on('resume', onResume);
    this.onShutdown(() => this.events.off('resume', onResume));
    const close = (event) => {
      if (event.repeat || event.timeStamp <= since) return;
      this.closeOverlay();
    };
    this.input.keyboard.on('keydown-P', close);
    this.input.keyboard.on('keydown-ESC', close);
    createFocus(this, buttons.map((obj) => ({ obj, activate: obj.activate })));
  }
}
