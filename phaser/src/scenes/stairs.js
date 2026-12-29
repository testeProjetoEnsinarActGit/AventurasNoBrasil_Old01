// Escadaria do Boitatá (design.md §16): montar escadas com blocos e abrir o portão da Cidade do Ouro.
import LevelScene from '../core/level-scene.js';
import { Phaser } from '../phaser.js';
import { C, H, RENDER_SCALE, W } from '../constants.js';
import { bakeSheet } from '../art/bake.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { showDialog } from '../ui/dialog.js';
import { burst, button, panel, text, toast } from '../ui/widgets.js';
import { STAIRS, canPlace, createBoard, isSolved, place, remaining, remove, rotated, solveStairs, targetCells } from '../logic/stairs.js';

const CELL = 40;
const MINI = 20; // célula na bandeja (meia escala)
const ORIGIN_X = 60;
const BASE_Y = 380;
const DRAG_PX = 8;
const FINGER_GAP = 28; // no toque, a peça fica acima do dedo
const SNAP = 0.75; // raio do ímã, em células
const HOME = { x: 30, y: 422 }; // onde Cirilo espera, no piso
const GATE = { x: W / 2, y: 422, s: 1.55 };
const LAYER = { board: 205, preview: 215, piece: 220, held: 260, mark: 265, cirilo: 250, finale: 262, city: 270, gate: 275, over: 290 };

const INTRO = [
  { who: 'boitata', text: 'Olá, viajante! Eu sou o Boitatá, o guardião de luz da Cidade do Ouro.' },
  { who: 'boitata', text: 'O portão se abre para quem sabe construir. Monte três escadas com os blocos!' },
  { who: 'cirilo', text: 'Deixa comigo! É só arrastar as peças até o desenho?' },
  { who: 'boitata', text: 'Isso! Conte os blocos, pois sempre sobra uma peça. Sem pressa.' }
];

/** Ponteiro em coordenadas lógicas de tela (a câmera não rola nesta fase). */
const logical = (pointer) => ({ x: pointer.x / RENDER_SCALE, y: pointer.y / RENDER_SCALE });

export default class Stairs extends LevelScene {
  constructor() {
    super('Stairs', 'stairs');
  }

  init(data) {
    this.initLevel(data);
  }

  create() {
    this.setupCamera();
    this.add.image(0, 0, 'sky-night').setOrigin(0);
    this.temple = this.add.image(0, 0, 'temple').setOrigin(0).setDepth(1);
    this.drawScenery();
    this.createHud();
    this.createPanels();

    this.cirilo = this.add.sprite(HOME.x, HOME.y, 'cirilo', 0).setOrigin(0.5, 1).setDepth(LAYER.cirilo);
    this.play(this.cirilo, 'cirilo-idle');

    this.index = 0;
    this.pieces = [];
    this.drag = null;
    this.held = null; // peça levada pelo teclado
    this.selected = null;
    this.hintShown = null;
    this.keysUsed = false;
    this.preview = null;
    this.phase = 'play';
    this.startPuzzle(0);
    this.bindInput();

    if (!this.skipIntro) showDialog(this, INTRO, () => {});
  }

  get busy() {
    return this.phase !== 'play';
  }

  get def() {
    return STAIRS[this.index];
  }

  play(sprite, key) {
    if (this.anims.exists(key)) sprite.play(key, true);
  }

  // ---------- Montagem da tela ----------

  drawScenery() {
    // Pedestal entre a base da escada (y=380) e o piso do templo (y=420).
    this.pedestal = this.baked('stairs-pedestal', 320, 52, (g) => {
      g.fillStyle(C.ink, 0.35).fillEllipse(160, 44, 300, 16);
      g.fillStyle(0x6c5e9c).fillRect(30, 0, 260, 40);
      g.fillStyle(0xb3a6e0).fillRect(30, 0, 260, 7);
      g.fillStyle(0x4a3f78).fillRect(30, 26, 260, 14);
      g.lineStyle(3, C.ink).strokeRect(30, 0, 260, 40);
      for (let x = 70; x < 290; x += 40) g.lineStyle(2, C.ink, 0.35).lineBetween(x, 8, x, 40);
    }).setPosition(22, BASE_Y).setDepth(2);

    this.guardianGlow = this.add.ellipse(234, 444, 290, 76, 0xffa04a, 0.28).setDepth(3);
    this.guardian = this.add.sprite(234, 428, 'boitata', 0).setDepth(4).setScale(0.92);
    this.play(this.guardian, 'boitata-idle');
    this.tweens.add({ targets: this.guardianGlow, alpha: 0.5, yoyo: true, repeat: -1, duration: dur(1100) });
  }

  createPanels() {
    this.boardGlow = this.add.image(0, 0, 'p-dot').setOrigin(0).setDepth(LAYER.board - 1);
    this.boardArt = this.add.image(0, 0, 'p-dot').setOrigin(0).setDepth(LAYER.board);
    this.hintArt = this.add.graphics().setDepth(LAYER.preview - 1);
    this.previewArt = this.add.graphics().setDepth(LAYER.preview);
    this.previewEdge = this.add.graphics().setDepth(LAYER.mark); // por cima da peça arrastada
    this.previewMarks = [];
    this.tweens.add({ targets: this.boardGlow, alpha: 0.35, yoyo: true, repeat: -1, duration: dur(900) });
    this.tweens.add({ targets: this.hintArt, alpha: 0.35, yoyo: true, repeat: -1, duration: dur(380) });

    const counterBack = panel(this, 62, 66, 236, 48, { radius: 24 });
    this.counter = text(this, 180, 90, '', { size: 28, color: C.berry });
    this.counterParts = [counterBack, this.counter];

    this.tray = panel(this, 358, 64, 480, 326, { fill: 0xfbeccb });
    this.trayTitle = text(this, 598, 83, 'Arraste as peças até a escada', { size: 20 });
    this.trayFoot = text(this, 598, 374, '', { size: 18, color: 0x5c4a7a });

    const y = 438;
    this.rotateButton = button(this, { x: 476, y, w: 112, h: 56, label: 'Girar', icon: 'icon-rotate', size: 22, color: C.sky, name: 'stairs.rotate', onTap: () => this.rotateSelected() });
    this.hintButton = button(this, { x: 614, y, w: 112, h: 56, label: 'Dica', icon: 'icon-hint', size: 22, name: 'stairs.hint', onTap: () => this.hint() });
    this.clearButton = button(this, { x: 752, y, w: 130, h: 56, label: 'Limpar', icon: 'icon-trash', size: 22, color: C.paper, name: 'stairs.clear', onTap: () => this.clearBoard() });
  }

  /**
   * Desenho fixo vira textura: Graphics é refeito a cada quadro e pesa em aparelho fraco.
   * Devolve uma Image com origem (0,0).
   */
  baked(key, w, h, draw) {
    bakeSheet(this, key, w, h, 1, draw);
    return this.add.image(0, 0, key).setOrigin(0);
  }

  startPuzzle(index) {
    this.index = index;
    this.board = createBoard(this.def);
    this.hints = 0;
    this.selected = null;
    this.held = null;
    this.pieces.forEach((p) => this.destroyPiece(p));
    const count = this.def.pieces.length;
    const rows = count > 4 ? [4, count - 4] : count === 4 ? [2, 2] : [count];
    let i = 0;
    this.pieces = [];
    rows.forEach((cols, row) => {
      for (let col = 0; col < cols; col++, i++) {
        const slot = { x: 362 + (472 / cols) * (col + 0.5), y: rows.length === 1 ? 224 : 161 + row * 128, w: Math.min(114, 472 / cols - 8), h: rows.length === 1 ? 160 : 120 };
        this.pieces.push(this.createPiece(i, slot));
      }
    });
    this.hud.setTitle(`Escadaria do Boitatá · ${index + 1} de ${STAIRS.length}`);
    this.trayFoot.setText(this.def.rotate ? 'Toque em uma peça para girar' : 'Uma das peças vai sobrar!');
    this.rotateButton.setEnabled(this.def.rotate);
    this.drawBoard();
    this.refresh();
  }

  createPiece(i, slot) {
    const { t, r } = this.def.pieces[i];
    const inner = this.add.container(0, 0);
    const box = this.add.container(0, 0, [inner]).setDepth(LAYER.piece);
    const zone = this.add.zone(0, 0, MINI, MINI).setScrollFactor(0);
    this.target(`stairs.piece${i}`, zone);
    const count = rotated(t, r).length;
    const back = this.add.image(slot.x, slot.y, 'p-dot').setDepth(LAYER.piece - 2);
    const label = text(this, slot.x, slot.y + slot.h / 2 - 13, `${count} blocos`, { size: 18 }).setDepth(LAYER.piece);
    const key = text(this, slot.x - slot.w / 2 + 14, slot.y - slot.h / 2 + 15, `${i + 1}`, { size: 18, color: C.violet }).setDepth(LAYER.piece + 1).setVisible(false);
    const piece = { i, t, r, slot, box, inner, zone, label, key, back };
    this.buildPiece(piece);
    this.toTray(piece, false);
    return piece;
  }

  destroyPiece(p) {
    this.tweens.killTweensOf([p.box, p.inner]);
    [p.box, p.zone, p.label, p.key, p.back].forEach((o) => o.destroy());
  }

  /** Blocos com moldura clara: o contorno escuro sozinho some no fundo noturno. */
  buildPiece(p) {
    const cells = rotated(p.t, p.r);
    p.w = Math.max(...cells.map((c) => c[0])) + 1;
    p.h = Math.max(...cells.map((c) => c[1])) + 1;
    const cx = (p.w * CELL) / 2;
    const cy = (p.h * CELL) / 2;
    const key = `stairs-rim-${p.t}-${((p.r % 4) + 4) % 4}`;
    bakeSheet(this, key, p.w * CELL + 16, p.h * CELL + 16, 1, (g) => {
      g.fillStyle(C.ink);
      for (const [x, y] of cells) g.fillRoundedRect(x * CELL + 2, y * CELL + 2, CELL + 12, CELL + 12, 11);
      g.fillStyle(0xfff4d6);
      for (const [x, y] of cells) g.fillRoundedRect(x * CELL + 4.5, y * CELL + 4.5, CELL + 7, CELL + 7, 9);
    });
    const rim = this.add.image(0, 0, key);
    const blocks = cells.map(([x, y]) => this.add.image((x + 0.5) * CELL - cx, (y + 0.5) * CELL - cy, 'block', p.i));
    p.inner.removeAll(true);
    p.inner.add([rim, ...blocks]).setPosition(cx, cy);
  }

  placedAt(p) {
    return this.board.placed.find((m) => m.piece === p.i);
  }

  cellPoint(x, y) {
    return { x: ORIGIN_X + x * CELL, y: BASE_Y - this.def.n * CELL + y * CELL };
  }

  trayPoint(p) {
    return { x: p.slot.x - (p.w * MINI) / 2, y: p.slot.y - 10 - (p.h * MINI) / 2 };
  }

  moveBox(p, x, y, scale, animate = true, ease = 'Back.out') {
    this.tweens.killTweensOf(p.box);
    if (animate) this.tweens.add({ targets: p.box, x, y, scale, duration: dur(220), ease });
    else p.box.setPosition(x, y).setScale(scale);
  }

  /** A área de toque acompanha a primeira célula da peça, já na posição final. */
  placeZone(p, origin, size) {
    const [c] = rotated(p.t, p.r);
    p.zone.setSize(size, size).setPosition(origin.x + (c[0] + 0.5) * size, origin.y + (c[1] + 0.5) * size);
  }

  toTray(p, animate = true) {
    const at = this.trayPoint(p);
    p.box.setDepth(LAYER.piece);
    this.moveBox(p, at.x, at.y, MINI / CELL, animate);
    this.placeZone(p, at, MINI);
  }

  toBoard(p, x, y, animate = true) {
    const at = this.cellPoint(x, y);
    p.box.setDepth(LAYER.piece);
    this.moveBox(p, at.x, at.y, 1, animate);
    this.placeZone(p, at, CELL);
  }

  drawBoard() {
    const { n } = this.def;
    const cells = targetCells(n); // em coordenadas de célula; a textura tem 8 px de margem
    const has = new Set(cells.map(String));
    const at = (x, y) => ({ x: 8 + x * CELL, y: 8 + y * CELL });
    // Borda dourada só no contorno da silhueta.
    const edges = [];
    for (const [x, y] of cells) {
      const { x: px, y: py } = at(x, y);
      if (!has.has(String([x - 1, y]))) edges.push([px, py, px, py + CELL]);
      if (!has.has(String([x + 1, y]))) edges.push([px + CELL, py, px + CELL, py + CELL]);
      if (!has.has(String([x, y - 1]))) edges.push([px, py, px + CELL, py]);
      if (!has.has(String([x, y + 1]))) edges.push([px, py + CELL, px + CELL, py + CELL]);
    }
    const size = n * CELL + 16;
    bakeSheet(this, `stairs-glow-${n}`, size, size, 1, (g) => {
      for (const e of edges) g.lineStyle(14, C.gold, 0.45).lineBetween(...e);
    });
    bakeSheet(this, `stairs-board-${n}`, size, size, 1, (g) => {
      for (const [x, y] of cells) {
        const o = at(x, y);
        g.fillStyle(0x171230, 0.85).fillRect(o.x, o.y, CELL, CELL);
        g.fillStyle(0xfff4d6, 0.16).fillRoundedRect(o.x + 3, o.y + 3, CELL - 6, CELL - 6, 6);
        g.lineStyle(2, 0xffe9a0, 0.7).strokeRoundedRect(o.x + 3, o.y + 3, CELL - 6, CELL - 6, 6);
      }
      for (const e of edges) g.lineStyle(5, C.gold).lineBetween(...e);
    });
    const origin = this.cellPoint(0, 0);
    this.boardGlow.setTexture(`stairs-glow-${n}`).setPosition(origin.x - 8, origin.y - 8);
    this.boardArt.setTexture(`stairs-board-${n}`).setPosition(origin.x - 8, origin.y - 8).setAlpha(1);
  }

  /** Atualiza contador, vagas da bandeja e a solução em cache. */
  refresh() {
    this.solution = solveStairs(this.board);
    const left = remaining(this.board);
    this.counter.setText(left === 0 ? 'Escada completa!' : left === 1 ? 'Falta 1 bloco' : `Faltam ${left} blocos`);
    for (const p of this.pieces) {
      const { w, h } = p.slot;
      const away = !!this.placedAt(p) || this.held === p || this.drag?.piece === p;
      const chosen = this.selected === p;
      const key = `stairs-slot-${Math.round(w)}x${h}-${away ? 1 : 0}${chosen ? 1 : 0}`;
      bakeSheet(this, key, Math.round(w) + 6, h + 6, 1, (g) => {
        g.fillStyle(away ? 0xe6d3a8 : C.white, away ? 0.7 : 0.95).fillRoundedRect(3, 3, w, h, 14);
        g.lineStyle(chosen ? 5 : 2, chosen ? C.violet : C.goldDark, 1).strokeRoundedRect(3, 3, w, h, 14);
      });
      p.back.setTexture(key);
      p.label.setAlpha(away ? 0.45 : 1);
      p.key.setVisible(this.keysUsed);
    }
  }

  // ---------- Encaixe ----------

  /** Encaixe válido mais próximo do canto (fx, fy) da peça; inválido quando está sobre a escada; null longe dela. */
  snap(p, fx, fy) {
    const top = this.cellPoint(0, 0);
    const cx = (fx - top.x) / CELL;
    const cy = (fy - top.y) / CELL;
    let best = null;
    for (let x = Math.round(cx) - 1; x <= Math.round(cx) + 1; x++) {
      for (let y = Math.round(cy) - 1; y <= Math.round(cy) + 1; y++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= SNAP && (!best || d < best.d) && canPlace(this.board, p.i, p.r, x, y)) best = { x, y, d, ok: true };
      }
    }
    if (best) return best;
    const x = Math.round(cx);
    const y = Math.round(cy);
    const { n } = this.def;
    const over = rotated(p.t, p.r).some(([a, b]) => x + a >= 0 && x + a < n && y + b >= 0 && y + b < n);
    return over ? { x, y, ok: false } : null;
  }

  /** Prévia: sombra da peça com ✓ quando cabe e ✗ quando não cabe (forma e ícone, não só cor). */
  drawPreview(p, at) {
    this.previewArt.clear();
    this.previewEdge.clear();
    this.previewMarks.forEach((m) => m.destroy());
    this.previewMarks = [];
    this.preview = at ? { x: at.x, y: at.y, ok: at.ok } : null;
    if (!at) return;
    const color = at.ok ? C.ok : C.bad;
    for (const [a, b] of rotated(p.t, p.r)) {
      const o = this.cellPoint(at.x + a, at.y + b);
      this.previewArt.fillStyle(color, 0.55).fillRect(o.x, o.y, CELL, CELL);
      this.previewEdge.lineStyle(4, at.ok ? C.white : C.bad).strokeRect(o.x + 2, o.y + 2, CELL - 4, CELL - 4);
    }
    // Um selo só, no canto de cima, para não cobrir as marcas dos blocos.
    const cells = rotated(p.t, p.r);
    const [a, b] = cells.reduce((best, c) => (c[1] < best[1] || (c[1] === best[1] && c[0] > best[0]) ? c : best));
    const badge = this.cellPoint(at.x + a + 1, at.y + b);
    this.previewEdge.fillStyle(color).fillCircle(badge.x, badge.y, 17);
    this.previewEdge.lineStyle(3, C.white).strokeCircle(badge.x, badge.y, 17);
    this.previewMarks.push(this.add.image(badge.x, badge.y, at.ok ? 'icon-check' : 'icon-cross').setDisplaySize(26, 26).setDepth(LAYER.mark + 1));
  }

  settle(p, at) {
    this.board = place(this.board, p.i, p.r, at.x, at.y);
    this.toBoard(p, at.x, at.y);
    this.clearHint();
    audio.playSfx('place');
    const o = this.cellPoint(at.x, at.y);
    burst(this, o.x + (p.w * CELL) / 2, o.y + (p.h * CELL) / 2, 'p-star', 10).setDepth(LAYER.over);
    this.refresh();
    if (isSolved(this.board)) this.solved();
  }

  giveBack(p, sound = 'whoosh') {
    this.board = remove(this.board, p.i);
    this.toTray(p);
    if (sound) audio.playSfx(sound);
    this.refresh();
  }

  // ---------- Ponteiro ----------

  bindInput() {
    const down = (pointer, over) => this.onDown(pointer, over);
    const move = (pointer) => this.onMove(pointer);
    const up = (pointer) => this.onUp(pointer);
    const cancel = () => this.cancelDrag();
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);
    this.input.keyboard.on('keydown', (event) => this.onKey(event));
    this.input.keyboard.addCapture('UP,DOWN,LEFT,RIGHT,SPACE,BACKSPACE');
    this.events.on(Phaser.Scenes.Events.PAUSE, cancel);
    this.onShutdown(() => this.events.off(Phaser.Scenes.Events.PAUSE, cancel));
  }

  /** Peça sob o ponto: primeiro as encaixadas (célula a célula), depois as vagas da bandeja. */
  pieceAt(px, py) {
    const top = this.cellPoint(0, 0);
    const bx = Math.floor((px - top.x) / CELL);
    const by = Math.floor((py - top.y) / CELL);
    const hit = this.board.placed.find((m) => rotated(this.pieces[m.piece].t, m.r).some(([a, b]) => m.x + a === bx && m.y + b === by));
    if (hit) return this.pieces[hit.piece];
    return this.pieces.find((p) => !this.placedAt(p) && Math.abs(px - p.slot.x) <= p.slot.w / 2 && Math.abs(py - p.slot.y) <= p.slot.h / 2) ?? null;
  }

  onDown(pointer, over) {
    if (this.busy || this.dialogOpen || this.drag || over.length) return;
    const { x: px, y: py } = logical(pointer);
    if (this.held && this.held !== this.pieceAt(px, py)) this.dropHeld();
    const p = this.pieceAt(px, py);
    if (!p) return;
    if (this.held) this.drawPreview(null, null); // peça do teclado agora vai para o ponteiro
    this.held = null;
    // Ponto agarrado em células, para continuar sob o ponteiro quando a peça dobra de tamanho.
    const size = this.placedAt(p) ? CELL : MINI;
    const at = this.placedAt(p) ? this.cellPoint(this.placedAt(p).x, this.placedAt(p).y) : this.trayPoint(p);
    let gx = (px - at.x) / size;
    let gy = (py - at.y) / size;
    const cells = rotated(p.t, p.r);
    if (!cells.some(([a, b]) => a === Math.floor(gx) && b === Math.floor(gy))) {
      const near = cells.reduce((best, c) => (Math.hypot(c[0] + 0.5 - gx, c[1] + 0.5 - gy) < Math.hypot(best[0] + 0.5 - gx, best[1] + 0.5 - gy) ? c : best));
      gx = near[0] + 0.5;
      gy = near[1] + 0.5;
    }
    this.drag = { piece: p, pointer, id: pointer.id, startX: px, startY: py, gx, gy, moved: false, touch: pointer.wasTouch, snap: null };
    this.selected = p;
    this.refresh();
  }

  /** Canto da peça arrastada. No toque, a peça inteira fica acima do dedo. */
  dragCorner(pointer) {
    const { piece, gx, gy, touch } = this.drag;
    const at = logical(pointer);
    return { x: at.x - gx * CELL, y: touch ? at.y - piece.h * CELL - FINGER_GAP : at.y - gy * CELL };
  }

  onMove(pointer) {
    const d = this.drag;
    if (!d || pointer.id !== d.id) return;
    const p = d.piece;
    if (!d.moved) {
      const now = logical(pointer);
      if (Math.hypot(now.x - d.startX, now.y - d.startY) < DRAG_PX) return;
      d.moved = true;
      this.board = remove(this.board, p.i);
      this.tweens.killTweensOf([p.box, p.inner]);
      p.inner.setAngle(0);
      p.box.setDepth(LAYER.held);
      this.tweens.add({ targets: p.box, scale: 1, duration: dur(120), ease: 'Back.out' });
      audio.playSfx('click');
      this.refresh();
    }
    const corner = this.dragCorner(pointer);
    d.snap = this.snap(p, corner.x, corner.y);
    this.drawPreview(p, d.snap);
    this.followPointer();
  }

  /** Posição visual: segue o ponteiro e é puxada pelo ímã quando há encaixe. */
  followPointer() {
    const d = this.drag;
    const { box } = d.piece;
    const { gx, gy, pointer } = d;
    const corner = this.dragCorner(pointer);
    // Enquanto cresce, o ponto agarrado continua sob o ponteiro.
    let x = corner.x + gx * CELL * (1 - box.scale);
    let y = d.touch ? corner.y : corner.y + gy * CELL * (1 - box.scale);
    if (d.snap?.ok) {
      const to = this.cellPoint(d.snap.x, d.snap.y);
      x += (to.x - x) * 0.6;
      y += (to.y - y) * 0.6;
    }
    box.setPosition(x, y);
  }

  onUp(pointer) {
    const d = this.drag;
    if (!d || pointer.id !== d.id) return;
    this.onMove(pointer);
    this.drag = null;
    this.drawPreview(null, null);
    const p = d.piece;
    if (!d.moved) this.tapPiece(p);
    else if (d.snap?.ok) this.settle(p, d.snap);
    else this.giveBack(p);
  }

  cancelDrag() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.drawPreview(null, null);
    if (d.moved) this.giveBack(d.piece, null);
    else {
      if (!this.placedAt(d.piece)) this.toTray(d.piece);
      this.refresh();
    }
  }

  update() {
    if (!this.drag) return;
    if (this.dialogOpen || !this.drag.pointer.isDown) this.cancelDrag();
    else if (this.drag.moved) this.followPointer();
  }

  // ---------- Girar, limpar e dica ----------

  tapPiece(p) {
    if (this.placedAt(p)) this.giveBack(p);
    else if (this.def.rotate) this.turn(p, (p.r + 1) % 4);
    else {
      this.toTray(p); // pode estar no tabuleiro, levada pelo teclado
      toast(this, 'Nesta escada as peças não giram. Arraste!', { y: 140 });
      this.refresh();
    }
  }

  turn(p, r) {
    this.tweens.killTweensOf(p.inner);
    p.r = r;
    this.buildPiece(p);
    p.inner.setAngle(-90);
    this.tweens.add({ targets: p.inner, angle: 0, duration: dur(180), ease: 'Back.out' });
    if (this.held === p) this.moveHeld(0, 0);
    else this.toTray(p, false);
    audio.playSfx('rotate');
    this.refresh();
  }

  rotateSelected() {
    if (this.busy || this.drag || !this.def.rotate) return;
    const p = this.selected;
    if (!p) {
      toast(this, 'Primeiro escolha uma peça.', { y: 140 });
      return;
    }
    if (this.placedAt(p)) this.giveBack(p, null);
    this.turn(p, (p.r + 1) % 4);
  }

  clearBoard() {
    if (this.busy) return;
    this.cancelDrag();
    this.held = null;
    this.drawPreview(null, null);
    this.board = createBoard(this.def);
    this.pieces.forEach((p) => this.toTray(p));
    this.clearHint();
    audio.playSfx('whoosh');
    this.refresh();
  }

  clearHint() {
    this.hintArt.clear();
    this.hintShown = null;
  }

  hint() {
    if (this.busy || this.drag) return;
    this.dropHeld();
    if (!this.solution) {
      toast(this, 'Assim a escada não fecha. Toque em Limpar!', { y: 140 });
      this.tweens.killTweensOf(this.clearButton);
      this.clearButton.setScale(1);
      this.tweens.add({ targets: this.clearButton, scale: 1.14, yoyo: true, repeat: 3, duration: dur(200) });
      return;
    }
    const move = this.solution[0];
    const p = this.pieces[move.piece];
    if (p.r !== move.r) this.turn(p, move.r);
    this.clearHint();
    this.hintShown = move;
    for (const [a, b] of rotated(p.t, move.r)) {
      const o = this.cellPoint(move.x + a, move.y + b);
      this.hintArt.fillStyle(C.gold, 0.6).fillRect(o.x, o.y, CELL, CELL);
      this.hintArt.lineStyle(5, C.white).strokeRect(o.x + 2, o.y + 2, CELL - 4, CELL - 4);
    }
    this.selected = p;
    this.tweens.killTweensOf(p.inner);
    p.inner.setAngle(0).setScale(1);
    this.tweens.add({ targets: p.inner, scale: 1.25, yoyo: true, repeat: 3, duration: dur(220) });
    this.refresh();
    this.hints += 1;
    // A terceira dica do puzzle custa uma lâmpada.
    if (this.hints === 3) this.addError('Encaixe a peça que pula na bandeja sobre o brilho da escada.');
    else toast(this, 'Coloque a peça que pulou onde a escada brilha.', { y: 140 });
  }

  // ---------- Teclado ----------

  onKey(event) {
    if (this.busy || this.dialogOpen || this.drag || event === this.uiEvent) return;
    const digit = /^(?:Digit|Numpad)([1-7])$/.exec(event.code);
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (digit) this.pickByKey(Number(digit[1]) - 1);
    else if (arrows[event.code] && this.held) this.moveHeld(...arrows[event.code]);
    else if (event.code === 'KeyR') this.rotateSelected();
    else if (event.code === 'Enter' && this.held && !event.repeat) this.dropHeld(true);
    else if (event.code === 'Backspace') this.undo();
    else if (event.code === 'KeyH') this.hint();
    else if (event.code === 'Delete') this.clearBoard();
  }

  pickByKey(i) {
    const p = this.pieces[i];
    if (!p) return;
    this.keysUsed = true;
    if (this.held !== p) {
      this.dropHeld();
      const from = this.placedAt(p);
      this.board = remove(this.board, p.i);
      this.held = p;
      this.cursor = from ? { x: from.x, y: from.y } : { x: 0, y: 0 };
      p.box.setDepth(LAYER.held);
      audio.playSfx('click');
    }
    this.selected = p;
    this.moveHeld(0, 0);
    this.refresh();
  }

  moveHeld(dx, dy) {
    const p = this.held;
    const { n } = this.def;
    this.cursor = { x: Phaser.Math.Clamp(this.cursor.x + dx, 0, n - p.w), y: Phaser.Math.Clamp(this.cursor.y + dy, 0, n - p.h) };
    const at = this.cellPoint(this.cursor.x, this.cursor.y);
    this.moveBox(p, at.x, at.y, 1, true, 'Sine.out');
    this.placeZone(p, at, CELL);
    this.drawPreview(p, { ...this.cursor, ok: canPlace(this.board, p.i, p.r, this.cursor.x, this.cursor.y) });
  }

  /** Solta a peça do teclado: encaixa (Enter) ou devolve à bandeja. */
  dropHeld(fit = false) {
    const p = this.held;
    if (!p) return;
    this.held = null;
    this.drawPreview(null, null);
    if (fit && canPlace(this.board, p.i, p.r, this.cursor.x, this.cursor.y)) this.settle(p, this.cursor);
    else {
      if (fit) toast(this, 'Aí não cabe. Tente outro lugar!', { y: 140 });
      this.giveBack(p);
    }
  }

  undo() {
    if (this.held) {
      this.dropHeld();
      return;
    }
    const last = this.board.placed.at(-1);
    if (last) this.giveBack(this.pieces[last.piece]);
  }

  // ---------- Escada pronta ----------

  wait(ms) {
    return new Promise((done) => this.time.delayedCall(dur(ms), done));
  }

  tween(config) {
    return new Promise((done) => this.tweens.add({ ...config, duration: dur(config.duration), onComplete: done }));
  }

  /** Cirilo salta em arco até (x, y). */
  hop(x, y, ms = 260, lift = 26) {
    const from = { x: this.cirilo.x, y: this.cirilo.y };
    this.cirilo.setFlipX(x < from.x);
    this.play(this.cirilo, 'cirilo-jump');
    const state = { t: 0 };
    return this.tween({
      targets: state, t: 1, duration: ms,
      onUpdate: () => this.cirilo.setPosition(Phaser.Math.Linear(from.x, x, state.t), Phaser.Math.Linear(from.y, y, state.t) - Math.sin(Math.PI * state.t) * lift)
    });
  }

  async solved() {
    this.phase = 'climb';
    this.clearHint();
    this.selected = null;
    this.pieces.forEach((p) => { p.zone.enabled = false; });
    [this.rotateButton, this.hintButton, this.clearButton].forEach((b) => b.setEnabled(false));
    this.refresh();
    audio.playSfx('correct');
    const { n } = this.def;
    // Na escada grande, Cirilo passa por onde fica o contador.
    if (this.index === STAIRS.length - 1) this.tweens.add({ targets: this.counterParts, alpha: 0, duration: dur(250) });
    await this.shine(0, n);
    for (let col = 0; col < n; col++) {
      const top = this.cellPoint(col, n - 1 - col);
      await this.hop(top.x + CELL / 2, top.y + 2);
      audio.playSfx('step');
      burst(this, this.cirilo.x, this.cirilo.y - 4, 'p-star', 6).setDepth(LAYER.over);
      this.shine(col, col + 1);
    }
    this.phase = 'top';
    this.play(this.cirilo, 'cirilo-cheer');
    burst(this, this.cirilo.x, this.cirilo.y - 70, 'p-confetti', 26).setDepth(LAYER.over);
    await this.wait(900);
    if (this.index === STAIRS.length - 1) await this.finale();
    else await this.nextPuzzle();
  }

  /** Clarão nas colunas [from, to) da escada. */
  shine(from, to) {
    const g = this.add.graphics().setDepth(LAYER.piece + 2).fillStyle(0xfff6c0, 0.85);
    for (const [x, y] of targetCells(this.def.n)) {
      if (x < from || x >= to) continue;
      const o = this.cellPoint(x, y);
      g.fillRect(o.x, o.y, CELL, CELL);
    }
    return this.tween({ targets: g, alpha: 0, duration: 420 }).then(() => g.destroy());
  }

  async nextPuzzle() {
    toast(this, this.index === 0 ? 'Que escada firme! Agora toque nas peças para girar.' : 'Muito bem! Falta só a escada maior.', { y: 140, ms: 2200 });
    await this.hop(HOME.x, HOME.y, 500, 70);
    this.cirilo.setFlipX(false);
    this.play(this.cirilo, 'cirilo-idle');
    this.startPuzzle(this.index + 1);
    this.boardArt.setAlpha(0);
    await this.tween({ targets: this.boardArt, alpha: 1, duration: 300 });
    this.phase = 'play';
    [this.hintButton, this.clearButton].forEach((b) => b.setEnabled(true));
  }

  // ---------- Clímax: o portão da Cidade do Ouro ----------

  banner(message, y = 92, size = 30) {
    this.bannerBox?.destroy();
    const label = text(this, 0, 0, message, { size, color: C.gold, stroke: C.ink, strokeW: 8, wrap: 700 });
    this.bannerBox = this.add.container(W / 2, y, [label]).setDepth(LAYER.over + 5).setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: this.bannerBox, scale: 1, alpha: 1, duration: dur(300), ease: 'Back.out' });
  }

  async finale() {
    this.phase = 'finale';
    this.activeToast?.destroy();
    // Recolhe o quebra-cabeça.
    const puzzle = [
      this.tray, this.trayTitle, this.trayFoot, this.boardArt, this.boardGlow, this.pedestal, ...this.counterParts,
      this.rotateButton, this.hintButton, this.clearButton, ...this.pieces.flatMap((p) => [p.box, p.label, p.key, p.back])
    ];
    this.tweens.killTweensOf(this.boardGlow);
    await this.hop(150, GATE.y, 500, 60);
    this.play(this.cirilo, 'cirilo-idle');
    this.cirilo.setFlipX(false);
    await this.tween({ targets: puzzle, alpha: 0, duration: 450 });
    [this.rotateButton, this.hintButton, this.clearButton].forEach((b) => b.setVisible(false));

    // Penumbra, portão fechado e, atrás do vão, o ouro que espera.
    const shade = this.add.rectangle(0, 0, W, H, C.night, 0).setOrigin(0).setDepth(2);
    this.tween({ targets: shade, fillAlpha: 0.45, duration: 500 });
    const s = GATE.s;
    const door = this.add.graphics({ x: GATE.x, y: GATE.y }).setDepth(LAYER.gate - 2);
    door.fillStyle(0xffc933).fillRect(-45 * s, -98 * s, 90 * s, 98 * s).fillCircle(0, -98 * s, 45 * s);
    door.fillStyle(0xffe9a0).fillCircle(0, -52 * s, 36 * s);
    door.fillStyle(C.white, 0.8).fillCircle(0, -52 * s, 18 * s);
    const town = this.add.image(GATE.x, GATE.y, 'city').setOrigin(0.5, 1).setScale(0.16 * s).setDepth(LAYER.gate - 1);
    const gate = this.add.image(GATE.x, GATE.y, 'gate', 0).setOrigin(0.5, 1).setScale(s).setDepth(LAYER.gate);
    const rim = this.baked('stairs-halo', 320, 360, (g) => {
      for (let i = 0; i < 16; i++) g.fillStyle(C.gold, 0.035).fillEllipse(160, 180, 316 - i * 12, 356 - i * 14);
    }).setOrigin(0.5).setPosition(GATE.x, GATE.y - 95 * s).setDepth(LAYER.finale);
    const floor = this.add.ellipse(GATE.x, GATE.y, 250 * s, 34, 0xffe9a0, 0.35).setDepth(LAYER.finale);
    for (const o of [door, town, gate]) o.setAlpha(0);
    await this.tween({ targets: [door, town, gate], alpha: 1, duration: 500 });
    this.tweens.add({ targets: rim, alpha: 0.65, scale: 1.08, yoyo: true, repeat: -1, duration: dur(600) });

    // O Boitatá voa até o portão e o ilumina.
    this.banner('O Boitatá ilumina o portão...');
    this.tweens.killTweensOf(this.guardianGlow);
    this.guardianGlow.setVisible(false);
    this.guardian.setDepth(LAYER.over);
    audio.playSfx('whoosh');
    await this.tween({ targets: this.guardian, x: 158, y: 214, scale: 1.15, duration: 900, ease: 'Sine.inOut' });
    const emblem = { x: GATE.x, y: GATE.y - 159 * s };
    const eye = { x: this.guardian.x + 96, y: this.guardian.y - 22 };
    const beam = this.add.graphics().setDepth(LAYER.gate + 1).setAlpha(0);
    beam.fillStyle(0xfff1a0, 0.35).fillTriangle(eye.x, eye.y, emblem.x, emblem.y - 34, emblem.x, emblem.y + 46);
    beam.fillStyle(C.white, 0.55).fillTriangle(eye.x, eye.y, emblem.x, emblem.y - 8, emblem.x, emblem.y + 14);
    beam.fillStyle(C.white, 0.6).fillCircle(emblem.x, emblem.y, 16);
    beam.fillStyle(0xfff1a0, 0.35).fillCircle(emblem.x, emblem.y, 34);
    await this.tween({ targets: beam, alpha: 1, duration: 450 });
    audio.playSfx('unlock');
    this.phase = 'light';
    await this.tween({ targets: [gate, door, town], x: GATE.x + 4, duration: 70, yoyo: true, repeat: 9 });
    await this.wait(500);

    // O portão abre.
    this.phase = 'open';
    gate.setFrame(1);
    audio.playSfx('correct');
    this.cameras.main.flash(dur(450), 255, 240, 190);
    this.banner('O portão se abriu!', 92, 38);
    const rays = this.add.graphics({ x: GATE.x, y: GATE.y - 75 * s }).setDepth(7).fillStyle(0xfff1a0, 0.3); // atrás do portão e do HUD
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      rays.fillTriangle(0, 0, Math.cos(a - 0.09) * 520, Math.sin(a - 0.09) * 520, Math.cos(a + 0.09) * 520, Math.sin(a + 0.09) * 520);
    }
    this.tweens.add({ targets: rays, rotation: Math.PI, duration: dur(14000), repeat: -1 });
    this.tweens.add({ targets: beam, alpha: 0, duration: dur(500) });
    burst(this, GATE.x, GATE.y - 90 * s, 'p-star', 36).setDepth(LAYER.over);
    this.play(this.cirilo, 'cirilo-cheer');
    await this.wait(1600);

    // Atravessa o portão: o vão cresce e revela a Cidade do Ouro.
    this.phase = 'city';
    this.cirilo.setDepth(LAYER.over); // entra na cidade, à frente dela
    this.bannerBox.destroy();
    const sky = this.add.image(0, 0, 'sky-dusk').setOrigin(0);
    const gold = this.add.rectangle(0, 0, W, H, C.gold, 0.28).setOrigin(0);
    const big = this.add.image(0, 180, 'city').setOrigin(0);
    const ground = this.add.rectangle(0, 468, W, H - 468, 0x1d4f48).setOrigin(0);
    const view = this.add.container(0, 0, [sky, gold, big, ground]).setDepth(LAYER.city).setAlpha(0);
    audio.playSfx('whoosh');
    const zoom = 9;
    const center = GATE.y - 75 * s; // meio do vão
    this.tweens.add({ targets: [rim, floor, rays, door, town], alpha: 0, duration: dur(400) });
    this.tweens.add({ targets: gate, scale: s * zoom, x: GATE.x, y: center + 75 * s * zoom, duration: dur(1300), ease: 'Cubic.in' });
    this.tweens.add({ targets: this.cirilo, x: W / 2, y: 472, scale: 1.5, duration: dur(1300), ease: 'Sine.inOut' });
    await this.tween({ targets: view, alpha: 1, duration: 900 });
    await this.wait(500);
    gate.setVisible(false);
    this.banner('Cidade do Ouro!', 92, 52);
    this.tweens.add({ targets: this.guardian, x: 660, y: 176, duration: dur(1100), ease: 'Sine.inOut' });
    for (const [x, y] of [[160, 130], [427, 180], [700, 120]]) burst(this, x, y, 'p-confetti', 30).setDepth(LAYER.over);
    await this.wait(1900);
    this.complete();
  }

  levelState() {
    return {
      puzzle: this.index + 1,
      total: STAIRS.length,
      remaining: this.board ? remaining(this.board) : 0,
      cell: CELL,
      origin: this.board ? this.cellPoint(0, 0) : null,
      pieces: (this.pieces ?? []).map((p) => ({ t: p.t, r: p.r, placed: !!this.placedAt(p) })),
      solution: this.solution ?? null,
      busy: this.busy,
      phase: this.phase,
      preview: this.preview ?? null,
      cursor: this.held ? { piece: this.held.i, ...this.cursor } : null
    };
  }
}
