// Músicas originais como dados: { bpm, beatsPerBar, bars, scale, tracks:[{wave, role, gain, notes:[[beat, midi, len]]}] }.
// Todas usam as notas de Dó maior (em modos diferentes), então as trocas de tela não soam bruscas.

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (name) => STEP[name[0]] + (Number(name.slice(1)) + 1) * 12;

/** Um compasso por texto: "Nota:duração" em tempos; "-" é pausa. */
function melody(bars, beatsPerBar = 4) {
  return bars.flatMap((bar, b) => {
    let at = b * beatsPerBar;
    return bar.split(' ').flatMap((token) => {
      const [name, len] = token.split(':');
      const note = name === '-' ? [] : [[at, midi(name), Number(len)]];
      at += Number(len);
      return note;
    });
  });
}

// Acordes: baixo (fundamental e quinta) e duas notas para o acompanhamento.
const CHORDS = {
  C: { root: 'C3', fifth: 'G2', top: ['E4', 'G4'] },
  Dm: { root: 'D3', fifth: 'A2', top: ['F4', 'A4'] },
  Em: { root: 'E3', fifth: 'B2', top: ['G4', 'B4'] },
  F: { root: 'F2', fifth: 'C3', top: ['A3', 'C4'] },
  G: { root: 'G2', fifth: 'D3', top: ['B3', 'D4'] },
  Am: { root: 'A2', fifth: 'E3', top: ['C4', 'E4'] }
};

/** Repete em cada compasso o desenho rítmico devolvido por `pattern(acorde)`: [[deslocamento, nota, duração]]. */
const comp = (chords, pattern, beatsPerBar = 4) => chords.split(' ')
  .flatMap((name, b) => pattern(CHORDS[name]).map(([at, note, len]) => [b * beatsPerBar + at, midi(note), len]));

const rhythm = (bars, hits, beatsPerBar = 4) => Array.from({ length: bars }, (_, b) => hits.map(([at, len]) => [b * beatsPerBar + at, 60, len])).flat();

// Baião: célula de 2 tempos (colcheia pontuada, semicolcheia ligada), duas por compasso.
const twice = (cell) => [...cell, ...cell.map(([at, ...rest]) => [at + 2, ...rest])];
const baiaoBass = (c) => twice([[0, c.root, 0.7], [0.75, c.fifth, 0.7], [1.5, c.fifth, 0.45]]);
const offbeats = (c) => twice(c.top.flatMap((n) => [[0.5, n, 0.22], [1.5, n, 0.22]]));
const zabumba = (bars) => rhythm(bars, twice([[0, 0.25], [0.75, 0.25]]));
const triangulo = (bars) => rhythm(bars, twice([[0, 0.15], [0.5, 0.45], [1, 0.15], [1.5, 0.45]]));

function baiao({ bpm, scale, chords, bars, wave }) {
  const n = bars.length;
  return {
    bpm,
    beatsPerBar: 4,
    bars: n,
    scale,
    tracks: [
      { wave, role: 'melody', gain: wave === 'square' ? 0.22 : 0.45, notes: melody(bars) },
      { wave: 'triangle', role: 'bass', gain: 0.45, notes: comp(chords, baiaoBass) },
      { wave: 'sine', role: 'chords', gain: 0.1, notes: comp(chords, offbeats) },
      { wave: 'kick', role: 'percussion', gain: 0.45, notes: zabumba(n) },
      { wave: 'ting', role: 'percussion', gain: 0.045, notes: triangulo(n) }
    ]
  };
}

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];

const menu = baiao({
  bpm: 100,
  wave: 'square',
  scale: C_MAJOR, // Sol mixolídio
  chords: 'G G F G G C F G C G F G C Dm F G',
  bars: [
    'B4:.75 D5:.75 D5:.5 E5:.5 D5:.5 B4:1', 'D5:.75 E5:.75 F5:.5 E5:.5 D5:.5 -:1',
    'C5:.75 A4:.75 C5:.5 D5:.5 C5:.5 A4:1', 'B4:.75 A4:.75 G4:.5 B4:1 -:1',
    'B4:.75 D5:.75 G5:.5 F5:.5 D5:.5 B4:1', 'C5:.75 E5:.75 G5:.5 E5:1 -:1',
    'F5:.75 E5:.75 C5:.5 D5:.5 C5:.5 A4:1', 'G4:.75 B4:.75 D5:.5 G4:1 -:1',
    'E5:1.5 G5:.5 E5:1 C5:1', 'D5:1.5 B4:.5 G4:1 -:1',
    'C5:1.5 F5:.5 C5:1 A4:1', 'B4:1.5 D5:.5 B4:1 -:1',
    'G5:.75 E5:.75 C5:.5 E5:1 G5:1', 'F5:.75 D5:.75 A4:.5 D5:1 F5:1',
    'A5:.75 F5:.75 C5:.5 D5:.5 E5:.5 F5:1', 'D5:1 B4:1 G4:1 -:1'
  ]
});

const beach = baiao({
  bpm: 94,
  wave: 'triangle',
  scale: C_MAJOR, // Dó maior
  chords: 'C C F C Am F G C F C G C F Em Dm G',
  bars: [
    'E5:.5 G5:.5 -:.5 G5:.5 A5:.5 G5:.5 E5:1', 'C5:.75 D5:.75 E5:.5 G5:1 -:1',
    'A5:.5 F5:.5 -:.5 F5:.5 G5:.5 F5:.5 C5:1', 'E5:.75 D5:.75 C5:.5 E5:1 -:1',
    'A4:.5 C5:.5 -:.5 E5:.5 D5:.5 C5:.5 A4:1', 'C5:.75 D5:.75 F5:.5 A5:1 -:1',
    'G5:.5 F5:.5 D5:.5 B4:.5 D5:1 G5:1', 'E5:.5 D5:.5 C5:1 -:2',
    'A4:1 C5:1 F5:1.5 E5:.5', 'G5:1.5 E5:.5 C5:2',
    'D5:1 B4:1 G5:1.5 F5:.5', 'E5:1.5 G5:.5 E5:2',
    'F5:.75 G5:.75 A5:.5 F5:1 C5:1', 'G5:.75 F5:.75 E5:.5 B4:2',
    'D5:.75 E5:.75 F5:.5 A5:1 F5:1', 'G5:1 D5:1 B4:.5 C5:.5 D5:1'
  ]
});

const abyss = {
  bpm: 88,
  beatsPerBar: 4,
  bars: 12,
  scale: C_MAJOR, // Lá menor natural
  tracks: [
    {
      wave: 'triangle', role: 'melody', gain: 0.45, notes: melody([
        'A4:1 -:.5 C5:.5 E5:1 -:1', 'D5:.5 E5:.5 C5:1 A4:1 -:1', 'F4:1 -:.5 A4:.5 C5:1 -:1', 'D5:.5 C5:.5 B4:1 G4:1 -:1',
        'A4:1 -:.5 C5:.5 E5:1 G5:1', 'G5:1.5 E5:.5 C5:1 -:1', 'D5:.5 E5:.5 D5:1 B4:1 -:1', 'C5:1 B4:.5 A4:1.5 -:1',
        'F5:1.5 E5:.5 D5:2', 'E5:1.5 D5:.5 C5:2', 'D5:1.5 C5:.5 B4:2', 'A4:2 -:2'
      ])
    },
    { wave: 'sine', role: 'bass', gain: 0.55, notes: comp('Am Am F G Am C G Am Dm Am G Am', (c) => [[0, c.root, 1.5], [2, c.fifth, 1], [3.5, c.root, 0.45]]) },
    { wave: 'wood', role: 'percussion', gain: 0.18, notes: rhythm(12, [[1, 0.25], [2.5, 0.25], [3, 0.25]]) },
    { wave: 'shaker', role: 'percussion', gain: 0.1, notes: rhythm(12, [[0.5, 0.25], [1.5, 0.25], [2, 0.25], [3.5, 0.25]]) }
  ]
};

const RIVER_CHORDS = 'F G F G Am G F F Dm Em F G Am Dm G F';
const river = {
  bpm: 96,
  beatsPerBar: 3,
  bars: 16,
  scale: C_MAJOR, // Fá lídio, valsa
  tracks: [
    {
      wave: 'sine', role: 'melody', gain: 0.55, notes: melody([
        'A4:1 C5:1 E5:1', 'D5:2 B4:1', 'C5:1 E5:1 A5:1', 'G5:3', 'E5:1 C5:1 E5:1', 'D5:1 G5:1 D5:1', 'F5:1.5 E5:.5 C5:1', 'A4:3',
        'F5:2 D5:1', 'G5:2 E5:1', 'A5:1 G5:1 F5:1', 'G5:2 D5:1', 'C5:1 E5:1 A5:1', 'A5:1.5 G5:.5 F5:1', 'D5:1 E5:1 D5:1', 'C5:2 -:1'
      ], 3)
    },
    { wave: 'triangle', role: 'bass', gain: 0.4, notes: comp(RIVER_CHORDS, (c) => [[0, c.root, 2.5]], 3) },
    { wave: 'triangle', role: 'chords', gain: 0.14, notes: comp(RIVER_CHORDS, (c) => [[1, c.top[0], 0.8], [2, c.top[1], 0.8]], 3) },
    { wave: 'shaker', role: 'percussion', gain: 0.06, notes: rhythm(16, [[1, 0.25], [2, 0.25]], 3) }
  ]
};

const STAIRS_CHORDS = 'C G Am F C F G C Am Em F G';
const stairs = {
  bpm: 80,
  beatsPerBar: 4,
  bars: 12,
  scale: C_MAJOR, // Dó maior, solene
  tracks: [
    {
      wave: 'triangle', role: 'melody', gain: 0.42, notes: melody([
        'C5:1.5 E5:.5 G5:2', 'D5:1.5 E5:.5 D5:2', 'C5:1.5 E5:.5 A5:2', 'A5:1 G5:1 F5:2',
        'E5:1 G5:1 E5:2', 'F5:1.5 A5:.5 C6:2', 'B5:1 A5:1 G5:2', 'C6:3 -:1',
        'E5:2 C5:2', 'G5:2 E5:2', 'A5:2 F5:1 E5:1', 'D5:2 G5:1 -:1'
      ])
    },
    { wave: 'triangle', role: 'bass', gain: 0.4, notes: comp(STAIRS_CHORDS, (c) => [[0, c.root, 1.9], [2, c.fifth, 1.9]]) },
    { wave: 'sine', role: 'chords', gain: 0.11, notes: comp(STAIRS_CHORDS, (c) => c.top.map((n) => [0, n, 3.8])) },
    { wave: 'kick', role: 'percussion', gain: 0.3, notes: rhythm(12, [[0, 0.5]]) },
    { wave: 'ting', role: 'percussion', gain: 0.05, notes: rhythm(12, [[2, 1]]) }
  ]
};

// Começa com a fanfarra em Dó, o mesmo acorde do efeito 'win' que toca junto.
const victory = baiao({
  bpm: 112,
  wave: 'triangle',
  scale: C_MAJOR,
  chords: 'C C F G C Am F G C F G C',
  bars: [
    'C5:.5 E5:.5 G5:.5 C6:1 G5:.5 C6:1', 'E5:.75 G5:.75 E5:.5 C5:1 -:1',
    'A5:.75 C6:.75 A5:.5 F5:1 -:1', 'B4:.5 D5:.5 G5:.5 B5:1 G5:.5 D5:1',
    'E5:.75 E5:.75 G5:.5 E5:.5 D5:.5 C5:1', 'C5:.75 C5:.75 E5:.5 A5:1 E5:1',
    'F5:.75 F5:.75 A5:.5 G5:.5 F5:.5 C5:1', 'D5:.75 G5:.75 B5:.5 G5:1 -:1',
    'G5:.5 C6:.5 G5:.5 E5:.5 G5:1 E5:1', 'A5:.5 C6:.5 A5:.5 F5:.5 A5:1 F5:1',
    'D5:.5 E5:.5 F5:.5 G5:.5 A5:.5 B5:.5 D6:1', 'C6:2 -:2'
  ]
});

export const SONGS = { menu, beach, abyss, river, stairs, victory };
