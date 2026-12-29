// Mapa de fases: trilha, Cirilo, estrelas e cadeados (design.md §12).
import BaseScene from '../core/base-scene.js';
import { Phaser } from '../phaser.js';
import { C, DEPTH, LEVEL_NAME, LEVEL_SCENE, LEVELS } from '../constants.js';
import { dur } from '../core/flags.js';
import { store } from '../core/store.js';
import { audio } from '../audio/audio.js';
import { isUnlocked, totalStars } from '../logic/save.js';
import { button, panel, text, toast } from '../ui/widgets.js';
import { createFocus } from '../ui/focus.js';

const NODES = [[150, 330], [330, 200], [520, 300], [690, 170]];
// Mesma curva da trilha desenhada em `map-bg`: [controle 1, controle 2, fim] a partir do nó anterior.
const TRAIL = [
  [[230, 320], [240, 210], [330, 200]],
  [[430, 190], [420, 300], [520, 300]],
  [[630, 300], [590, 180], [690, 170]],
  [[740, 165], [746, 140], [768, 132]]
];
const ABOUT = {
  beach: 'Caranguejos e contas',
  abyss: 'Pule na resposta certa',
  river: 'Programe a canoa',
  stairs: 'Monte a escada'
};
const FEET = 14; // Cirilo pisa um pouco acima do centro do ponto
const v = ([x, y]) => new Phaser.Math.Vector2(x, y);
/** Trecho i da trilha, do ponto i ao seguinte (o último vai até a cidade). */
const trailCurve = (i) => {
  const [c1, c2, end] = TRAIL[i];
  return new Phaser.Curves.CubicBezier(v(NODES[i]), v(c1), v(c2), v(end));
};
/** `at` de 0 a 3: parte inteira = trecho, fração = distância percorrida nele. */
const onTrail = (at) => {
  const i = Math.min(NODES.length - 2, Math.floor(at));
  const { x, y } = trailCurve(i).getPointAt(at - i);
  return { x, y: y - FEET };
};

export default class WorldMap extends BaseScene {
  constructor() {
    super('WorldMap');
  }

  create() {
    this.setupCamera();
    audio.playMusic('menu');
    const save = store.get();
    this.unlocked = LEVELS.filter((id) => isUnlocked(save, id));
    this.stars = totalStars(save);

    this.add.image(0, 0, 'map-bg').setOrigin(0);
    this.drawTrail(save);
    const nodes = LEVELS.map((id, i) => this.node(id, i, save));

    // Começa na última fase jogada e anda até a próxima ainda não concluída.
    const start = this.unlocked.includes(save.lastLevel) ? save.lastLevel : 'beach';
    const next = this.unlocked.find((id) => !save.done.includes(id));
    this.at = LEVELS.indexOf(start);
    this.cirilo = this.add.sprite(0, 0, 'cirilo').setOrigin(0.5, 1).setDepth(DEPTH.PLAYER).play('cirilo-idle');
    const p = onTrail(this.at);
    this.cirilo.setPosition(p.x, p.y);
    this.walking = null;

    panel(this, 262, 10, 330, 54, { radius: 27 });
    text(this, 427, 37, 'Mapa da Tainá', { size: 30 });
    panel(this, 636, 10, 142, 52, { radius: 26 });
    this.add.image(666, 36, 'icon-star').setDisplaySize(36, 36).setDepth(DEPTH.HUD);
    text(this, 724, 36, `${this.stars}/12`, { size: 24 });

    panel(this, 167, 392, 520, 76, { radius: 24 });
    this.title = text(this, 190, 416, '', { size: 24, origin: [0, 0.5] });
    this.about = text(this, 190, 446, '', { size: 18, origin: [0, 0.5], bold: false });
    const enter = button(this, { x: 592, y: 430, w: 164, h: 58, label: 'ENTRAR', icon: 'icon-play', size: 24, name: 'map.enter', onTap: () => this.go(LEVEL_SCENE[this.selected]) });
    const back = button(this, { x: 40, y: 36, w: 58, h: 58, icon: 'icon-back', color: C.paper, name: 'map.back', onTap: () => this.go('Menu') });
    const gear = button(this, { x: 816, y: 36, w: 58, h: 58, icon: 'icon-gear', color: C.paper, name: 'map.settings', onTap: () => this.openOverlay('Settings') });
    createFocus(this, [enter, ...nodes, back, gear].map((obj) => ({ obj, activate: obj.activate })));

    this.select(start);
    if (next && next !== start) this.select(next);
  }

  drawTrail(save) {
    const g = this.add.graphics().setDepth(DEPTH.MID);
    TRAIL.forEach((_, i) => {
      const curve = trailCurve(i);
      const n = Math.floor(curve.getLength() / 24);
      const open = save.done.includes(LEVELS[i]);
      for (const { x, y } of curve.getSpacedPoints(n).slice(1, -1)) {
        g.fillStyle(C.ink).fillCircle(x, y, 7);
        g.fillStyle(open ? C.gold : C.paper).fillCircle(x, y, 4);
      }
    });
  }

  node(id, i, save) {
    const [x, y] = NODES[i];
    const open = this.unlocked.includes(id);
    const done = save.done.includes(id);
    const image = this.add.image(0, 0, 'map-node', done ? 2 : open ? 1 : 0).setScale(1.15);
    const box = this.add.container(x, y, [image]).setSize(72, 72).setDepth(DEPTH.PROP);
    if (!open) box.add(this.add.image(0, 0, 'icon-lock'));
    else if (!done) this.tweens.add({ targets: image, scale: 1.4, yoyo: true, repeat: -1, duration: dur(560), ease: 'Sine.inOut' });
    if (done) {
      for (let k = 0; k < 3; k++) {
        box.add(this.add.image((k - 1) * 27, k === 1 ? 44 : 38, k < save.stars[id] ? 'icon-star' : 'icon-star-off').setDisplaySize(28, 28));
      }
    }
    box.activate = () => {
      audio.playSfx('click');
      this.select(id);
    };
    // Bloqueado também responde ao toque, para explicar o motivo.
    box.setInteractive({ useHandCursor: true }).on('pointerup', box.activate);
    this.target(`map.${id}`, box);
    return box;
  }

  select(id) {
    const i = LEVELS.indexOf(id);
    if (!this.unlocked.includes(id)) {
      toast(this, `Fase fechada! Primeiro complete: ${LEVEL_NAME[LEVELS[i - 1]]}.`, { y: 368, ms: 2200 });
      return;
    }
    this.selected = id;
    this.title.setText(LEVEL_NAME[id]);
    this.about.setText(ABOUT[id]);
    this.walk(i);
  }

  /** Segue a curva da trilha até o ponto `to`, mesmo se o destino mudar no meio do caminho. */
  walk(to) {
    this.walking?.stop();
    this.walking = null;
    const length = (i) => trailCurve(i).getLength();
    let distance = 0;
    for (let i = 0; i < NODES.length - 1; i++) {
      const covered = Math.min(i + 1, Math.max(this.at, to)) - Math.max(i, Math.min(this.at, to));
      if (covered > 0) distance += covered * length(i);
    }
    if (distance < 1) {
      this.cirilo.play('cirilo-idle');
      return;
    }
    this.cirilo.play('cirilo-run', true);
    this.walking = this.tweens.add({
      targets: this, at: to, duration: dur(distance * 2.6),
      onUpdate: () => {
        const p = onTrail(this.at);
        if (Math.abs(p.x - this.cirilo.x) > 0.1) this.cirilo.setFlipX(p.x < this.cirilo.x);
        this.cirilo.setPosition(p.x, p.y);
      },
      onComplete: () => {
        this.walking = null;
        this.cirilo.play('cirilo-idle');
      }
    });
  }

  getTestState() {
    return { selected: this.selected, unlocked: this.unlocked, stars: this.stars };
  }
}
