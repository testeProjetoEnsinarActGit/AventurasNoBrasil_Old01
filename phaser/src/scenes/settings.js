// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { C, H, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Settings extends BaseScene {
  constructor() {
    super('Settings');
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.6).setOrigin(0).setInteractive();
    panel(this, W / 2 - 180, 30, 360, 420);
    text(this, W / 2, 74, 'Ajustes', { size: 34 });
    const buttons = [button(this, { x: W / 2, y: 370, w: 240, label: 'Voltar', icon: 'icon-back', name: 'settings.back', onTap: () => this.closeOverlay() })];
    createFocus(this, buttons.map((obj) => ({ obj, activate: obj.activate })));
  }
}
