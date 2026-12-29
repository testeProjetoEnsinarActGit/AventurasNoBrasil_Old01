// Desafio dos lenhadores (overlay da praia): nível 1 acha as contas; nível 2 zera o contador (design.md §13).
import BaseScene from '../core/base-scene.js';
import { C, DEPTH, H, W } from '../constants.js';
import { dur, nextSeed } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { createRng } from '../logic/rng.js';
import { checkLevel2, createLevel1, createLevel2, pickLevel1, solveLevel2 } from '../logic/woodcutters.js';
import { showDialog } from '../ui/dialog.js';
import { createFocus } from '../ui/focus.js';
import { burst, button, panel, text } from '../ui/widgets.js';

const MINUS = '\u2212';
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `${MINUS}${-n}` : '0');

export default class Woodcutters extends BaseScene {
  constructor() {
    super('Woodcutters');
  }

  init(data) {
    this.rng = createRng(data.seed ?? nextSeed());
    this.level = 1;
    this.hits = 0;
    this.errors = 0;
    this.busy = true;
    this.cards = [];
    this.st = null;
  }

  create() {
    this.setupCamera();
    this.add.rectangle(0, 0, W, H, C.ink, 0.55).setOrigin(0).setInteractive();
    panel(this, 10, 8, W - 20, H - 18, { fill: 0xd9f0c4, radius: 26 });
    panel(this, 190, 16, W - 380, 48, { fill: C.gold, radius: 24 });
    this.titleText = text(this, W / 2, 40, '', { size: 28 });
    this.statsText = text(this, W / 2, 86, '', { size: 20 });

    this.curupira = this.add.sprite(108, 364, 'curupira', 0).setOrigin(0.5, 1).setDepth(DEPTH.HUD).setScale(1.35);
    this.curupira.play('curupira-idle');
    panel(this, 22, 112, 174, 132, { radius: 18 });
    this.ruleText = text(this, 109, 178, '', { size: 18, wrap: 156 });

    this.boardLayer = [];
    this.focus = createFocus(this, []);
    this.startLevel1();
  }

  // ---------- Montagem ----------
  clearBoard() {
    this.focus.setItems([]);
    this.cards.forEach((card) => card.box.destroy());
    this.boardLayer.forEach((o) => o.destroy());
    this.cards = [];
    this.boardLayer = [];
    this.checkButton = null;
  }

  keep(...objects) {
    this.boardLayer.push(...objects);
    return objects[0];
  }

  makeCard(i, data, x, y, w, h) {
    const back = this.add.graphics();
    const two = this.level === 2;
    const man = this.add.sprite(two ? -30 : 0, two ? 14 : 18, 'woodcutter', 0).setOrigin(0.5, 1).setScale(two ? 0.8 : 0.95);
    const equation = text(this, 0, h / 2 - 23, data.text, { size: 28 }).setScrollFactor(1);
    const parts = [back, man, equation];
    if (two) {
      const sack = this.add.graphics({ x: 34, y: -14 });
      sack.fillStyle(C.sandDark).lineStyle(3, C.ink);
      sack.fillEllipse(0, 6, 52, 46).strokeEllipse(0, 6, 52, 46);
      sack.fillTriangle(-12, -26, 12, -26, 0, -12).strokeTriangle(-12, -26, 12, -26, 0, -12);
      sack.lineStyle(5, C.woodDark).lineBetween(-10, -15, 10, -15);
      const value = text(this, 34, -8, signed(data.bag), { size: 26, color: C.white, stroke: C.ink, strokeW: 5 }).setScrollFactor(1);
      parts.push(sack, value);
    }
    const tagBack = this.add.graphics();
    const tag = text(this, 0, -h / 2 + 2, '', { size: 18 }).setScrollFactor(1);
    const badge = this.add.image(-w / 2 + 20, -h / 2 + 24, 'icon-check').setDisplaySize(34, 34).setVisible(false);
    parts.push(tagBack, tag, badge);

    const box = this.add.container(x, y, parts).setSize(w, h).setScrollFactor(0).setDepth(DEPTH.HUD + 1);
    box.enabled = false;
    const card = { box, back, man, badge, tag, tagBack, data, w, h, x, y, selected: false, state: 'normal', hint: false };
    box.activate = () => {
      if (box.enabled && !this.busy) this.chooseCard(i);
    };
    let downId = null;
    box.setInteractive({ useHandCursor: true });
    box.on('pointerdown', (pointer) => { downId = pointer.id; });
    box.on('pointerout', () => { downId = null; });
    box.on('pointerup', (pointer) => {
      if (downId === pointer.id) box.activate();
      downId = null;
    });
    this.target(`wood.card${i}`, box);
    this.paintCard(card);
    box.setScale(0);
    this.tweens.add({ targets: box, scale: 1, delay: dur(40 * i), duration: dur(260), ease: 'Back.out' });
    return card;
  }

  paintCard(card) {
    const { back, w, h, state, selected, hint } = card;
    const fill = { right: 0xc9f2b8, wrong: 0xffd0c7, normal: selected ? 0xffe79a : C.paper }[state];
    const stroke = { right: C.ok, wrong: C.bad, normal: selected ? C.goldDark : C.ink }[state];
    back.clear();
    back.fillStyle(C.ink, 0.25).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 16);
    back.fillStyle(fill).fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    back.lineStyle(selected || state !== 'normal' ? 6 : 3, stroke).strokeRoundedRect(-w / 2, -h / 2, w, h, 16);

    const label = state === 'normal' ? (selected ? 'MARCADO' : hint ? 'DICA' : '') : '';
    card.tag.setText(label);
    card.tagBack.clear();
    if (label) {
      const tw = card.tag.width + 18;
      card.tagBack.fillStyle(C.gold).fillRoundedRect(-tw / 2, -h / 2 - 10, tw, 24, 12);
      card.tagBack.lineStyle(3, C.ink).strokeRoundedRect(-tw / 2, -h / 2 - 10, tw, 24, 12);
    }
    card.badge.setVisible(state !== 'normal');
    if (state !== 'normal') card.badge.setTexture(state === 'right' ? 'icon-check' : 'icon-cross').setDisplaySize(34, 34);
    const frame = state === 'right' ? 2 : state === 'wrong' ? 3 : selected ? 1 : 0;
    card.man.setFrame(frame);
  }

  shake(card) {
    this.tweens.killTweensOf(card.box);
    card.box.setPosition(card.x, card.y).setScale(1);
    this.tweens.add({ targets: card.box, x: card.x + 9, duration: dur(60), yoyo: true, repeat: 3, onComplete: () => card.box.setX(card.x) });
  }

  setBusy(value) {
    this.busy = value;
    this.cards.forEach((card) => { card.box.enabled = !value && card.state === 'normal'; });
    this.checkButton?.setEnabled(!value);
  }

  openBoard(lines) {
    this.setBusy(true);
    const ready = () => {
      this.curupira.play('curupira-idle');
      this.setBusy(false);
      const items = this.cards.map(({ box }) => ({ obj: box, activate: box.activate }));
      if (this.checkButton) items.push({ obj: this.checkButton, activate: this.checkButton.activate });
      this.focus.setItems(items);
    };
    if (!lines) return ready();
    this.curupira.play('curupira-talk');
    showDialog(this, lines.map((line) => ({ who: 'curupira', text: line })), ready);
  }

  say(message, color = C.ink) {
    this.message.setScale(1).setColor(`#${color.toString(16).padStart(6, '0')}`).setText(message);
    if (this.message.width > this.messageWidth) this.message.setScale(this.messageWidth / this.message.width);
  }

  setTitle(value) {
    this.titleText.setScale(1).setText(value);
    if (this.titleText.width > 440) this.titleText.setScale(440 / this.titleText.width);
  }

  // ---------- Nível 1 ----------
  startLevel1(hinted = false) {
    this.clearBoard();
    this.level = 1;
    this.st = createLevel1(this.rng);
    const { target } = this.st;
    this.setTitle(`Ache as contas que dão ${target}`);
    this.ruleText.setText(`Toque nas\n3 contas\nque dão ${target}.`);
    this.cards = this.st.cards.map((data, i) => this.makeCard(i, data, 355 + (i % 3) * 170, 178 + Math.floor(i / 3) * 136, 150, 120));
    this.keep(panel(this, 220, 384, 610, 80, { radius: 20 }));
    this.message = this.keep(text(this, 525, 405, '', { size: 22 }));
    this.messageWidth = 580;
    this.slots = [0, 1, 2].map((i) => this.keep(this.add.image(465 + i * 60, 442, 'sapling').setDisplaySize(32, 36).setDepth(DEPTH.HUD + 2).setAlpha(0.2)));
    this.say(`Faça cada lenhador certo plantar uma muda!`);
    if (hinted) {
      const i = this.cards.findIndex((c) => c.data.right);
      this.applyPick1(i);
      this.cards[i].hint = true;
      this.say('Já achei uma para você. Faltam duas!');
    }
    this.updateStats();
    this.openBoard(hinted ? null : [
      'Estes lenhadores querem cortar a mata! Cada um traz uma conta.',
      `Toque nos 3 lenhadores cuja conta dá ${target}. Eles trocam o machado por uma muda. Se errar 3 vezes, recomeçamos!`
    ]);
  }

  applyPick1(i) {
    const { st, outcome } = pickLevel1(this.st, i);
    if (outcome === 'repeat') return outcome;
    this.st = st;
    const card = this.cards[i];
    card.state = card.data.right ? 'right' : 'wrong';
    card.box.enabled = false;
    this.paintCard(card);
    if (card.data.right) {
      const slot = this.slots[st.hits - 1];
      slot.setAlpha(1);
      this.tweens.add({ targets: slot, y: slot.y - 10, duration: dur(150), yoyo: true });
    }
    return outcome;
  }

  pick(i) {
    const outcome = this.applyPick1(i);
    if (outcome === 'repeat') return;
    const card = this.cards[i];
    if (card.data.right) {
      this.hits += 1;
      audio.playSfx('correct');
      burst(this, card.x, card.y - 20, 'p-leaf', 14);
      this.say(`Isso! ${card.data.text} = ${card.data.result}. Uma muda plantada!`, 0x1f7a4a);
    } else {
      this.errors += 1;
      audio.playSfx('wrong');
      this.shake(card);
      this.say(`Quase! ${card.data.text} dá ${card.data.result}, e não ${this.st.target}.`, 0xa8321f);
    }
    this.updateStats();
    if (outcome === 'solved') {
      this.setBusy(true);
      this.curupira.play('curupira-cheer');
      audio.playSfx('star');
      this.time.delayedCall(dur(1800), () => this.startLevel2());
    } else if (outcome === 'failed') {
      this.retry('Foram 3 erros. Sem problema! Vamos a uma rodada nova. Já vou achar um lenhador certo para você.', () => this.startLevel1(true));
    }
  }

  retry(message, restart) {
    this.setBusy(true);
    this.focus.setItems([]);
    this.time.delayedCall(dur(1600), () => showDialog(this, [{ who: 'curupira', text: message }], restart));
  }

  // ---------- Nível 2 ----------
  startLevel2(hinted = false) {
    this.clearBoard();
    this.level = 2;
    this.st = createLevel2(this.rng);
    const { target, start } = this.st;
    this.setTitle(`Zere o contador! Contas que dão ${target}`);
    this.ruleText.setText(`Marque só\ncontas que\ndão ${target}.\nO contador\nprecisa ser 0!`);
    this.cards = this.st.cards.map((data, i) => this.makeCard(i, data, 290 + (i % 4) * 156, 170 + Math.floor(i / 4) * 128, 140, 112));

    this.keep(panel(this, 220, 372, 116, 94, { fill: C.ink, radius: 18 }));
    this.keep(text(this, 278, 388, 'CONTADOR', { size: 18, color: C.white }));
    this.counterText = this.keep(text(this, 278, 432, `${start}`, { size: 46, color: C.gold }));
    this.keep(panel(this, 346, 372, 306, 94, { radius: 18 }));
    this.expressionText = this.keep(text(this, 499, 396, '', { size: 26 }));
    this.message = this.keep(text(this, 499, 438, '', { size: 18, wrap: 290 }));
    this.messageWidth = 296;
    this.checkButton = this.keep(button(this, { x: 746, y: 420, w: 168, h: 66, label: 'CONFERIR', icon: 'icon-check', color: C.ok, size: 22, name: 'wood.check', onTap: () => this.check() }));

    this.counter = start;
    if (hinted) {
      const card = this.cards[solveLevel2(this.st)[0]];
      card.selected = true;
      card.hint = true;
      this.paintCard(card);
    }
    this.showExpression();
    this.say(hinted ? 'Marquei um lenhador certo para ajudar!' : 'Marque os lenhadores e aperte CONFERIR.');
    this.updateStats();
    this.openBoard(hinted ? null : [
      `Muito bem! Agora cada lenhador traz uma conta e uma sacola com um número.`,
      `O contador começa em ${start}. Ele precisa chegar a ZERO! A sacola ${MINUS}3 tira 3. A sacola +2 soma 2.`,
      `Marque só lenhadores cuja conta dá ${target}. Depois aperte CONFERIR. Você tem 4 conferências!`
    ]);
  }

  selection() {
    return this.cards.map((card, i) => (card.selected ? i : -1)).filter((i) => i >= 0);
  }

  /** "5 − 3 − 2 = ?" mostra a regra; a conta quem faz é a criança. */
  showExpression(total) {
    const terms = this.selection().map((i) => {
      const { bag } = this.st.cards[i];
      return `${bag < 0 ? MINUS : '+'} ${Math.abs(bag)}`;
    });
    const line = `${[this.st.start, ...terms].join(' ')} = ${total === undefined ? (terms.length ? '?' : this.st.start) : signed(total)}`;
    this.expressionText.setScale(1).setText(line);
    if (this.expressionText.width > 290) this.expressionText.setScale(290 / this.expressionText.width);
  }

  setCounter(value, started) {
    this.counter = value;
    this.counterText.setText(started ? signed(value) : `${value}`);
  }

  toggle(i) {
    const card = this.cards[i];
    this.cards.forEach((c) => {
      if (c.state !== 'normal') {
        c.state = 'normal';
        c.box.enabled = true;
        this.paintCard(c);
      }
    });
    card.selected = !card.selected;
    card.hint = false;
    this.paintCard(card);
    audio.playSfx(card.selected ? 'place' : 'click');
    this.tweens.killTweensOf(card.box);
    card.box.setPosition(card.x, card.y).setScale(1);
    this.tweens.add({ targets: card.box, scale: 1.07, duration: dur(90), yoyo: true });
    this.setCounter(this.st.start, false);
    this.showExpression();
    this.say(`Conferências restantes: ${this.st.attempts}. Aperte CONFERIR!`);
  }

  chooseCard(i) {
    if (this.level === 1) this.pick(i);
    else this.toggle(i);
  }

  check() {
    if (this.busy) return;
    const chosen = this.selection();
    const result = checkLevel2(this.st, chosen);
    if (result.outcome === 'empty') {
      audio.playSfx('click');
      this.say('Marque pelo menos um lenhador antes de conferir.');
      return;
    }
    this.setBusy(true);
    this.say('Contando as sacolas...');
    this.setCounter(this.st.start, false);
    // Conta sacola por sacola, para a criança ver o contador andar.
    let running = this.st.start;
    chosen.forEach((index, k) => {
      this.time.delayedCall(dur(500) * (k + 1), () => {
        const card = this.cards[index];
        running += card.data.bag;
        this.setCounter(running, true);
        audio.playSfx('step');
        this.tweens.add({ targets: card.box, scale: 1.1, duration: dur(130), yoyo: true });
        this.tweens.add({ targets: this.counterText, scale: 1.3, duration: dur(130), yoyo: true });
      });
    });
    this.time.delayedCall(dur(500) * (chosen.length + 1) + dur(200), () => this.showResult(result, chosen));
  }

  showResult({ st, outcome, total, wrong }, chosen) {
    this.st = st;
    this.setCounter(total, true);
    this.showExpression(total);
    if (outcome === 'solved') {
      this.hits += chosen.length;
      chosen.forEach((i) => {
        const card = this.cards[i];
        card.state = 'right';
        this.paintCard(card);
        burst(this, card.x, card.y - 10, 'p-leaf', 10);
      });
      this.setCounter(0, false);
      audio.playSfx('correct');
      this.curupira.play('curupira-cheer');
      burst(this, W / 2, 200, 'p-confetti', 40);
      this.say('O contador chegou a 0! A mata está salva!', 0x1f7a4a);
      this.focus.setItems([]);
      this.time.delayedCall(dur(2200), () => this.closeOverlay({ woodcutters: { hits: this.hits, errors: this.errors } }));
      return;
    }
    this.errors += 1;
    audio.playSfx('wrong');
    for (const i of wrong) {
      const card = this.cards[i];
      card.state = 'wrong';
      this.paintCard(card);
      this.shake(card);
    }
    this.updateStats();
    if (wrong.length) {
      const { text: equation, result } = this.st.cards[wrong[0]];
      this.say(`${equation} dá ${result}, não ${this.st.target}. Desmarque!`, 0xa8321f);
    } else {
      this.say(`O contador parou em ${signed(total)}. Precisa ser 0!`, 0xa8321f);
    }
    if (outcome === 'failed') {
      this.retry('As 4 conferências acabaram. Tudo bem! Vamos a uma rodada nova, com um lenhador certo já marcado.', () => this.startLevel2(true));
    } else {
      this.setBusy(false);
      // Cartão com conta errada continua tocável, para desmarcar.
      wrong.forEach((i) => { this.cards[i].box.enabled = true; });
    }
  }

  updateStats() {
    const stats = this.level === 1
      ? `Nível 1 de 2   ·   Mudas ${this.st.hits} de 3   ·   Erros ${this.st.errors} de 3`
      : `Nível 2 de 2   ·   Conferências: ${this.st.attempts}`;
    this.statsText.setText(stats);
  }

  getTestState() {
    const two = this.level === 2;
    return {
      level: this.level,
      target: this.st.target,
      cards: this.cards.map(({ data, selected, state }) => ({ text: data.text, right: data.right, bag: data.bag ?? null, selected: two ? selected : state !== 'normal' })),
      counter: two ? this.counter : null,
      attempts: two ? this.st.attempts : this.st.maxErrors - this.st.errors,
      hits: this.hits,
      errors: this.errors,
      solution: two ? solveLevel2(this.st) : this.cards.map((c, i) => (c.data.right ? i : -1)).filter((i) => i >= 0)
    };
  }
}
