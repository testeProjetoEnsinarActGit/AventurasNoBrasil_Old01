// Stub da fundação (G8): painel vazio e botão de concluir.
import LevelScene from '../core/level-scene.js';
import { C, W } from '../constants.js';
import { button, panel, text } from '../ui/widgets.js';

export default class Stairs extends LevelScene {
  constructor() {
    super('Stairs', 'stairs');
  }

  init(data) {
    this.initLevel(data);
  }

  create() {
    this.setupCamera();
    this.add.image(0, 0, 'temple').setOrigin(0);
    panel(this, 150, 90, W - 300, 300);
    text(this, W / 2, 180, 'Fase em construção', { size: 30 });
    this.createHud();
    button(this, { x: W / 2, y: 290, w: 200, label: 'Concluir', icon: 'icon-check', color: C.ok, name: 'stub.done', onTap: () => this.complete() });
  }
}
