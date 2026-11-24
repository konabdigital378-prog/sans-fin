import * as THREE from 'three';

export interface CityTextureSet {
  grass: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  facade: THREE.CanvasTexture;
  facadeEmissive: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particle: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCityTextures(maxAnisotropy: number): CityTextureSet {
  const grass = makeGrassTexture(maxAnisotropy);
  const asphalt = makeAsphaltTexture(maxAnisotropy);
  const sidewalk = makeSidewalkTexture(maxAnisotropy);
  const crosswalk = makeCrosswalkTexture(maxAnisotropy);
  const { colorMap: facade, emissiveMap: facadeEmissive } = makeFacadeTextures(maxAnisotropy);
  const contactShadow = makeContactShadowTexture();
  const particle = makeParticleTexture();

  return {
    grass,
    asphalt,
    sidewalk,
    crosswalk,
    facade,
    facadeEmissive,
    contactShadow,
    particle,
    dispose: () => {
      grass.dispose();
      asphalt.dispose();
      sidewalk.dispose();
      crosswalk.dispose();
      facade.dispose();
      facadeEmissive.dispose();
      contactShadow.dispose();
      particle.dispose();
    },
  };
}

function makeGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3a7a36';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle manicured lawn stripes
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 32, 512);
  }

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random();
    ctx.fillStyle = r > 0.66 ? '#4e9445' : r > 0.33 ? '#2f682b' : '#5ca350';
    ctx.fillRect(x, y, 2, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#252a34';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tire wear bands
  ctx.fillStyle = 'rgba(15, 18, 25, 0.25)';
  ctx.fillRect(108, 0, 44, 512);
  ctx.fillRect(190, 0, 44, 512);
  ctx.fillRect(280, 0, 44, 512);
  ctx.fillRect(362, 0, 44, 512);

  // Fine mineral aggregate noise
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp outer edge lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.fillRect(16, 0, 8, 512);
  ctx.fillRect(488, 0, 8, 512);

  // Dashed center line
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(250, 24, 12, 160);
  ctx.fillRect(250, 280, 12, 160);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeSidewalkTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#a3b1c2';
  ctx.fillRect(0, 0, 512, 512);

  // Granite / stone speckle
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 2);
  }

  // Tile bevel joints
  for (let x = 0; x <= 512; x += 128) {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, 0);
    ctx.lineTo(x + 3, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + 3);
    ctx.lineTo(512, y + 3);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeCrosswalkTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 40;
    ctx.fillRect(x, 12, 24, 232);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeFacadeTextures(anisotropy: number): {
  colorMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 512;
  const cCtx = cCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 512;
  eCanvas.height = 512;
  const eCtx = eCanvas.getContext('2d')!;

  // Architectural limestone/metal cladding base
  cCtx.fillStyle = '#d1d9e4';
  cCtx.fillRect(0, 0, 512, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 512);

  // Subtle horizontal floor spandrel bands
  cCtx.fillStyle = '#94a3b8';
  for (let y = 0; y < 512; y += 128) {
    cCtx.fillRect(0, y, 512, 12);
  }

  const cols = 4;
  const rows = 4;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 16;
      const wy = r * cellH + 20;
      const ww = cellW - 32;
      const wh = cellH - 36;

      // Dark anodized aluminum frame
      cCtx.fillStyle = '#1e293b';
      cCtx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      const lit = Math.random() > 0.32;
      // Sky-reflective curtain-wall gradient inside window
      const glassGrad = cCtx.createLinearGradient(wx, wy, wx, wy + wh);
      if (lit) {
        glassGrad.addColorStop(0, '#bae6fd');
        glassGrad.addColorStop(0.55, '#7dd3fc');
        glassGrad.addColorStop(1, '#fef3c7');
      } else {
        glassGrad.addColorStop(0, '#334155');
        glassGrad.addColorStop(0.6, '#1e293b');
        glassGrad.addColorStop(1, '#0f172a');
      }
      cCtx.fillStyle = glassGrad;
      cCtx.fillRect(wx, wy, ww, wh);

      // Diagonal specular glass glint
      cCtx.fillStyle = 'rgba(255,255,255,0.22)';
      cCtx.beginPath();
      cCtx.moveTo(wx + 4, wy + 4);
      cCtx.lineTo(wx + ww * 0.45, wy + 4);
      cCtx.lineTo(wx + 4, wy + wh * 0.55);
      cCtx.closePath();
      cCtx.fill();

      // Center window mullion
      cCtx.fillStyle = '#334155';
      cCtx.fillRect(wx + ww / 2 - 2, wy, 4, wh);

      if (lit) {
        eCtx.fillStyle = '#fde68a';
        eCtx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = anisotropy;

  const emissiveMap = new THREE.CanvasTexture(eCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = anisotropy;

  return { colorMap, emissiveMap };
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 15, 28, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 15, 28, 0.22)');
  grad.addColorStop(1, 'rgba(10, 15, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makeParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}
