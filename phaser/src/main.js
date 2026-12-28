// Inicialização: carga tolerante das cenas, jogo, áudio e gancho de teste.
import { Phaser } from './phaser.js';
import { C, css, H, RENDER_SCALE, W } from './constants.js';
import { installTestHook, reportFailure } from './core/test-hook.js';
import { store } from './core/store.js';
import BaseScene from './core/base-scene.js';
import Boot from './scenes/boot.js';
import { audio } from './audio/audio.js';
import { button, text } from './ui/widgets.js';

// A ordem é a ordem de desenho: overlays por último.
const SCENES = [
  ['Menu', 'scenes/menu.js', () => import('./scenes/menu.js')],
  ['Story', 'scenes/story.js', () => import('./scenes/story.js')],
  ['WorldMap', 'scenes/world-map.js', () => import('./scenes/world-map.js')],
  ['Beach', 'scenes/beach.js', () => import('./scenes/beach.js')],
  ['Woodcutters', 'scenes/woodcutters.js', () => import('./scenes/woodcutters.js')],
  ['Abyss', 'scenes/abyss.js', () => import('./scenes/abyss.js')],
  ['River', 'scenes/river.js', () => import('./scenes/river.js')],
  ['Stairs', 'scenes/stairs.js', () => import('./scenes/stairs.js')],
  ['Victory', 'scenes/victory.js', () => import('./scenes/victory.js')],
  ['Help', 'scenes/help.js', () => import('./scenes/help.js')],
  ['Pause', 'scenes/pause.js', () => import('./scenes/pause.js')],
  ['Settings', 'scenes/settings.js', () => import('./scenes/settings.js')]
];

/** Entra no lugar de uma cena que não carregou. */
const fallbackScene = (key) => class extends BaseScene {
  constructor() {
    super(key);
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.night).setOrigin(0).setInteractive();
    text(this, W / 2, 180, `Esta parte está em obras (${key})`, { size: 28, color: C.paper });
    button(this, { x: W / 2, y: 290, w: 220, label: 'Voltar', icon: 'icon-back', name: 'fallback.back', onTap: () => (this.sys.settings.data?.from ? this.closeOverlay() : this.go('Menu')) });
  }
};

async function loadScene([key, path, load]) {
  try {
    const { default: SceneClass } = await load();
    if (typeof SceneClass !== 'function') throw new Error('sem export default de classe');
    return SceneClass;
  } catch (error) {
    reportFailure(path, error);
    return fallbackScene(key);
  }
}

const scenes = await Promise.all(SCENES.map(loadScene));
const forceCanvas = new URLSearchParams(location.search).get('canvas') === '1';

const game = new Phaser.Game({
  type: forceCanvas ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  width: W * RENDER_SCALE,
  height: H * RENDER_SCALE,
  backgroundColor: css(C.night),
  banner: false,
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
  render: { antialias: true },
  scene: [Boot, ...scenes]
});

const { settings } = store.get();
audio.setMusicEnabled(settings.music);
audio.setSfxEnabled(settings.sfx);
for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => audio.unlock(), { capture: true });
game.events.on(Phaser.Core.Events.HIDDEN, () => audio.suspend());
game.events.on(Phaser.Core.Events.VISIBLE, () => audio.resume());

installTestHook(game);
