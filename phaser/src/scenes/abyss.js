// Abismo do Saci: 10 travessias entre ilhas; só a pedra com o resultado certo aguenta (design.md §14).
import LevelScene from '../core/level-scene.js';
import { C, css, DEPTH, H, LEVEL_NAME, PHYS, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { createInput } from '../core/input.js';
import { createPlayer } from '../entities/player.js';
import { GEO, buildAbyss, islandX, optionX, swapOptions } from '../logic/abyss.js';
import { createTouchControls } from '../ui/touch.js';
import { showDialog } from '../ui/dialog.js';
import { burst, panel, text, toast } from '../ui/widgets.js';

const FEET_Y = GEO.topY + 2;
const FOOTER = { x: W / 2, y: 431, w: 344, h: 66 };
const islandCenter = (i) => islandX(i) + GEO.islandW / 2;

/*
 * mode: 'play' (única fase em que há pouso, queda e chegada), 'swap' (Saci troca os números),
 * 'wrong' (a pedra treme), 'falling' (ela caiu com Cirilo), 'returning' (redemoinho) e 'done'.
 */
export default class Abyss extends LevelScene {
  constructor() {
    super('Abyss', 'abyss');
  }

  init(data) {
    this.initLevel(data);
    this.step = 0;
    this.streak = 0;
    this.resolved = false;
    this.mode = 'play';
    this.fallen = null;
  }

  create() {
    this.setupCamera();
    // O fundo do mundo fica bem abaixo de deathY: a queda nunca para no limite.
    this.physics.world.setBounds(0, -200, GEO.worldW, 900);
    this.steps = buildAbyss(this.rng);
    this.createBackground();
    this.controls = createInput(this);
    this.player = createPlayer(this, islandCenter(0), FEET_Y, this.controls);
    this.createIslands();
    this.createOptions();
    this.createActors();
    this.createFooter();
    createTouchControls(this, this.controls);
    this.createHud(this.title());
    this.showStep();
    if (!this.skipIntro) {
      showDialog(this, [
        { who: 'saci', text: 'Hehe! Peguei a sua bússola! Quer de volta? Atravesse o meu abismo.' },
        { who: 'saci', text: 'Leia a conta lá embaixo. Só a pedra com a resposta certa aguenta você!' },
        { who: 'saci', text: 'Segure o pulo para ir longe. Toque bem de leve para um pulinho curto.' }
      ]);
    }
  }

  // ---------- Montagem ----------
  createBackground() {
    this.add.image(0, 0, 'sky-dusk').setOrigin(0).setScrollFactor(0).setDepth(DEPTH.SKY);
    const layer = (key, y, h, factor, depth) => {
      const sprite = this.add.tileSprite(0, y, W, h, key).setOrigin(0).setScrollFactor(0).setDepth(depth);
      return { sprite, factor };
    };
    this.layers = [
      layer('mountains', 196, 220, 0.15, DEPTH.FAR),
      layer('jungle', 236, 260, 0.35, DEPTH.MID),
      layer('mist', 372, 120, 0.6, DEPTH.NEAR)
    ];
    // Escuridão do fundo do abismo, em faixas: funciona também em Canvas.
    const shade = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.MID + 2);
    for (let i = 0; i < 8; i++) shade.fillStyle(C.night, 0.11).fillRect(0, 340 + i * 16, W, H - 340 - i * 16);
  }

  createIslands() {
    for (let i = 0; i <= GEO.steps; i++) {
      this.add.image(islandX(i), GEO.topY, 'island').setOrigin(0).setDepth(DEPTH.GROUND);
      const ground = this.add.zone(islandX(i), GEO.topY, GEO.islandW, 80).setOrigin(0);
      this.physics.add.existing(ground, true);
      this.physics.add.collider(this.player, ground);
    }
    this.add.image(islandX(0) + 34, FEET_Y, 'bush').setOrigin(0.5, 1).setDepth(DEPTH.PROP);
    this.add.image(islandX(GEO.steps) + 130, FEET_Y, 'bush').setOrigin(0.5, 1).setDepth(DEPTH.PROP);
  }

  createOptions() {
    this.options = this.steps.map((step, i) => step.options.map(({ slot }) => {
      const x = optionX(i, slot);
      const stone = this.add.image(0, 0, 'option').setOrigin(0.5, 0);
      const label = text(this, 0, 17, '?', { size: 28 });
      const view = this.add.container(x + GEO.optionW / 2, GEO.topY, [stone, label]).setDepth(DEPTH.PROP);
      view.setScrollFactor(1, 1, true); // text() nasce fixo na tela
      // Corpo separado do desenho: quem treme e cai é só o desenho.
      const zone = this.add.zone(x, GEO.topY, GEO.optionW, 20).setOrigin(0);
      this.physics.add.existing(zone, true);
      Object.assign(zone.body.checkCollision, { down: false, left: false, right: false });
      const option = { step: i, slot, x, view, label, zone };
      this.physics.add.collider(this.player, zone, () => this.onOption(option));
      return option;
    }));
  }

  createActors() {
    const last = islandX(GEO.steps);
    this.taina = this.add.sprite(last + 108, FEET_Y, 'taina', 0).setOrigin(0.5, 1).setDepth(DEPTH.ACTOR).setFlipX(true);
    this.taina.play('taina-cheer');
    this.tainaName = text(this, last + 72, 226, 'Aqui, Cirilo!', { size: 18, color: C.white, stroke: C.ink })
      .setScrollFactor(1).setDepth(DEPTH.FX);
    this.whirlwind = this.add.sprite(0, 0, 'whirlwind', 0).setOrigin(0.5, 1).setDepth(DEPTH.FX).setVisible(false);
    this.whirlwind.play('whirlwind-spin');
    this.saci = this.add.sprite(0, 0, 'saci', 0).setOrigin(0.5, 1).setDepth(DEPTH.FX).setVisible(false);
  }

  createFooter() {
    const { x, y, w, h } = FOOTER;
    const back = panel(this, x - w / 2, y - h / 2, w, h, { radius: 24 });
    this.equation = text(this, x, y, '', { size: 40 });
    this.footer = [back, this.equation];
    this.check = this.add.image(0, 372, 'icon-check').setDepth(DEPTH.FX).setVisible(false);
  }

  // ---------- Travessia ----------
  title() {
    return this.step < GEO.steps ? `Travessia ${this.step + 1}/${GEO.steps}` : LEVEL_NAME.abyss;
  }

  get current() {
    return this.steps[this.step];
  }

  showEquation(solved) {
    const { eq } = this.current;
    this.equation.setText(`${eq.text} = ${solved ? eq.result : '?'}`).setColor(css(solved ? 0x1d7a46 : C.ink));
  }

  showValues() {
    this.options[this.step].forEach((option, i) => option.label.setText(String(this.current.options[i].value)));
  }

  showStep() {
    this.hud.setTitle(this.title());
    this.showValues();
    this.showEquation(false);
  }

  onOption(option) {
    if (this.mode !== 'play' || this.resolved || option.step !== this.step || !this.player.body.blocked.down) return;
    const index = option.slot === 'near' ? 0 : 1;
    if (this.current.options[index].right) this.solve(option, this.options[this.step][1 - index]);
    else this.breakStone(option);
  }

  solve(option, other) {
    this.resolved = true;
    this.streak += 1;
    audio.playSfx('correct');
    this.showEquation(true);
    other.view.setAlpha(0.45); // continua firme, sem punição
    const x = option.x + GEO.optionW / 2;
    this.check.setPosition(x, 374).setVisible(true).setScale(0);
    this.tweens.add({ targets: this.check, scale: 1, duration: dur(250), ease: 'Back.out' });
    burst(this, x, GEO.topY + 12, 'p-star', 16).setScrollFactor(1);
    if (this.streak % 3 === 0 && this.bulbs < 3) {
      this.gainBulb();
      toast(this, 'Três seguidas! Uma lâmpada voltou.');
    }
  }

  /** Trava no próprio passo de física do pouso: nenhum pulo sai da pedra errada. */
  breakStone(option) {
    this.mode = 'wrong';
    this.streak = 0;
    this.fallen = option;
    this.player.setLocked(true);
    this.player.oops();
    audio.playSfx('fall');
    const x = option.view.x;
    this.tweens.add({ targets: option.view, x: { from: x - 4, to: x + 4 }, duration: dur(42), yoyo: true, repeat: 2 });
    this.time.delayedCall(dur(250), () => {
      this.mode = 'falling';
      option.zone.body.enable = false;
      this.tweens.killTweensOf(option.view);
      option.view.x = x;
      this.tweens.add({ targets: option.view, y: GEO.topY + 260, angle: 25, alpha: 0, duration: dur(600), ease: 'Quad.in' });
    });
  }

  restoreStone(option) {
    this.tweens.killTweensOf(option.view);
    option.view.setPosition(option.x + GEO.optionW / 2, GEO.topY).setAngle(0).setAlpha(1);
    option.zone.body.enable = true;
  }

  /** Para onde o redemoinho leva: a última ilha, ou a pedra certa depois do acerto. */
  safeSpot() {
    if (!this.resolved) return islandCenter(this.step);
    const index = this.current.options.findIndex((o) => o.right);
    return this.options[this.step][index].x + GEO.optionW / 2;
  }

  rescue() {
    this.mode = 'returning';
    const { player } = this;
    const x = this.safeSpot();
    player.setLocked(true);
    player.body.enable = false;
    player.y = Math.min(player.y, H + 40);
    audio.playSfx('whoosh');
    this.whirlwind.setVisible(true);
    this.saci.setVisible(true).play('saci-cheer');
    this.tweens.add({ targets: player, x, duration: dur(900), ease: 'Sine.inOut' });
    this.tweens.add({
      targets: player, y: FEET_Y, duration: dur(900), ease: 'Back.out',
      onComplete: () => this.land(x)
    });
  }

  land(x) {
    const { player, fallen } = this;
    player.body.enable = true;
    player.body.reset(x, FEET_Y);
    player.setFlipX(false);
    this.whirlwind.setVisible(false);
    this.saci.setVisible(false);
    this.mode = 'play';
    if (fallen) {
      this.fallen = null;
      this.restoreStone(fallen);
      const { eq } = this.current;
      const solved = `${eq.text} = ${eq.result}`;
      toast(this, `Quase! A conta é ${solved}`, { ms: 3200, y: 100 });
      this.addError(`Lembre: ${solved}.`);
    } else {
      player.say('Ufa! Vamos tentar de novo.');
    }
    // Sem lâmpadas, o diálogo da base destrava quando fechar.
    if (!this.dialogOpen) player.setLocked(false);
  }

  resetToCheckpoint() {
    this.player.body.reset(this.safeSpot(), FEET_Y);
  }

  arrive() {
    this.step += 1;
    this.resolved = false;
    this.check.setVisible(false);
    if (this.step === GEO.steps) {
      this.finish();
      return;
    }
    this.showStep();
    if (this.current.swap) this.startSwap();
  }

  /** O Saci avisa, os números trocam uma vez e só então Cirilo pode pular. */
  startSwap() {
    this.mode = 'swap';
    this.player.setLocked(true);
    const start = islandX(this.step) + GEO.islandW;
    const middle = optionX(this.step, 'near') + GEO.optionW + GEO.between / 2;
    this.whirlwind.setPosition(middle, 268).setVisible(true);
    this.saci.setPosition(middle, 250).setVisible(true).play('saci-hop');
    audio.playSfx('talk');
    this.player.say('Ih, o Saci...', 1400);
    toast(this, 'Saci: “Hehe! Vou trocar os números!”', { ms: 1800, y: 100 });
    const [near, far] = this.options[this.step];
    this.time.delayedCall(dur(900), () => {
      audio.playSfx('whoosh');
      burst(this, start + 150, GEO.topY, 'p-leaf', 14).setScrollFactor(1);
      const shift = far.view.x - near.view.x;
      // Um número passa por cima e o outro por baixo, para os olhos acompanharem.
      for (const [option, dx, dy] of [[near, shift, -54], [far, -shift, 40]]) {
        option.view.setDepth(DEPTH.FX);
        this.tweens.add({ targets: option.label, x: dx, duration: dur(600), ease: 'Sine.inOut' });
        this.tweens.add({ targets: option.label, y: 17 + dy, duration: dur(300), yoyo: true, ease: 'Sine.out' });
      }
      this.time.delayedCall(dur(640), () => {
        for (const option of [near, far]) {
          // O tween pode sobrar um quadro e deixar o número sobre a placa vizinha.
          this.tweens.killTweensOf(option.label);
          option.label.setPosition(0, 17);
          option.view.setDepth(DEPTH.PROP);
        }
        this.steps[this.step] = swapOptions(this.current);
        this.showValues();
        this.whirlwind.setVisible(false);
        this.saci.setVisible(false);
        this.mode = 'play';
        if (!this.dialogOpen) this.player.setLocked(false);
      });
    });
  }

  finish() {
    this.mode = 'done';
    this.player.setLocked(true);
    this.player.celebrate();
    this.hud.setTitle(this.title());
    this.footer.forEach((o) => o.setVisible(false));
    // Tainá vai para o lado livre da ilha, para os dois aparecerem.
    const left = this.player.x > islandCenter(GEO.steps);
    this.taina.setX(islandX(GEO.steps) + (left ? 30 : 132)).setFlipX(!left);
    this.tainaName.setText('Você conseguiu!').setX(islandCenter(GEO.steps));
    burst(this, islandCenter(GEO.steps), 230, 'p-confetti', 30).setScrollFactor(1);
    this.time.delayedCall(dur(1600), () => this.complete());
  }

  // ---------- Quadro a quadro ----------
  update(time, delta) {
    const { player } = this;
    const { body } = player;
    player.tick(delta);
    if (this.mode === 'returning') this.followWhirlwind();
    if ((this.mode === 'play' || this.mode === 'falling') && player.y > GEO.deathY) this.rescue();
    else if (this.mode === 'play' && this.resolved && body.blocked.down) {
      const left = islandX(this.step + 1) - PHYS.BODY_W / 2;
      if (player.x >= left && player.x <= left + GEO.islandW + PHYS.BODY_W) this.arrive();
    }
    this.followX(player.x, GEO.worldW, Math.min(delta, 50) / 1000);
    const scroll = this.cameras.main.scrollX;
    const drift = [0, 0, time * 0.012];
    this.layers.forEach(({ sprite, factor }, i) => { sprite.tilePositionX = scroll * factor + drift[i]; });
  }

  followWhirlwind() {
    const { x, y } = this.player;
    this.whirlwind.setPosition(x, y + 22);
    this.saci.setPosition(x + 52, y + 4);
  }

  levelState() {
    const p = this.player;
    const step = this.current;
    return {
      step: this.step,
      equation: step?.eq.text ?? null,
      options: (step?.options ?? []).map(({ slot, value, right }) => ({ slot, value, right, x: optionX(this.step, slot), y: GEO.topY, w: GEO.optionW })),
      island: { x: islandX(this.step), w: GEO.islandW, y: GEO.topY },
      resolved: this.resolved,
      swapping: this.mode === 'swap',
      player: { x: p.x, y: p.y, grounded: p.grounded },
      locked: this.mode !== 'play' || !!this.dialogOpen
    };
  }
}
