// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { C, H, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Help extends BaseScene {
  constructor() {
    super('Help');
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.6).setOrigin(0).setInteractive();
    panel(this, W / 2 - 180, 30, 360, 420);
    text(this, W / 2, 74, 'Ajuda', { size: 34 });
    text(this, W / 2, 220, 'Setas andam. Espaço pula.\\nEnter confirma. Esc pausa.', { size: 22 });
    const buttons = [button(this, { x: W / 2, y: 370, w: 240, label: 'Voltar', icon: 'icon-back', name: 'help.back', onTap: () => this.closeOverlay() })];
    createFocus(this, buttons.map((obj) => ({ obj, activate: obj.activate })));
  }
}
