// Cirilo, Tainá, lenhador e retratos (design.md §7). O pincel vem de creatures.js.
import {
  INK, at, blob, boitataHead, cheek, curupiraHead, dot, ell, eye, iaraHairBack, iaraHead, join,
  mouth, part, path, poly, saciHead, sheet, stroke, tube
} from './creatures.js';

const TAU = Math.PI * 2;

/** Ponta de um segmento: ang 0 = para baixo, positivo = para a frente (direita). */
const reach = ([x, y], ang, len) => [x + Math.sin(ang) * len, y + Math.cos(ang) * len];

// ---------- Cirilo ----------
const CIR = {
  skin: '#f2b98a', shade: '#d38a62', hair: '#6b3b24', hairDark: '#45230f',
  coat: '#9c2448', coatDark: '#6a1233', gold: '#ffc933', goldDark: '#d98e04', pants: '#4a3a7a', pantsDark: '#32265a',
  boot: '#6b3b24', bootDark: '#45230f', white: '#fff4d6', whiteDark: '#d8c49a'
};

export function ciriloHead(c, { eyes = 'open', talk = 'smile', brows = 0, hat = 0, feather = 0, look = [0.7, 0.2] } = {}) {
  // cabelo de trás com rabo curto
  part(c, blob([[-13, -9], [-4, -13], [-6, 4], [-8, 12], [-14, 14], [-19, 11], [-16, 6], [-17, -1]]), CIR.hair, { shade: CIR.hairDark, hi: 0 });
  part(c, join(poly([[-14, 9], [-20, 6], [-20, 12]]), poly([[-14, 9], [-17, 15], [-11, 14]])), CIR.coat, { line: 0.8 });
  dot(c, -14, 9.4, 1.8, CIR.gold);
  part(c, blob([[-11, -10], [3, -13], [13, -8], [15.5, 2], [12, 11], [3, 15], [-7, 12], [-12, 3]]), CIR.skin, { shade: CIR.shade, sx: 2.6, sy: 2.6 });
  part(c, ell(-9.6, 3, 3.6, 4.4), CIR.skin, { shade: CIR.shade, hi: 0 });
  stroke(c, 'M-10.6 1.6 q2.6 0.6 1 3.4', CIR.shade, 1.1);
  // franja e costeleta
  part(c, path('M-13 -4 C-13 -14 4 -17 14 -9 C11 -9 10 -8 10 -6 C7 -9 4 -9 3 -6 C0 -9 -3 -8 -4 -5 C-5 -2 -5 2 -7 3 C-8 -1 -9 -2 -13 -4 Z'), CIR.hair, { shade: CIR.hairDark, hi: 0 });
  eye(c, 2.6, 0.6, 3.5, 4.5, eyes, { lid: CIR.skin, look });
  eye(c, 11.4, 0.4, 2.9, 4.3, eyes, { lid: CIR.skin, look });
  stroke(c, `M-0.8 ${-4.6 - brows} Q2.4 ${-6.6 - brows * 1.4} 5.8 ${-5 - brows}`, CIR.hairDark, 1.6);
  stroke(c, `M9.4 ${-5.2 - brows} Q11.8 ${-6.8 - brows * 1.4} 14 ${-4.6 - brows}`, CIR.hairDark, 1.6);
  part(c, path('M13 3.2 C17 3.4 17.6 7 14 7.4 C13 7.4 12.4 7 12.2 6.6'), CIR.skin, { line: 0 });
  stroke(c, 'M13.4 3.4 C17.2 3.6 17.6 7 13.4 7.2', INK, 1);
  cheek(c, -0.6, 7);
  cheek(c, 13.2, 8.6, 2);
  mouth(c, 7, 9, 8, talk);
  // chapéu com pena
  at(c, 0, -hat, () => {
    const s = feather;
    const plume = path(`M-7 -16 C-10 -22 -17 ${-24 + s} -24 ${-20 + s} C-23 ${-19 + s} -22 ${-18 + s} -21 ${-18 + s} C-23 ${-16 + s} -24 ${-13 + s} -24 ${-10 + s} C-19 ${-15 + s} -13 -13 -6 -12 Z`);
    part(c, plume, '#fdf6e3', { shade: '#7fd0e0', hi: 0, sx: 0.6, sy: 2.6 });
    stroke(c, `M-7 -14 Q-15 ${-20 + s} -21 ${-17 + s}`, '#1fa3c4', 1.1);
    part(c, path('M-9 -10 C-11 -20 -6 -23 1 -22.6 C9 -22.4 13 -19 12 -10 Z'), CIR.coat, { shade: CIR.coatDark, hi: 0.35 });
    stroke(c, 'M-9.4 -12.6 Q1 -14.8 12.2 -12.4', CIR.gold, 2.6);
    part(c, path('M-17 -10.6 C-8 -15.4 10 -15.6 20 -11 C21 -9 19 -7.4 17 -7.8 C7 -10.6 -5 -10.4 -14 -7 C-17 -7 -18.4 -9 -17 -10.6 Z'), CIR.coat, { shade: CIR.coatDark, hi: 0.4, sx: 1, sy: 1.8 });
    stroke(c, 'M-15.6 -8.4 C-6 -11.6 8 -11.8 18.4 -8.8', CIR.gold, 1.1);
    dot(c, -6.4, -13.4, 2.2, CIR.gold);
    dot(c, -7, -14, 0.8, '#ffffff');
  });
}

function boot(c, [x, y], rot, near) {
  at(c, x, y, () => {
    part(c, blob([[-3.6, -5], [1.6, -5.4], [3, -2.4], [7.4, -0.8], [7.6, 2.4], [1, 3], [-4, 2.4], [-4.4, -1]], 0.8), near ? CIR.boot : CIR.bootDark, { shade: near ? CIR.bootDark : null, hi: 0.3, sx: 1.2, sy: 1.8 });
    stroke(c, 'M-3.6 -4 Q-0.6 -3 2.2 -4', CIR.gold, 1.5);
  }, rot);
}

function ciriloLeg(c, hip, foot, near) {
  const dx = foot[0] - hip[0];
  const lift = Math.max(0, 71.4 - foot[1]);
  const knee = [(hip[0] + foot[0]) / 2 + 2.2 + lift * 0.5, (hip[1] + foot[1]) / 2 - 0.5];
  part(c, tube([hip, knee], [4.2, 3.4]), near ? CIR.pants : CIR.pantsDark, { shade: near ? CIR.pantsDark : null, hi: 0 });
  part(c, tube([knee, [foot[0], foot[1] - 2]], [2.7, 2.4]), near ? CIR.white : CIR.whiteDark, { line: 0.9 });
  stroke(c, `M${knee[0] - 3} ${knee[1] + 0.6} L${knee[0] + 3} ${knee[1] + 0.6}`, CIR.gold, 1.6);
  boot(c, foot, Math.max(-0.5, Math.min(0.55, -dx * 0.03 + lift * 0.02)), near);
}

/** Braço de manga bufante: ombro, ângulo do braço e dobra do cotovelo. */
function ciriloArm(c, sh, a, bend, near, long = 1) {
  const elbow = reach(sh, a, 7.4 * long);
  const wrist = reach(elbow, a + bend, 6.4 * long);
  const hand = reach(elbow, a + bend, 6.4 * long + 2.8);
  part(c, tube([elbow, wrist], [2.9, 2.3]), near ? CIR.coat : CIR.coatDark);
  part(c, ell(hand[0], hand[1], 3.2, 3.1), near ? CIR.skin : CIR.shade, { shade: near ? CIR.shade : null, hi: 0, sx: 1, sy: 1.4 });
  dot(c, ...reach(hand, a + bend + 1.5, 2.4), 1.4, near ? CIR.skin : CIR.shade);
  part(c, tube([reach(wrist, a + bend, -0.6), reach(wrist, a + bend, 0.6)], 2.9), CIR.white, { line: 0.8 });
  const puff = tube([sh, elbow], [4.4, 5]);
  part(c, puff, near ? CIR.coat : CIR.coatDark, { shade: near ? CIR.coatDark : null, hi: 0, sx: 1.6, sy: 2 });
  if (near) {
    [-2, 1.8].forEach((side) => {
      const [x, y] = reach(sh, a, 3.4);
      part(c, ell(x + Math.cos(a) * side, y - Math.sin(a) * side, 0.9, 2.6, -a), CIR.gold, { line: 0 });
    });
  }
}

const STAND = { legF: [28, 71.4], legB: [39, 71.4], armF: [-0.22, 0.45], armB: [0.3, 0.55], bob: 0, lean: 0, head: 0, face: {} };

function ciriloPose(i) {
  if (i === 0) return STAND;
  if (i === 1) return { ...STAND, bob: 1.2, armF: [-0.3, 0.4], armB: [0.4, 0.5], face: { talk: 'smile', feather: 1.4 } };
  if (i >= 2 && i <= 7) {
    const t = ((i - 2) / 6) * TAU + 0.35;
    const foot = (p, x) => [x + Math.sin(p) * 12.5, 69.7 - Math.max(0, Math.cos(p)) * 8.5];
    return {
      legF: foot(t, 31), legB: foot(t + Math.PI, 35),
      armF: [-Math.sin(t) * 1.15, 0.75], armB: [Math.sin(t) * 1.35, 1.15],
      bob: -Math.abs(Math.sin(t)) * 2 + 0.5, lean: 0.13, head: -0.04,
      face: { talk: 'grin', feather: Math.sin(t * 2) * 2 + 1 }
    };
  }
  if (i === 8) return { legF: [24, 66], legB: [42, 70], armF: [-1.7, -0.5], armB: [1.9, 0.6], long: 1.15, bob: -3, lean: 0.06, head: -0.1, face: { talk: 'grin', brows: 1, feather: 4, look: [0.6, -0.6] } };
  if (i === 9) return { legF: [23, 70], legB: [43, 67], armF: [-1.75, -0.35], armB: [1.8, 0.35], bob: -1, lean: -0.04, head: 0.06, face: { talk: 'o', brows: 1.6, hat: 0.6, feather: 1, look: [0.3, 0.9] } };
  if (i === 10) return { legF: [23, 70], legB: [43, 70], armF: [-1.85, -0.8], armB: [1.85, 0.8], long: 1.35, bob: -3.5, lean: 0, head: -0.07, face: { eyes: 'happy', talk: 'grin', brows: 1.6, feather: 3 } };
  return { dx: 1, legF: [23, 70.6], legB: [43, 70.6], armF: [-1.08, -1.2], armB: [1.3, 1.2], bob: 0.5, lean: -0.09, head: -0.03, face: { eyes: 'wide', talk: 'o', brows: 3, hat: 1.6, feather: 2, look: [0, 0] } };
}

function cirilo(c, i) {
  const p = ciriloPose(i);
  const hipY = 60 + p.bob;
  c.translate(p.dx ?? 0, 0);
  // o tronco gira em torno do quadril
  const upper = (fn) => at(c, 33, hipY, () => at(c, -33, -62, fn), p.lean);
  upper(() => ciriloArm(c, [38, 50], p.armB[0], p.armB[1], false, p.long));
  ciriloLeg(c, [36, hipY], p.legB, false);
  ciriloLeg(c, [30, hipY], p.legF, true);
  upper(() => {
    const flap = i >= 2 && i <= 7 ? 3.4 : i === 9 ? 4 : 0;
    const coat = path(`M26 48 C30 45 39 45 42 49 C43 54 42 56 43 60 L45 63.4 C40 65.6 37 65 35 62.6 L33 63 C30 66 25 ${66.6 - flap} ${20 - flap} ${63 - flap} C23 60 24 56 26 48 Z`);
    part(c, coat, CIR.coat, { shade: CIR.coatDark, hi: 0.35, sx: 3, sy: 2.4 });
    stroke(c, `M${20.8 - flap} ${62.2 - flap} C25 ${65.6 - flap} 30 64 33.4 61.8 M35.4 61.4 C38 64 41 64.6 44.2 62.8`, CIR.gold, 1.4);
    stroke(c, 'M37.4 49 C38.4 54 37.4 58 37.8 62.6', CIR.gold, 2.2);
    [52, 55].forEach((y) => dot(c, 40.2, y, 1.15, CIR.gold));
    stroke(c, 'M25 57.6 Q34 60.6 42.4 57.4', '#45230f', 3.2);
    part(c, path('M34.4 56.8 h5 v4.4 h-5 Z'), CIR.gold, { line: 0.7 });
    stroke(c, 'M36 59.2 h1.8', CIR.coatDark, 1.2);
  });
  upper(() => {
    part(c, blob([[29, 47], [36, 46], [42, 48], [40, 52], [37, 50.4], [35.6, 55], [33, 50], [30, 50]], 0.7), CIR.white, { shade: CIR.whiteDark, hi: 0, line: 0.9, sx: 1, sy: 1.4 });
    at(c, 33, 33, () => ciriloHead(c, p.face), p.head);
    ciriloArm(c, [27.5, 50.5], p.armF[0], p.armF[1], true, p.long);
  });
}

// ---------- Tainá ----------
const TAI = {
  skin: '#b8764c', shade: '#8f5330', hair: '#241418', hairHi: '#4d3040',
  tunic: '#1f8f82', tunicDark: '#126259', sand: '#fff0c4', ochre: '#f2a930', coral: '#e0583f', leather: '#9a5b34', leatherDark: '#6b3b24',
  wood: '#c48a4e', woodDark: '#8a5a30'
};

export function tainaHead(c, { eyes = 'open', talk = 'smile', sway = 0 } = {}) {
  part(c, path('M-14 -6 C-16 -20 12 -23 15 -6 C16 2 14 8 11 12 C4 9 -6 12 -13 14 C-16 8 -16 2 -14 -6 Z'), TAI.hair, { shade: '#120a0e', hi: 0 });
  part(c, blob([[-10, -8], [3, -12], [12.5, -5], [13.5, 4], [9, 11], [1, 14], [-8, 10], [-11, 1]]), TAI.skin, { shade: TAI.shade, sx: 2.4, sy: 2.4 });
  eye(c, 1, 0.8, 3.2, 4, eyes, { lid: TAI.skin, lash: 'near' });
  eye(c, 9.8, 0.6, 2.6, 3.8, eyes, { lid: TAI.skin, lash: true });
  stroke(c, 'M-2.4 -6.2 Q1 -8 4.4 -6.6', TAI.hair, 1.4);
  stroke(c, 'M7.8 -6.6 Q10.2 -8 12.6 -6.2', TAI.hair, 1.4);
  stroke(c, 'M12 3.8 q2.4 1.8 -0.6 2.8', INK, 0.9);
  cheek(c, -2.8, 6.6);
  mouth(c, 5.4, 8, 7, talk);
  // franja lateral
  part(c, path('M-13 -2 C-15 -18 9 -21 14 -7 C10 -9 8 -9 6 -10 C3 -5 -3 -3 -8 -4 C-9 0 -9 3 -10 6 C-12 4 -13 2 -13 -2 Z'), TAI.hair, { shade: '#120a0e', hi: 0 });
  stroke(c, 'M-9 -10 C-5 -15 3 -16 8 -12', TAI.hairHi, 1.8);
  // faixa de tecido e trança sobre o ombro
  stroke(c, 'M-12.6 -7.4 C-6 -14 5 -15 12.6 -10.4', TAI.coral, 2.2);
  const braid = [[-11, 6], [-12, 10.8], [-11.6 + sway * 0.4, 15.4], [-10.8 + sway * 0.8, 19.4]];
  braid.forEach(([x, y], k) => part(c, ell(x, y, 4.1 - k * 0.45, 3.8 - k * 0.3, k % 2 ? 0.5 : -0.5), TAI.hair, { line: 0.8 }));
  braid.forEach(([x, y]) => stroke(c, `M${x - 2.4} ${y - 1.6} q2.4 -1 4 0.8`, TAI.hairHi, 1));
  stroke(c, `M${-12.4 + sway} 22 l3.6 0.6`, TAI.ochre, 2.4);
  part(c, path(`M${-11.6 + sway} 22.6 l-1.6 3.4 q2.4 1.2 4.4 0 l-0.8 -3.4 Z`), TAI.hair, { line: 0.6 });
}

/** Remo: pegador em T em (x,y), ângulo em relação à vertical, pá na ponta. */
function paddle(c, x, y, ang, len) {
  at(c, x, y, () => {
    part(c, tube([[0, 0], [0, len - 14]], 1.7), TAI.wood, { shade: TAI.woodDark, hi: 0, line: 1, sx: 1, sy: 0 });
    part(c, tube([[-3, 0], [3, 0]], 1.8), TAI.woodDark, { line: 1 });
    const blade = path(`M-1.6 ${len - 17} C-4 ${len - 13} -6.4 ${len - 6} -4.6 ${len - 2} C-2.6 ${len + 1.6} 2.6 ${len + 1.6} 4.6 ${len - 2} C6.4 ${len - 6} 4 ${len - 13} 1.6 ${len - 17} Z`);
    part(c, blade, TAI.wood, { shade: TAI.woodDark, hi: 0.45, line: 1.1, sx: 2.4, sy: 1 });
    stroke(c, `M0 ${len - 14} L0 ${len - 2}`, TAI.woodDark, 1);
    stroke(c, `M-4 ${len - 5} L0 ${len - 8} L4 ${len - 5}`, TAI.coral, 1.5);
  }, ang);
}

function tainaArm(c, pts, near) {
  part(c, tube(pts, [3.2, 2.6, 2.2]), near ? TAI.skin : TAI.shade, near ? { shade: TAI.shade, hi: 0 } : {});
  stroke(c, `M${pts[1][0] - 2.4} ${pts[1][1] - 1} l4.8 1.4`, TAI.ochre, 1.6);
}

function fist(c, [x, y]) {
  part(c, ell(x, y, 3.1), TAI.skin, { shade: TAI.shade, hi: 0, sx: 1, sy: 1.4 });
}

function taina(c, i) {
  const cheer = i >= 4;
  const talk = i === 2 || i === 3;
  const hop = i === 5 ? -3.5 : 0;
  const breath = i === 1 || i === 3 ? 1 : 0;
  // pernas e sandálias
  at(c, 0, hop, () => {
    const spread = cheer ? 2 : 0;
    [[[35, 62], [37 + spread, 75.3], false], [[27, 62], [26 - spread, 75.3], true]].forEach(([hip, foot, near]) => {
      part(c, tube([hip, [(hip[0] + foot[0]) / 2 + 0.6, 69], [foot[0], foot[1] - 1]], [3.5, 2.9, 2.3]), near ? TAI.skin : TAI.shade, near ? { shade: TAI.shade, hi: 0 } : {});
      part(c, blob([[foot[0] - 3, foot[1] - 2], [foot[0] + 2, foot[1] - 1.6], [foot[0] + 7, foot[1] + 0.6], [foot[0] + 6, foot[1] + 3], [foot[0] - 2.6, foot[1] + 3]], 0.7), near ? TAI.skin : TAI.shade, { line: 0.9 });
      stroke(c, `M${foot[0] - 3} ${foot[1] + 2.6} h9.4`, TAI.leatherDark, 1.8);
      stroke(c, `M${foot[0] - 2.4} ${foot[1] - 2.2} l4.6 1 M${foot[0] + 2} ${foot[1] - 1} v3`, TAI.leatherDark, 1.3);
    });
  });
  // mão do remo: pegador (x,y), ângulo e comprimento
  const oar = i === 4 ? [52, 66, Math.PI - 0.04, 58] : i === 5 ? [51.6, 60, Math.PI - 0.01, 49] : [52 + (i === 3 ? 0.6 : 0), 40 + breath, i === 2 ? -0.03 : 0.02, 37 - breath];
  const holdY = cheer ? (i === 4 ? 40 : 34) : 52 + breath;
  const holdX = cheer ? (i === 5 ? 51.4 : 52) : 52.3;
  at(c, 0, hop + breath, () => {
    // braço de trás
    const back = i === 2 ? [[25, 46], [17, 52], [12, 45]] : i === 3 ? [[25, 46], [16, 50], [13, 40]] : cheer ? [[25, 46], [15, 42], [12, i === 4 ? 32 : 28]] : [[25, 46], [20, 54], [20, 61]];
    tainaArm(c, back, false);
    fist(c, back[2]);
    // tubo de mapas às costas
    at(c, 21, 50, () => {
      part(c, tube([[0, -8], [0, 6]], 3.2), TAI.sand, { shade: '#e0b060', hi: 0 });
      part(c, ell(0, -10.6, 3, 1.5), '#e0b060', { line: 0.8 });
      stroke(c, 'M-3.4 -5 h6.8', TAI.coral, 1.8);
    }, -0.5);
    // túnica
    const tunic = path('M25 43 C28 40.6 36 40.6 39 43 C40 50 39 53 40 56 L43 67 C36 70.6 27 70.6 20 67 L23 56 C24 52 23 48 25 43 Z');
    part(c, tunic, TAI.tunic, { shade: TAI.tunicDark, hi: 0.35, sx: 3, sy: 2.4 });
    c.save();
    c.clip(tunic);
    stroke(c, 'M18 65.4 Q31.5 69.4 45 65.4', TAI.sand, 4.6);
    stroke(c, 'M19 66.4 l3 -2.6 3 3.4 3 -3 3 3.2 3 -3.2 3 3 3 -3.4 3 2.6', TAI.coral, 1.3);
    c.restore();
    stroke(c, 'M23.4 55.4 Q31.6 58.4 39.8 54.8', TAI.ochre, 3.4);
    stroke(c, 'M37 56.6 l2.4 6 M36 57 l0 6.4', TAI.ochre, 1.6);
    // alça e bolsa de mapas
    stroke(c, 'M37 43 L25 58', TAI.leatherDark, 2.4);
    part(c, tube([[19.4, 58], [22.4, 51.4]], 2), TAI.sand, { line: 0.9 });
    part(c, path('M17.6 56.6 h11 q1.6 0 1.4 2 l-0.8 7 q-0.4 2 -2.4 2 h-7.4 q-2 0 -2.4 -2 l-0.8 -7 q-0.2 -2 1.4 -2 Z'), TAI.leather, { shade: TAI.leatherDark, hi: 0.3 });
    part(c, path('M17.2 57 h11.8 l-1 4.4 q-4.9 2.4 -9.8 0 Z'), '#b0703f', { line: 0.8 });
    dot(c, 23.1, 61.6, 1.3, TAI.ochre);
  });
  at(c, 31, 28 + hop + breath, () => tainaHead(c, {
    eyes: cheer ? 'happy' : 'open',
    talk: cheer ? 'grin' : i === 2 ? 'talk' : 'smile',
    sway: [0, 0.8, -0.6, 0.6, -2, 2][i]
  }), cheer ? -0.07 : i === 3 ? 0.06 : 0);
  at(c, 0, hop, () => {
    // colar de sementes
    at(c, 0, breath, () => [[27, 42.6], [29.4, 45], [32.2, 46.4], [35.2, 46], [37.6, 44.2]].forEach(([x, y], k) => {
      part(c, ell(x, y, 1.7, 1.9), k % 2 ? '#3d1d16' : '#e0392b', { line: 0.6 });
      dot(c, x - 0.5, y - 0.6, 0.5, '#ffffff');
    }));
    paddle(c, ...oar);
    tainaArm(c, cheer ? [[37, 46], [45, 46], [holdX, holdY]] : [[37, 46 + breath], [42, 55 + breath], [holdX, holdY]], true);
    fist(c, [holdX, holdY]);
  });
}

// ---------- Lenhador ----------
const WOOD = {
  skin: '#e6a877', shade: '#bf7a4f', beard: '#7a4222', beardDark: '#532a13', shirt: '#ff6b5e', shirtDark: '#cf3f43',
  jeans: '#3f6ea8', jeansDark: '#2c4c7c', cap: '#1f8f82', capDark: '#126259'
};

function woodHead(c, { eyes = 'open', talk = 'smile', brows = [0, 0], look = [0.6, 0.2] } = {}) {
  part(c, ell(-12, 0, 3.4, 4.2), WOOD.skin, { shade: WOOD.shade, hi: 0 });
  part(c, blob([[-11, -7], [2, -10], [13, -6], [14, 4], [7, 10], [-5, 9], [-12, 2]]), WOOD.skin, { shade: WOOD.shade });
  part(c, blob([[-12, -1], [-7, 4], [1, 4], [6, 6], [14, 2], [16, 8], [13, 15], [5, 19], [-4, 17], [-11, 10]]), WOOD.beard, { shade: WOOD.beardDark, hi: 0.25, sx: 2.6, sy: 3 });
  eye(c, 1.4, -2.2, 2.6, 3, eyes, { lid: WOOD.skin, look });
  eye(c, 10, -2.4, 2.3, 2.9, eyes, { lid: WOOD.skin, look });
  stroke(c, `M-2 ${-6.6 - brows[0]} Q1.4 ${-8.2 - brows[0]} 5 ${-6.4 - brows[0] * 0.4}`, WOOD.beardDark, 2.2);
  stroke(c, `M8 ${-6.6 - brows[1] * 0.4} Q10.6 ${-8.2 - brows[1]} 13.4 ${-6.4 - brows[1]}`, WOOD.beardDark, 2.2);
  mouth(c, 6.6, 10, 7, talk);
  part(c, blob([[0, 6], [5, 3.4], [8, 5], [11, 3.4], [16, 6], [12, 8.4], [8, 7.4], [4, 8.6]]), WOOD.beard, { line: 0.8 });
  part(c, ell(9, 2.4, 4.2, 3.8), '#eca27a', { shade: WOOD.shade, hi: 0.4, line: 0.9 });
  cheek(c, -2, 2.4);
  // gorro
  part(c, path('M-13 -7 C-13 -20 -3 -22 3 -21 C11 -20 15 -15 14.6 -7 Z'), WOOD.cap, { shade: WOOD.capDark, hi: 0.35 });
  part(c, path('M-14 -10 Q1 -14 15.6 -10 L15.4 -5.6 Q1 -9.4 -13.6 -5 Z'), '#2fb3a0', { shade: WOOD.cap, hi: 0, line: 0.9 });
  for (let x = -10; x < 14; x += 4) stroke(c, `M${x} -11 l0.4 4`, WOOD.capDark, 0.9);
  part(c, ell(-1, -21, 3.4), '#fff4d6', { shade: '#d8c49a', hi: 0, line: 0.9 });
}

function axe(c, x, y, ang, len = 34) {
  at(c, x, y, () => {
    part(c, tube([[0, 6], [0, -len]], 1.9), '#c48a4e', { shade: '#8a5a30', hi: 0, sx: 1.4, sy: 0 });
    part(c, path(`M-2.6 ${-len - 1} L4 ${-len - 1} C8 ${-len - 3} 10 ${-len - 5} 11 ${-len - 6} C14 ${-len} 14 ${-len + 8} 11 ${-len + 12} C9 ${-len + 9} 7 ${-len + 8} 4 ${-len + 7} L-2.6 ${-len + 7} Z`), '#aeb6c8', { shade: '#6d7390', hi: 0.6 });
    stroke(c, `M11.6 ${-len - 3} C13 ${-len + 2} 13 ${-len + 6} 11.4 ${-len + 9.6}`, '#ffffff', 1.3);
  }, ang);
}

function woodArm(c, pts, near) {
  part(c, tube(pts.slice(0, 2), [5.4, 4.4]), near ? WOOD.shirt : WOOD.shirtDark, near ? { shade: WOOD.shirtDark, hi: 0.3 } : {});
  part(c, tube(pts.slice(1), [3.8, 2.9]), near ? WOOD.skin : WOOD.shade);
}

function woodHand(c, [x, y]) {
  part(c, ell(x, y, 3.8, 3.6), WOOD.skin, { shade: WOOD.shade, hi: 0, sx: 1.2, sy: 1.6 });
}

function woodcutter(c, i) {
  // pernas
  [[[40, 58], [44, 70.6], false], [[30, 58], [27, 70.6], true]].forEach(([hip, foot, near]) => {
    part(c, tube([hip, foot], [5.4, 4]), near ? WOOD.jeans : WOOD.jeansDark, near ? { shade: WOOD.jeansDark, hi: 0.3 } : {});
    part(c, blob([[foot[0] - 4.4, foot[1] - 3], [foot[0] + 3, foot[1] - 3], [foot[0] + 9, foot[1]], [foot[0] + 9, foot[1] + 3.6], [foot[0] - 4.8, foot[1] + 3.6]], 0.6), '#6b3b24', { shade: '#45230f', hi: 0.3 });
  });
  if (i === 1) axe(c, 13, 66.6, -0.1, 27);
  // braço de trás
  const back = [[[46, 45], [53, 51], [50, 59]], [[46, 45], [53, 53], [45, 55]], [[46, 45], [54, 53], [46, 57]], [[47, 43], [58, 45], [61, 35]]][i];
  woodArm(c, back, false);
  if (i !== 2) woodHand(c, back[2]);
  // tronco com camisa xadrez
  const torso = blob([[24, 42], [35, 38], [47, 42], [50, 53], [46, 62], [34, 64], [23, 61], [21, 52]]);
  part(c, torso, WOOD.shirt, { shade: WOOD.shirtDark, hi: 0.3, sx: 3, sy: 3 });
  c.save();
  c.clip(torso);
  c.globalAlpha = 0.45;
  for (let x = 24; x < 52; x += 8) stroke(c, `M${x} 36 L${x} 66`, '#8f1f2d', 2.6);
  for (let y = 44; y < 66; y += 7) stroke(c, `M18 ${y} L52 ${y}`, '#8f1f2d', 2.6);
  c.restore();
  stroke(c, 'M27 41.4 L29 60 M45 41.4 L43 60', '#6b3b24', 3);
  stroke(c, 'M23 59.4 Q35 63 47 59.4', '#45230f', 3.6);
  part(c, path('M33 59 h6 v4.6 h-6 Z'), '#ffc933', { line: 0.8 });
  dot(c, 28.8, 57, 1.4, '#ffc933');
  dot(c, 43.2, 57, 1.4, '#ffc933');

  if (i === 0) axe(c, 40, 56, -0.92, 36);
  const faces = [
    { talk: 'smile' },
    { talk: 'flat', brows: [2.4, 0], look: [0.2, -1] },
    { eyes: 'happy', talk: 'grin', brows: [1.4, 1.4] },
    { talk: 'wavy', brows: [-1, 3.4], look: [-0.4, -0.5] }
  ];
  at(c, 35, 29 + (i === 2 ? 1 : 0), () => woodHead(c, faces[i]), [0, -0.1, 0.06, 0.14][i]);

  const front = [[[25, 45], [23, 57], [39, 55]], [[25, 45], [31, 57], [42, 43]], [[25, 45], [22, 58], [32, 61]], [[25, 45], [16, 52], [13, 60]]][i];
  if (i === 2) {
    // muda no torrão, segura com as duas mãos
    c.translate(0, 6);
    part(c, path('M30 53 L52 53 L49 63 Q41 66 33 63 Z'), '#c96a3c', { shade: '#94462a', hi: 0.35 });
    part(c, path('M29 50.6 h24 v4 h-24 Z'), '#e07d48', { shade: '#a8522e', hi: 0, line: 0.9 });
    stroke(c, 'M41 51 C40 46 42 42 41 37', '#1f7a4a', 2.4);
    [[41, 44, -2.6, 11], [41, 41, -0.5, 12], [41, 38, -1.7, 9]].forEach(([x, y, a, l]) => {
      at(c, x, y, () => {
        part(c, path(`M0 0 C${l * 0.3} ${-l * 0.45} ${l * 0.75} ${-l * 0.35} ${l} 0 C${l * 0.75} ${l * 0.35} ${l * 0.3} ${l * 0.45} 0 0 Z`), '#9bdc5a', { shade: '#3fae5a', hi: 0, line: 0.9, sx: 1, sy: 1.4 });
        stroke(c, `M0 0 L${l * 0.7} 0`, '#1f7a4a', 0.8);
      }, a);
    });
    woodHand(c, back[2].map((v, k) => (k ? v + 1 : v + 5)));
    c.translate(0, -6);
  }
  woodArm(c, front, true);
  woodHand(c, front[2]);
  if (i === 0) stroke(c, 'M37 53.6 l4 3', WOOD.shade, 1);
  if (i === 3) {
    const mark = path('M54 14 C54 7 65 7 64.4 13.6 C64 17.6 59.4 17.6 59.4 22');
    stroke(c, mark, INK, 5.4);
    stroke(c, mark, '#ffc933', 3);
    part(c, ell(59.4, 27.4, 2.2), '#ffc933', { line: 1.1 });
  }
}

// ---------- Retratos ----------
/** Ombros do busto, em coordenadas da cabeça (centro 0,0). */
function shoulders(c, color, shade, top = 13) {
  part(c, path(`M-24 ${top + 22} C-22 ${top + 4} -10 ${top - 1} 1 ${top} C12 ${top - 1} 23 ${top + 4} 25 ${top + 22} Z`), color, { shade, hi: 0.3, sx: 3, sy: 2.4 });
}

const PORTRAITS = {
  cirilo: {
    bg: ['#d9f6ff', '#4fb8e0'], scale: 1.75, cy: 55,
    bust(c, open) {
      shoulders(c, CIR.coat, CIR.coatDark, 13);
      part(c, blob([[-8, 13], [3, 12], [13, 14], [9, 20], [5, 18], [3, 25], [-1, 18], [-5, 19]], 0.7), CIR.white, { shade: CIR.whiteDark, hi: 0, line: 0.8 });
      stroke(c, 'M-11 17 Q-10 26 -12 34 M15 17 Q14 26 16 34', CIR.gold, 2);
      ciriloHead(c, { talk: open ? 'grin' : 'smile' });
    }
  },
  taina: {
    bg: ['#ffe9b8', '#ff9e6d'], scale: 1.85, cy: 50,
    bust(c, open) {
      shoulders(c, TAI.tunic, TAI.tunicDark, 14);
      part(c, path('M-4 10 L8 10 L9 17 L2 23 L-5 17 Z'), TAI.skin, { line: 0.8 });
      stroke(c, 'M-20 27 Q2 34 22 27', TAI.sand, 4);
      stroke(c, 'M-19 27.6 l4 -2 4 4 4 -3 4 4 4 -4 4 3 4 -4 4 3 4 -3', TAI.coral, 1.1);
      [[-6, 16.6], [-3, 19.6], [0.6, 21.6], [4.6, 21.8], [8.2, 20], [11, 17]].forEach(([x, y], k) => part(c, ell(x, y, 1.9), k % 2 ? '#3d1d16' : '#e0392b', { line: 0.6 }));
      tainaHead(c, { talk: open ? 'grin' : 'smile' });
    }
  },
  curupira: {
    bg: ['#c9f08a', '#2f8a55'], scale: 1.5, cy: 61,
    bust(c, open) {
      shoulders(c, '#c4824e', '#99582f', 12);
      [[-20, 20, 0.5], [22, 20, 2.6], [-13, 23, 1.1], [15, 23, 2.1], [1, 22, 1.57]].forEach(([x, y, a]) => at(c, x, y, () => part(c, path('M0 0 C4 -8 14 -7 18 0 C14 7 4 8 0 0 Z'), '#3fae5a', { shade: '#1f7a4a', hi: 0, line: 0.8 }), a));
      curupiraHead(c, { talk: open ? 'grin' : 'smile', phase: open ? 1.9 : 0 });
    }
  },
  saci: {
    bg: ['#fff0b0', '#ffac3d'], scale: 1.8, cy: 56,
    bust(c, open) {
      shoulders(c, '#8a5232', '#623620', 12);
      at(c, 0, 0, () => saciHead(c, { talk: open ? 'grin' : 'smirk', flop: 4 }));
    }
  },
  iara: {
    bg: ['#d9f6ff', '#1fa3c4'], scale: 1.9, cy: 46,
    bust(c, open) {
      iaraHairBack(c, { len: 36 });
      shoulders(c, '#bd7a4e', '#94552f', 13);
      [[-18, 24, -0.15], [21, 24, 3.3], [-11, 27, 0.2], [13, 27, 2.95]].forEach(([x, y, a]) => at(c, x, y, () => part(c, path('M0 0 C3 -8 12 -7 17 0 C12 7 3 8 0 0 Z'), '#3fae5a', { shade: '#1f7a4a', hi: 0, line: 0.8 }), a));
      [[-4, 18], [1, 19.6], [6, 18]].forEach(([x, y]) => dot(c, x, y, 1.4, '#f2ffff'));
      iaraHead(c, { talk: open ? 'talk' : 'smile' });
    }
  },
  boitata: {
    bg: ['#7a5ad0', '#1b1b4b'], scale: 0.96, cy: 50, cx: 43,
    bust(c, open) {
      part(c, tube([[-18, 46], [-10, 24], [-6, 6]], [19, 17, 16]), '#e8432a', { shade: '#a82329', hi: 0 });
      stroke(c, 'M-4 16 Q2 26 -2 40', '#ffd43b', 7);
      boitataHead(c, { talk: open, phase: open ? 1.2 : 0 });
    }
  }
};

function medallion(c, [light, dark]) {
  const g = c.createRadialGradient(36, 30, 4, 48, 48, 52);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  dot(c, 48, 48, 46, INK);
  dot(c, 48, 48, 43, g);
}

function frame(c) {
  stroke(c, ell(48, 48, 43), '#ffc933', 4.4);
  stroke(c, ell(48, 48, 40.8), INK, 1.2);
  stroke(c, ell(48, 48, 45.4), INK, 1.4);
  c.beginPath();
  c.arc(48, 48, 43, Math.PI * 1.05, Math.PI * 1.55);
  c.strokeStyle = '#fff0b0';
  c.lineWidth = 2;
  c.stroke();
}

function portrait(scene, who) {
  const { bg, scale, cx = 46, cy, bust } = PORTRAITS[who];
  sheet(scene, `portrait-${who}`, 96, 96, 2, {
    line: 0,
    draw(c, i) {
      medallion(c, bg);
      c.save();
      c.clip(ell(48, 48, 42));
      at(c, cx, cy, () => bust(c, i === 1), 0, scale);
      c.restore();
      frame(c);
    }
  });
}

export function bakeCharacters(scene) {
  sheet(scene, 'cirilo', 64, 80, 12, { draw: cirilo, line: 2.3 });
  sheet(scene, 'taina', 64, 84, 6, { draw: taina, line: 2.3 });
  sheet(scene, 'woodcutter', 72, 80, 4, { draw: woodcutter, line: 2.3 });
  Object.keys(PORTRAITS).forEach((who) => portrait(scene, who));
}
