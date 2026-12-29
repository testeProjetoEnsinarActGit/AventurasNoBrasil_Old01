// História em slides com zoom ou pan (design.md §12).
import BaseScene from '../core/base-scene.js';
import { C, css, DEPTH, H, W } from '../constants.js';
import { Phaser } from '../phaser.js';
import { dur } from '../core/flags.js';
import { store } from '../core/store.js';
import { audio } from '../audio/audio.js';
import { SLIDES } from '../data/slides.js';
import { button, panel, text } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

// Escala sempre acima de 1: a sobra cobre o deslocamento e nenhuma borda aparece.
const MOVES = {
  zoomIn: [{ s: 1.08, dx: 0 }, { s: 1.16, dx: 0 }],
  zoomOut: [{ s: 1.16, dx: 0 }, { s: 1.08, dx: 0 }],
  panLeft: [{ s: 1.12, dx: 40 }, { s: 1.12, dx: -40 }],
  panRight: [{ s: 1.12, dx: -40 }, { s: 1.12, dx: 40 }]
};

export default class Story extends BaseScene {
  constructor() {
    super('Story');
  }

  init(data) {
    this.id = SLIDES[data.id] ? data.id : 'intro';
    this.index = 0;
    this.art = null;
  }

  create() {
    this.setupCamera();
    audio.playMusic(this.id === 'ending' ? 'victory' : 'menu');
    panel(this, 24, 338, W - 48, 130, { radius: 22 });
    this.caption = text(this, 52, 392, '', { size: 24, origin: [0, 0.5], align: 'left', wrap: 660 });
    this.dots = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.HUD);
    const next = button(this, { x: 772, y: 392, w: 84, h: 72, icon: 'icon-forward', name: 'story.next', onTap: () => this.advance() });
    const skip = button(this, { x: 772, y: 42, w: 132, h: 56, label: 'Pular', size: 24, color: C.paper, name: 'story.skip', onTap: () => this.leave() });
    createFocus(this, [next, skip].map((obj) => ({ obj, activate: obj.activate })));
    this.show();
  }

  show() {
    const slide = SLIDES[this.id][this.index];
    if (this.art) {
      this.tweens.killTweensOf(this.art);
      this.art.destroy();
    }
    const [from, to] = MOVES[slide.move];
    const art = this.add.container(W / 2 + from.dx, H / 2).setDepth(DEPTH.SKY).setScale(from.s);
    art.add(this.add.image(0, 0, slide.bg).setDisplaySize(W, H));
    for (const a of slide.actors) art.add(this.actor(a));
    this.art = art;
    this.tweens.add({ targets: art, x: W / 2 + to.dx, scale: to.s, duration: dur(7000), ease: 'Sine.inOut' });
    this.cameras.main.flash(dur(220), 255, 244, 214);

    this.caption.setText(slide.text);
    this.drawDots();
  }

  actor({ tex, anim, frame, x, y, scale = 1, flip = false, silhouette, tile, fill }) {
    const py = y - H / 2;
    if (fill !== undefined) return this.add.rectangle(0, py, W, H - y + 60, fill).setOrigin(0.5, 0);
    const px = x - W / 2;
    // Canvas ignora tint: o vulto vira uma textura própria, parada.
    if (silhouette && this.game.renderer.type !== Phaser.WEBGL) {
      return this.add.image(px, py, this.shadowTexture(tex)).setOrigin(0.5, 1).setScale(scale).setFlipX(flip);
    }
    let obj;
    if (tile) obj = this.add.tileSprite(px, py, tile[0], tile[1], tex);
    else if (anim) obj = this.add.sprite(px, py, tex).play(anim);
    else obj = this.add.image(px, py, tex, frame);
    obj.setOrigin(0.5, 1).setScale(scale).setFlipX?.(flip);
    if (silhouette) obj.setTint(C.ink).setTintMode?.(1); // 1 = FILL
    return obj;
  }

  /** Primeiro quadro de `tex` pintado de uma cor só (em Canvas a textura tem escala 1). */
  shadowTexture(tex) {
    const key = `shadow-${tex}`;
    if (this.textures.exists(key)) return key;
    const f = this.textures.getFrame(tex, 0);
    const shadow = this.textures.createCanvas(key, f.cutWidth, f.cutHeight);
    const ctx = shadow.context;
    ctx.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = css(C.ink);
    ctx.fillRect(0, 0, f.cutWidth, f.cutHeight);
    shadow.refresh();
    return key;
  }

  drawDots() {
    const total = SLIDES[this.id].length;
    const x0 = W / 2 - (total - 1) * 11;
    this.dots.clear();
    for (let i = 0; i < total; i++) {
      this.dots.fillStyle(i === this.index ? C.berry : C.paper).fillCircle(x0 + i * 22, 452, i === this.index ? 7 : 5);
      this.dots.lineStyle(2, C.ink).strokeCircle(x0 + i * 22, 452, i === this.index ? 7 : 5);
    }
  }

  advance() {
    if (this._leaving) return;
    if (this.index >= SLIDES[this.id].length - 1) return this.leave();
    this.index += 1;
    this.show();
  }

  leave() {
    if (this._leaving) return;
    if (this.id === 'intro') store.update((s) => ({ ...s, introSeen: true }));
    this.go(this.id === 'ending' ? 'Victory' : 'WorldMap');
  }

  getTestState() {
    return { id: this.id, index: this.index, total: SLIDES[this.id].length };
  }
}
