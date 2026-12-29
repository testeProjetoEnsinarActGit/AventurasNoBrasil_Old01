// Cirilo: andar, pular (coyote, buffer e corte), animar, levantar poeira e falar.
import { Phaser } from '../phaser.js';
import { C, DEPTH, PHYS, W } from '../constants.js';
import { dur } from '../core/flags.js';
import { audio } from '../audio/audio.js';
import { burst, panel, text } from '../ui/widgets.js';

/** x,y = ponto dos pés (origem 0.5, 1). O corpo termina 2 px acima: no chão, y = topo + 2. */
export function createPlayer(scene, x, y, input) {
  const player = scene.physics.add.sprite(x, y, 'cirilo', 0).setOrigin(0.5, 1).setDepth(DEPTH.PLAYER);
  player.body.setSize(PHYS.BODY_W, PHYS.BODY_H, false).setOffset(18, 12);
  player.body.setGravityY(PHYS.GRAVITY);
  player.body.setMaxVelocity(PHYS.SPEED * 4, PHYS.MAX_FALL);
  player.setCollideWorldBounds(true);

  let locked = false;
  let jumping = false;
  let coyoteUntil = -1;
  let leftGround = false; // já houve um tick no ar desde o último chão
  let wasAirborne = false;
  let fallSpeed = 0;
  let pose = null; // {key, until}
  let bubble = null;
  player.grounded = false;

  const play = (key) => {
    if (scene.anims.exists(key)) player.anims.play(key, true);
  };

  player.setLocked = (value) => {
    locked = !!value;
    input.lock(locked);
    if (locked && player.body) player.body.setVelocityX(0);
  };

  player.tick = (delta) => {
    const body = player.body;
    const now = scene.time.now;
    // Delta inteiro: a velocidade para no alvo, e um corte aqui deixaria o aparelho lento mais mole.
    const dt = delta / 1000;
    player.grounded = body.blocked.down && body.velocity.y >= 0;

    if (player.grounded) {
      coyoteUntil = now + PHYS.COYOTE_MS;
      jumping = false;
      if (wasAirborne && fallSpeed > 200) {
        audio.playSfx('land');
        burst(scene, player.x, player.y - 4, 'p-dot', 6).setScrollFactor(1).setDepth(DEPTH.FX);
      }
    }
    wasAirborne = !player.grounded;
    fallSpeed = body.velocity.y;

    const dir = locked ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const goal = dir * PHYS.SPEED;
    const step = PHYS.ACCEL * dt;
    const vx = body.velocity.x;
    body.setVelocityX(Math.abs(goal - vx) <= step ? goal : vx + Math.sign(goal - vx) * step);
    if (dir) player.setFlipX(dir < 0);

    // Como o buffer, o coyote vale pelo menos no primeiro tick fora do chão.
    const coyote = coyoteUntil >= 0 && (now <= coyoteUntil || !leftGround);
    leftGround = !player.grounded;
    if (!locked && coyote && input.consumeJump()) {
      body.setVelocityY(-PHYS.JUMP);
      jumping = true;
      coyoteUntil = -1;
      player.grounded = false;
      audio.playSfx('jump');
    } else if (jumping && body.velocity.y < 0 && !input.jumpHeld) {
      // O corte só vale a partir do tick seguinte: um toque solto entre dois quadros lentos ainda pula.
      body.setVelocityY(body.velocity.y * PHYS.JUMP_CUT);
      jumping = false;
    }
    input.endTick();

    if (pose && now < pose.until) play(pose.key);
    else if (!player.grounded) play(body.velocity.y < 0 ? 'cirilo-jump' : 'cirilo-fall');
    else play(Math.abs(body.velocity.x) > 20 ? 'cirilo-run' : 'cirilo-idle');
  };

  const removeBubble = () => {
    bubble?.box.destroy();
    bubble = null;
  };
  const followBubble = () => {
    if (!bubble || !player.active) return;
    const cam = scene.cameras.main;
    const half = bubble.w / 2 + 6;
    bubble.box.setPosition(Phaser.Math.Clamp(player.x, cam.scrollX + half, cam.scrollX + W - half), Math.max(bubble.h + 8, player.y - 86));
  };

  player.say = (message, ms = 1800) => {
    removeBubble();
    const label = text(scene, 0, 0, message, { size: 18, wrap: 240 });
    const w = label.width + 26;
    const h = label.height + 14;
    label.setPosition(0, -h / 2);
    const back = panel(scene, -w / 2, -h, w, h, { fill: C.white, radius: 14 });
    const tail = scene.add.triangle(0, 4, 0, 0, 16, 0, 8, 10, C.white).setStrokeStyle(2, C.ink);
    const box = scene.add.container(player.x, player.y - 86, [tail, back, label]).setDepth(DEPTH.FX);
    box.setScrollFactor(1, 1, true); // text() e panel() nascem fixos na tela
    bubble = { box, w, h };
    followBubble();
    scene.time.delayedCall(dur(ms), () => {
      if (bubble?.box === box) removeBubble();
    });
  };

  player.celebrate = () => {
    pose = { key: 'cirilo-cheer', until: scene.time.now + dur(2400) };
    play('cirilo-cheer');
  };
  player.oops = () => {
    pose = { key: 'cirilo-oops', until: scene.time.now + dur(700) };
    play('cirilo-oops');
  };

  const { POST_UPDATE, SHUTDOWN } = Phaser.Scenes.Events;
  scene.events.on(POST_UPDATE, followBubble);
  scene.events.once(SHUTDOWN, () => {
    scene.events.off(POST_UPDATE, followBubble);
    bubble = null;
  });
  play('cirilo-idle');
  return player;
}
