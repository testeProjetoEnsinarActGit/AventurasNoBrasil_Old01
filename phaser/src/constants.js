export const W = 854, H = 480;
// ?rs=1 desenha em 854x480 (testes e aparelho fraco); o padrão é 1708x960.
export const RENDER_SCALE = new URLSearchParams(globalThis.location?.search ?? '').get('rs') === '1' ? 1 : 2;
export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const LEVELS = ['beach', 'abyss', 'river', 'stairs'];
export const LEVEL_SCENE = { beach: 'Beach', abyss: 'Abyss', river: 'River', stairs: 'Stairs' };
export const LEVEL_NAME = { beach: 'Praia da Chegada', abyss: 'Abismo do Saci', river: 'Rio da Iara', stairs: 'Escadaria do Boitatá' };
export const PHYS = { SPEED: 220, ACCEL: 1800, GRAVITY: 1200, JUMP: 520, JUMP_CUT: 0.5, MAX_FALL: 700, COYOTE_MS: 100, BUFFER_MS: 120, BODY_W: 28, BODY_H: 66 };
export const DEPTH = { SKY: 0, FAR: 10, MID: 20, NEAR: 30, GROUND: 40, PROP: 50, ACTOR: 60, PLAYER: 70, FX: 80, FRONT: 90, HUD: 200, TOUCH: 210, DIALOG: 300, OVERLAY: 400 };
export const C = {
  ink: 0x2b1d3a, paper: 0xfff4d6, white: 0xffffff,
  sky: 0x6fd3f2, skyLight: 0xd9f6ff, sea: 0x1fa3c4, seaDark: 0x0f6f94, foam: 0xf2ffff,
  sand: 0xf7d794, sandDark: 0xe0b060, leaf: 0x3fae5a, leafDark: 0x1f7a4a, leafLight: 0x9bdc5a,
  wood: 0x9a5b34, woodDark: 0x6b3b24, stone: 0x8b86a3, stoneDark: 0x5c5675,
  gold: 0xffc933, goldDark: 0xd98e04, coral: 0xff6b5e, berry: 0xc9306b, violet: 0x6a4bbc,
  night: 0x1b1b4b, dusk: 0xff9e6d, ok: 0x2fb36a, bad: 0xe0503f
};
export const css = (n) => '#' + n.toString(16).padStart(6, '0');
