import * as THREE from 'three';

export interface CityTextureSet {
  grass: THREE.CanvasTexture;
  laterite: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  banco: THREE.CanvasTexture;
  stucco: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  standingSeam: THREE.CanvasTexture;
  brickFence: THREE.CanvasTexture;
  palmBark: THREE.CanvasTexture;
  corrugated: THREE.CanvasTexture;
  waxFabric: THREE.CanvasTexture;
  facade: THREE.CanvasTexture;
  facadeEmissive: THREE.CanvasTexture;
  modernGlass: THREE.CanvasTexture;
  modernGlassEmissive: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particle: THREE.CanvasTexture;
  snowflake: THREE.CanvasTexture;
  fogPuff: THREE.CanvasTexture;
  skinPoreBump: THREE.CanvasTexture;
  carbonFiber: THREE.CanvasTexture;
  leatherGrain: THREE.CanvasTexture;
  fabricWeave: THREE.CanvasTexture;
  riverWater: THREE.CanvasTexture;
  billboards: THREE.CanvasTexture[];
  dispose: () => void;
}

export function createCityTextures(maxAnisotropy: number): CityTextureSet {
  const grass = makeSavannaGrassTexture(maxAnisotropy);
  const laterite = makeLateriteTexture(maxAnisotropy);
  const asphalt = makeAsphaltTexture(maxAnisotropy);
  const sidewalk = makeSidewalkTexture(maxAnisotropy);
  const crosswalk = makeCrosswalkTexture(maxAnisotropy);
  const banco = makeBancoTexture(maxAnisotropy);
  const stucco = makeStuccoTexture(maxAnisotropy);
  const stuccoBump = makeStuccoBumpTexture(maxAnisotropy);
  const terracotta = makeTerracottaRoofTexture(maxAnisotropy);
  const standingSeam = makeStandingSeamRoofTexture(maxAnisotropy);
  const brickFence = makeBrickFenceTexture(maxAnisotropy);
  const palmBark = makePalmBarkTexture(maxAnisotropy);
  const corrugated = makeCorrugatedRoofTexture(maxAnisotropy);
  const waxFabric = makeWaxFabricTexture(maxAnisotropy);
  const { colorMap: facade, emissiveMap: facadeEmissive } = makeFacadeTextures(maxAnisotropy);
  const { colorMap: modernGlass, emissiveMap: modernGlassEmissive } = makeModernGlassTextures(maxAnisotropy);
  const contactShadow = makeContactShadowTexture();
  const particle = makeParticleTexture();
  const snowflake = makeSnowflakeTexture();
  const fogPuff = makeFogPuffTexture();
  const skinPoreBump = makeSkinPoreBumpTexture(maxAnisotropy);
  const carbonFiber = makeCarbonFiberTexture(maxAnisotropy);
  const leatherGrain = makeLeatherGrainTexture(maxAnisotropy);
  const fabricWeave = makeFabricWeaveTexture(maxAnisotropy);
  const riverWater = makeRiverWaterTexture(maxAnisotropy);
  const billboards = makeBillboardTextures(maxAnisotropy);

  return {
    grass,
    laterite,
    asphalt,
    sidewalk,
    crosswalk,
    banco,
    stucco,
    stuccoBump,
    terracotta,
    standingSeam,
    brickFence,
    palmBark,
    corrugated,
    waxFabric,
    facade,
    facadeEmissive,
    modernGlass,
    modernGlassEmissive,
    contactShadow,
    particle,
    snowflake,
    fogPuff,
    skinPoreBump,
    carbonFiber,
    leatherGrain,
    fabricWeave,
    riverWater,
    billboards,
    dispose: () => {
      grass.dispose();
      laterite.dispose();
      asphalt.dispose();
      sidewalk.dispose();
      crosswalk.dispose();
      banco.dispose();
      stucco.dispose();
      stuccoBump.dispose();
      terracotta.dispose();
      standingSeam.dispose();
      brickFence.dispose();
      palmBark.dispose();
      corrugated.dispose();
      waxFabric.dispose();
      facade.dispose();
      facadeEmissive.dispose();
      modernGlass.dispose();
      modernGlassEmissive.dispose();
      contactShadow.dispose();
      particle.dispose();
      snowflake.dispose();
      fogPuff.dispose();
      skinPoreBump.dispose();
      carbonFiber.dispose();
      leatherGrain.dispose();
      fabricWeave.dispose();
      riverWater.dispose();
      billboards.forEach((b) => b.dispose());
    },
  };
}

function makeSavannaGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4e7535';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(148, 92, 52, 0.28)');
    g.addColorStop(1, 'rgba(148, 92, 52, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 7500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random();
    ctx.fillStyle = r > 0.65 ? '#689347' : r > 0.35 ? '#3f6329' : '#7ea24e';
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

function makeLateriteTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ae613a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random();
    ctx.fillStyle = r > 0.66 ? '#c17349' : r > 0.33 ? '#924c2b' : '#cf8456';
    ctx.fillRect(x, y, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeBancoTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c47e52';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(90, 48, 24, 0.14)' : 'rgba(245, 200, 160, 0.11)';
    ctx.fillRect(0, y, 512, 6);
  }
  for (let i = 0; i < 5500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(110, 58, 30, 0.18)' : 'rgba(235, 185, 140, 0.16)';
    ctx.fillRect(x, y, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeStuccoTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f3efe9';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.12)';
    ctx.fillRect(x, y, 3, 2);
  }
  // Subtle architectural reveal lines
  ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(0, y, 512, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeStuccoBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 105 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeTerracottaRoofTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#a84427';
  ctx.fillRect(0, 0, 512, 512);

  const tileW = 32;
  const tileH = 42;
  for (let row = 0; row * tileH < 512; row++) {
    const y = row * tileH;
    // Shadow band under tile lip
    ctx.fillStyle = 'rgba(42, 14, 7, 0.45)';
    ctx.fillRect(0, y + tileH - 6, 512, 6);

    for (let col = 0; col * tileW < 512; col++) {
      const x = col * tileW + (row % 2 === 0 ? 0 : tileW / 2);
      const grad = ctx.createLinearGradient(x, y, x + tileW, y);
      const tint = (row * 7 + col * 13) % 3;
      const baseLight = tint === 0 ? '#d2623c' : tint === 1 ? '#c25130' : '#b44829';
      grad.addColorStop(0, '#6e2614');
      grad.addColorStop(0.45, baseLight);
      grad.addColorStop(0.85, '#8e341c');
      grad.addColorStop(1, '#581d0e');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, tileW - 1, tileH - 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeStandingSeamRoofTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 24) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 4, 0, 3, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeBrickFenceTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  const bh = 24;
  const bw = 56;
  for (let row = 0; row * bh < 256; row++) {
    const offset = (row % 2) * (bw / 2);
    for (let col = -1; col * bw < 256; col++) {
      const shade = 200 + ((row * 17 + col * 31) % 34);
      ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 18})`;
      ctx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = anisotropy;
  return tex;
}

function makePalmBarkTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7c5c43';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = 'rgba(54, 34, 20, 0.45)';
    ctx.fillRect(0, y, 128, 4);
    ctx.fillStyle = 'rgba(176, 140, 108, 0.22)';
    ctx.fillRect(0, y + 5, 128, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeCorrugatedRoofTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < 256; x += 16) {
    const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 16, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

export function makeWaxFabricTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const cx = x + step / 2;
      const cy = y + step / 2;

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, y + 4);
      ctx.lineTo(x + step - 4, cy);
      ctx.lineTo(cx, y + step - 4);
      ctx.lineTo(x + 4, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tire wear tracks on both traffic lanes
  const leftLane = ctx.createLinearGradient(80, 0, 210, 0);
  leftLane.addColorStop(0, 'rgba(15, 18, 24, 0)');
  leftLane.addColorStop(0.5, 'rgba(15, 18, 24, 0.34)');
  leftLane.addColorStop(1, 'rgba(15, 18, 24, 0)');
  ctx.fillStyle = leftLane;
  ctx.fillRect(80, 0, 130, 512);

  const rightLane = ctx.createLinearGradient(300, 0, 430, 0);
  rightLane.addColorStop(0, 'rgba(15, 18, 24, 0)');
  rightLane.addColorStop(0.5, 'rgba(15, 18, 24, 0.34)');
  rightLane.addColorStop(1, 'rgba(15, 18, 24, 0)');
  ctx.fillStyle = rightLane;
  ctx.fillRect(300, 0, 130, 512);

  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 28 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v + 2},${v + 2},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp concrete gutter edge lines + white road shoulder stripes
  ctx.fillStyle = 'rgba(160, 150, 135, 0.45)';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
  ctx.fillRect(22, 0, 7, 512);
  ctx.fillRect(483, 0, 7, 512);

  // Crisp double-amber dashed center line
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(247, 20, 7, 170);
  ctx.fillRect(258, 20, 7, 170);
  ctx.fillRect(247, 276, 7, 170);
  ctx.fillRect(258, 276, 7, 170);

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
  ctx.fillStyle = '#d4c8b8';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random() > 0.5 ? 'rgba(255,250,240,0.14)' : 'rgba(100,85,70,0.12)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 2);
  }

  for (let x = 0; x <= 512; x += 128) {
    ctx.strokeStyle = '#a39582';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.strokeStyle = '#a39582';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeCrosswalkTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 40;
    ctx.fillRect(x, 10, 24, 236);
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

  cCtx.fillStyle = '#ece6de';
  cCtx.fillRect(0, 0, 512, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 512);

  // Architectural floor concrete ledges
  cCtx.fillStyle = '#b7aea2';
  for (let y = 0; y < 512; y += 128) {
    cCtx.fillRect(0, y, 512, 10);
  }

  const cols = 4;
  const rows = 4;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 18;
      const wy = r * cellH + 22;
      const ww = cellW - 36;
      const wh = cellH - 40;

      // Window frame & stone sill
      cCtx.fillStyle = '#1e293b';
      cCtx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      cCtx.fillStyle = '#94a3b8';
      cCtx.fillRect(wx - 6, wy + wh + 2, ww + 12, 5);

      const lit = (r * 3 + c * 5) % 3 !== 0;
      const grad = cCtx.createLinearGradient(wx, wy, wx, wy + wh);
      if (lit) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(1, '#f59e0b');
      } else {
        grad.addColorStop(0, '#334155');
        grad.addColorStop(1, '#0f172a');
      }
      cCtx.fillStyle = grad;
      cCtx.fillRect(wx, wy, ww, wh);

      // Diagonal glass sky glint
      cCtx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      cCtx.beginPath();
      cCtx.moveTo(wx, wy);
      cCtx.lineTo(wx + ww * 0.55, wy);
      cCtx.lineTo(wx, wy + wh * 0.55);
      cCtx.closePath();
      cCtx.fill();

      // Mullion crossbars
      cCtx.fillStyle = '#334155';
      cCtx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      cCtx.fillRect(wx, wy + wh * 0.52, ww, 3);

      if (lit) {
        eCtx.fillStyle = '#fbbf24';
        eCtx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
        eCtx.fillRect(wx, wy + wh * 0.52, ww, 3);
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

function makeModernGlassTextures(anisotropy: number): {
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

  cCtx.fillStyle = '#1e293b';
  cCtx.fillRect(0, 0, 512, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 512);

  const cols = 4;
  const rows = 4;
  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c * cw + 6;
      const py = r * ch + 8;
      const pw = cw - 12;
      const ph = ch - 16;

      const grad = cCtx.createLinearGradient(px, py, px + pw, py + ph);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.55, '#0369a1');
      grad.addColorStop(1, '#0f172a');
      cCtx.fillStyle = grad;
      cCtx.fillRect(px, py, pw, ph);

      // Subtle architectural spandrel & reflection streak
      cCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      cCtx.fillRect(px + 6, py + 6, pw * 0.28, ph - 12);

      if ((r + c * 2) % 3 !== 0) {
        eCtx.fillStyle = '#fde68a';
        eCtx.fillRect(px + 8, py + 12, pw - 16, ph - 20);
      }
    }
    // Horizontal slab band
    cCtx.fillStyle = '#475569';
    cCtx.fillRect(0, r * ch, 512, 6);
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
  grad.addColorStop(0, 'rgba(10, 15, 28, 0.58)');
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

function makeSnowflakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(240,248,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);

  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI) / 3;
    const dx = Math.cos(angle) * 11;
    const dy = Math.sin(angle) * 11;
    ctx.beginPath();
    ctx.moveTo(16 - dx, 16 - dy);
    ctx.lineTo(16 + dx, 16 + dy);
    ctx.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}

function makeFogPuffTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(248,250,252,0.55)');
  grad.addColorStop(0.45, 'rgba(226,232,240,0.28)');
  grad.addColorStop(0.8, 'rgba(203,213,225,0.08)');
  grad.addColorStop(1, 'rgba(203,213,225,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSkinPoreBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(8123);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeCarbonFiberTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      ctx.fillStyle = (x + y) % 16 === 0 ? '#1e293b' : '#090d16';
      ctx.fillRect(x, y, 4, 8);
      ctx.fillStyle = (x + y) % 16 === 0 ? '#334155' : '#111827';
      ctx.fillRect(x + 4, y + 4, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeLeatherGrainTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#848484';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(9917);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1 + rand() * 2.6;
    const v = Math.floor(96 + rand() * 64);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeFabricWeaveTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeRiverWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0e7490');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(4521);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 18 + rand() * 44;
    ctx.fillStyle = rand() > 0.3 ? 'rgba(186,230,253,0.16)' : 'rgba(12,74,110,0.22)';
    ctx.fillRect(x, y, w, 2.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 4);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeBillboardTextures(anisotropy: number): THREE.CanvasTexture[] {
  const specs: Array<{
    bgA: string;
    bgB: string;
    accent: string;
    tag: string;
    brand: string;
    headline: string;
    subline: string;
    badge: string;
    drawArt: (ctx: CanvasRenderingContext2D) => void;
  }> = [
    {
      bgA: '#091124',
      bgB: '#0f294a',
      accent: '#38bdf8',
      tag: 'RÉSEAU NATIONAL N°1',
      brand: 'FASO TELECOM 5G',
      headline: 'FIBRE & 5G ULTRA',
      subline: 'Streaming 4K & Appels Illimités dans les 4 Villes',
      badge: '1 000 FCFA',
      drawArt: (ctx) => {
        // Signal arcs + sleek smartphone silhouette
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 8;
        for (let r = 70; r <= 210; r += 46) {
          ctx.beginPath();
          ctx.arc(820, 260, r, -Math.PI * 0.72, Math.PI * 0.22);
          ctx.stroke();
        }
        ctx.fillStyle = '#020617';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(755, 110, 148, 290, 22);
        ctx.fill();
        ctx.stroke();
        const scrGrad = ctx.createLinearGradient(768, 125, 890, 385);
        scrGrad.addColorStop(0, '#0284c7');
        scrGrad.addColorStop(1, '#22d3ee');
        ctx.fillStyle = scrGrad;
        ctx.beginPath();
        ctx.roundRect(768, 126, 122, 258, 14);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 48px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('5G+', 829, 268);
      },
    },
    {
      bgA: '#4c0519',
      bgB: '#9f1239',
      accent: '#fbbf24',
      tag: 'NOUVELLE RECETTE GLACÉE',
      brand: 'BISSAP+',
      headline: 'FRAÎCHEUR EXTRÊME',
      subline: 'Fleurs d’Hibiscus · Menthe Fraîche · Zéro Conservateur',
      badge: '500 FCFA',
      drawArt: (ctx) => {
        // Stylized chilled bottle + ice burst
        ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.beginPath();
        ctx.arc(835, 256, 155, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14532d';
        ctx.fillRect(816, 86, 40, 28);
        ctx.fillStyle = '#be123c';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(790, 134, 92, 268, 28);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(792, 215, 88, 92);
        ctx.fillStyle = '#4c0519';
        ctx.font = '900 24px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BISSAP+', 836, 268);
      },
    },
    {
      bgA: '#09090b',
      bgB: '#27272a',
      accent: '#ef4444',
      tag: 'CONCESSION BOBO-SYA & OUAGA',
      brand: 'SAHEL MOTORS GT',
      headline: 'SUPERCAR V8 & CABRIO',
      subline: 'Pick-ups 4x4, SUV Prestige & Limousines de Luxe',
      badge: 'ESSAI LIBRE',
      drawArt: (ctx) => {
        // Speed stripes & aerodynamic coupe silhouette
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(640, 390);
        ctx.lineTo(980, 110);
        ctx.lineTo(1024, 110);
        ctx.lineTo(710, 390);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(670, 332);
        ctx.quadraticCurveTo(740, 260, 825, 255);
        ctx.quadraticCurveTo(915, 255, 965, 315);
        ctx.lineTo(975, 344);
        ctx.lineTo(660, 344);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(730, 346, 28, 0, Math.PI * 2);
        ctx.arc(905, 346, 28, 0, Math.PI * 2);
        ctx.fill();
      },
    },
    {
      bgA: '#0c4a6e',
      bgB: '#0369a1',
      accent: '#facc15',
      tag: 'COMPAGNIE AÉRIENNE NATIONALE',
      brand: 'AIR SAVANE',
      headline: 'ENVOLEZ-VOUS',
      subline: 'Liaisons Express Ouaga ↔ Banfora ↔ International',
      badge: 'VOL DIRECT',
      drawArt: (ctx) => {
        // Rising jet silhouette + golden contrail
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(610, 410);
        ctx.quadraticCurveTo(750, 345, 860, 200);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(760, 240);
        ctx.lineTo(945, 130);
        ctx.lineTo(860, 255);
        ctx.lineTo(905, 318);
        ctx.lineTo(835, 275);
        ctx.lineTo(760, 290);
        ctx.closePath();
        ctx.fill();
      },
    },
    {
      bgA: '#3b0764',
      bgB: '#701a75',
      accent: '#34d399',
      tag: 'BOUTIQUE MODE & KOUDOUGOU TEXTILE',
      brand: 'WAX & SNEAKERS',
      headline: 'STYLE URBAIN PRO',
      subline: 'Faso Dan Fani, Costumes Sur-Mesure & Baskets Runner',
      badge: '-25% MODE',
      drawArt: (ctx) => {
        // Kente geometric chevrons + sneaker profile
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = k % 2 === 0 ? '#f59e0b' : '#10b981';
          ctx.fillRect(670 + k * 58, 95, 28, 320);
        }
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(705, 275, 235, 72, 20);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(735, 294, 155, 18);
      },
    },
    {
      bgA: '#064e3b',
      bgB: '#047857',
      accent: '#fde047',
      tag: 'MICROFINANCE & PATRIMOINE',
      brand: 'BANQUE KOUMBA',
      headline: 'ÉPARGNE +5% / AN',
      subline: 'Financement Villa En Dur, Commerce & Moto Dakar',
      badge: '0% FRAIS',
      drawArt: (ctx) => {
        // Gold coin stack & rising chart bars
        [110, 165, 235].forEach((h, idx) => {
          ctx.fillStyle = idx === 2 ? '#fde047' : 'rgba(253, 224, 71, 0.55)';
          ctx.beginPath();
          ctx.roundRect(710 + idx * 78, 385 - h, 52, h, 8);
          ctx.fill();
        });
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(888, 145, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#064e3b';
        ctx.font = '900 32px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FCFA', 888, 156);
      },
    },
  ];

  return specs.map((sp) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, sp.bgA);
    grad.addColorStop(1, sp.bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle halftone / grid overlay
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    // Art right panel
    sp.drawArt(ctx);

    // Accent bar on left
    ctx.fillStyle = sp.accent;
    ctx.fillRect(42, 44, 14, 424);

    // Category tag
    ctx.fillStyle = sp.accent;
    ctx.font = '800 24px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(sp.tag, 78, 86);

    // Brand wordmark
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px Inter, sans-serif';
    ctx.fillText(sp.brand, 78, 166);

    // Main headline
    ctx.fillStyle = sp.accent;
    ctx.font = '900 50px Inter, sans-serif';
    ctx.fillText(sp.headline, 78, 240);

    // Subline
    ctx.fillStyle = 'rgba(241,245,249,0.92)';
    ctx.font = '600 25px Inter, sans-serif';
    ctx.fillText(sp.subline, 78, 304);

    // Bottom call-to-action pill
    ctx.fillStyle = sp.accent;
    ctx.beginPath();
    ctx.roundRect(78, 368, 275, 72, 14);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.font = '900 32px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sp.badge, 215, 415);

    // Subtle outer white inner border
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 996, 484);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  });
}


