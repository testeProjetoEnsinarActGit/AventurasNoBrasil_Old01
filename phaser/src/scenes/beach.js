// Praia da Chegada: caminhada do barco ao Curupira, resgate dos caranguejos e desafio (design.md §13).
import { Phaser } from '../phaser.js';
import LevelScene from '../core/level-scene.js';
import { C, DEPTH, H, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { createInput } from '../core/input.js';
import { createPlayer } from '../entities/player.js';
import { waveOffset } from '../logic/motion.js';
import { bakeSheet } from '../art/bake.js';
import { createRng } from '../logic/rng.js';
import { createTouchControls, isTouch, onTouch } from '../ui/touch.js';
import { showDialog } from '../ui/dialog.js';
import { burst, button, panel, text, toast } from '../ui/widgets.js';

const WORLD_W = 3800;
const GROUND_Y = 400;
const START_X = 290;
const SHIP_X = 130;
const SIGN_X = 430;
const CURUPIRA_X = 3560;
const TALK_RANGE = 140;
const NEEDED = 6;

// [centro x, andar] — andar 1 fica sobre o caixote do chão.
const CRATES = [[760, 0], [1240, 0], [1288, 0], [1288, 1], [2050, 0], [2620, 0], [2668, 0], [2716, 0], [2668, 1]];
// [centro x, topo y]
const LOGS = [[980, 310], [1720, 320], [1860, 250], [2360, 310], [3060, 320]];
// [x, y dos pés]
const CRABS = [[560, 400], [980, 310], [1288, 304], [1600, 400], [1860, 250], [2360, 310], [2668, 304], [3200, 400]];
const PALMS = [[640, 1], [1450, -1], [2200, 1], [2920, -1], [3420, 1], [3720, -1]];
const BUSHES = [530, 900, 1520, 1980, 2480, 2900, 3330, 3660];

export default class Beach extends LevelScene {
  constructor() {
    super('Beach', 'beach');
  }

  init(data) {
    this.initLevel(data);
    this.crabCount = 0;
    // O construtor roda uma vez: tudo que vale por partida é zerado aqui.
    this.curupiraMessage = null;
    this.signUntil = null;
    this.speechUntil = 0;
  }

  create() {
    this.setupCamera();
    // A semente do desafio sai antes de qualquer outro sorteio; os pássaros têm gerador próprio.
    this.challengeSeed = this.rng.int(1, 999999999);
    this.birdRng = createRng(this.challengeSeed ^ 0x5bd1e995);
    this.physics.world.setBounds(0, 0, WORLD_W, H);

    this.createBackground();
    this.createScenery();
    this.controls = createInput(this);
    this.player = createPlayer(this, START_X, GROUND_Y + 2, this.controls);
    this.createSolids();
    this.createCrabs();
    this.createCurupira();
    this.createBirds();
    this.createGuides();
    createTouchControls(this, this.controls);
    this.createHud(this.title());
    this.createCrabRow();
    this.createTalk();

    const onResume = (sys, data) => {
      if (data?.woodcutters) this.finishChallenge(data.woodcutters);
    };
    const { RESUME, POST_UPDATE } = Phaser.Scenes.Events;
    this.events.on(RESUME, onResume);
    this.events.on(POST_UPDATE, this.followHat, this);
    this.onShutdown(() => {
      this.events.off(RESUME, onResume);
      this.events.off(POST_UPDATE, this.followHat, this);
    });
    this.layoutBackground(this.time.now);

    if (!this.skipIntro) {
      this.talk([
        { who: 'cirilo', text: 'Ufa, terra firme! Que praia enorme... Mas onde fica a vila?' },
        { who: 'cirilo', text: 'Vou caminhar até achar alguém. Olhe, tem uma placa logo ali na frente!' }
      ]);
    }
  }

  // ---------- Montagem ----------
  createBackground() {
    this.add.image(0, 0, 'sky-day').setOrigin(0).setScrollFactor(0).setDepth(DEPTH.SKY);
    const layer = (key, y, h, factor, depth) => {
      const sprite = this.add.tileSprite(0, y, W, h, key).setOrigin(0).setScrollFactor(0).setDepth(depth);
      return { sprite, factor };
    };
    this.layers = {
      clouds: layer('clouds', 36, 140, 0.1, DEPTH.SKY + 2),
      hills: layer('hills', 190, 160, 0.2, DEPTH.FAR),
      sea: layer('sea-far', 300, 120, 0.3, DEPTH.FAR + 2),
      waveBack: layer('wave', 334, 40, 0.35, DEPTH.MID),
      waveFront: layer('wave', 368, 40, 0.35, DEPTH.MID + 2),
      palms: layer('palms', 140, 260, 0.5, DEPTH.MID + 1),
      sand: layer('sand', GROUND_Y, H - GROUND_Y, 1, DEPTH.GROUND)
    };
    this.layers.waveBack.sprite.setAlpha(0.85);
  }

  layoutBackground(time) {
    const scroll = this.cameras.main.scrollX;
    const { clouds, hills, sea, waveBack, waveFront, palms, sand } = this.layers;
    for (const { sprite, factor } of [hills, sea, palms, sand]) sprite.tilePositionX = scroll * factor;
    clouds.sprite.tilePositionX = scroll * clouds.factor + time * 0.008;
    waveBack.sprite.tilePositionX = scroll * waveBack.factor + waveOffset(time, 4000, 24);
    waveFront.sprite.tilePositionX = scroll * waveFront.factor + 107 + waveOffset(time + 1300, 5200, 18);
  }

  /** Conchas, pedrinhas e estrelas soltas quebram a repetição do ladrilho de areia. */
  createShore() {
    bakeSheet(this, 'beach-shore', 20, 16, 3, (g, i) => {
      if (i === 0) { // concha
        g.fillStyle(0xfff6e8).lineStyle(1.5, C.sandDark);
        g.slice(10, 12, 8, Math.PI, 0).fillPath();
        for (const dx of [-5, 0, 5]) g.lineBetween(10, 12, 10 + dx, 6);
      } else if (i === 1) { // pedrinhas
        g.fillStyle(0xc99a62).fillEllipse(7, 10, 9, 6).fillEllipse(14, 11, 6, 4);
        g.fillStyle(C.white, 0.35).fillEllipse(6, 9, 4, 2);
      } else { // estrela-do-mar
        const points = Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
          const r = k % 2 ? 3 : 7.5;
          return { x: 10 + Math.cos(a) * r, y: 8.5 + Math.sin(a) * r };
        });
        g.fillStyle(C.coral).fillPoints(points, true);
      }
    });
    const rng = createRng(91); // decoração fixa: não mexe nos sorteios da partida
    for (let x = 60; x < WORLD_W; x += rng.int(70, 190)) {
      this.add.image(x, rng.int(GROUND_Y + 14, H - 10), 'beach-shore', rng.pick([0, 1, 1, 2]))
        .setDepth(DEPTH.GROUND + 1).setScale(0.8 + rng.next() * 0.5).setAngle(rng.int(-25, 25));
    }
  }

  createScenery() {
    this.createShore();
    const ship = this.add.image(SHIP_X, GROUND_Y + 12, 'ship').setOrigin(0.5, 1).setDepth(DEPTH.NEAR);
    this.tweens.add({ targets: ship, angle: { from: -1.2, to: 1.2 }, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    for (const [x, side] of PALMS) this.add.image(x, GROUND_Y + 6, 'palm').setOrigin(0.5, 1).setDepth(DEPTH.NEAR).setFlipX(side < 0);
    for (const x of BUSHES) this.add.image(x, GROUND_Y + 8, 'bush').setOrigin(0.5, 1).setDepth(DEPTH.PROP - 1);
    this.add.image(SIGN_X, GROUND_Y + 2, 'sign').setOrigin(0.5, 1).setDepth(DEPTH.PROP);
  }

  createSolids() {
    const ground = this.add.zone(0, GROUND_Y, WORLD_W, H - GROUND_Y).setOrigin(0);
    this.physics.add.existing(ground, true);
    this.physics.add.collider(this.player, ground);
    for (const [x, floor] of CRATES) {
      const crate = this.physics.add.staticImage(x, GROUND_Y - 24 - 48 * floor, 'crate').setDepth(DEPTH.PROP);
      this.physics.add.collider(this.player, crate);
    }
    for (const [x, top] of LOGS) {
      this.add.image(x, top, 'log').setOrigin(0.5, 0).setDepth(DEPTH.PROP);
      // Estacas: seguram o tronco sem parecer uma parede.
      const posts = this.add.graphics().setDepth(DEPTH.PROP - 2);
      for (const dx of [-36, 28]) {
        posts.fillStyle(C.woodDark).fillRect(x + dx, top + 14, 8, GROUND_Y - top - 10);
        posts.lineStyle(2, C.ink).strokeRect(x + dx, top + 14, 8, GROUND_Y - top - 10);
      }
      const plank = this.add.zone(x, top + 6, 106, 12);
      this.physics.add.existing(plank, true);
      Object.assign(plank.body.checkCollision, { down: false, left: false, right: false });
      this.physics.add.collider(this.player, plank);
    }
  }

  createCrabs() {
    this.crabs = CRABS.map(([x, y], i) => {
      const sprite = this.add.sprite(x, y, 'crab', 0).setOrigin(0.5, 1).setDepth(DEPTH.ACTOR);
      sprite.play('crab-walk');
      this.tweens.add({ targets: sprite, x: x + 10, duration: 900 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return { x, y, sprite, got: false, arrow: null, seen: false };
    });
  }

  meetCrab(crab) {
    crab.seen = true;
    crab.sprite.play('crab-wave');
    const g = this.add.graphics({ x: crab.x, y: crab.y - 44 }).setDepth(DEPTH.FX);
    g.fillStyle(C.gold).lineStyle(3, C.ink);
    g.fillTriangle(-13, -12, 13, -12, 0, 6).strokeTriangle(-13, -12, 13, -12, 0, 6);
    this.tweens.add({ targets: g, y: g.y - 10, duration: dur(380), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    crab.arrow = g;
  }

  collectCrab(crab) {
    crab.got = true;
    this.crabCount += 1;
    crab.arrow?.destroy();
    audio.playSfx('collect');
    burst(this, crab.x, crab.y - 14, 'p-star', 12).setScrollFactor(1);
    const { sprite } = crab;
    this.tweens.killTweensOf(sprite);
    const scroll = this.cameras.main.scrollX;
    sprite.setScrollFactor(0).setPosition(sprite.x - scroll, sprite.y).setDepth(DEPTH.HUD + 2);
    const slot = this.crabIcons[this.crabCount - 1];
    this.tweens.add({
      targets: sprite, x: slot.x, y: slot.y + 10, scale: 0.6, duration: dur(550), ease: 'Cubic.in',
      onComplete: () => {
        sprite.destroy();
        slot.setAlpha(1);
        this.tweens.add({ targets: slot, scale: slot.scale * 1.6, duration: dur(160), yoyo: true });
      }
    });
    this.hud.setTitle(this.title());
    if (this.crabCount === NEEDED) {
      audio.playSfx('unlock');
      toast(this, 'Você já tem 6! Leve-os até o Curupira, no fim da praia →', { ms: 2600, y: 120 });
    } else if (this.crabCount === CRABS.length) {
      toast(this, 'Todos os 8 caranguejos salvos! Que cuidado!', { ms: 2200, y: 120 });
    }
  }

  title() {
    if (this.crabCount < NEEDED) return `Resgate os caranguejos ${this.crabCount}/${NEEDED}`;
    return `Vá até o Curupira! ${this.crabCount}/${CRABS.length}`;
  }

  /** Fileira de 8 caranguejos: os 6 primeiros são obrigatórios; os 2 últimos, um extra. */
  createCrabRow() {
    panel(this, W / 2 - 126, 60, 252, 32, { radius: 16, alpha: 0.9 });
    this.crabIcons = CRABS.map((_, i) => this.add.image(W / 2 - 108 + i * 29 + (i >= NEEDED ? 13 : 0), 76, 'icon-crab')
      .setDisplaySize(26, 26).setScrollFactor(0).setDepth(DEPTH.HUD + 1).setAlpha(0.25));
  }

  createCurupira() {
    this.curupira = this.add.sprite(CURUPIRA_X, GROUND_Y + 2, 'curupira', 0).setOrigin(0.5, 1).setDepth(DEPTH.ACTOR).setFlipX(true);
    this.curupira.play('curupira-idle');
    this.add.image(CURUPIRA_X + 64, GROUND_Y + 4, 'basket').setOrigin(0.5, 1).setDepth(DEPTH.ACTOR);
  }

  createBirds() {
    this.birds = [0, 1, 2].map((i) => {
      const bird = this.add.sprite(120 + i * 320, 118 + (i % 2) * 34, 'bird', 0).setScrollFactor(0).setDepth(DEPTH.NEAR + 2);
      bird.play('bird-fly');
      bird.speed = 80 + i * 22;
      return bird;
    });
    this.drop = null;
    this.hat = null;
    this.nextDrop = this.time.now + dur(this.birdRng.int(5000, 8000));
  }

  /** Balão fixo no mundo, com a ponta em (x, y). */
  bubble(x, y, message, wrap = 280) {
    const label = text(this, 0, 0, message, { size: 18, wrap }).setScrollFactor(1);
    const w = label.width + 28;
    const h = label.height + 16;
    label.setPosition(0, -h / 2 - 9);
    const back = panel(this, -w / 2, -h - 9, w, h, { radius: 14 }).setScrollFactor(1);
    const tail = this.add.graphics();
    tail.fillStyle(C.paper).fillTriangle(-9, -10, 9, -10, 0, 1);
    tail.lineStyle(3, C.ink).lineBetween(-9, -9, 0, 1).lineBetween(9, -9, 0, 1);
    const box = this.add.container(x, y, [back, tail, label]).setDepth(DEPTH.FX).setVisible(false);
    box.label = label;
    return box;
  }

  createGuides() {
    this.signBubble = this.bubble(SIGN_X, GROUND_Y - 72, 'Caranguejos perdidos na areia!\nRecolha pelo menos 6 e leve ao Curupira.\nEle vai devolvê-los ao mangue.', 360);
    this.jumpBubble = this.bubble(760, GROUND_Y - 100, this.jumpText());
    this.curupiraBubble = this.bubble(CURUPIRA_X, GROUND_Y - 90, ' ');

    this.createControlsHint();
    // Primeiro toque num aparelho com teclado e tela: as dicas passam a falar de botões.
    onTouch(this, () => {
      this.jumpBubble.destroy();
      this.jumpBubble = this.bubble(760, GROUND_Y - 100, this.jumpText());
      if (this.controlsHint) {
        this.controlsHint.forEach((o) => o.destroy());
        this.createControlsHint();
      }
    });
  }

  jumpText() {
    return isTouch() ? 'Toque no botão amarelo\npara subir no caixote!' : 'Aperte ESPAÇO para pular.\nSegure para pular mais alto!';
  }

  createControlsHint() {
    const hint = isTouch() ? 'Toque nas setas para andar e no botão amarelo para pular.' : 'Ande com as setas ← → e pule com a barra de ESPAÇO.';
    const label = text(this, W / 2, 122, hint, { size: 20 });
    const back = panel(this, W / 2 - label.width / 2 - 18, 104, label.width + 36, 36, { fill: C.skyLight, radius: 18 });
    this.children.bringToTop(label);
    this.controlsHint = [back, label];
  }

  createTalk() {
    this.talkButton = button(this, { x: W / 2, y: 180, w: 150, h: 56, label: 'Falar', icon: 'icon-help', color: C.ok, name: 'beach.talk', onTap: () => this.speakToCurupira() });
    this.talkButton.setVisible(false);
    const onKey = (event) => {
      if (event.repeat || this.dialogOpen || event === this.uiEvent) return;
      this.speakToCurupira();
    };
    this.input.keyboard.on('keydown-E', onKey);
    this.input.keyboard.on('keydown-ENTER', onKey);
  }

  // ---------- Conversa e desafio ----------
  talk(lines, onDone) {
    this.player.setLocked(true);
    showDialog(this, lines, () => {
      this.player.setLocked(false);
      onDone?.();
    });
  }

  nearCurupira() {
    return Math.abs(this.player.x - CURUPIRA_X) < TALK_RANGE;
  }

  speakToCurupira() {
    if (this.finished || this.dialogOpen || this._leaving || !this.nearCurupira()) return;
    this.curupira.play('curupira-talk');
    const missing = NEEDED - this.crabCount;
    if (missing > 0) {
      const count = missing === 1 ? 'Falta 1 caranguejo' : `Faltam ${missing} caranguejos`;
      this.talk([
        { who: 'curupira', text: 'Olá, viajante! Eu sou o Curupira, guardião da mata.' },
        { who: 'curupira', text: `${count} para voltarem ao mangue. Procure na areia, nos caixotes e nos troncos da praia!` }
      ], () => this.curupira.play('curupira-idle'));
      return;
    }
    this.talk([
      { who: 'curupira', text: 'Você salvou os caranguejos! Agora eles vão voltar para o mangue. Obrigado!' },
      { who: 'curupira', text: 'Mas uns lenhadores querem derrubar a mata. Se vencermos as contas deles, eles plantam mudas!' },
      { who: 'cirilo', text: 'Pode contar comigo!' }
    ], () => {
      this.curupira.play('curupira-idle');
      this.openOverlay('Woodcutters', { seed: this.challengeSeed });
    });
  }

  finishChallenge({ errors }) {
    this.errors += errors;
    this.curupira.play('curupira-cheer');
    this.curupiraBubble.setVisible(false);
    this.talkButton.setVisible(false);
    [-200, -140, -80, 130, 180].forEach((dx, i) => {
      const sapling = this.add.image(CURUPIRA_X + dx, GROUND_Y + 4, 'sapling').setOrigin(0.5, 1).setDepth(DEPTH.ACTOR).setScale(0);
      this.tweens.add({ targets: sapling, scale: 1.3, delay: dur(150 * i), duration: dur(400), ease: 'Back.out' });
    });
    this.complete();
  }

  // ---------- Pássaros ----------
  updateBirds(dt) {
    for (const bird of this.birds) {
      bird.x += bird.speed * dt;
      if (bird.x > W + 40) bird.x = -40;
    }
    const scroll = this.cameras.main.scrollX;
    const quiet = this.dialogOpen || this.finished;
    if (!this.drop && !quiet && this.time.now >= this.nextDrop) {
      const px = this.player.x - scroll;
      const bird = this.birds.find((b) => Math.abs(b.x - px) < 40);
      if (bird) this.releaseDrop(bird.x + scroll, bird.y + 12);
    }
    const drop = this.drop;
    if (!drop) return;
    drop.speed += 600 * dt;
    drop.y += drop.speed * dt;
    const body = this.player.body;
    if (!quiet && drop.x > body.x - 8 && drop.x < body.right + 8 && drop.y > body.y - 10 && drop.y < body.y + 30) {
      this.removeDrop();
      this.hitByDrop();
    } else if (drop.y >= GROUND_Y) {
      const stain = this.add.image(drop.x, GROUND_Y + 4, 'splat').setDepth(DEPTH.PROP).setScale(0.7);
      this.tweens.add({ targets: stain, alpha: 0, delay: dur(2500), duration: dur(600), onComplete: () => stain.destroy() });
      this.removeDrop();
    }
  }

  releaseDrop(x, y) {
    this.drop = this.add.image(x, y, 'drop').setDepth(DEPTH.FX);
    this.drop.speed = 40;
    audio.playSfx('whoosh');
  }

  removeDrop() {
    this.drop.destroy();
    this.drop = null;
    this.nextDrop = this.time.now + dur(this.birdRng.int(5000, 8000));
  }

  /** Só humor: suja o chapéu por 6 s, sem tirar lâmpada. */
  hitByDrop() {
    this.hat?.destroy();
    const hat = this.add.image(0, 0, 'splat').setDepth(DEPTH.PLAYER + 1);
    this.hat = hat;
    this.followHat();
    audio.playSfx('splat');
    this.player.oops();
    this.player.say('Eca! Isso dá sorte?');
    this.speechUntil = this.time.now + dur(1800);
    this.time.delayedCall(dur(6000), () => {
      hat.destroy();
      if (this.hat === hat) this.hat = null;
    });
  }

  followHat() {
    this.hat?.setPosition(this.player.x, this.player.y - 70);
  }

  // ---------- Laço ----------
  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.player.tick(delta);
    this.followX(this.player.x, WORLD_W, delta / 1000);
    this.layoutBackground(time);
    this.updateBirds(dt);
    this.updateCrabs();
    this.updateGuides();
  }

  updateCrabs() {
    const body = this.player.body;
    for (const crab of this.crabs) {
      if (crab.got) continue;
      if (!crab.seen && Math.abs(this.player.x - crab.x) < 240) this.meetCrab(crab);
      const x = crab.sprite.x;
      if (!this.finished && body.right > x - 16 && body.x < x + 16 && body.bottom > crab.y - 24 && body.y < crab.y) this.collectCrab(crab);
    }
  }

  updateGuides() {
    const x = this.player.x;
    const idle = !this.dialogOpen && !this.finished;
    const calm = idle && this.time.now >= this.speechUntil; // a fala do cocô não disputa espaço com as placas
    const jump = calm && x > 640 && x < 800 && this.player.grounded;
    // A placa explica o objetivo: depois de vista, fica na tela o bastante para ser lida andando.
    const atSign = Math.abs(x - SIGN_X) < 90;
    if (atSign) this.signUntil ??= this.time.now + 6000;
    this.signBubble.setVisible(calm && !jump && (atSign || (this.time.now < this.signUntil && x < SIGN_X + 450)));
    this.jumpBubble.setVisible(jump);

    if (this.controlsHint) {
      const show = !this.dialogOpen;
      this.controlsHint.forEach((o) => o.setVisible(show));
      if (x > START_X + 260) {
        this.controlsHint.forEach((o) => o.destroy());
        this.controlsHint = null;
      }
    }

    const near = idle && this.nearCurupira();
    const missing = NEEDED - this.crabCount;
    this.curupiraBubble.setVisible(near);
    if (near) {
      let message = missing > 0 ? `Faltam ${missing} caranguejos!` : isTouch() ? 'Toque em Falar' : 'Aperte E ou clique em Falar';
      if (missing === 1) message = 'Falta 1 caranguejo!';
      if (this.curupiraMessage !== message || !this.curupiraBubble.scene) {
        this.curupiraMessage = message;
        this.curupiraBubble.destroy();
        this.curupiraBubble = this.bubble(CURUPIRA_X, GROUND_Y - 90, message);
        this.curupiraBubble.setVisible(true);
      }
    }
    this.talkButton.setVisible(near);
    if (near) this.talkButton.setPosition(CURUPIRA_X - this.cameras.main.scrollX, 190);
  }

  levelState() {
    const p = this.player;
    const next = this.crabs.find((c) => !c.got);
    return {
      player: { x: p.x, y: p.y, grounded: p.grounded },
      crabs: this.crabCount,
      crabsNeeded: NEEDED,
      nextCrab: next ? { x: next.x, y: next.y } : null,
      curupiraX: CURUPIRA_X,
      dialog: this.dialogOpen
    };
  }
}
