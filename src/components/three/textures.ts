import type * as THREE from 'three';

type Three = typeof THREE;

/** A small deterministic random generator, so the Moon's face is the same every time. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A procedural lunar surface (equirectangular): pale highlands, dark maria
 * gathered on the near side, and scattered craters. In three's sphere
 * mapping, u = 0.25 faces the camera.
 */
export function moonTexture(T: Three): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const rand = seeded(777);

  g.fillStyle = '#b9b4a8';
  g.fillRect(0, 0, w, h);
  // Highland mottling
  for (let i = 0; i < 2600; i++) {
    const v = 150 + Math.floor(rand() * 70);
    g.fillStyle = `rgba(${v},${v - 4},${v - 12},0.18)`;
    g.beginPath();
    g.arc(rand() * w, rand() * h, 2 + rand() * 10, 0, Math.PI * 2);
    g.fill();
  }
  // Maria: soft dark basins on the near side (u ≈ 0.1–0.42), a little north of the equator.
  const maria: Array<[number, number, number, number]> = [
    [0.2, 0.36, 0.07, 0.09], [0.27, 0.42, 0.06, 0.07], [0.31, 0.33, 0.045, 0.05], [0.16, 0.47, 0.06, 0.12],
    [0.34, 0.5, 0.05, 0.06], [0.23, 0.55, 0.04, 0.05], [0.12, 0.38, 0.05, 0.08], [0.36, 0.41, 0.03, 0.04],
  ];
  for (const [u, v, ru, rv] of maria) {
    const cx = u * w;
    const cy = v * h;
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(ru * w, rv * h));
    grad.addColorStop(0, 'rgba(70,70,74,0.85)');
    grad.addColorStop(0.7, 'rgba(78,78,82,0.55)');
    grad.addColorStop(1, 'rgba(90,90,94,0)');
    g.fillStyle = grad;
    g.save();
    g.translate(cx, cy);
    g.scale(ru * w, rv * h);
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.restore();
    g.fill();
  }
  // Craters: a dark floor and a bright rim, smaller towards the poles where the map stretches.
  for (let i = 0; i < 520; i++) {
    const x = rand() * w;
    const y = h * 0.08 + rand() * h * 0.84;
    const r = (1.5 + Math.pow(rand(), 3) * 16) * Math.sin((y / h) * Math.PI);
    g.fillStyle = 'rgba(60,58,56,0.35)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(235,230,218,0.35)';
    g.lineWidth = Math.max(0.6, r * 0.25);
    g.beginPath();
    g.arc(x - r * 0.15, y - r * 0.15, r, Math.PI * 0.9, Math.PI * 1.9);
    g.stroke();
  }
  // Tycho's rays, faintly, in the south.
  const tx = 0.23 * w;
  const ty = 0.72 * h;
  g.strokeStyle = 'rgba(240,236,226,0.12)';
  g.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    g.beginPath();
    g.moveTo(tx, ty);
    g.lineTo(tx + Math.cos(a) * (60 + rand() * 160), ty + Math.sin(a) * (30 + rand() * 80));
    g.stroke();
  }

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** A text label (a glyph or a short word) as a sprite texture. */
export function labelTexture(T: Three, text: string, color: string, px = 96): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = px * 2;
  canvas.height = px;
  const g = canvas.getContext('2d')!;
  g.font = `${Math.round(px * 0.62)}px "Cormorant Garamond", Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.85)';
  g.shadowBlur = px * 0.12;
  g.fillStyle = color;
  g.fillText(text, px, px * 0.54);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

/** A soft round glow, for the Sun. */
export function glowTexture(T: Three, color: string): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const g = canvas.getContext('2d')!;
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, color);
  grad.addColorStop(0.25, color.replace(/[\d.]+\)$/, '0.45)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
