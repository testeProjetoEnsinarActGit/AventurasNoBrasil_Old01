// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { C, LEVEL_NAME, LEVEL_SCENE, LEVELS, W } from '../constants.js';
import { store } from '../core/store.js';
import { isUnlocked, totalStars } from '../logic/save.js';
import { button, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class WorldMap extends BaseScene {
  constructor() {
    super('WorldMap');
  }

  create() {
    this.setupCamera();
    const save = store.get();
    this.add.image(0, 0, 'map-bg').setOrigin(0);
    text(this, W / 2, 36, 'Mapa da Tainá', { size: 32 });
    const buttons = LEVELS.map((id, i) => button(this, {
      x: W / 2, y: 110 + i * 80, w: 380, label: LEVEL_NAME[id], icon: isUnlocked(save, id) ? 'icon-play' : 'icon-lock', name: `map.${id}`,
      onTap: () => this.go(LEVEL_SCENE[id])
    }).setEnabled(isUnlocked(save, id)));
    const back = button(this, { x: 40, y: 36, w: 56, h: 56, icon: 'icon-back', color: C.paper, name: 'map.back', onTap: () => this.go('Menu') });
    const gear = button(this, { x: 814, y: 36, w: 56, h: 56, icon: 'icon-gear', color: C.paper, name: 'map.settings', onTap: () => this.openOverlay('Settings') });
    createFocus(this, [...buttons, back, gear].map((obj) => ({ obj, activate: obj.activate })));
  }

  getTestState() {
    const save = store.get();
    return { selected: save.lastLevel, unlocked: LEVELS.filter((id) => isUnlocked(save, id)), stars: totalStars(save) };
  }
}
