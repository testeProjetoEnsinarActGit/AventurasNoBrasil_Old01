// Base de todas as cenas: câmera, transições, overlays e alvos tocáveis.
import { Phaser } from '../phaser.js';
import { W, RENDER_SCALE } from '../constants.js';
import { dur } from './flags.js';
import { smoothDamp } from '../logic/motion.js';

/** Retângulo do objeto em coordenadas lógicas de TELA (desconta o scroll). */
export function screenRect(scene, obj) {
  const m = obj.getWorldTransformMatrix();
  let root = obj;
  let visible = obj.visible;
  while (root.parentContainer) {
    root = root.parentContainer;
    visible = visible && root.visible;
  }
  const cam = scene.cameras.main;
  const w = obj.width * Math.abs(m.scaleX);
  const h = obj.height * Math.abs(m.scaleY);
  return {
    x: m.tx - w * (obj.originX ?? 0.5) - cam.scrollX * root.scrollFactorX,
    y: m.ty - h * (obj.originY ?? 0.5) - cam.scrollY * root.scrollFactorY,
    w,
    h,
    visible
  };
}

export default class BaseScene extends Phaser.Scene {
  constructor(key) {
    super(key);
  }

  /** Chame no início de create(). Reinicia o estado por execução. */
  setupCamera() {
    this._targets = new Map();
    this._leaving = false;
    this._camVel = 0;
    this.dialogOpen = false;
    this.uiEvent = null;
    const cam = this.cameras.main;
    cam.setOrigin(0, 0).setZoom(RENDER_SCALE).setScroll(0, 0);
    // Overlays (com data.from) não escurecem a cena de baixo.
    if (!this.sys.settings.data?.from) cam.fadeIn(dur(250));
  }

  /** Porte de cenario.cs. */
  followX(targetX, worldW, dtSec) {
    const cam = this.cameras.main;
    const next = smoothDamp(cam.scrollX, targetX - W * 0.4, this._camVel, 0.25, dtSec);
    this._camVel = next.vel;
    cam.scrollX = Phaser.Math.Clamp(next.value, 0, Math.max(0, worldW - W));
  }

  go(key, data = {}) {
    if (this._leaving) return;
    this._leaving = true;
    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      for (const s of this.scene.manager.scenes) {
        if (s !== this && (s.sys.isActive() || s.sys.isPaused())) this.scene.stop(s.sys.settings.key);
      }
      this.scene.start(key, { ...data });
    });
    cam.fadeOut(dur(250));
  }

  openOverlay(key, data = {}) {
    if (this._leaving) return;
    this.scene.pause();
    this.scene.launch(key, { ...data, from: this.sys.settings.key });
    this.scene.bringToTop(key);
  }

  closeOverlay(result) {
    if (this._leaving) return;
    this._leaving = true;
    const from = this.sys.settings.data?.from;
    if (from && this.scene.isPaused(from)) this.scene.resume(from, result);
    this.scene.stop();
  }

  onShutdown(fn) {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, fn);
  }

  target(name, obj) {
    this._targets ??= new Map();
    this._targets.set(name, obj);
    obj.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (this._targets.get(name) === obj) this._targets.delete(name);
    });
    return obj;
  }

  targetRects() {
    const out = {};
    for (const [name, obj] of this._targets ?? []) {
      if (!obj.scene) continue;
      const { x, y, w, h, visible } = screenRect(this, obj);
      out[name] = { x, y, w, h, enabled: visible && (obj.enabled ?? obj.input?.enabled ?? true) };
    }
    return out;
  }

  getTestState() {
    return {};
  }
}
