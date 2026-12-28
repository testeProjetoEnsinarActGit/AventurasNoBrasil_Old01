// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { C, W } from '../constants.js';
import { store } from '../core/store.js';
import { button, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Menu extends BaseScene {
  constructor() {
    super('Menu');
  }

  create() {
    this.setupCamera();
    this.add.image(0, 0, 'sky-day').setOrigin(0);
    text(this, W / 2, 80, 'AVENTURAS NO BRASIL', { size: 46, color: C.gold, stroke: C.ink, strokeW: 8 });
    const save = store.get();
    const play = button(this, { x: W / 2, y: 200, w: 260, h: 72, label: save.done.length ? 'CONTINUAR' : 'JOGAR', icon: 'icon-play', size: 30, name: 'menu.play', onTap: () => (save.introSeen ? this.go('WorldMap') : this.go('Story', { id: 'intro' })) });
    const help = button(this, { x: W / 2, y: 290, w: 260, label: 'AJUDA', icon: 'icon-help', color: C.sky, name: 'menu.help', onTap: () => this.openOverlay('Help') });
    const gear = button(this, { x: W / 2, y: 370, w: 260, label: 'AJUSTES', icon: 'icon-gear', color: C.paper, name: 'menu.settings', onTap: () => this.openOverlay('Settings') });
    createFocus(this, [play, help, gear].map((obj) => ({ obj, activate: obj.activate })));
  }
}
