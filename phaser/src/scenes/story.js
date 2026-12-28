// Stub da fundação (G4).
import BaseScene from '../core/base-scene.js';
import { W } from '../constants.js';
import { store } from '../core/store.js';
import { SLIDES } from '../data/slides.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

export default class Story extends BaseScene {
  constructor() {
    super('Story');
  }

  init(data) {
    this.id = SLIDES[data.id] ? data.id : 'intro';
    this.index = 0;
  }

  create() {
    this.setupCamera();
    const slides = SLIDES[this.id];
    this.add.image(0, 0, slides[0].bg).setOrigin(0);
    panel(this, 40, 350, W - 80, 110);
    const label = text(this, 60, 405, slides[0].text, { origin: [0, 0.5], align: 'left', wrap: 620 });
    const leave = () => {
      if (this.id === 'intro') store.update((s) => ({ ...s, introSeen: true }));
      this.go(this.id === 'ending' ? 'Victory' : 'WorldMap');
    };
    const next = () => {
      this.index += 1;
      if (this.index >= slides.length) {
        this.index = slides.length - 1;
        leave();
      } else label.setText(slides[this.index].text);
    };
    const a = button(this, { x: 752, y: 405, w: 80, icon: 'icon-forward', name: 'story.next', onTap: next });
    const b = button(this, { x: 770, y: 44, w: 130, h: 56, label: 'Pular', size: 22, color: 0xfff4d6, name: 'story.skip', onTap: leave });
    createFocus(this, [a, b].map((obj) => ({ obj, activate: obj.activate })));
  }

  getTestState() {
    return { id: this.id, index: this.index, total: SLIDES[this.id].length };
  }
}
