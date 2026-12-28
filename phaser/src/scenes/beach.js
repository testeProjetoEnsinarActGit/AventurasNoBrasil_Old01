// Stub da fundação (G5): chão, Cirilo e botão de concluir.
import LevelScene from '../core/level-scene.js';
import { C, DEPTH, W } from '../constants.js';
import { createInput } from '../core/input.js';
import { createPlayer } from '../entities/player.js';
import { createTouchControls } from '../ui/touch.js';
import { showDialog } from '../ui/dialog.js';
import { button } from '../ui/widgets.js';

const WORLD_W = 3800;
const GROUND_Y = 400;

export default class Beach extends LevelScene {
  constructor() {
    super('Beach', 'beach');
  }

  init(data) {
    this.initLevel(data);
  }

  create() {
    this.setupCamera();
    this.physics.world.setBounds(0, 0, WORLD_W, 480);
    this.add.image(0, 0, 'sky-day').setOrigin(0).setScrollFactor(0);
    this.add.tileSprite(0, GROUND_Y, WORLD_W, 80, 'sand').setOrigin(0).setDepth(DEPTH.GROUND);
    const ground = this.add.zone(0, GROUND_Y, WORLD_W, 80).setOrigin(0);
    this.physics.add.existing(ground, true);
    this.controls = createInput(this);
    this.player = createPlayer(this, 290, GROUND_Y, this.controls);
    this.physics.add.collider(this.player, ground);
    createTouchControls(this, this.controls);
    this.createHud();
    button(this, { x: W / 2, y: 110, w: 200, label: 'Concluir', icon: 'icon-check', color: C.ok, name: 'stub.done', onTap: () => this.complete() });
    if (!this.skipIntro) showDialog(this, [{ who: 'cirilo', text: 'Onde fica a vila? Vou explorar a praia e perguntar.' }]);
  }

  resetToCheckpoint() {
    this.player.body.reset(290, GROUND_Y);
  }

  update(time, delta) {
    this.player.tick(delta);
    this.followX(this.player.x, WORLD_W, delta / 1000);
  }

  levelState() {
    const p = this.player;
    return { player: { x: p.x, y: p.y, grounded: p.grounded }, dialog: this.dialogOpen };
  }
}
