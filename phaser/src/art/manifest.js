// Chaves, tamanhos e animações (design.md §7). [w, h, quadros]
const icons = [
  'play', 'pause', 'home', 'gear', 'help', 'music', 'sound', 'back', 'retry', 'left', 'right', 'jump', 'star', 'star-off',
  'bulb', 'bulb-off', 'crab', 'lock', 'check', 'cross', 'forward', 'turnl', 'turnr', 'x3', 'rotate', 'hint', 'trash'
];
const portraits = ['cirilo', 'curupira', 'saci', 'iara', 'boitata', 'taina'];

export const TEXTURES = {
  cirilo: [64, 80, 12], taina: [64, 84, 6], woodcutter: [72, 80, 4],
  ...Object.fromEntries(portraits.map((n) => [`portrait-${n}`, [96, 96, 2]])),
  curupira: [72, 84, 6], saci: [64, 84, 6], iara: [96, 96, 4], boto: [72, 48, 4], mula: [104, 88, 4],
  boitata: [256, 120, 4], crab: [40, 28, 4], bird: [36, 28, 4], whirlwind: [72, 96, 4],

  'sky-day': [854, 480, 1], 'sky-dusk': [854, 480, 1], 'sky-night': [854, 480, 1], clouds: [854, 140, 1],
  hills: [854, 160, 1], 'sea-far': [854, 120, 1], wave: [214, 40, 1], palms: [854, 260, 1], sand: [128, 96, 1],
  mountains: [854, 220, 1], jungle: [854, 260, 1], mist: [854, 120, 1], riverbank: [854, 480, 1], city: [854, 300, 1],
  temple: [854, 480, 1], 'map-bg': [854, 480, 1], deck: [854, 480, 1],

  ship: [260, 220, 1], palm: [130, 190, 1], bush: [90, 50, 1], crate: [48, 48, 1], log: [110, 26, 1], sign: [64, 64, 1],
  basket: [56, 48, 1], splat: [26, 18, 1], drop: [8, 12, 1], island: [160, 120, 1], option: [70, 34, 1],
  sapling: [36, 40, 1], water: [52, 52, 2], rock: [52, 52, 1], lily: [52, 52, 1], flower: [40, 40, 1], ring: [52, 52, 1],
  canoe: [48, 48, 1], block: [40, 40, 8], gate: [150, 190, 2], 'map-node': [56, 56, 3],
  'p-dot': [16, 16, 1], 'p-star': [16, 16, 1], 'p-leaf': [16, 16, 1], 'p-confetti': [16, 16, 1],

  ...Object.fromEntries(icons.map((n) => [`icon-${n}`, [40, 40, 1]]))
};

const anim = (key, frames, rate, repeat = -1, tex = key.split('-')[0]) => ({ key, tex, frames, rate, repeat });

export const ANIMS = [
  anim('cirilo-idle', [0, 1], 3), anim('cirilo-run', [2, 3, 4, 5, 6, 7], 12), anim('cirilo-jump', [8], 1),
  anim('cirilo-fall', [9], 1), anim('cirilo-cheer', [0, 10], 4), anim('cirilo-oops', [11], 1),
  anim('taina-idle', [0, 1], 3), anim('curupira-idle', [0, 1], 3), anim('saci-idle', [0, 1], 3),
  anim('taina-talk', [2, 3], 6), anim('curupira-talk', [2, 3], 6), anim('saci-hop', [2, 3], 6),
  anim('taina-cheer', [4, 5], 6), anim('curupira-cheer', [4, 5], 6), anim('saci-cheer', [4, 5], 6),
  anim('iara-idle', [0, 1], 3), anim('iara-wave', [2, 3], 5), anim('boto-swim', [0, 1, 2, 3], 6),
  anim('mula-trot', [0, 1, 2, 3], 8), anim('boitata-idle', [0, 1, 2, 3], 6), anim('crab-walk', [0, 1], 6),
  anim('crab-wave', [2, 3], 6), anim('bird-fly', [0, 1, 2, 3], 9), anim('whirlwind-spin', [0, 1, 2, 3], 12),
  anim('water-flow', [0, 1], 2)
];
