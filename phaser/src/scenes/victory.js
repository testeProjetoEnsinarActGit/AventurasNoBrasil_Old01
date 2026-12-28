// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { C, W } from '../constants.js';
import { store } from '../core/store.js';
import { totalStars } from '../logic/save.js';
import { button, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Victory extends BaseScene {
  constructor() {
    super('Victory');
  }

  create() {
    this.setupCamera();
    this.add.image(0, 0, 'sky-dusk').setOrigin(0);
    this.add.image(0, 180, 'city').setOrigin(0);
    text(this, W / 2, 90, 'Você conseguiu!', { size: 44, color: C.gold, stroke: C.ink, strokeW: 8 });
    text(this, W / 2, 150, `Estrelas: ${totalStars(store.get())} de 12`, { size: 26, color: C.white, stroke: C.ink });
    const menu = button(this, { x: W / 2 - 130, y: 410, w: 230, label: 'Menu', icon: 'icon-home', color: C.paper, name: 'victory.menu', onTap: () => this.go('Menu') });
    const map = button(this, { x: W / 2 + 130, y: 410, w: 230, label: 'Mapa', icon: 'icon-play', name: 'victory.map', onTap: () => this.go('WorldMap') });
    createFocus(this, [menu, map].map((obj) => ({ obj, activate: obj.activate })));
  }

  getTestState() {
    return { stars: totalStars(store.get()) };
  }
}
