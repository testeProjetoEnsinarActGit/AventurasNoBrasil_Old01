// Roteiro e composição dos slides (design.md §12).
// Atores: x = centro, y = pés (ou base da camada), em coordenadas lógicas de tela.
// silhouette: vulto escuro. tile: [largura, altura] repete a textura.

const hero = (x, y, anim = 'cirilo-idle', scale = 2.4) => ({ tex: 'cirilo', anim, x, y, scale });
const who = (tex, anim, x, y, scale = 2.2, flip = false) => ({ tex, anim, x, y, scale, flip });
const layer = (tex, y, extra) => ({ tex, x: 427, y, ...extra });
// Camada com chão na cor da sua base, para o céu não reaparecer embaixo dela.
const BASE = { city: 0x1d4f48, jungle: 0x152e44, mountains: 0x4c3a78, palms: 0xe4c184 };
const land = (tex, y = 400) => [{ fill: BASE[tex], y: y - 4 }, layer(tex, y)];

export const SLIDES = {
  intro: [
    {
      bg: 'sky-day', move: 'zoomIn',
      actors: [layer('sea-far', 480, { scale: 2 }), layer('deck', 430), hero(427, 326)],
      text: 'Este é Cirilo Idelfonso Salvador, um jovem curioso que faz mil perguntas e nunca foge de uma boa aventura!'
    },
    {
      bg: 'sky-dusk', move: 'panRight',
      actors: [...land('city'), hero(150, 328, 'cirilo-idle', 2)],
      text: 'Contam os marinheiros que, na foz do grande rio Amazonas, existe uma Cidade do Ouro. Será que é verdade?'
    },
    {
      bg: 'sky-day', move: 'panLeft',
      actors: [layer('clouds', 160), layer('sea-far', 456, { scale: 1.6 }), { tex: 'ship', x: 427, y: 320, scale: 1.2 }, layer('wave', 348, { tile: [854, 40] })],
      text: 'Cirilo arrumou a mala, subiu na caravela e atravessou o mar, com vento na vela e frio na barriga.'
    },
    {
      bg: 'sky-dusk', move: 'zoomOut',
      actors: [
        ...land('jungle'),
        { ...who('mula', 'mula-trot', 180, 310, 1.6), silhouette: true },
        { ...who('boitata', 'boitata-idle', 450, 210, 1.2), silhouette: true },
        { ...who('boto', 'boto-swim', 690, 300, 1.8, true), silhouette: true }
      ],
      text: 'Dizem que a mata é cheia de criaturas misteriosas... Que vultos serão esses ao anoitecer?'
    },
    {
      bg: 'sky-day', move: 'zoomIn',
      actors: [
        layer('hills', 290), layer('sea-far', 340), layer('sand', 480, { tile: [854, 180] }),
        { tex: 'ship', x: 190, y: 290, scale: 0.8 }, { tex: 'palm', x: 720, y: 320, scale: 1.2 },
        hero(430, 326, 'cirilo-cheer')
      ],
      text: 'Terra à vista! Cirilo pisa na areia da praia. A grande aventura vai começar!'
    }
  ],
  afterBeach: [
    {
      bg: 'sky-day', move: 'zoomIn',
      actors: [...land('jungle'), who('curupira', 'curupira-cheer', 560, 322, 2.6, true), hero(270, 322)],
      text: 'Curupira: “Caranguejos no mangue e mudas na terra! A mata agradece, Cirilo. Você sabe cuidar dela.”'
    },
    {
      bg: 'sky-dusk', move: 'panRight',
      actors: [...land('palms'), who('taina', 'taina-talk', 560, 322, 2.6, true), hero(270, 322)],
      text: 'Tainá, navegadora e cartógrafa, conhece o caminho. Ela propõe: “Eu levo meus mapas, você conta histórias do mar. Parceiros?”'
    }
  ],
  afterAbyss: [
    {
      bg: 'sky-dusk', move: 'zoomOut',
      actors: [...land('mountains'), who('saci', 'saci-cheer', 540, 322, 2.6, true), hero(290, 322, 'cirilo-cheer')],
      text: 'O Saci solta uma gargalhada: “Você pensa rápido, hein? Toma sua bússola de volta!” E some num redemoinho.'
    },
    {
      bg: 'sky-day', move: 'panLeft',
      actors: [
        layer('sea-far', 456, { scale: 1.6 }), { tex: 'lily', x: 450, y: 318, scale: 1.8 }, { tex: 'flower', x: 450, y: 270, scale: 1.4 },
        who('taina', 'taina-talk', 220, 326, 2.4), hero(680, 326, 'cirilo-idle', 2.2)
      ],
      text: 'Tainá mostra o rio: “Conta a lenda que uma moça quis alcançar a lua e virou vitória-régia, a estrela das águas.”'
    }
  ],
  afterRiver: [
    {
      bg: 'sky-day', move: 'zoomIn',
      actors: [
        layer('jungle', 340), layer('sea-far', 456, { scale: 1.6 }),
        who('iara', 'iara-wave', 420, 322), who('boto', 'boto-swim', 660, 310, 2, true), hero(170, 326, 'cirilo-cheer', 2.2)
      ],
      text: 'A Iara acena e o Boto dá um salto: “Quem guia a canoa com calma pode passar!” O rio se abre.'
    },
    {
      bg: 'sky-night', move: 'panRight',
      actors: [...land('jungle'), who('mula', 'mula-trot', 580, 322, 2.2), who('taina', 'taina-idle', 320, 322), hero(160, 322, 'cirilo-idle', 2.2)],
      text: 'Já é noite. A Mula sem Cabeça chega trotando, com sua chama alegre, e ilumina a trilha até o templo.'
    }
  ],
  ending: [
    {
      bg: 'sky-dusk', move: 'zoomIn',
      actors: [...land('city'), { tex: 'gate', frame: 1, x: 427, y: 326, scale: 1.6 }, who('boitata', 'boitata-idle', 652, 270, 0.9), hero(230, 326)],
      text: 'O grande portão se abre! Lá dentro, a Cidade do Ouro brilha como mil vaga-lumes.'
    },
    {
      bg: 'sky-day', move: 'panRight',
      actors: [...land('city'), who('curupira', 'curupira-talk', 190, 326, 2), who('taina', 'taina-talk', 660, 326, 2, true)],
      text: 'Mas o maior tesouro não é o ouro: são os saberes guardados ali, sobre as águas, as plantas e as estrelas.'
    },
    {
      bg: 'sky-dusk', move: 'zoomOut',
      actors: [...land('city'), hero(427, 326)],
      text: 'Cirilo pensa um pouco e decide: “Não vou levar nada. Quero aprender e cuidar para que tudo continue aqui.”'
    },
    {
      bg: 'map-bg', move: 'zoomIn',
      actors: [
        who('boitata', 'boitata-idle', 427, 158, 0.9),
        who('saci', 'saci-cheer', 150, 326, 1.9), who('curupira', 'curupira-cheer', 286, 326, 1.9),
        hero(427, 326, 'cirilo-cheer', 2.2), who('taina', 'taina-cheer', 562, 326, 2, true), who('iara', 'iara-wave', 696, 326, 1.5, true)
      ],
      text: 'Tainá desenha um novo mapa, com todos os amigos. E essa história, agora, também é sua. Fim!'
    }
  ]
};
