import * as THREE from 'three';
import type { BuildingZone } from '../shared/types.ts';
import type { CityTextureSet } from './textures.ts';
import { buildRealisticAirplane } from './vehicles.ts';

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BuildingMaterialCollectors {
  buildingFacadeMats: THREE.MeshStandardMaterial[];
  stringBulbMats: THREE.MeshStandardMaterial[];
}

// ---------------------------------------------------------------------------
// Helper: Framed Recessed Window Panel
// ---------------------------------------------------------------------------
function addFramedWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  sillMat: THREE.Material,
) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.14), frameMat);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), glassMat);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.08, 0.28), sillMat);
  sill.position.y = -h / 2 - 0.08;
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.18), frameMat);

  wg.add(frame, glass, sill, mullion);
  parent.add(wg);
}

// ---------------------------------------------------------------------------
// 1. GTA 6 Realistic Modern Villa (home_dur & modern neighborhood villas)
// ---------------------------------------------------------------------------
export function buildRealisticVilla(
  width: number,
  height: number,
  depth: number,
  textures: CityTextureSet,
  collectors: BuildingMaterialCollectors,
  options?: { roofType?: 'terracotta' | 'modern'; accentColor?: string; includeFence?: boolean },
): THREE.Group {
  const g = new THREE.Group();
  const roofType = options?.roofType ?? 'terracotta';

  const stuccoMat = new THREE.MeshStandardMaterial({
    color: '#f8f5f0',
    map: textures.stucco,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.035,
    roughness: 0.72,
  });
  const accentWallMat = new THREE.MeshStandardMaterial({
    color: options?.accentColor || '#475569',
    bumpMap: textures.stuccoBump,
    bumpScale: 0.03,
    roughness: 0.65,
  });
  const woodAccentMat = new THREE.MeshStandardMaterial({
    color: '#7c4a2d',
    roughness: 0.78,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.55,
    roughness: 0.35,
  });
  const sillMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.6,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    map: textures.modernGlass,
    emissive: '#fde68a',
    emissiveMap: textures.modernGlassEmissive,
    emissiveIntensity: 0.25,
    roughness: 0.16,
    metalness: 0.45,
  });
  collectors.buildingFacadeMats.push(glassMat);

  const railGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#38bdf8',
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    map: textures.terracotta,
    roughness: 0.68,
    metalness: 0.05,
  });
  const slateRoofMat = new THREE.MeshStandardMaterial({
    map: textures.standingSeam,
    roughness: 0.45,
    metalness: 0.42,
  });

  // 1. Raised Stone Foundation Plinth + Front Entry Steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.35, depth + 0.6), accentWallMat);
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;
  g.add(plinth);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.3), sillMat);
  step1.position.set(0, 0.09, depth / 2 + 0.7);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 0.8), sillMat);
  step2.position.set(0, 0.26, depth / 2 + 0.4);
  g.add(step1, step2);

  // 2. Main Ground Floor + Stepped Upper Floor Massing
  const groundH = height * 0.52;
  const upperH = height * 0.48;
  const groundBody = new THREE.Mesh(new THREE.BoxGeometry(width, groundH, depth), stuccoMat);
  groundBody.position.y = 0.35 + groundH / 2;
  groundBody.castShadow = true;
  groundBody.receiveShadow = true;
  g.add(groundBody);

  // Horizontal Architectural Belt Slab separating Ground & 2nd Story
  const midSlab = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.26, depth + 1.1), accentWallMat);
  midSlab.position.set(0, 0.35 + groundH + 0.05, 0.25);
  midSlab.castShadow = true;
  g.add(midSlab);

  const upperW = width * 0.84;
  const upperD = depth * 0.82;
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), stuccoMat);
  upperBody.position.set(-width * 0.06, 0.35 + groundH + 0.18 + upperH / 2, -depth * 0.06);
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  g.add(upperBody);

  // Vertical Timber Cladding Feature Strip beside entrance
  const woodPanel = new THREE.Mesh(new THREE.BoxGeometry(2.4, height * 0.92, 0.18), woodAccentMat);
  woodPanel.position.set(-width * 0.26, 0.35 + height * 0.46, depth / 2 + 0.05);
  g.add(woodPanel);

  // 3. Covered Front Portico + Balcony Above with Glass Balustrade
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 0.22, 2.2), accentWallMat);
  porticoRoof.position.set(0.4, 0.35 + groundH, depth / 2 + 1.0);
  porticoRoof.castShadow = true;
  g.add(porticoRoof);

  [-width * 0.2, width * 0.26].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, groundH, 0.32), stuccoMat);
    col.position.set(px, 0.35 + groundH / 2, depth / 2 + 1.85);
    col.castShadow = true;
    g.add(col);
  });

  // Upper Balcony Glass Railings along the front overhang
  const balcY = 0.35 + groundH + 0.65;
  const railZ = depth / 2 + 0.68;
  const railGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.85, 0.06), railGlassMat);
  railGlass.position.set(0, balcY, railZ);
  const topHandrail = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.07, 0.1), frameMat);
  topHandrail.position.set(0, balcY + 0.44, railZ);
  g.add(railGlass, topHandrail);

  // 4. Recessed Double Entrance Door + Warm Exterior Wall Sconces
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.7, 0.2), frameMat);
  doorFrame.position.set(0, 1.7, depth / 2 + 0.02);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.55, 0.22), woodAccentMat);
  doorPanel.position.set(0, 1.65, depth / 2 + 0.04);
  g.add(doorFrame, doorPanel);

  [-1.35, 1.35].forEach((sx) => {
    const sconceHousing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.14), frameMat);
    sconceHousing.position.set(sx, 2.35, depth / 2 + 0.08);
    const sconceMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.5,
    });
    collectors.stringBulbMats.push(sconceMat);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.16), sconceMat);
    bulb.position.set(sx, 2.35, depth / 2 + 0.11);
    g.add(sconceHousing, bulb);
  });

  // 5. Recessed Panoramic Windows on Front, Rear & Sides
  const fz = depth / 2;
  addFramedWindow(g, width * 0.28, 1.9, fz, 2.2, 1.5, 0, frameMat, glassMat, sillMat);
  addFramedWindow(g, -width * 0.28, 1.9, fz, 1.8, 1.5, 0, frameMat, glassMat, sillMat);
  addFramedWindow(g, 0.2, 0.35 + groundH + upperH * 0.55, -depth * 0.06 + upperD / 2, 3.2, 1.6, 0, frameMat, glassMat, sillMat);
  addFramedWindow(g, -width * 0.26, 0.35 + groundH + upperH * 0.55, -depth * 0.06 + upperD / 2, 1.8, 1.6, 0, frameMat, glassMat, sillMat);
  // Side windows
  addFramedWindow(g, width / 2, 1.9, 0, 2.2, 1.4, Math.PI / 2, frameMat, glassMat, sillMat);
  addFramedWindow(g, -width / 2, 1.9, 0, 2.2, 1.4, -Math.PI / 2, frameMat, glassMat, sillMat);
  // Rear windows
  addFramedWindow(g, 0, 1.9, -fz, 3.2, 1.5, Math.PI, frameMat, glassMat, sillMat);

  // 6. Roof Assembly (Terracotta Hipped Roof OR Modern Cantilevered Flat Roof + AC/Solar)
  const topY = 0.35 + groundH + 0.18 + upperH;
  if (roofType === 'terracotta') {
    const roofEave = new THREE.Mesh(new THREE.BoxGeometry(upperW + 1.2, 0.2, upperD + 1.2), stuccoMat);
    roofEave.position.set(-width * 0.06, topY + 0.05, -depth * 0.06);
    const maxDim = Math.max(upperW, upperD);
    const hipRoof = new THREE.Mesh(
      new THREE.ConeGeometry(maxDim * 0.76, 2.35, 4),
      terracottaMat,
    );
    hipRoof.position.set(-width * 0.06, topY + 1.25, -depth * 0.06);
    hipRoof.rotation.y = Math.PI / 4;
    hipRoof.scale.set(upperW / maxDim, 1, upperD / maxDim);
    hipRoof.castShadow = true;
    g.add(roofEave, hipRoof);
  } else {
    const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(upperW + 1.3, 0.32, upperD + 1.3), slateRoofMat);
    flatRoof.position.set(-width * 0.06, topY + 0.14, -depth * 0.06);
    flatRoof.castShadow = true;
    g.add(flatRoof);

    // Rooftop AC Condenser Unit + Satellite Dish
    const acBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.85), sillMat);
    acBox.position.set(upperW * 0.2, topY + 0.6, -depth * 0.15);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), frameMat);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(upperW * 0.2, topY + 0.62, -depth * 0.15 + 0.44);
    g.add(acBox, fan);
  }

  // 7. Front Planter Boxes flanking steps
  [-width * 0.38, width * 0.38].forEach((px) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 0.8), accentWallMat);
    planter.position.set(px, 0.22, depth / 2 + 0.9);
    const shrub = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 }),
    );
    shrub.position.set(px, 0.62, depth / 2 + 0.9);
    g.add(planter, shrub);
  });

  // Optional low compound perimeter wall on sides & rear
  if (options?.includeFence) {
    const fenceMat = new THREE.MeshStandardMaterial({ map: textures.brickFence, roughness: 0.86 });
    const fw = width + 2.4;
    const fd = depth + 2.4;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(fw, 1.25, 0.28), fenceMat);
    backWall.position.set(0, 0.62, -fd / 2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, fd), fenceMat);
    leftWall.position.set(-fw / 2, 0.62, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = fw / 2;
    g.add(backWall, leftWall, rightWall);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 2. Realistic Sahelian Banco Compound House (home_banco & banco homes)
// ---------------------------------------------------------------------------
export function buildRealisticBancoHouse(
  width: number,
  height: number,
  depth: number,
  textures: CityTextureSet,
  collectors: BuildingMaterialCollectors,
): THREE.Group {
  const g = new THREE.Group();

  const bancoMat = new THREE.MeshStandardMaterial({
    color: '#d99a64',
    map: textures.banco,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.055,
    roughness: 0.94,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.88 });
  const darkShutterMat = new THREE.MeshStandardMaterial({ color: '#3b2414', roughness: 0.85 });
  const stonePlinthMat = new THREE.MeshStandardMaterial({ color: '#8a6246', roughness: 0.9 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.3, depth + 0.5), stonePlinthMat);
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  g.add(plinth);

  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), bancoMat);
  mainBody.position.y = 0.3 + height / 2;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  g.add(mainBody);

  // Corner Sahelian Buttress Pilasters
  [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [-width / 2, depth / 2],
    [width / 2, depth / 2],
  ].forEach(([bx, bz]) => {
    const buttress = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.52, height + 0.85, 8),
      bancoMat,
    );
    buttress.position.set(bx, (height + 0.85) / 2, bz);
    buttress.castShadow = true;
    g.add(buttress);
  });

  // Parapet Roof + Wooden Toron Beams
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.65, depth + 0.35), bancoMat);
  parapet.position.y = 0.3 + height + 0.28;
  g.add(parapet);

  for (let bx = -width / 2 + 1.5; bx <= width / 2 - 1.5; bx += 1.8) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.3, 6), woodMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(bx, 0.3 + height - 0.55, depth / 2 + 0.42);
    g.add(beam);
  }

  // Shaded Front Wooden Pergola Awning + Timber Posts
  const pergolaBeam = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 0.18, 2.0), woodMat);
  pergolaBeam.position.set(0, 3.25, depth / 2 + 0.95);
  pergolaBeam.castShadow = true;
  g.add(pergolaBeam);
  [-width * 0.3, width * 0.3].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.25, 8), woodMat);
    post.position.set(px, 1.62, depth / 2 + 1.75);
    post.castShadow = true;
    g.add(post);
  });

  // Carved Wooden Double Door + Recessed Shuttered Windows + Warm Lanterns
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.65, 0.28), darkShutterMat);
  door.position.set(0, 1.6, depth / 2 + 0.08);
  g.add(door);

  [-width * 0.3, width * 0.3].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 0.18), woodMat);
    frame.position.set(wx, 2.1, depth / 2 + 0.06);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.22), darkShutterMat);
    shutter.position.set(wx, 2.1, depth / 2 + 0.08);
    g.add(frame, shutter);
  });

  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 1.5,
  });
  collectors.stringBulbMats.push(lanternMat);
  [-1.3, 1.3].forEach((lx) => {
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lanternMat);
    lantern.position.set(lx, 2.45, depth / 2 + 0.22);
    g.add(lantern);
  });

  // Terracotta Canari Water Jars beside entrance
  const canariMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.82 });
  const canari = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), canariMat);
  canari.scale.set(1, 1.18, 1);
  canari.position.set(-width * 0.36, 0.62, depth / 2 + 0.65);
  g.add(canari);

  return g;
}

// ---------------------------------------------------------------------------
// 3. Upgraded City Landmarks Builder
// ---------------------------------------------------------------------------
export function buildCityLandmark(
  zone: BuildingZone,
  textures: CityTextureSet,
  collectors: BuildingMaterialCollectors,
  colliders: BuildingCollider[],
): THREE.Group {
  const bGroup = new THREE.Group();
  bGroup.position.set(zone.x, 0, zone.z);

  const whiteConcreteMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    bumpMap: textures.stuccoBump,
    bumpScale: 0.025,
    roughness: 0.68,
  });
  const woodBeamMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.88 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.32 });
  const corrugatedMat = new THREE.MeshStandardMaterial({
    map: textures.corrugated,
    roughness: 0.45,
    metalness: 0.52,
  });
  const glassCurtainMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    map: textures.modernGlass,
    emissive: '#fde68a',
    emissiveMap: textures.modernGlassEmissive,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.48,
  });
  collectors.buildingFacadeMats.push(glassCurtainMat);

  if (zone.category === 'city_hall') {
    const plazaPad = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, 0.14, zone.depth),
      new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.82 }),
    );
    plazaPad.position.y = 0.07;
    plazaPad.receiveShadow = true;
    bGroup.add(plazaPad);

    // Grand Civic Palace at north end (z = -5.4)
    const palaceSteps = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.45, 9.2), whiteConcreteMat);
    palaceSteps.position.set(0, 0.28, -5.2);
    const hallBody = new THREE.Mesh(
      new THREE.BoxGeometry(12.6, 6.4, 7.6),
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        map: textures.stucco,
        bumpMap: textures.stuccoBump,
        bumpScale: 0.03,
        roughness: 0.62,
      }),
    );
    hallBody.position.set(0, 3.6, -5.4);
    hallBody.castShadow = true;
    hallBody.receiveShadow = true;

    const hallCornice = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 0.55, 8.6),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.45, metalness: 0.2 }),
    );
    hallCornice.position.set(0, 7.05, -5.4);

    // Central Pediment & Clock Emblem
    const pediment = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 1.8, 4),
      new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.5, roughness: 0.3 }),
    );
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(1.4, 1, 0.65);
    pediment.position.set(0, 8.1, -5.4);

    // Glazed Civic Entrance Portal + Balcony Windows
    addFramedWindow(bGroup, 0, 2.2, -1.6, 2.8, 3.0, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, -3.8, 2.4, -1.6, 2.0, 2.2, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, 3.8, 2.4, -1.6, 2.0, 2.2, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, -3.8, 5.2, -1.6, 2.0, 1.5, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, 0, 5.2, -1.6, 2.4, 1.5, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, 3.8, 5.2, -1.6, 2.0, 1.5, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);

    // 6 Colonnade Pillars
    [-5.0, -3.0, -1.0, 1.0, 3.0, 5.0].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 6.4, 12), whiteConcreteMat);
      col.position.set(px, 3.6, -1.0);
      col.castShadow = true;
      bGroup.add(col);
    });

    // Independence Arch Monument at center (0, 0, 2.5)
    const archBase = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 0.55, 18), whiteConcreteMat);
    archBase.position.set(0, 0.35, 2.5);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), whiteConcreteMat);
    pillarL.position.set(-1.35, 2.9, 2.5);
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.35;
    const archCrown = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.95, 1.15),
      new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.65, roughness: 0.25 }),
    );
    archCrown.position.set(0, 5.85, 2.5);
    bGroup.add(palaceSteps, hallBody, hallCornice, pediment, archBase, pillarL, pillarR, archCrown);

    colliders.push(
      { minX: zone.x - 6.6, maxX: zone.x + 6.6, minZ: zone.z - 9.4, maxZ: zone.z - 0.8 },
      { minX: zone.x - 1.9, maxX: zone.x - 0.8, minZ: zone.z + 1.9, maxZ: zone.z + 3.1 },
      { minX: zone.x + 0.8, maxX: zone.x + 1.9, minZ: zone.z + 1.9, maxZ: zone.z + 3.1 },
    );
    return bGroup;
  }

  if (zone.category === 'home') {
    const house = buildRealisticBancoHouse(zone.width, zone.height, zone.depth, textures, collectors);
    bGroup.add(house);
  } else if (zone.category === 'home_dur') {
    const villa = buildRealisticVilla(zone.width, zone.height, zone.depth, textures, collectors, {
      roofType: 'terracotta',
      accentColor: '#334155',
      includeFence: false,
    });
    bGroup.add(villa);
  } else if (zone.category === 'restaurant') {
    // GTA Vice-City Upscale Bistro "Le Prestige"
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height, zone.depth * 0.68),
      new THREE.MeshStandardMaterial({
        color: '#7f1d1d',
        map: textures.stucco,
        bumpMap: textures.stuccoBump,
        bumpScale: 0.03,
        roughness: 0.55,
      }),
    );
    wall.position.set(0, zone.height / 2, 1.6);
    wall.castShadow = true;
    wall.receiveShadow = true;

    const goldCrown = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width + 0.6, 0.55, zone.depth * 0.68 + 0.6),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.65, roughness: 0.25 }),
    );
    goldCrown.position.set(0, zone.height + 0.28, 1.6);

    // Glazed Bistro Windows on Front Facade (facing -Z toward street & terrace)
    const fz = 1.6 - (zone.depth * 0.68) / 2;
    addFramedWindow(bGroup, -4.4, 2.2, fz, 3.2, 2.6, Math.PI, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, 4.4, 2.2, fz, 3.2, 2.6, Math.PI, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, 0, 2.2, fz, 2.8, 3.0, Math.PI, darkMetalMat, glassCurtainMat, whiteConcreteMat);

    // Striped Terrace Awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width - 0.8, 0.24, 3.5),
      new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.55 }),
    );
    awning.position.set(0, 3.65, -zone.depth * 0.28);
    awning.rotation.x = -0.22;
    awning.castShadow = true;

    const terraceDeck = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, 0.16, 4.2),
      new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.8 }),
    );
    terraceDeck.position.set(0, 0.08, -zone.depth * 0.34);
    bGroup.add(wall, goldCrown, awning, terraceDeck);

    [-4.5, 0, 4.5].forEach((tx) => {
      const clothMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 14), clothMat);
      table.position.set(tx, 0.86, -zone.depth / 2 + 1.1);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.8, 8), darkMetalMat);
      leg.position.set(tx, 0.43, -zone.depth / 2 + 1.1);
      const candleMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.6,
      });
      collectors.stringBulbMats.push(candleMat);
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 10), candleMat);
      lampShade.position.set(tx, 1.08, -zone.depth / 2 + 1.1);
      bGroup.add(table, leg, lampShade);
    });
  } else if (zone.category === 'mosque') {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(zone.width, zone.height * 0.75, zone.depth), whiteConcreteMat);
    wall.position.y = (zone.height * 0.75) / 2;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const greenBand = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width + 0.35, 0.65, zone.depth + 0.35),
      new THREE.MeshStandardMaterial({ color: '#059669', roughness: 0.45 }),
    );
    greenBand.position.y = zone.height * 0.75;

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.0, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: '#10b981', metalness: 0.38, roughness: 0.32 }),
    );
    dome.position.y = zone.height * 0.75 + 0.2;

    const finial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, 1.6, 8),
      new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.75, roughness: 0.2 }),
    );
    finial.position.y = zone.height * 0.75 + 4.4;

    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.4, zone.height + 5.4, 14), whiteConcreteMat);
    minaret.position.set(zone.width / 2 - 1.5, (zone.height + 5.4) / 2, zone.depth / 2 - 1.5);
    minaret.castShadow = true;
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 2.7, 14),
      new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.72, roughness: 0.25 }),
    );
    spire.position.set(zone.width / 2 - 1.5, zone.height + 6.5, zone.depth / 2 - 1.5);

    // Arched Windows facing East (+X)
    addFramedWindow(bGroup, zone.width / 2, 3.4, -3.2, 1.6, 2.8, Math.PI / 2, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, zone.width / 2, 3.4, 3.2, 1.6, 2.8, Math.PI / 2, darkMetalMat, glassCurtainMat, whiteConcreteMat);

    bGroup.add(wall, greenBand, dome, finial, minaret, spire);
  } else if (zone.category === 'church') {
    const nave = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height * 0.68, zone.depth),
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        map: textures.stucco,
        bumpMap: textures.stuccoBump,
        bumpScale: 0.03,
        roughness: 0.7,
      }),
    );
    nave.position.y = (zone.height * 0.68) / 2;
    nave.castShadow = true;
    nave.receiveShadow = true;

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(zone.width, zone.depth) * 0.76, 3.6, 4),
      new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.65 }),
    );
    roof.position.y = zone.height * 0.68 + 1.8;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;

    const steeple = new THREE.Mesh(new THREE.BoxGeometry(2.6, zone.height + 4.2, 2.6), whiteConcreteMat);
    steeple.position.set(-zone.width / 2 + 2.2, (zone.height + 4.2) / 2, zone.depth / 2 - 2.2);
    steeple.castShadow = true;

    const crossMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.22 });
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.2, 0.26), crossMat);
    crossV.position.set(-zone.width / 2 + 2.2, zone.height + 5.2, zone.depth / 2 - 2.2);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.26, 0.26), crossMat);
    crossH.position.set(-zone.width / 2 + 2.2, zone.height + 5.6, zone.depth / 2 - 2.2);

    addFramedWindow(bGroup, 0, 3.5, zone.depth / 2, 2.0, 3.2, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, 3.6, 3.5, zone.depth / 2, 1.4, 2.6, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    bGroup.add(nave, roof, steeple, crossV, crossH);
  } else if (zone.category === 'market') {
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height * 0.72, zone.depth * 0.7),
      new THREE.MeshStandardMaterial({ color: '#fed7aa', map: textures.stucco, roughness: 0.78 }),
    );
    hall.position.set(0, (zone.height * 0.72) / 2, 1.5);
    hall.castShadow = true;
    hall.receiveShadow = true;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width + 1.4, 0.42, zone.depth * 0.7 + 1.4),
      corrugatedMat,
    );
    roof.position.set(0, zone.height * 0.72 + 0.21, 1.5);
    bGroup.add(hall, roof);

    const stallColors = ['#ef4444', '#eab308', '#10b981', '#2563eb'];
    [-5, -1.7, 1.7, 5].forEach((sx, idx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.5), woodBeamMat);
      table.position.set(sx, 0.42, -zone.depth / 2 + 1.1);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.14, 2.0),
        new THREE.MeshStandardMaterial({
          color: stallColors[idx % stallColors.length],
          map: textures.waxFabric,
          roughness: 0.65,
        }),
      );
      canopy.position.set(sx, 2.65, -zone.depth / 2 + 1.1);
      canopy.rotation.x = -0.18;
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), woodBeamMat);
      postL.position.set(sx - 1.2, 1.3, -zone.depth / 2 + 1.1);
      const postR = postL.clone();
      postR.position.x = sx + 1.2;
      bGroup.add(table, canopy, postL, postR);
    });
  } else if (zone.category === 'maquis') {
    const kitchen = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height, zone.depth * 0.55),
      new THREE.MeshStandardMaterial({ color: '#9a3412', map: textures.stucco, roughness: 0.8 }),
    );
    kitchen.position.set(0, zone.height / 2, 2.2);
    kitchen.castShadow = true;
    const pergola = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width + 0.8, 0.22, zone.depth * 0.52),
      woodBeamMat,
    );
    pergola.position.set(0, 3.3, -2.5);
    bGroup.add(kitchen, pergola);

    [-4.2, 0, 4.2].forEach((tx) => {
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.5 }),
      );
      table.position.set(tx, 0.78, -2.8);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.78, 8), darkMetalMat);
      leg.position.set(tx, 0.39, -2.8);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.5,
      });
      collectors.stringBulbMats.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), bulbMat);
      bulb.position.set(tx, 3.08, -4.6);
      bGroup.add(table, leg, bulb);
    });
  } else if (zone.category === 'kiosk') {
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height, zone.depth),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45 }),
    );
    booth.position.y = zone.height / 2;
    booth.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(zone.width + 1.3, 0.28, zone.depth + 1.3), corrugatedMat);
    roof.position.y = zone.height + 0.14;
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width - 1, 0.25, 1.0),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.38 }),
    );
    counter.position.set(0, 1.2, zone.depth / 2 + 0.45);
    addFramedWindow(bGroup, 0, 2.35, zone.depth / 2, zone.width * 0.65, 1.35, 0, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    bGroup.add(booth, roof, counter);
  } else if (zone.category === 'bus_station') {
    const shelterRoof = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, 0.35, zone.depth * 0.65),
      corrugatedMat,
    );
    shelterRoof.position.set(0, 4.2, 1.5);
    shelterRoof.castShadow = true;
    bGroup.add(shelterRoof);
    [-7, -2.5, 2.5, 7].forEach((px) => {
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8), darkMetalMat);
      p1.position.set(px, 2.1, -1.2);
      const p2 = p1.clone();
      p2.position.z = 4.2;
      bGroup.add(p1, p2);
    });
    const ticketBooth = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 3.5, 3.8),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 }),
    );
    ticketBooth.position.set(-4.5, 1.75, 2.2);
    addFramedWindow(bGroup, -4.5, 2.1, 0.3, 3.4, 1.4, Math.PI, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    bGroup.add(ticketBooth);
  } else if (zone.category === 'mechanic') {
    const garage = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height, zone.depth * 0.7),
      new THREE.MeshStandardMaterial({ color: '#334155', map: textures.stucco, roughness: 0.65 }),
    );
    garage.position.set(0, zone.height / 2, 1.4);
    garage.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(zone.width + 0.9, 0.35, zone.depth), corrugatedMat);
    roof.position.set(0, zone.height + 0.18, 0);

    // Garage Roll-Up Bay Door & Orange Safety Trim
    const bayDoor = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.8, 0.25),
      new THREE.MeshStandardMaterial({ map: textures.corrugated, color: '#94a3b8', metalness: 0.6, roughness: 0.35 }),
    );
    bayDoor.position.set(1.2, 1.9, 1.4 - (zone.depth * 0.7) / 2 - 0.05);
    const orangeStripe = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width + 0.1, 0.45, zone.depth * 0.7 + 0.1),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 }),
    );
    orangeStripe.position.set(0, zone.height - 0.5, 1.4);
    bGroup.add(garage, roof, bayDoor, orangeStripe);

    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
    for (let t = 0; t < 4; t++) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.16, 8, 16), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(-4.6, 0.16 + t * 0.28, -zone.depth / 2 + 1.2);
      bGroup.add(tire);
    }
  } else if (zone.category === 'airport') {
    const terminal = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width * 0.72, 6.2, zone.depth * 0.45),
      whiteConcreteMat,
    );
    terminal.position.set(-2, 3.1, -3.2);
    terminal.castShadow = true;
    terminal.receiveShadow = true;

    const glassFront = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width * 0.68, 4.2, 0.28),
      glassCurtainMat,
    );
    glassFront.position.set(-2, 2.9, -3.2 + zone.depth * 0.225);

    const termRoof = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width * 0.82, 0.48, zone.depth * 0.56),
      new THREE.MeshStandardMaterial({ map: textures.standingSeam, roughness: 0.35, metalness: 0.55 }),
    );
    termRoof.position.set(-2, 6.45, -3.2);
    termRoof.rotation.x = 0.06;

    const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.85, 13.0, 12), whiteConcreteMat);
    towerShaft.position.set(zone.width * 0.36, 6.5, -4);
    towerShaft.castShadow = true;
    const towerCab = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 1.9, 2.4, 12),
      glassCurtainMat,
    );
    towerCab.position.set(zone.width * 0.36, 13.9, -4);
    const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.45, 12), darkMetalMat);
    towerCap.position.set(zone.width * 0.36, 15.3, -4);

    const runway = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.08, 8.2),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.78 }),
    );
    runway.position.set(-2, 0.08, 6.5);
    runway.receiveShadow = true;
    bGroup.add(terminal, glassFront, termRoof, towerShaft, towerCab, towerCap, runway);

    const stripeMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    for (let rx = -16; rx <= 12; rx += 4.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 0.35), stripeMat);
      dash.position.set(rx, 0.13, 6.5);
      bGroup.add(dash);
    }

    const parkedPlane = buildRealisticAirplane({ color: '#f8fafc', accentColor: '#0284c7' });
    parkedPlane.group.position.set(7.5, 0.12, 6.5);
    parkedPlane.group.rotation.y = -Math.PI / 2;
    bGroup.add(parkedPlane.group);
  } else if (zone.category === 'stadium') {
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width * 0.75, 0.1, zone.depth * 0.68),
      new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.85 }),
    );
    pitch.position.y = 0.08;
    pitch.receiveShadow = true;
    const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, zone.depth * 0.66), lineMat);
    midLine.position.y = 0.14;
    const centerCircle = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.4, 24), lineMat);
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.y = 0.14;
    bGroup.add(pitch, midLine, centerCircle);

    const standMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 });
    const standN = new THREE.Mesh(new THREE.BoxGeometry(zone.width, 4.6, 3.2), standMat);
    standN.position.set(0, 2.3, -zone.depth / 2 + 1.6);
    const standW = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, zone.depth - 3.5), standMat);
    standW.position.set(-zone.width / 2 + 1.6, 2.1, 1.4);
    const standE = standW.clone();
    standE.position.x = zone.width / 2 - 1.6;
    bGroup.add(standN, standW, standE);

    // 4 Stadium Floodlight Towers
    const floodMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fef08a',
      emissiveIntensity: 1.6,
    });
    collectors.stringBulbMats.push(floodMat);
    [
      [-zone.width / 2 + 1, -zone.depth / 2 + 1],
      [zone.width / 2 - 1, -zone.depth / 2 + 1],
      [-zone.width / 2 + 1, zone.depth / 2 - 1],
      [zone.width / 2 - 1, zone.depth / 2 - 1],
    ].forEach(([fx, fz]) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 11.5, 8), darkMetalMat);
      mast.position.set(fx, 5.75, fz);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.35), floodMat);
      bank.position.set(fx, 11.5, fz);
      bank.lookAt(0, 0, 0);
      bGroup.add(mast, bank);
    });
  } else if (zone.category === 'police_station') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width, zone.height, zone.depth),
      new THREE.MeshStandardMaterial({
        color: '#1e3a8a',
        map: textures.stucco,
        bumpMap: textures.stuccoBump,
        bumpScale: 0.03,
        roughness: 0.5,
      }),
    );
    body.position.y = zone.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(zone.width + 0.25, 1.35, zone.depth + 0.25),
      whiteConcreteMat,
    );
    stripe.position.y = zone.height * 0.55;
    addFramedWindow(bGroup, zone.width / 2, 2.4, -2.8, 2.4, 2.2, Math.PI / 2, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    addFramedWindow(bGroup, zone.width / 2, 2.4, 2.8, 2.4, 2.2, Math.PI / 2, darkMetalMat, glassCurtainMat, whiteConcreteMat);
    const beaconBlue = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.65, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 1.8 }),
    );
    beaconBlue.position.set(0, zone.height + 0.4, 0);
    bGroup.add(body, stripe, beaconBlue);
  } else {
    // School, School Private, CSPS Clinic, Caisse & Tontine, Fashion Shop, Bank
    const isModernTower =
      zone.category === 'office' ||
      zone.category === 'bank' ||
      zone.category === 'fashion_shop';
    const baseTex = isModernTower ? textures.modernGlass : textures.facade;
    const baseEmissiveTex = isModernTower ? textures.modernGlassEmissive : textures.facadeEmissive;

    const facadeTex = baseTex.clone();
    facadeTex.needsUpdate = true;
    facadeTex.repeat.set(Math.max(2, Math.round(zone.width / 5)), Math.max(1, Math.round(zone.height / 5)));

    const emissiveTex = baseEmissiveTex.clone();
    emissiveTex.needsUpdate = true;
    emissiveTex.repeat.copy(facadeTex.repeat);

    const wallMat = new THREE.MeshStandardMaterial({
      color: isModernTower ? '#ffffff' : zone.color,
      map: facadeTex,
      emissive: '#fef08a',
      emissiveMap: emissiveTex,
      emissiveIntensity: 0.2,
      roughness: isModernTower ? 0.22 : 0.68,
      metalness: isModernTower ? 0.48 : 0.08,
    });
    collectors.buildingFacadeMats.push(wallMat);

    const body = new THREE.Mesh(new THREE.BoxGeometry(zone.width, zone.height, zone.depth), wallMat);
    body.position.y = zone.height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    // Architectural Accent Cornice + Entrance Canopy
    const trimMat = new THREE.MeshStandardMaterial({
      color: zone.accentColor,
      roughness: 0.35,
      metalness: 0.42,
    });
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(zone.width + 0.75, 0.55, zone.depth + 0.75), trimMat);
    cornice.position.y = zone.height + 0.25;
    bGroup.add(cornice);

    // Entrance Awning on facing side
    const awning = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 2.1), darkMetalMat);
    if (zone.category === 'clinic' || zone.category === 'bank') {
      awning.rotation.y = Math.PI / 2;
      awning.position.set(-zone.width / 2 - 0.9, 3.4, 0);
    } else {
      awning.position.set(0, 3.4, zone.category === 'fashion_shop' ? -zone.depth / 2 - 0.9 : zone.depth / 2 + 0.9);
    }
    bGroup.add(awning);

    if (zone.category === 'clinic') {
      const crossMat = new THREE.MeshStandardMaterial({
        color: '#10b981',
        emissive: '#10b981',
        emissiveIntensity: 0.65,
      });
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 0.25), crossMat);
      cV.position.set(-zone.width / 2 - 0.16, zone.height - 1.5, 0);
      cV.rotation.y = Math.PI / 2;
      const cH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.25), crossMat);
      cH.position.set(-zone.width / 2 - 0.16, zone.height - 1.5, 0);
      cH.rotation.y = Math.PI / 2;
      bGroup.add(cV, cH);
    } else if (zone.category === 'office' || zone.category === 'bank') {
      const penthouse = new THREE.Mesh(
        new THREE.BoxGeometry(zone.width * 0.55, 1.4, zone.depth * 0.55),
        darkMetalMat,
      );
      penthouse.position.y = zone.height + 1.0;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.32, 5.2, 10),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.88, roughness: 0.2 }),
      );
      spire.position.y = zone.height + 3.4;
      bGroup.add(penthouse, spire);
    }
  }

  // Solid physics collider aligned to footprint (keeping interactX/Z unobstructed)
  const frontExtra = zone.category === 'home_dur' ? 1.85 : zone.category === 'kiosk' ? 1.0 : 0.6;
  colliders.push({
    minX: zone.x - zone.width / 2 - 0.55,
    maxX: zone.x + zone.width / 2 + 0.55,
    minZ: zone.z - zone.depth / 2 - 0.55,
    maxZ: zone.z + zone.depth / 2 + frontExtra,
  });

  return bGroup;
}

// ---------------------------------------------------------------------------
// 4. Overhead Cantilever Street Traffic Light (GTA City Intersections)
// ---------------------------------------------------------------------------
export interface CantileverTrafficLightRefs {
  nsRed: THREE.MeshStandardMaterial;
  nsYellow: THREE.MeshStandardMaterial;
  nsGreen: THREE.MeshStandardMaterial;
  ewRed: THREE.MeshStandardMaterial;
  ewYellow: THREE.MeshStandardMaterial;
  ewGreen: THREE.MeshStandardMaterial;
}

export function buildCantileverTrafficLight(
  ix: number,
  iz: number,
  poleMat: THREE.Material,
  housingMat: THREE.Material,
): { group: THREE.Group; refs: CantileverTrafficLightRefs; cornerX: number; cornerZ: number } {
  const cornerX = ix + 4.4;
  const cornerZ = iz + 4.4;
  const tlGroup = new THREE.Group();
  tlGroup.position.set(cornerX, 0, cornerZ);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 5.4, 10), poleMat);
  post.position.y = 2.7;
  post.castShadow = true;
  tlGroup.add(post);

  // Overhead horizontal cantilever arms extending over the lanes
  const armNS = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 3.2, 8), poleMat);
  armNS.rotation.z = Math.PI / 2;
  armNS.position.set(-1.6, 5.15, 0);

  const armEW = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 3.2, 8), poleMat);
  armEW.rotation.x = Math.PI / 2;
  armEW.position.set(0, 5.15, -1.6);

  tlGroup.add(armNS, armEW);

  const makeSignalBox = (rotY: number, offsetX: number, offsetY: number, offsetZ: number) => {
    const boxG = new THREE.Group();
    boxG.position.set(offsetX, offsetY, offsetZ);
    boxG.rotation.y = rotY;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.18, 0.34), housingMat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.22), housingMat);
    visor.position.set(0, 0.60, 0.18);
    boxG.add(box, visor);

    const redMat = new THREE.MeshStandardMaterial({ color: '#450a0a', emissive: '#ef4444', emissiveIntensity: 0.1 });
    const yelMat = new THREE.MeshStandardMaterial({ color: '#451a03', emissive: '#f59e0b', emissiveIntensity: 0.1 });
    const grnMat = new THREE.MeshStandardMaterial({ color: '#052e16', emissive: '#22c55e', emissiveIntensity: 0.1 });
    const bGeo = new THREE.SphereGeometry(0.11, 8, 8);
    [
      [0.34, redMat],
      [0.0, yelMat],
      [-0.34, grnMat],
    ].forEach(([yPos, mat]) => {
      const b1 = new THREE.Mesh(bGeo, mat as THREE.Material);
      b1.position.set(0, yPos as number, 0.18);
      const b2 = new THREE.Mesh(bGeo, mat as THREE.Material);
      b2.position.set(0, yPos as number, -0.18);
      boxG.add(b1, b2);
    });
    tlGroup.add(boxG);
    return { redMat, yelMat, grnMat };
  };

  const nsBox = makeSignalBox(0, -2.55, 4.75, 0);
  const ewBox = makeSignalBox(Math.PI / 2, 0, 4.75, -2.55);

  return {
    group: tlGroup,
    cornerX,
    cornerZ,
    refs: {
      nsRed: nsBox.redMat,
      nsYellow: nsBox.yelMat,
      nsGreen: nsBox.grnMat,
      ewRed: ewBox.redMat,
      ewYellow: ewBox.yelMat,
      ewGreen: ewBox.grnMat,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Tropical GTA Boulevard Palm Trees (InstancedMesh)
// ---------------------------------------------------------------------------
export function buildBoulevardPalms(
  textures: CityTextureSet,
  colliders: BuildingCollider[],
): THREE.Group {
  const palmGroup = new THREE.Group();
  const palmPositions: Array<[number, number]> = [
    [-12.5, -34],
    [12.5, -34],
    [-12.5, -54],
    [12.5, -54],
    [-12.5, 28],
    [12.5, 28],
    [-12.5, 56],
    [12.5, 56],
    [-34, -12.5],
    [34, -12.5],
    [-58, -12.5],
    [58, -12.5],
    [-34, 12.5],
    [34, 12.5],
    [-58, 12.5],
    [58, 12.5],
    [-28, 63],
    [28, 63],
    [-48, 63],
    [48, 63],
    [-28, -63],
    [28, -63],
    [-76, -12.5],
    [76, -12.5],
  ];

  const count = palmPositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 6.4, 8);
  trunkGeo.translate(0, 3.2, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.palmBark, roughness: 0.9 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  // Star-shaped arched frond cluster geometry merged around crown
  const frondGeo = new THREE.ConeGeometry(0.55, 3.4, 5);
  frondGeo.scale(1.2, 1.0, 0.25);
  frondGeo.rotateX(Math.PI * 0.36);
  frondGeo.translate(0, 6.3, 1.45);
  const frondMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.72 });

  const frondsPerPalm = 6;
  const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, count * frondsPerPalm);
  frondInst.castShadow = true;

  const dummy = new THREE.Object3D();
  palmPositions.forEach(([px, pz], idx) => {
    const scale = 0.88 + (idx % 4) * 0.08;
    const baseRot = idx * 0.9;
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0.03 * ((idx % 3) - 1), baseRot, 0.03 * ((idx % 2) * 2 - 1));
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    for (let f = 0; f < frondsPerPalm; f++) {
      dummy.position.set(px, 0, pz);
      dummy.rotation.set(0, baseRot + (f / frondsPerPalm) * Math.PI * 2, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      frondInst.setMatrixAt(idx * frondsPerPalm + f, dummy.matrix);
    }

    colliders.push({
      minX: px - 0.45,
      maxX: px + 0.45,
      minZ: pz - 0.45,
      maxZ: pz + 0.45,
    });
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  frondInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  frondInst.computeBoundingSphere();
  palmGroup.add(trunkInst, frondInst);
  return palmGroup;
}
