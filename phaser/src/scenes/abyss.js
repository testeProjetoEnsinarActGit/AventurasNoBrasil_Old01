// Stub da fundação (G6): uma ilha, Cirilo e botão de concluir.
import LevelScene from '../core/level-scene.js';
import { C, DEPTH, W } from '../constants.js';
import { createInput } from '../core/input.js';
import { createPlayer } from '../entities/player.js';
import { createTouchControls } from '../ui/touch.js';
import { button } from '../ui/widgets.js';

export default class Abyss extends LevelScene {
  constructor() {
    super('Abyss', 'abyss');
  }

  init(data) {
    this.initLevel(data);
  }

  create() {
    this.setupCamera();
    this.physics.world.setBounds(0, 0, W, 480);
    this.add.image(0, 0, 'sky-dusk').setOrigin(0);
    this.add.rectangle(0, 320, W, 160, C.stone).setOrigin(0).setDepth(DEPTH.GROUND);
    const ground = this.add.zone(0, 320, W, 160).setOrigin(0);
    this.physics.add.existing(ground, true);
    this.controls = createInput(this);
    this.player = createPlayer(this, 160, 320, this.controls);
    this.physics.add.collider(this.player, ground);
    createTouchControls(this, this.controls);
    this.createHud();
    button(this, { x: W / 2, y: 110, w: 200, label: 'Concluir', icon: 'icon-check', color: C.ok, name: 'stub.done', onTap: () => this.complete() });
  }

  update(time, delta) {
    this.player.tick(delta);
  }

  levelState() {
    const p = this.player;
    return { player: { x: p.x, y: p.y, grounded: p.grounded } };
  }
}
