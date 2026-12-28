// Porte de cenario.cs (SmoothDamp) e ondas.cs (vaivém), sem deriva.

/** Fórmula do Mathf.SmoothDamp do Unity, sem ultrapassar o alvo. */
export function smoothDamp(current, target, vel, smoothTime, dtSec) {
  if (dtSec <= 0) return { value: current, vel };
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dtSec;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (vel + omega * change) * dtSec;
  let newVel = (vel - omega * temp) * exp;
  let value = target + (change + temp) * exp;
  if (target - current > 0 === value > target) {
    value = target;
    newVel = 0;
  }
  return { value, vel: newVel };
}

/** Vai à esquerda até -amplitude e volta a 0 a cada período. Depende só do tempo. */
export function waveOffset(tMs, periodMs, amplitude) {
  const phase = (tMs % periodMs) / periodMs;
  return (-amplitude * (1 - Math.cos(2 * Math.PI * phase))) / 2;
}

export function jumpHeight(phys) {
  return (phys.JUMP * phys.JUMP) / (2 * phys.GRAVITY);
}

export function airTime(phys) {
  return (2 * phys.JUMP) / phys.GRAVITY;
}

/** gapPx = vão entre bordas. dyUpPx > 0 = destino mais alto. */
export function canReach(gapPx, dyUpPx, phys) {
  const disc = phys.JUMP * phys.JUMP - 2 * phys.GRAVITY * dyUpPx;
  if (disc < 0) return false;
  const t = (phys.JUMP + Math.sqrt(disc)) / phys.GRAVITY;
  return gapPx <= phys.SPEED * t + phys.BODY_W;
}

/** Alcance máximo entre bordas no plano, com coyote. */
export function maxSkip(phys) {
  return phys.SPEED * (airTime(phys) + phys.COYOTE_MS / 1000) + phys.BODY_W;
}
