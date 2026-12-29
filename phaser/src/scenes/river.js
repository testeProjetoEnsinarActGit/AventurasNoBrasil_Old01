// Rio da Iara (design.md §15): a criança monta blocos e a canoa obedece, passo a passo.
import LevelScene from '../core/level-scene.js';
import { C, DEPTH, LEVEL_NAME } from '../constants.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { RIVERS, runProgram, solveRiver, STEP } from '../logic/river.js';
import { showDialog } from '../ui/dialog.js';
import { burst, button, panel, text } from '../ui/widgets.js';

const CELL = 52;
const GRID = { x: 30, y: 96 };
const BLOCKS = {
  F: { label: 'Frente', name: 'Frente', icon: 'icon-jump', color: 0x23804c },
  L: { label: 'Esquerda', name: 'Virar à esquerda', icon: 'icon-turnl', color: 0x2673bd },
  R: { label: 'Direita', name: 'Virar à direita', icon: 'icon-turnr', color: C.violet },
  X3: { label: 'Repete', name: 'Repetir 3 vezes', icon: 'icon-x3', color: C.berry }
};
const SENTENCES = [
  'Monte os blocos e toque em Remar. "Frente" é para onde o bico da canoa aponta!',
  'Desvie das pedras e pegue a flor antes de chegar até mim.',
  'O bloco 3x repete três vezes o bloco que vem logo depois dele.',
  'Desafio final: pegue as duas flores. Use o 3x para caber tudo!'
];
const KEYS = { ArrowUp: 'F', ArrowLeft: 'L', ArrowRight: 'R' };

const cellX = (x) => GRID.x + x * CELL + CELL / 2;
const cellY = (y) => GRID.y + y * CELL + CELL / 2;
const slotPos = (i) => ({ x: 462 + (i % 6) * 66, y: 250 + Math.floor(i / 6) * 72 });

export default class River extends LevelScene {
  constructor() {
    super('River', 'river');
  }

  init(data) {
    this.initLevel(data);
    this.index = 0;
    this.program = [];
    this.running = false;
    this.outcome = null;
    this.failBlock = null;
    this.activeBlock = null;
    this.repeatStep = null;
    this.hint = null;
    this.hintCount = 0;
    this.board = [];
    this.tiles = [];
    this.palette = [];
    this.badges = [];
  }

  create() {
    this.setupCamera();
    this.add.image(0, 0, 'riverbank').setOrigin(0);
    this.createHud(`${LEVEL_NAME.river} · 1/4`);
    this.createPanels();
    this.loadPuzzle(0);
    this.input.keyboard.addCapture('UP,LEFT,RIGHT,BACKSPACE,ENTER');
    this.input.keyboard.on('keydown', this.onKey, this);
    this.onShutdown(() => this.input.keyboard.off('keydown', this.onKey, this));
    if (!this.skipIntro) showDialog(this, [{ who: 'iara', text: `Olá! Ajude a canoa a chegar até mim. ${SENTENCES[0]}` }]);
  }

  get puzzle() {
    return RIVERS[this.index];
  }

  // ---------- painéis fixos ----------

  createPanels() {
    panel(this, 420, 62, 418, 108);
    panel(this, 420, 180, 418, 194);
    this.programLabel = text(this, 629, 196, '', { size: 20 });
    panel(this, 22, 372, 380, 96, { fill: C.skyLight });
    this.messageText = text(this, 212, 420, '', { size: 19, wrap: 352 });
    this.clearButton = button(this, { x: 480, y: 418, w: 112, h: 60, label: 'Limpar', color: C.paper, size: 22, name: 'river.clear', onTap: () => this.clearProgram() });
    this.hintButton = button(this, { x: 602, y: 418, w: 108, h: 60, label: 'Dica', color: C.sky, size: 22, name: 'river.hint', onTap: () => this.showHint() });
    this.runButton = button(this, { x: 749, y: 418, w: 170, h: 64, label: 'Remar', icon: 'icon-play', color: C.gold, name: 'river.run', onTap: () => this.run() });
    this.marks = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.HUD);
    this.glow = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.HUD + 2);
  }

  say(message) {
    this.message = message;
    const label = this.messageText;
    label.setScale(1).setText(message);
    if (label.height > 88) label.setScale(88 / label.height);
  }

  // ---------- puzzle ----------

  loadPuzzle(index) {
    this.index = index;
    this.program = [];
    this.running = false;
    this.outcome = null;
    this.failBlock = null;
    this.activeBlock = null;
    this.repeatStep = null;
    this.hint = null;
    this.hintCount = 0;
    this.solution = solveRiver(this.puzzle);
    this.hud.setTitle(`${LEVEL_NAME.river} · ${index + 1}/4`);
    this.buildBoard();
    this.buildPalette();
    this.buildSlots();
    this.say(SENTENCES[index]);
    this.refresh();
    if (index === 2) showDialog(this, [{ who: 'iara', text: `Bloco novo: 3x! ${SENTENCES[2]} "3x" e "Frente" fazem a canoa andar três casas.` }]);
  }

  keep(obj, depth) {
    this.board.push(obj.setDepth(depth));
    return obj;
  }

  buildBoard() {
    this.board.forEach((o) => {
      this.tweens.killTweensOf(o);
      o.destroy();
    });
    this.board = [];
    this.flowers = new Map();
    const { map, start } = this.puzzle;
    const w = map[0].length * CELL;
    const h = map.length * CELL;
    const frame = this.keep(this.add.graphics(), DEPTH.GROUND - 1);
    frame.fillStyle(C.ink).fillRoundedRect(GRID.x - 9, GRID.y - 9, w + 18, h + 18, 14);
    frame.fillStyle(C.wood).fillRoundedRect(GRID.x - 6, GRID.y - 6, w + 12, h + 12, 11);
    const lines = this.keep(this.add.graphics(), DEPTH.GROUND + 1);
    lines.lineStyle(1.5, C.white, 0.35);
    for (let x = 1; x < map[0].length; x++) lines.lineBetween(GRID.x + x * CELL, GRID.y, GRID.x + x * CELL, GRID.y + h);
    for (let y = 1; y < map.length; y++) lines.lineBetween(GRID.x, GRID.y + y * CELL, GRID.x + w, GRID.y + y * CELL);
    map.forEach((row, y) => [...row].forEach((ch, x) => {
      const water = this.keep(this.add.sprite(cellX(x), cellY(y), 'water'), DEPTH.GROUND);
      water.play({ key: 'water-flow', startFrame: (x + y) % 2 });
      if (ch === '#') this.keep(this.add.image(cellX(x), cellY(y), 'rock'), DEPTH.PROP);
      if (ch === '*') {
        const flower = this.keep(this.add.image(cellX(x), cellY(y), 'flower'), DEPTH.PROP);
        flower.homeY = flower.y;
        this.flowers.set(`${x},${y}`, flower);
      }
      if (ch === 'S') {
        const mark = this.keep(this.add.graphics(), DEPTH.GROUND + 2);
        mark.lineStyle(3, C.paper, 0.9).strokeCircle(cellX(x), cellY(y), 22);
      }
      if (ch === 'G') {
        this.goal = { x, y };
        this.keep(this.add.image(cellX(x), cellY(y), 'ring'), DEPTH.GROUND + 2);
        this.iara = this.keep(this.add.sprite(cellX(x), cellY(y) - 8, 'iara').setScale(0.62), DEPTH.ACTOR);
        this.iara.play('iara-idle');
      }
    }));
    this.createCanoe(start);
  }

  createCanoe(start) {
    const paddle = this.add.graphics();
    // Remo de duas pás, atravessado por cima do casco para aparecer inteiro na água.
    paddle.lineStyle(9, C.ink).lineBetween(0, -24, 0, 24);
    paddle.lineStyle(4, 0xffe2a8).lineBetween(0, -24, 0, 24);
    for (const y of [-27, 27]) {
      paddle.fillStyle(C.ink).fillEllipse(0, y, 17, 21);
      paddle.fillStyle(C.coral).fillEllipse(0, y, 11, 15);
      paddle.fillStyle(C.white, 0.5).fillEllipse(-2, y - 3, 3, 6);
    }
    this.paddle = paddle;
    this.canoe = this.keep(this.add.container(0, 0, [this.add.image(0, 0, 'canoe'), paddle]), DEPTH.PLAYER);
    this.placeCanoe(start);
  }

  placeCanoe({ x, y, dir }) {
    this.tweens.killTweensOf([this.canoe, this.paddle]);
    this.pose = { x, y, dir };
    this.canoe.setPosition(cellX(x), cellY(y)).setAngle((dir - 1) * 90).setAlpha(1).setScale(1);
    this.paddle.setAngle(0);
  }

  /** Canoa e flores de volta ao início. O programa e as marcas ficam. */
  resetCanoe() {
    this.placeCanoe(this.puzzle.start);
    this.flowers.forEach((f) => {
      this.tweens.killTweensOf(f);
      f.setAlpha(1).setScale(1).setY(f.homeY);
    });
  }

  resetToCheckpoint() {
    this.resetCanoe();
  }

  // ---------- blocos ----------

  buildPalette() {
    this.palette.forEach(({ obj, caption }) => {
      obj.destroy();
      caption.destroy();
    });
    this.palette = this.puzzle.cmds.map((cmd, i) => {
      const { icon, color, label } = BLOCKS[cmd];
      const x = 477 + i * 101;
      const obj = button(this, { x, y: 103, w: 76, h: 60, icon, color, name: `river.${cmd}`, onTap: () => this.addBlock(cmd) });
      return { cmd, obj, caption: text(this, x, 152, label, { size: 18 }) };
    });
  }

  buildSlots() {
    this.tiles.forEach((t) => {
      this.tweens.killTweensOf(t);
      t.destroy();
    });
    this.tiles = [];
    for (let i = 0; i < this.puzzle.slots; i++) {
      const { x, y } = slotPos(i);
      const g = this.add.graphics();
      const icon = this.add.image(0, 0, 'icon-jump').setDisplaySize(40, 40);
      const tile = this.add.container(x, y, [g, icon]).setSize(56, 56).setScrollFactor(0).setDepth(DEPTH.HUD + 1);
      tile.g = g;
      tile.icon = icon;
      tile.setInteractive({ useHandCursor: true });
      let downId = null;
      tile.on('pointerdown', (pointer) => { downId = pointer.id; });
      tile.on('pointerout', () => { downId = null; });
      tile.on('pointerup', (pointer) => {
        if (downId !== pointer.id || !tile.enabled) return;
        downId = null;
        this.removeBlock(i);
      });
      this.target(`river.slot${i}`, tile);
      this.tiles.push(tile);
    }
    this.badges.forEach((b) => b.destroy());
    this.badges = [];
  }

  get locked() {
    return this.running || this.finished || this.dialogOpen || this._leaving;
  }

  addBlock(cmd) {
    if (this.locked || !this.puzzle.cmds.includes(cmd)) return;
    if (this.program.length >= this.puzzle.slots) {
      this.say('Não cabe mais nenhum bloco. Toque em um bloco para tirar.');
      return;
    }
    this.program.push(cmd);
    audio.playSfx('place');
    this.edited();
    const tile = this.tiles[this.program.length - 1];
    tile.setScale(0.5);
    this.tweens.add({ targets: tile, scale: 1, duration: dur(180), ease: 'Back.out' });
    if (cmd === 'X3') this.say('3x colocado! Agora escolha o bloco que vai se repetir.');
    else if (this.program.at(-2) === 'X3') this.say(`Pronto! O 3x vai repetir "${BLOCKS[cmd].name}" três vezes.`);
  }

  removeBlock(i) {
    if (this.locked || i >= this.program.length || i < 0) return;
    this.program.splice(i, 1);
    audio.playSfx('rotate');
    this.edited();
  }

  clearProgram() {
    if (this.locked || !this.program.length) return;
    this.program = [];
    audio.playSfx('whoosh');
    this.edited();
  }

  edited() {
    this.outcome = null;
    this.failBlock = null;
    this.hint = null;
    this.say(SENTENCES[this.index]);
    this.refresh();
  }

  /** Redesenha programa, marcas e estado dos botões. */
  refresh() {
    const { slots } = this.puzzle;
    this.programLabel.setText(`Seu programa: ${this.program.length} de ${slots} blocos`);
    this.badges.forEach((b) => b.destroy());
    this.badges = [];
    this.marks.clear();
    this.glow.clear();
    this.tiles.forEach((tile, i) => {
      const cmd = this.program[i];
      const ghost = !cmd && this.hint?.index === i ? this.hint.cmd : null;
      const block = BLOCKS[cmd ?? ghost];
      tile.g.clear();
      if (cmd) {
        tile.g.fillStyle(C.ink, 0.3).fillRoundedRect(-28, -23, 56, 56, 12);
        tile.g.fillStyle(block.color).fillRoundedRect(-28, -28, 56, 56, 12);
        tile.g.fillStyle(C.white, 0.22).fillRoundedRect(-22, -24, 44, 12, 6);
        tile.g.lineStyle(3, C.ink).strokeRoundedRect(-28, -28, 56, 56, 12);
      } else {
        tile.g.fillStyle(ghost ? block.color : C.ink, ghost ? 0.45 : 0.1).fillRoundedRect(-28, -28, 56, 56, 12);
        tile.g.lineStyle(2, C.ink, 0.4).strokeRoundedRect(-28, -28, 56, 56, 12);
      }
      tile.icon.setVisible(!!block);
      if (block) tile.icon.setTexture(block.icon).setDisplaySize(40, 40).setAlpha(ghost ? 0.85 : 1);
      tile.enabled = !!cmd && !this.running;
      // Durante a remada, só o bloco atual (e o 3x dele) fica vivo; o atual cresce.
      const active = i === this.activeBlock;
      const paired = i === this.activeBlock - 1 && cmd === 'X3';
      tile.setScale(active ? 1.12 : 1).setAlpha(this.activeBlock === null || active || paired || !cmd ? 1 : 0.45);
    });
    this.program.forEach((cmd, i) => {
      if (cmd === 'X3') this.drawRepeat(i);
    });
    if (this.failBlock !== null) this.drawFail(this.failBlock);
    if (this.hint && this.program[this.hint.index]) this.ring(this.marks, this.hint.index, C.sea);
    if (this.activeBlock !== null) this.drawActive();
    const idle = !this.running;
    this.palette.forEach(({ obj }) => obj.setEnabled(idle));
    this.clearButton.setEnabled(idle && this.program.length > 0);
    this.hintButton.setEnabled(idle);
    this.runButton.setEnabled(idle && this.program.length > 0);
  }

  ring(g, i, color) {
    const { x } = slotPos(i);
    const { y } = this.tiles[i];
    g.lineStyle(9, C.ink).strokeRoundedRect(x - 32, y - 32, 64, 64, 15);
    g.lineStyle(5, color).strokeRoundedRect(x - 32, y - 32, 64, 64, 15);
  }

  badge(x, y, label, fill = C.gold) {
    const caption = text(this, x, y, label, { size: 18 }).setDepth(DEPTH.HUD + 4);
    const back = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.HUD + 3);
    const w = Math.max(30, caption.width + 6);
    back.fillStyle(fill).fillRoundedRect(x - w / 2, y - 12, w, 24, 10);
    back.lineStyle(2, C.ink).strokeRoundedRect(x - w / 2, y - 12, w, 24, 10);
    this.badges.push(back, caption);
  }

  /** Faixa dourada que une o 3x ao bloco repetido (na quebra de linha, uma em cada lado). */
  drawRepeat(i) {
    const next = i + 1;
    const a = slotPos(i);
    const has = next < this.puzzle.slots;
    const b = has ? slotPos(next) : null;
    const band = (x0, y, x1) => {
      this.marks.fillStyle(C.gold).fillRoundedRect(x0 - 33, y - 33, x1 - x0 + 66, 66, 16);
      this.marks.lineStyle(3, C.ink).strokeRoundedRect(x0 - 33, y - 33, x1 - x0 + 66, 66, 16);
    };
    if (has && a.y === b.y) band(a.x, a.y, b.x);
    else {
      band(a.x, a.y, a.x);
      if (has) {
        band(b.x, b.y, b.x);
        const mid = (a.y + b.y) / 2;
        const path = [a.x, a.y + 33, a.x, mid, b.x, mid, b.x, b.y - 33];
        for (const [width, color] of [[10, C.ink], [5, C.gold]]) {
          this.marks.lineStyle(width, color);
          for (let k = 0; k < path.length - 2; k += 2) this.marks.lineBetween(path[k], path[k + 1], path[k + 2], path[k + 3]);
        }
      }
    }
    const repeated = this.program[next];
    if (repeated && repeated !== 'X3') {
      const running = this.activeBlock === next && this.repeatStep;
      this.badge(b.x + 18, b.y - 28, running ? `${this.repeatStep}/3` : '×3', running ? C.white : C.gold);
    } else if (has && !repeated) this.badge(b.x, b.y, '?', C.paper);
  }

  drawFail(i) {
    const { x, y } = slotPos(i);
    this.ring(this.glow, i, C.bad);
    const cross = this.add.image(x + 24, y - 24, 'icon-cross').setDisplaySize(30, 30).setScrollFactor(0).setDepth(DEPTH.HUD + 4);
    const back = this.add.circle(x + 24, y - 24, 17, C.bad).setStrokeStyle(3, C.ink).setScrollFactor(0).setDepth(DEPTH.HUD + 3);
    this.badges.push(back, cross);
  }

  drawActive() {
    const i = this.activeBlock;
    if (i > 0 && this.program[i - 1] === 'X3') this.ring(this.glow, i - 1, C.sky);
    this.ring(this.glow, i, C.sky);
    const { x, y } = slotPos(i);
    this.glow.fillStyle(C.coral).fillTriangle(x - 12, y + 45, x + 12, y + 45, x, y + 30);
    this.glow.lineStyle(3, C.ink).strokeTriangle(x - 12, y + 45, x + 12, y + 45, x, y + 30);
  }

  // ---------- dica ----------

  showHint() {
    if (this.locked) return;
    this.failBlock = null;
    const { solution, program } = this;
    let index = program.findIndex((cmd, i) => cmd !== solution[i]);
    if (runProgram(this.puzzle, program).outcome === 'solved') {
      this.hint = null;
      this.say('Seu programa está certo. Toque em Remar!');
      this.refresh();
      return;
    }
    if (index < 0) index = program.length;
    const cmd = solution[index] ?? null;
    this.hint = cmd ? { index, cmd } : null;
    const name = cmd ? BLOCKS[cmd].name : '';
    if (!cmd) this.say(`Dica: tire o bloco ${index + 1}. Ele está sobrando.`);
    else if (index < program.length) this.say(`Dica: troque o bloco ${index + 1} por "${name}".`);
    else this.say(`Dica: o próximo bloco é "${name}".`);
    this.hintCount += 1;
    this.refresh();
    const key = this.palette.find((p) => p.cmd === cmd)?.obj;
    if (key) {
      this.tweens.killTweensOf(key);
      key.setScale(1);
      this.tweens.add({ targets: key, scale: 1.2, yoyo: true, repeat: 2, duration: dur(200) });
    }
    if (this.hintCount === 3) this.addError(this.message);
  }

  // ---------- execução ----------

  run() {
    if (this.locked || !this.program.length) return;
    this.resetCanoe();
    this.result = runProgram(this.puzzle, this.program);
    this.running = true;
    this.outcome = null;
    this.failBlock = null;
    this.hint = null;
    this.say('Remando... Acompanhe o bloco marcado!');
    this.refresh();
    this.playStep(0);
  }

  playStep(n) {
    const { steps } = this.result;
    if (n >= steps.length) {
      this.finishRun();
      return;
    }
    const step = steps[n];
    this.highlight(step.block, steps.slice(0, n + 1).filter((s) => s.block === step.block).length);
    const from = this.pose;
    this.pose = step;
    const done = () => {
      this.collect(step);
      this.time.delayedCall(dur(110), () => this.playStep(n + 1));
    };
    if (step.dir !== from.dir) {
      audio.playSfx('rotate');
      this.stroke(1);
      this.tweens.add({
        targets: this.canoe,
        angle: (step.dir - from.dir + 4) % 4 === 1 ? '+=90' : '-=90',
        duration: dur(440),
        ease: 'Sine.inOut',
        onComplete: () => {
          this.canoe.setAngle((step.dir - 1) * 90);
          done();
        }
      });
    } else {
      audio.playSfx('step');
      this.stroke(2);
      this.ripple(this.canoe.x, this.canoe.y);
      this.tweens.add({ targets: this.canoe, x: cellX(step.x), y: cellY(step.y), duration: dur(480), ease: 'Sine.inOut', onComplete: done });
    }
  }

  highlight(block, count) {
    this.activeBlock = block;
    this.repeatStep = block !== null && this.program[block - 1] === 'X3' ? count : null;
    this.refresh();
  }

  stroke(times) {
    this.tweens.killTweensOf(this.paddle);
    this.paddle.setAngle(-45);
    this.tweens.add({ targets: this.paddle, angle: 45, duration: dur(240), repeat: times - 1, ease: 'Sine.inOut' });
  }

  ripple(x, y) {
    const ring = this.add.circle(x, y, 10).setStrokeStyle(3, C.foam, 0.9).setDepth(DEPTH.PROP - 1);
    this.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: dur(600), onComplete: () => ring.destroy() });
  }

  collect({ got }) {
    for (const key of got) {
      const flower = this.flowers.get(key);
      if (flower.alpha < 1 || this.tweens.isTweening(flower)) continue;
      audio.playSfx('collect');
      burst(this, flower.x, flower.y, 'p-star', 10);
      this.tweens.add({ targets: flower, y: flower.y - 22, scale: 1.4, alpha: 0, duration: dur(350) });
    }
  }

  finishRun() {
    const { outcome, failBlock } = this.result;
    if (outcome === 'crash') this.crash(failBlock);
    else if (outcome === 'solved') this.solved();
    else if (outcome === 'invalid') {
      this.stopRun(outcome, failBlock);
      this.say('O bloco 3x precisa de Frente, Esquerda ou Direita logo depois dele.');
    } else {
      const atGoal = this.pose.x === this.goal.x && this.pose.y === this.goal.y;
      this.time.delayedCall(dur(350), () => {
        this.stopRun(outcome, null);
        this.say(atGoal
          ? 'Chegou, mas ficou flor para trás! Pegue as flores antes de chegar.'
          : 'Os blocos acabaram antes de chegar à Iara. Coloque ou troque blocos.');
      });
    }
  }

  /** Volta ao início mantendo o programa. */
  stopRun(outcome, failBlock) {
    this.running = false;
    this.outcome = outcome;
    this.failBlock = failBlock;
    this.activeBlock = null;
    this.repeatStep = null;
    this.resetCanoe();
    this.canoe.setAlpha(0);
    this.tweens.add({ targets: this.canoe, alpha: 1, duration: dur(250) });
    this.refresh();
    if (failBlock !== null) {
      this.tiles[failBlock].x = slotPos(failBlock).x - 5;
      this.tweens.add({ targets: this.tiles[failBlock], x: slotPos(failBlock).x + 5, yoyo: true, repeat: 3, duration: dur(60), onComplete: () => { this.tiles[failBlock].x = slotPos(failBlock).x; } });
    }
  }

  crash(failBlock) {
    const before = this.result.steps.filter((s) => s.block === failBlock).length;
    this.highlight(failBlock, before + 1);
    const [dx, dy] = STEP[this.pose.dir];
    const { x, y } = this.canoe;
    this.stroke(1);
    this.tweens.add({
      targets: this.canoe,
      x: x + dx * 20,
      y: y + dy * 20,
      duration: dur(220),
      ease: 'Quad.in',
      onComplete: () => {
        audio.playSfx('splat');
        burst(this, x + dx * 34, y + dy * 34, 'p-star', 14);
        this.cameras.main.shake(dur(180), 0.004);
        this.say(`Ops, bateu! O bloco ${failBlock + 1} (marcado com X) levou a canoa para a ${this.hitsEdge(dx, dy) ? 'margem' : 'pedra'}.`);
        this.tweens.add({ targets: this.canoe, x, y, duration: dur(220), ease: 'Quad.out' });
        this.tweens.add({
          targets: this.canoe,
          angle: this.canoe.angle + 18,
          yoyo: true,
          repeat: 2,
          duration: dur(130),
          onComplete: () => {
            this.stopRun('crash', failBlock);
            this.addError(this.message);
          }
        });
      }
    });
  }

  hitsEdge(dx, dy) {
    const x = this.pose.x + dx;
    const y = this.pose.y + dy;
    return this.puzzle.map[y]?.[x] === undefined;
  }

  solved() {
    this.outcome = 'solved';
    this.activeBlock = null;
    this.repeatStep = null;
    this.refresh();
    audio.playSfx('correct');
    this.say(this.index < 3 ? 'Muito bem! Você chegou. Vamos para o próximo rio!' : 'Muito bem! Você venceu o Rio da Iara!');
    this.iara.play('iara-wave');
    // A canoa ocupa a casa da Iara: ela sobe e passa para a frente.
    this.iara.setDepth(DEPTH.FX);
    this.tweens.add({ targets: this.iara, y: this.iara.y - 34, scale: 0.75, duration: dur(300), ease: 'Back.out' });
    burst(this, this.iara.x, this.iara.y, 'p-confetti', 30);
    this.jumpBoto();
    this.time.delayedCall(dur(1900), () => {
      if (this.index < RIVERS.length - 1) this.loadPuzzle(this.index + 1);
      else this.complete();
    });
  }

  jumpBoto() {
    const side = this.goal.x > 3 ? -1 : 1;
    const x = cellX(this.goal.x) + side * 30;
    const y = cellY(this.goal.y) + 24;
    const boto = this.keep(this.add.sprite(x, y, 'boto').setFlipX(side < 0), DEPTH.FRONT);
    boto.play('boto-swim');
    boto.setAngle(-35 * side);
    this.ripple(x, y);
    this.tweens.add({ targets: boto, x: x + side * 100, angle: 35 * side, duration: dur(1100) });
    this.tweens.add({ targets: boto, y: y - 70, duration: dur(550), yoyo: true, ease: 'Quad.out', onComplete: () => {
      this.ripple(boto.x, y);
      boto.setVisible(false);
    } });
  }

  // ---------- teclado e teste ----------

  onKey(event) {
    if (this.locked || event === this.uiEvent || event.repeat) return;
    const cmd = KEYS[event.code] ?? (event.key === '3' ? 'X3' : null);
    if (cmd) this.addBlock(cmd);
    else if (event.code === 'Backspace') this.removeBlock(this.program.length - 1);
    else if (event.code === 'Enter' || event.code === 'NumpadEnter') this.run();
  }

  levelState() {
    return {
      puzzle: this.index + 1,
      total: RIVERS.length,
      program: [...this.program],
      slots: this.puzzle.slots,
      solution: [...(this.solution ?? [])],
      running: this.running,
      outcome: this.outcome,
      activeBlock: this.activeBlock,
      repeatStep: this.repeatStep,
      failBlock: this.failBlock,
      hint: this.hint,
      canoe: this.pose ? { x: this.pose.x, y: this.pose.y, dir: this.pose.dir } : null
    };
  }
}
