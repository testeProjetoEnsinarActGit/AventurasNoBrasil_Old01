// Caixa de diálogo com retrato e letras que aparecem aos poucos.
import { Phaser } from '../phaser.js';
import { C, DEPTH, H, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { button, panel, text } from './widgets.js';

const NAMES = { cirilo: 'Cirilo', curupira: 'Curupira', saci: 'Saci', iara: 'Iara', boitata: 'Boitatá', taina: 'Tainá' };
const CHAR_MS = 26;

export function showDialog(scene, lines, onDone) {
  scene.activeDialog?.close();
  const objects = [];
  const add = (obj) => {
    obj.setDepth(DEPTH.DIALOG);
    objects.push(obj);
    return obj;
  };
  const openedAt = performance.now();
  let index = 0;
  let full = '';
  let elapsed = 0;
  let typing = false;
  let closed = false;

  // Toque em qualquer lugar avança.
  const zone = add(scene.add.zone(0, 0, W, H).setOrigin(0).setScrollFactor(0).setInteractive());
  add(panel(scene, 14, 326, W - 28, 142, { radius: 22 }));
  add(panel(scene, 28, 346, 104, 104, { fill: C.skyLight, radius: 52 }));
  const portrait = add(scene.add.image(80, 398, 'portrait-cirilo', 0).setScrollFactor(0));
  const nameBack = add(panel(scene, 150, 308, 150, 36, { fill: C.gold, radius: 18 }));
  const name = add(text(scene, 225, 326, '', { size: 20 }));
  const body = add(text(scene, 152, 354, '', { size: 22, origin: [0, 0], align: 'left', wrap: 600 }));
  body.setLineSpacing(2);
  const next = add(button(scene, { x: 792, y: 428, w: 60, h: 56, icon: 'icon-forward', name: 'dialog.next', onTap: () => advance() }));

  const render = () => {
    const count = Math.min(full.length, Math.floor(elapsed / Math.max(1, dur(CHAR_MS))));
    body.setText(full.slice(0, count));
    typing = count < full.length;
    portrait.setFrame(typing && Math.floor(elapsed / 140) % 2 ? 1 : 0);
  };

  const show = () => {
    const line = lines[index];
    portrait.setTexture(`portrait-${line.who}`, 0);
    name.setText(NAMES[line.who] ?? line.who);
    nameBack.setVisible(true);
    // Texto longo: reduz a fonte até 18 px (mantém a largura). Quebra antes, para as palavras não pularem de linha.
    body.setScale(1);
    for (let size = 22; size >= 18; size -= 2) {
      body.setFontSize(size);
      full = body.getWrappedText(line.text).join('\n');
      body.setText(full);
      if (body.height <= 106) break;
    }
    if (body.height > 106) body.setScale(106 / body.height);
    elapsed = 0;
    render();
    audio.playSfx('talk');
  };

  const onUpdate = (time, delta) => {
    if (!typing) return;
    elapsed += delta;
    render();
  };

  const onKey = (event) => {
    if (event.repeat || event.timeStamp <= openedAt) return;
    scene.uiEvent = event; // esta tecla não vira pulo nem clique
    advance();
  };

  const close = () => {
    if (closed) return;
    closed = true;
    scene.input.keyboard.off('keydown-SPACE', onKey);
    scene.input.keyboard.off('keydown-ENTER', onKey);
    scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, close);
    objects.forEach((o) => o.destroy());
    scene.dialogOpen = false;
    scene.activeDialog = null;
  };

  function advance() {
    if (closed) return;
    if (typing) {
      elapsed = Number.MAX_SAFE_INTEGER;
      render();
      return;
    }
    index += 1;
    if (index < lines.length) show();
    else {
      close();
      onDone?.();
    }
  }

  // Só avança com toque que começou na caixa: soltar o botão de andar não pula o texto.
  let touched = false;
  zone.on('pointerdown', () => { touched = true; });
  zone.on('pointerup', () => {
    if (touched) advance();
    touched = false;
  });
  scene.input.keyboard.on('keydown-SPACE', onKey);
  scene.input.keyboard.on('keydown-ENTER', onKey);
  scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, close);
  scene.dialogOpen = true;
  scene.tweens.add({ targets: next, y: 424, yoyo: true, repeat: -1, duration: dur(420) });
  if (lines.length) show();
  const handle = { close };
  scene.activeDialog = handle;
  return handle;
}
