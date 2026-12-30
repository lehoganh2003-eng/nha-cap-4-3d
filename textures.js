import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/** White horizontal lap siding (tấm ốp ngang trắng) */
export function createWhiteSidingTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eceee9';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const grad = ctx.createLinearGradient(0, y, 0, y + ph);
    grad.addColorStop(0.0, '#f4f5f2');
    grad.addColorStop(0.84, '#e7e9e4');
    grad.addColorStop(0.92, '#c8ccc6');
    grad.addColorStop(1.0, '#b0b5ae');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, ph);

    // subtle horizontal fiber noise
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let s = 0; s < 14; s++) {
      const sy = y + Math.random() * (ph - 8);
      ctx.fillRect(0, sy, 512, 1);
    }
    // subtle vertical seam offset
    const seamX = ((i * 197) + 90) % 512;
    ctx.fillStyle = 'rgba(130,136,130,0.18)';
    ctx.fillRect(seamX, y, 1.5, ph - 4);
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Dark charcoal horizontal base wainscot (tấm ốp chân tường xám đậm) */
export function createDarkWainscotTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b3f44';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const grad = ctx.createLinearGradient(0, y, 0, y + ph);
    grad.addColorStop(0.0, '#4a4f55');
    grad.addColorStop(0.82, '#3d4147');
    grad.addColorStop(0.92, '#24272b');
    grad.addColorStop(1.0, '#1e2125');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, ph);
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Vertical dark charcoal fluted cladding (lam sóng đứng xám đậm) */
export function createFlutedDarkTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const slats = 16;
  const sw = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * sw;
    const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
    grad.addColorStop(0.0, '#1b1d21');
    grad.addColorStop(0.18, '#2d3136');
    grad.addColorStop(0.28, '#464b52');
    grad.addColorStop(0.68, '#3b4046');
    grad.addColorStop(0.82, '#23262a');
    grad.addColorStop(1.0, '#181a1d');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, sw, 512);
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Fluted bump map */
export function createFlutedBumpTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  const slats = 16;
  const sw = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * sw;
    ctx.fillStyle = '#202020';
    ctx.fillRect(x, 0, sw, 128);
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(x + sw * 0.2, 0, sw * 0.6, 128);
  }
  return finalizeTexture(c, repeatX, repeatY, false);
}

/** Dark corrugated metal roof (tôn sóng xám đậm) */
export function createRoofMetalTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const ribs = 12;
  const rw = 512 / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    const grad = ctx.createLinearGradient(x, 0, x + rw, 0);
    grad.addColorStop(0.0, '#2a2e33');
    grad.addColorStop(0.15, '#3b4148');
    grad.addColorStop(0.24, '#50565f');
    grad.addColorStop(0.32, '#343940');
    grad.addColorStop(0.75, '#30353b');
    grad.addColorStop(1.0, '#25292e');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, rw, 512);
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Bright white architectural concrete courtyard with expansion joints (sân bê tông trắng chia ô) */
export function createConcreteYardTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eceee9';
  ctx.fillRect(0, 0, 512, 512);

  // subtle light-gray micro-aggregate speckles
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 0.6 + Math.random() * 1.8;
    const shade = 212 + Math.floor(Math.random() * 38);
    const alpha = 0.08 + Math.random() * 0.14;
    ctx.fillStyle = `rgba(${shade}, ${shade + 1}, ${shade - 1}, ${alpha})`;
    ctx.fillRect(x, y, r, r);
  }

  // very soft light mottling clouds
  for (let i = 0; i < 32; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rad = 28 + Math.random() * 76;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const dark = Math.random() > 0.5;
    g.addColorStop(0, dark ? 'rgba(182,186,184,0.11)' : 'rgba(248,250,247,0.18)');
    g.addColorStop(1, 'rgba(236,238,233,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // crisp light-gray expansion joint grid (2x2 slabs per tile)
  ctx.strokeStyle = 'rgba(135, 140, 145, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(1.5, 1.5, 509, 509);
  ctx.beginPath();
  ctx.moveTo(256, 0); ctx.lineTo(256, 512);
  ctx.moveTo(0, 256); ctx.lineTo(512, 256);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(259, 0); ctx.lineTo(259, 512);
  ctx.moveTo(0, 259); ctx.lineTo(512, 259);
  ctx.stroke();

  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Dark granite tile for porch and steps (đá granite xám đậm) */
export function createGraniteTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#484d52';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 2.2;
    const v = 50 + Math.floor(Math.random() * 75);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    ctx.fillRect(x, y, s, s);
  }

  // subtle tile lines
  ctx.strokeStyle = 'rgba(24,26,29,0.5)';
  ctx.lineWidth = 2;
  const cells = 2;
  const step = 512 / cells;
  for (let i = 0; i <= cells; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0); ctx.lineTo(i * step, 512);
    ctx.moveTo(0, i * step); ctx.lineTo(512, i * step);
    ctx.stroke();
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Grass ground outside the yard */
export function createGrassTexture(repeatX = 12, repeatY = 12) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e7d47';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 30 + Math.random() * 75;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? 'rgba(112,145,76,0.22)' : 'rgba(68,96,49,0.22)');
    g.addColorStop(1, 'rgba(94,125,71,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = 90 + Math.floor(Math.random() * 65);
    ctx.fillStyle = `rgba(${Math.floor(g * 0.72)}, ${g}, ${Math.floor(g * 0.52)}, 0.32)`;
    ctx.fillRect(x, y, 1.5, 4);
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Light plastered concrete wall for compound fence */
export function createFenceWallTexture(repeatX = 4, repeatY = 1) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfc9be';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 178 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.16)`;
    ctx.fillRect(x, y, 2, 2);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(90,86,78,0.12)');
  grad.addColorStop(0.15, 'rgba(0,0,0,0)');
  grad.addColorStop(0.85, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(70,66,58,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Warm outdoor WPC teak/walnut wood deck planks (sàn gỗ nhựa ngoài trời) */
export function createWoodDeckTexture(repeatX = 1, repeatY = 1) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const ph = 512 / planks;
  const tones = [
    ['#9c6b45', '#875936'],
    ['#94633e', '#7e5231'],
    ['#a3724b', '#8d5f3c'],
    ['#8d5e3a', '#774c2c']
  ];
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const [cTop, cBot] = tones[i % tones.length];
    const grad = ctx.createLinearGradient(0, y, 0, y + ph);
    grad.addColorStop(0.0, cTop);
    grad.addColorStop(0.86, cBot);
    grad.addColorStop(0.91, '#2b1d12');
    grad.addColorStop(1.0, '#1e140c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, ph);

    // subtle horizontal wood grain lines
    for (let g = 0; g < 18; g++) {
      const gy = y + 2 + Math.random() * (ph - 10);
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,224,189,0.08)' : 'rgba(42,24,12,0.12)';
      ctx.fillRect(0, gy, 512, 1 + Math.random() * 1.2);
    }
    // staggered butt joint
    const seamX = ((i * 173) + 64) % 512;
    ctx.fillStyle = 'rgba(30,20,12,0.55)';
    ctx.fillRect(seamX, y, 2, ph - 6);
  }
  return finalizeTexture(c, repeatX, repeatY, true);
}

/** Crisp pill sprite label for CAD annotations */
export function createLabelSprite(text, bgColor = 'rgba(15,23,42,0.88)', textColor = '#f8fafc', borderColor = 'rgba(255,255,255,0.28)', scaleH = 0.72) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 36;
  ctx.font = `700 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 28;
  const padY = 16;
  canvas.width = Math.ceil(metrics.width + padX * 2);
  canvas.height = Math.ceil(fontSize + padY * 2);

  // rounded rect
  const r = canvas.height / 2;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(3, 3, canvas.width - 6, canvas.height - 6, r - 3);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = `700 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(scaleH * aspect, scaleH, 1);
  sprite.renderOrder = 50;
  return sprite;
}
