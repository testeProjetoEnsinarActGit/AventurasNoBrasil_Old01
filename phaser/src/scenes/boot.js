// Gera a arte por código e mostra o progresso.
import BaseScene from '../core/base-scene.js';
import { C, H, W } from '../constants.js';
import { bakeSteps, loadArt } from '../art/index.js';
import { panel, text } from '../ui/widgets.js';

export default class Boot extends BaseScene {
  constructor() {
    super('Boot');
  }

  create() {
    this.setupCamera();
    this.steps = null;
    this.done = 0;
    text(this, W / 2, H / 2 - 44, 'Preparando a aventura...', { size: 30, color: C.paper });
    panel(this, W / 2 - 160, H / 2, 320, 28, { radius: 14 });
    this.bar = this.add.graphics();
    loadArt().then(() => {
      if (this.sys.isActive()) this.steps = bakeSteps(this);
      this.total = this.steps?.length ?? 0;
    });
  }

  update() {
    if (!this.steps) return;
    const step = this.steps.shift();
    if (step) {
      step();
      this.done += 1;
      this.bar.setDepth(999).clear().fillStyle(C.gold).fillRoundedRect(W / 2 - 154, H / 2 + 6, (308 * this.done) / this.total, 16, 8);
    } else {
      this.steps = null;
      this.go('Menu');
    }
  }
}
