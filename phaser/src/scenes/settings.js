// Configurações: música, sons e apagar progresso com confirmação.
import BaseScene from '../core/base-scene.js';
import { C, DEPTH, H, W } from '../constants.js';
import { store } from '../core/store.js';
import { audio } from '../audio/audio.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

const TOGGLES = [
  { key: 'music', icon: 'icon-music', on: 'Música: ligada', off: 'Música: desligada', apply: (b) => audio.setMusicEnabled(b) },
  { key: 'sfx', icon: 'icon-sound', on: 'Sons: ligados', off: 'Sons: desligados', apply: (b) => audio.setSfxEnabled(b) }
];

export default class Settings extends BaseScene {
  constructor() {
    super('Settings');
  }

  create() {
    this.setupCamera();
    this.confirming = false;
    this.add.rectangle(0, 0, W, H, C.ink, 0.65).setOrigin(0).setInteractive();
    panel(this, W / 2 - 210, 22, 420, 436);
    const title = text(this, W / 2, 64, 'Ajustes', { size: 36 });

    const toggles = TOGGLES.map((t, i) => {
      const y = 140 + i * 86;
      const mark = this.add.image(W / 2 + 172, y - 2, 'icon-check').setDepth(DEPTH.HUD + 1);
      const b = button(this, {
        x: W / 2 - 22, y, w: 328, h: 68, icon: t.icon, label: ' ', size: 24, name: `settings.${t.key}`,
        onTap: () => {
          const value = !store.get().settings[t.key];
          store.update((s) => ({ ...s, settings: { ...s.settings, [t.key]: value } }));
          t.apply(value);
          paint();
        }
      });
      // Estado em texto e ícone, não só em cor.
      const paint = () => {
        const value = store.get().settings[t.key];
        b.setColor(value ? C.leafLight : C.paper);
        b.setLabel(value ? t.on : t.off);
        mark.setTexture(value ? 'icon-check' : 'icon-cross');
      };
      paint();
      mark.setInteractive({ useHandCursor: true }).on('pointerup', b.activate);
      this.children.bringToTop(mark);
      return { b, mark };
    });

    const reset = button(this, { x: W / 2, y: 312, w: 360, h: 60, label: 'Apagar progresso', icon: 'icon-trash', color: C.coral, size: 24, name: 'settings.reset', onTap: () => mode(true) });
    const question = text(this, W / 2, 168, 'Tem certeza?\nAs estrelas e as fases abertas\nvão ser apagadas.', { size: 24 });
    const confirm = button(this, {
      x: W / 2, y: 290, w: 360, h: 64, label: 'Sim, apagar', icon: 'icon-trash', color: C.bad, size: 24, name: 'settings.confirm',
      onTap: () => {
        store.reset();
        this.go('Menu'); // encerra as telas de baixo, que mostrariam dados antigos
      }
    });
    const back = button(this, { x: W / 2, y: 398, w: 260, h: 64, label: 'Voltar', icon: 'icon-back', size: 26, name: 'settings.back', onTap: () => (this.confirming ? mode(false) : this.closeOverlay()) });

    const focus = createFocus(this, []);
    const mode = (confirming) => {
      this.confirming = confirming;
      title.setText(confirming ? 'Apagar tudo?' : 'Ajustes');
      for (const { b, mark } of toggles) {
        b.setVisible(!confirming).setEnabled(!confirming);
        mark.setVisible(!confirming);
      }
      reset.setVisible(!confirming).setEnabled(!confirming);
      question.setVisible(confirming);
      confirm.setVisible(confirming).setEnabled(confirming);
      back.setLabel(confirming ? 'Não, voltar' : 'Voltar');
      // O primeiro item é o foco inicial: na confirmação, o caminho seguro.
      const list = confirming ? [back, confirm] : [...toggles.map((t) => t.b), reset, back];
      focus.setItems(list.map((obj) => ({ obj, activate: obj.activate })));
    };
    mode(false);
    this.input.keyboard.on('keydown-ESC', (event) => {
      this.uiEvent = event;
      if (this.confirming) mode(false);
      else this.closeOverlay();
    });
  }

  getTestState() {
    return { confirming: this.confirming, ...store.get().settings };
  }
}
