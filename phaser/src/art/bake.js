// Arte por código: desenha com Graphics e gera a textura em resolução 2 (1 em Canvas).
import { Phaser } from '../phaser.js';
import { C, RENDER_SCALE } from '../constants.js';

export const texScale = (scene) => (scene.game.renderer.type === Phaser.WEBGL ? RENDER_SCALE : 1);

export function bakeSheet(scene, key, w, h, frames, draw /* (g, i) => void */) {
  if (scene.textures.exists(key)) return;
  const S = texScale(scene);
  const g = scene.make.graphics({ lineJoin: 'round' }, false);
  g.setScale(S);
  for (let i = 0; i < frames; i++) {
    g.save();
    g.translateCanvas(i * w, 0);
    draw(g, i);
    g.restore();
  }
  g.generateTexture(key, w * frames * S, h * S);
  g.destroy();
  applyFrames(scene, key, w, h, frames, S);
}

/** Marca a resolução e registra os quadros com tamanho lógico. */
export function applyFrames(scene, key, w, h, frames, S) {
  const t = scene.textures.get(key);
  t.source[0].resolution = S;
  if (frames === 1) logical(t.get('__BASE'), w, h);
  else for (let i = 0; i < frames; i++) logical(t.add(i, 0, i * w * S, 0, w * S, h * S), w, h);
}

function logical(f, w, h) { // tamanho lógico; o corte continua em pixels de textura
  f.width = w; f.height = h; f.halfWidth = Math.floor(w / 2); f.halfHeight = Math.floor(h / 2);
  f.centerX = Math.floor(w / 2); f.centerY = Math.floor(h / 2);
  f.data.sourceSize.w = w; f.data.sourceSize.h = h;
}

/** Forma orgânica por Spline sobre os pontos [[x,y], ...]. */
export function smoothBlob(g, points, { fill, stroke, width = 3, closed = true } = {}) {
  // Fechada: um vizinho antes e dois depois dão a tangente certa na emenda.
  const n = points.length;
  const list = closed ? [points[n - 1], ...points, points[0], points[1]] : points;
  const spline = new Phaser.Curves.Spline(list.map(([x, y]) => new Phaser.Math.Vector2(x, y)));
  const all = spline.getPoints((list.length - 1) * 8);
  const path = closed ? all.slice(8, 8 * (n + 1) + 1) : all;
  if (fill !== undefined) g.fillStyle(fill).fillPoints(path, closed);
  if (stroke !== undefined) g.lineStyle(width, stroke).strokePoints(path, closed, closed);
}

/** drawFn(g, mode) desenha a forma; é chamada para preencher ('fill') e contornar ('stroke'). */
export function outlined(g, fill, drawFn, width = 3) {
  g.lineStyle(width * 2, C.ink);
  drawFn(g, 'stroke');
  g.fillStyle(fill);
  drawFn(g, 'fill');
}
