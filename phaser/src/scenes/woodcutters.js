// Stub da fundação (G5): overlay do desafio dos lenhadores.
import BaseScene from '../core/base-scene.js';
import { C, H, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';

export default class Woodcutters extends BaseScene {
  constructor() {
    super('Woodcutters');
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.6).setOrigin(0).setInteractive();
    panel(this, 150, 90, W - 300, 300);
    text(this, W / 2, 180, 'Desafio em construção', { size: 30 });
    button(this, { x: W / 2, y: 290, w: 200, label: 'Concluir', icon: 'icon-check', color: C.ok, name: 'stub.done', onTap: () => this.closeOverlay({ woodcutters: { hits: 3, errors: 0 } }) });
  }
}
