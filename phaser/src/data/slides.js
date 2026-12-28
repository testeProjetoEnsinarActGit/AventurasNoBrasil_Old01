// Stub da fundação (G4 escreve o roteiro): um slide por id.
const slide = (bg, tex, anim, message) => [{ bg, actors: [{ tex, anim, x: 427, y: 330, scale: 2 }], move: 'zoomIn', text: message }];

export const SLIDES = {
  intro: slide('deck', 'cirilo', 'cirilo-idle', 'Cirilo sonha em conhecer a cidade do ouro.'),
  afterBeach: slide('sky-day', 'curupira', 'curupira-talk', 'O Curupira agradece pelas mudas.'),
  afterAbyss: slide('sky-dusk', 'saci', 'saci-cheer', 'O Saci ri e devolve o chapéu.'),
  afterRiver: slide('riverbank', 'iara', 'iara-wave', 'A Iara abre passagem.'),
  ending: slide('city', 'taina', 'taina-cheer', 'A cidade guarda saberes, não só ouro.')
};
