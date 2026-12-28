// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { C, H, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Pause extends BaseScene {
  constructor() {
    super('Pause');
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.6).setOrigin(0).setInteractive();
    panel(this, W / 2 - 180, 30, 360, 420);
    text(this, W / 2, 74, 'Pausa', { size: 34 });
    const { levelKey } = this.sys.settings.data;
    const item = (y, label, icon, name, onTap, color) => button(this, { x: W / 2, y, w: 280, label, icon, name, onTap, color });
    const buttons = [
      item(146, 'Continuar', 'icon-play', 'pause.resume', () => this.closeOverlay()),
      item(224, 'Recomeçar', 'icon-retry', 'pause.retry', () => this.go(levelKey, { skipIntro: true }), C.sky),
      item(302, 'Ajustes', 'icon-gear', 'pause.settings', () => this.openOverlay('Settings'), C.paper),
      item(380, 'Mapa', 'icon-home', 'pause.map', () => this.go('WorldMap'), C.paper)
    ];
    this.input.keyboard.on('keydown-P', () => this.closeOverlay());
    this.input.keyboard.on('keydown-ESC', () => this.closeOverlay());
    createFocus(this, buttons.map((obj) => ({ obj, activate: obj.activate })));
  }
}
