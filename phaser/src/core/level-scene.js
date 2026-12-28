// Regras comuns das fases: lâmpadas, erros, pausa e conclusão.
import BaseScene from './base-scene.js';
import { C, DEPTH, LEVEL_NAME, W, H } from '../constants.js';
import { dur, nextSeed } from './flags.js';
import { store } from './store.js';
import { createRng } from '../logic/rng.js';
import { recordResult, starsFor } from '../logic/save.js';
import { audio } from '../audio/audio.js';
import { createHud } from '../ui/hud.js';
import { showDialog } from '../ui/dialog.js';
import { burst, panel, text } from '../ui/widgets.js';

const STORY_AFTER = { beach: 'afterBeach', abyss: 'afterAbyss', river: 'afterRiver', stairs: 'ending' };
const GUIDE = { beach: 'curupira', abyss: 'saci', river: 'iara', stairs: 'boitata' };

export default class LevelScene extends BaseScene {
  constructor(key, levelId) {
    super(key);
    this.levelId = levelId;
  }

  /** Chame em init(data). */
  initLevel(data = {}) {
    this.bulbs = 3;
    this.errors = 0;
    this.rng = createRng(data.seed ?? nextSeed());
    this.finished = false;
    this.skipIntro = !!data.skipIntro;
    this.player = null;
    this.hud = null;
    audio.playMusic(this.levelId);
  }

  createHud(title = LEVEL_NAME[this.levelId]) {
    const pause = () => {
      if (!this.finished) this.openOverlay('Pause', { levelKey: this.sys.settings.key, levelId: this.levelId });
    };
    this.hud = createHud(this, { title, bulbs: this.bulbs, onPause: pause });
    this.input.keyboard.on('keydown-P', pause);
    this.input.keyboard.on('keydown-ESC', pause);
    return this.hud;
  }

  addError(hint) {
    if (this.finished || this.bulbs <= 0) return;
    this.errors += 1;
    this.bulbs -= 1;
    audio.playSfx('wrong');
    this.hud?.setBulbs(this.bulbs);
    if (this.bulbs === 0) this.onBulbsEmpty(hint);
  }

  gainBulb() {
    if (this.bulbs >= 3) return;
    this.bulbs += 1;
    this.hud?.setBulbs(this.bulbs);
  }

  onBulbsEmpty(hint) {
    const who = GUIDE[this.levelId];
    const lines = [{ who, text: 'Errar faz parte da aventura! Respire fundo, que você consegue.' }];
    if (hint) lines.push({ who, text: hint });
    this.player?.setLocked(true);
    showDialog(this, lines, () => {
      this.bulbs = 3;
      this.hud?.setBulbs(3);
      this.player?.setLocked(false);
      this.resetToCheckpoint();
    });
  }

  resetToCheckpoint() {}

  complete() {
    if (this.finished) return;
    this.finished = true;
    store.update((save) => recordResult(save, this.levelId, this.errors)); // grava antes de animar
    audio.playMusic('victory');
    audio.playSfx('win');
    this.player?.setLocked(true);
    this.player?.celebrate();
    this.showStars(starsFor(this.errors));
    this.time.delayedCall(dur(2600), () => this.go('Story', { id: STORY_AFTER[this.levelId] }));
  }

  showStars(count) {
    const shade = this.add.rectangle(0, 0, W, H, C.ink, 0.45).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.OVERLAY);
    shade.setInteractive(); // bloqueia toques na fase
    panel(this, W / 2 - 190, 130, 380, 210).setDepth(DEPTH.OVERLAY);
    text(this, W / 2, 176, 'Muito bem!', { size: 40, color: C.berry }).setDepth(DEPTH.OVERLAY);
    for (let i = 0; i < 3; i++) {
      const star = this.add.image(W / 2 - 90 + i * 90, i === 1 ? 252 : 262, i < count ? 'icon-star' : 'icon-star-off')
        .setScrollFactor(0).setDepth(DEPTH.OVERLAY).setScale(0);
      this.tweens.add({ targets: star, scale: i === 1 ? 2 : 1.7, delay: dur(200 + i * 250), duration: dur(350), ease: 'Back.out' });
    }
    text(this, W / 2, 312, LEVEL_NAME[this.levelId], { size: 20 }).setDepth(DEPTH.OVERLAY);
    burst(this, W / 2, 140, 'p-confetti', 40).setDepth(DEPTH.OVERLAY);
  }

  getTestState() {
    return { levelId: this.levelId, bulbs: this.bulbs, errors: this.errors, finished: this.finished, ...this.levelState() };
  }

  levelState() {
    return {};
  }
}
