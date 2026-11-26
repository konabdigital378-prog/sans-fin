import * as THREE from 'three';
import {
  formatAge,
  getCharacterMorph,
  isBicycleVehicle,
  isBusVehicle,
  isCarVehicle,
  isPlaneVehicle,
  SHOP_CATALOG,
} from '../shared/gameData.ts';
import type { Gender, HairStyle, OutfitStyle, PoseAction, ShoeStyle } from '../shared/types.ts';
import { makeWaxFabricTexture } from './textures.ts';
import {
  buildRealisticAirplane,
  buildRealisticCar,
  buildRealisticMotorcycle,
  buildRealisticSotracoBus,
  type BuiltCarRig,
  type BuiltMotoRig,
  type CarVariant,
} from './vehicles.ts';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  shoeStyleGroups: Record<ShoeStyle | 'barefoot', THREE.Group[]>;
  hairVariants: Record<HairStyle, THREE.Group>;
  headwrapMesh: THREE.Mesh;
  sleeveLeftMesh: THREE.Mesh;
  sleeveRightMesh: THREE.Mesh;
  chestMesh: THREE.Mesh;
  boubouSkirt: THREE.Mesh;
  boubouPlacket: THREE.Mesh;
  pagneWrap: THREE.Mesh;
  tieMesh: THREE.Mesh;
  suitGroup: THREE.Group;
  hoodMesh: THREE.Mesh;
  hoodiePocket: THREE.Mesh;
  varsityBadge: THREE.Mesh;
  beltGroup: THREE.Group;
  backpackGroup: THREE.Group;
  briefcaseGroup: THREE.Group;
  caneGroup: THREE.Group;
  seniorBeardGroup: THREE.Group;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  mouthGroup: THREE.Group;
  bikeGroup: THREE.Group;
  bikeWheels: THREE.Mesh[];
  bikePaintMat: THREE.MeshPhysicalMaterial;
  motoGroup: THREE.Group;
  motoWheels: THREE.Mesh[];
  motoCanopy: THREE.Group;
  motoPaintMat: THREE.MeshPhysicalMaterial;
  motoBuilt: BuiltMotoRig;
  carGroup: THREE.Group;
  carWheels: THREE.Mesh[];
  carPaintMat: THREE.MeshPhysicalMaterial;
  carTaxiSign: THREE.Group;
  carBuilt: BuiltCarRig;
  carSeatY: number;
  busGroup: THREE.Group;
  busWheels: THREE.Mesh[];
  planeGroup: THREE.Group;
  propellerGroup: THREE.Group;
  planePaintMat: THREE.MeshPhysicalMaterial;
  helmetGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  nameSprite: THREE.Sprite;
  nameCanvas: HTMLCanvasElement;
  nameTexture: THREE.CanvasTexture;
  photoSprite: THREE.Sprite;
  lastPhotoUrl: string | null;
  skinMat: THREE.MeshPhysicalMaterial;
  lipMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshPhysicalMaterial;
  outfitMat: THREE.MeshPhysicalMaterial;
  waxOutfitMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshPhysicalMaterial;
  shoeAccentMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshPhysicalMaterial;
  lastLabelKey: string;
  dispose: () => void;
}

const _baseHairColor = new THREE.Color();
const _silverColor = new THREE.Color('#e2e8f0');
const _skinColorTmp = new THREE.Color();
const _lipTargetColor = new THREE.Color('#6b2d26');
const _shoeColorTmp = new THREE.Color();
const photoTextureCache = new Map<string, THREE.CanvasTexture>();

// ---------------------------------------------------------------------------
// Cached Shared Textures & Sculpted Human Geometries
// ---------------------------------------------------------------------------
function markShared<T extends THREE.BufferGeometry>(geo: T): T {
  geo.userData.shared = true;
  return geo;
}

let _skinBumpTex: THREE.CanvasTexture | null = null;
let _leatherBumpTex: THREE.CanvasTexture | null = null;
let _irisTex: THREE.CanvasTexture | null = null;

function getSharedSkinBump(): THREE.CanvasTexture {
  if (_skinBumpTex) return _skinBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  let seed = 4321;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1600; i++) {
    const v = Math.floor(114 + rand() * 28);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * 128, rand() * 128, 1.3, 1.3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  _skinBumpTex = tex;
  return tex;
}

function getSharedLeatherBump(): THREE.CanvasTexture {
  if (_leatherBumpTex) return _leatherBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#848484';
  ctx.fillRect(0, 0, 128, 128);
  let seed = 9182;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1000; i++) {
    const v = Math.floor(96 + rand() * 64);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.beginPath();
    ctx.arc(rand() * 128, rand() * 128, 1 + rand() * 2.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  _leatherBumpTex = tex;
  return tex;
}

function getSharedIrisTexture(): THREE.CanvasTexture {
  if (_irisTex) return _irisTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.55, '#cbd5e1');
  grad.addColorStop(0.88, '#64748b');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14);
    ctx.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _irisTex = tex;
  return tex;
}

interface SharedCharacterGeos {
  torsoGeo: THREE.BufferGeometry;
  pelvisGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  boubouGeo: THREE.BufferGeometry;
  pagneGeo: THREE.BufferGeometry;
  sneakerMidsole: THREE.BufferGeometry;
  sneakerOutsole: THREE.BufferGeometry;
  sneakerUpper: THREE.BufferGeometry;
  loaferBody: THREE.BufferGeometry;
  loaferOutsole: THREE.BufferGeometry;
  sandalFootbed: THREE.BufferGeometry;
  bootShaft: THREE.BufferGeometry;
  bootUpper: THREE.BufferGeometry;
}

let _sharedCharGeos: SharedCharacterGeos | null = null;

function getSharedCharGeos(): SharedCharacterGeos {
  if (_sharedCharGeos) return _sharedCharGeos;

  // 1. Anatomical Torso Profile (waist -> ribcage -> chest -> shoulders)
  const torsoPts = [
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.155, 0.08),
    new THREE.Vector2(0.148, 0.19), // natural waist
    new THREE.Vector2(0.176, 0.34), // ribcage
    new THREE.Vector2(0.198, 0.46), // chest/pectoral
    new THREE.Vector2(0.185, 0.53), // upper trapezius
    new THREE.Vector2(0.095, 0.57), // neck root
  ];
  const torsoGeo = markShared(new THREE.LatheGeometry(torsoPts, 18));
  torsoGeo.scale(1.16, 1.0, 0.72);

  // Pelvis / Hips
  const pelvisGeo = markShared(new THREE.SphereGeometry(0.175, 16, 12));
  pelvisGeo.scale(1.15, 0.72, 0.78);

  // Sculpted Neck & Clavicle Blend
  const neckPts = [
    new THREE.Vector2(0.082, -0.05),
    new THREE.Vector2(0.068, 0.01),
    new THREE.Vector2(0.062, 0.07),
    new THREE.Vector2(0.066, 0.11),
  ];
  const neckGeo = markShared(new THREE.LatheGeometry(neckPts, 14));

  // Pleated Flowing Boubou Skirt
  const boubouGeo = markShared(new THREE.CylinderGeometry(0.22, 0.34, 0.62, 18, 1, false));
  // Draped Pagne Wrap
  const pagneGeo = markShared(new THREE.CylinderGeometry(0.20, 0.25, 0.58, 18, 1, false));

  // 2. Sculpted Sneaker Midsole (curved ergonomic side profile)
  const midsoleShape = new THREE.Shape();
  midsoleShape.moveTo(-0.105, 0.0);
  midsoleShape.lineTo(0.115, 0.0);
  midsoleShape.quadraticCurveTo(0.155, 0.008, 0.165, 0.032);
  midsoleShape.lineTo(0.138, 0.044);
  midsoleShape.lineTo(-0.088, 0.052);
  midsoleShape.quadraticCurveTo(-0.116, 0.045, -0.114, 0.014);
  midsoleShape.closePath();
  const sneakerMidsole = markShared(
    new THREE.ExtrudeGeometry(midsoleShape, {
      depth: 0.118,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }),
  );
  sneakerMidsole.translate(0, 0, -0.059);
  sneakerMidsole.rotateY(-Math.PI / 2);

  // Textured Sneaker Waffle Outsole
  const outsoleShape = new THREE.Shape();
  outsoleShape.moveTo(-0.108, -0.012);
  outsoleShape.lineTo(0.122, -0.012);
  outsoleShape.quadraticCurveTo(0.160, -0.005, 0.166, 0.016);
  outsoleShape.lineTo(0.130, 0.006);
  outsoleShape.lineTo(-0.105, 0.006);
  outsoleShape.closePath();
  const sneakerOutsole = markShared(
    new THREE.ExtrudeGeometry(outsoleShape, {
      depth: 0.122,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
    }),
  );
  sneakerOutsole.translate(0, 0, -0.061);
  sneakerOutsole.rotateY(-Math.PI / 2);

  // Sneaker Sculpted Upper + Toe Box + Padded Collar
  const sneakerUpperShape = new THREE.Shape();
  sneakerUpperShape.moveTo(-0.095, 0.038);
  sneakerUpperShape.lineTo(0.145, 0.032);
  sneakerUpperShape.quadraticCurveTo(0.158, 0.068, 0.105, 0.082);
  sneakerUpperShape.lineTo(0.025, 0.112); // tongue peak
  sneakerUpperShape.lineTo(-0.055, 0.108); // collar
  sneakerUpperShape.lineTo(-0.105, 0.095); // heel tab
  sneakerUpperShape.closePath();
  const sneakerUpper = markShared(
    new THREE.ExtrudeGeometry(sneakerUpperShape, {
      depth: 0.106,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }),
  );
  sneakerUpper.translate(0, 0, -0.053);
  sneakerUpper.rotateY(-Math.PI / 2);

  // 3. Tapered Dress Loafer / Derby
  const loaferShape = new THREE.Shape();
  loaferShape.moveTo(-0.095, 0.016);
  loaferShape.lineTo(0.155, 0.014);
  loaferShape.quadraticCurveTo(0.168, 0.048, 0.105, 0.064);
  loaferShape.lineTo(0.018, 0.084);
  loaferShape.lineTo(-0.035, 0.064);
  loaferShape.lineTo(-0.092, 0.076);
  loaferShape.lineTo(-0.102, 0.022);
  loaferShape.closePath();
  const loaferBody = markShared(
    new THREE.ExtrudeGeometry(loaferShape, {
      depth: 0.096,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.010,
      bevelSegments: 2,
    }),
  );
  loaferBody.translate(0, 0, -0.048);
  loaferBody.rotateY(-Math.PI / 2);

  const loaferOutsole = markShared(new THREE.BoxGeometry(0.114, 0.018, 0.275));

  // 4. Contoured Sandal Footbed
  const sandalShape = new THREE.Shape();
  sandalShape.moveTo(-0.098, -0.008);
  sandalShape.lineTo(0.135, -0.008);
  sandalShape.quadraticCurveTo(0.162, 0.004, 0.155, 0.022);
  sandalShape.lineTo(-0.098, 0.020);
  sandalShape.closePath();
  const sandalFootbed = markShared(
    new THREE.ExtrudeGeometry(sandalShape, {
      depth: 0.106,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
  );
  sandalFootbed.translate(0, 0, -0.053);
  sandalFootbed.rotateY(-Math.PI / 2);

  // 5. Heavy Boot Shaft & Reinforced Toe Upper
  const bootShaftPts = [
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.061, 0.07),
    new THREE.Vector2(0.066, 0.15),
    new THREE.Vector2(0.070, 0.18),
  ];
  const bootShaft = markShared(new THREE.LatheGeometry(bootShaftPts, 14));
  bootShaft.scale(0.96, 1.0, 1.08);

  const bootUpperShape = new THREE.Shape();
  bootUpperShape.moveTo(-0.100, 0.026);
  bootUpperShape.lineTo(0.148, 0.026);
  bootUpperShape.quadraticCurveTo(0.162, 0.072, 0.108, 0.090);
  bootUpperShape.lineTo(0.032, 0.125);
  bootUpperShape.lineTo(-0.095, 0.125);
  bootUpperShape.closePath();
  const bootUpper = markShared(
    new THREE.ExtrudeGeometry(bootUpperShape, {
      depth: 0.110,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }),
  );
  bootUpper.translate(0, 0, -0.055);
  bootUpper.rotateY(-Math.PI / 2);

  _sharedCharGeos = {
    torsoGeo,
    pelvisGeo,
    neckGeo,
    boubouGeo,
    pagneGeo,
    sneakerMidsole,
    sneakerOutsole,
    sneakerUpper,
    loaferBody,
    loaferOutsole,
    sandalFootbed,
    bootShaft,
    bootUpper,
  };
  return _sharedCharGeos;
}

// ---------------------------------------------------------------------------
// Reusable Sculpted Multi-Part Shoe Builder (used on characters & shop shelves)
// ---------------------------------------------------------------------------
export function buildSculptedShoeRig(
  shoeMat: THREE.Material,
  shoeAccentMat: THREE.Material,
  skinMat: THREE.Material,
  side: -1 | 1,
): Record<ShoeStyle | 'barefoot', THREE.Group> {
  const geos = getSharedCharGeos();
  const darkSoleMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.88 });
  const midsoleWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  const woodHeelMat = new THREE.MeshStandardMaterial({ color: '#291509', roughness: 0.52 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.25 });

  // 1. SNEAKERS
  const sneakers = new THREE.Group();
  const snOutsole = new THREE.Mesh(geos.sneakerOutsole, darkSoleMat);
  const snMidsole = new THREE.Mesh(geos.sneakerMidsole, midsoleWhiteMat);
  const snUpper = new THREE.Mesh(geos.sneakerUpper, shoeMat);
  snUpper.castShadow = true;
  // Side contrast swoosh/stripe + 3 white laces + heel pull tab
  const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.13), shoeAccentMat);
  sideStripe.position.set(side * 0.062, 0.062, 0.01);
  sideStripe.rotation.x = -0.22;
  const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.018), shoeAccentMat);
  pullTab.position.set(0, 0.106, -0.098);
  sneakers.add(snOutsole, snMidsole, snUpper, sideStripe, pullTab);
  for (let l = 0; l < 3; l++) {
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.068, 6), midsoleWhiteMat);
    lace.rotation.z = Math.PI / 2;
    lace.position.set(0, 0.088 + l * 0.011, 0.088 - l * 0.026);
    sneakers.add(lace);
  }

  // 2. LOAFERS / DERBIES
  const loafers = new THREE.Group();
  const lfSole = new THREE.Mesh(geos.loaferOutsole, woodHeelMat);
  lfSole.position.set(0, 0.008, 0.026);
  const lfHeel = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.022, 0.078), woodHeelMat);
  lfHeel.position.set(0, -0.004, -0.068);
  const lfBody = new THREE.Mesh(geos.loaferBody, shoeMat);
  lfBody.castShadow = true;
  const lfStrap = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.016, 0.036), shoeMat);
  lfStrap.position.set(0, 0.072, 0.034);
  const lfBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.014), brassMat);
  lfBuckle.position.set(0, 0.082, 0.034);
  loafers.add(lfSole, lfHeel, lfBody, lfStrap, lfBuckle);

  // 3. SANDALS (contoured footbed + visible anatomical toes + crisscross straps + buckle)
  const sandals = new THREE.Group();
  const sdBed = new THREE.Mesh(geos.sandalFootbed, woodHeelMat);
  const sdRim = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.012, 0.255), darkSoleMat);
  sdRim.position.set(0, -0.006, 0.022);
  const footInstep = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), skinMat);
  footInstep.scale.set(0.92, 0.62, 1.85);
  footInstep.position.set(0, 0.044, 0.018);
  const footHeel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), skinMat);
  footHeel.position.set(0, 0.044, -0.056);
  sandals.add(sdBed, sdRim, footInstep, footHeel);
  for (let t = 0; t < 5; t++) {
    const tx = (t - 2) * 0.0185 * side;
    const toeR = t === 0 ? 0.015 : 0.0115 - t * 0.0008;
    const toe = new THREE.Mesh(new THREE.SphereGeometry(toeR, 8, 6), skinMat);
    toe.position.set(tx, 0.032, 0.132 - Math.abs(t - 0.5) * 0.006);
    sandals.add(toe);
  }
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.018, 0.034), shoeMat);
  strap1.position.set(0, 0.052, 0.072);
  strap1.rotation.y = side * 0.22;
  const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.018, 0.034), shoeMat);
  strap2.position.set(0, 0.062, 0.022);
  strap2.rotation.y = side * -0.22;
  const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 12), shoeMat);
  ankleStrap.rotation.x = Math.PI / 2;
  ankleStrap.position.set(0, 0.088, -0.026);
  const sdBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.020, 0.020), brassMat);
  sdBuckle.position.set(side * 0.060, 0.088, -0.020);
  sandals.add(strap1, strap2, ankleStrap, sdBuckle);

  // 4. BOOTS (heavy lug sole + reinforced toe + tall laced shaft + brass eyelets)
  const boots = new THREE.Group();
  const btSole = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.026, 0.285), darkSoleMat);
  btSole.position.set(0, 0.004, 0.022);
  for (let g = -3; g <= 3; g++) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.014, 0.024), darkSoleMat);
    lug.position.set(0, -0.010, 0.022 + g * 0.038);
    boots.add(lug);
  }
  const btUpper = new THREE.Mesh(geos.bootUpper, shoeMat);
  btUpper.castShadow = true;
  const btShaft = new THREE.Mesh(geos.bootShaft, shoeMat);
  btShaft.position.set(0, 0.052, -0.018);
  btShaft.castShadow = true;
  const btCollar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 6, 12), woodHeelMat);
  btCollar.rotation.x = Math.PI / 2;
  btCollar.position.set(0, 0.228, -0.018);
  boots.add(btSole, btUpper, btShaft, btCollar);
  for (let e = 0; e < 4; e++) {
    const ey = 0.095 + e * 0.034;
    const ez = 0.068 - e * 0.012;
    [-0.034, 0.034].forEach((ex) => {
      const eyelet = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6), brassMat);
      eyelet.rotation.z = Math.PI / 2;
      eyelet.position.set(ex, ey, ez);
      boots.add(eyelet);
    });
    const bLace = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.066, 6), woodHeelMat);
    bLace.rotation.z = Math.PI / 2;
    bLace.position.set(0, ey, ez + 0.004);
    boots.add(bLace);
  }

  // 5. BAREFOOT (Babies < 4 yrs)
  const barefoot = new THREE.Group();
  const bfFoot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
  bfFoot.scale.set(0.95, 0.65, 1.75);
  bfFoot.position.set(0, 0.036, 0.026);
  barefoot.add(bfFoot);

  return { sneakers, loafers, sandals, boots, barefoot };
}

function getOrLoadCircularPhotoTexture(url: string): THREE.CanvasTexture {
  const cached = photoTextureCache.get(url);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 160, 160);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(80, 80, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  photoTextureCache.set(url, tex);

  const img = new Image();
  if (!url.startsWith('data:')) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    ctx.clearRect(0, 0, 160, 160);
    ctx.save();
    ctx.beginPath();
    ctx.arc(80, 80, 72, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const minDim = Math.min(img.width || 160, img.height || 160);
    const sx = ((img.width || minDim) - minDim) / 2;
    const sy = ((img.height || minDim) - minDim) / 2;
    ctx.drawImage(img, sx, sy, minDim, minDim, 8, 8, 144, 144);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(80, 80, 72, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    tex.needsUpdate = true;
  };
  img.src = url;
  return tex;
}

export function createCharacterRig(
  contactShadowTex: THREE.Texture,
  options: {
    name: string;
    ageYears: number;
    gender?: Gender;
    faceStyle?: number;
    hairStyle?: HairStyle;
    outfitStyle?: OutfitStyle;
    shoeStyle?: ShoeStyle;
    shoeColor?: string;
    photoUrl?: string | null;
    showPhoto?: boolean;
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
    drivingVehicleId?: string | null;
    wearingHelmet?: boolean;
    poseAction?: PoseAction;
    showNametag?: boolean;
    speechText?: string;
  },
): CharacterRig {
  const root = new THREE.Group();
  const geos = getSharedCharGeos();
  const waxTex = makeWaxFabricTexture(4);
  const skinBump = getSharedSkinBump();
  const leatherBump = getSharedLeatherBump();
  const irisTex = getSharedIrisTexture();

  // Photorealistic Physical Materials (skin sheen + pore bump, glossy clearcoat iris & leather)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: options.skinColor,
    roughness: 0.54,
    metalness: 0.01,
    sheen: 0.28,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#ffd7c2'),
    bumpMap: skinBump,
    bumpScale: 0.0025,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: '#6b2d26',
    roughness: 0.36,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: options.hairColor,
    roughness: 0.52,
    metalness: 0.05,
    sheen: 0.42,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#94a3b8'),
  });
  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: options.outfitColor,
    roughness: 0.74,
    metalness: 0.03,
    sheen: 0.22,
    sheenRoughness: 0.78,
  });
  const waxOutfitMat = new THREE.MeshStandardMaterial({
    color: options.outfitColor,
    map: waxTex,
    roughness: 0.68,
    metalness: 0.05,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: options.outfitColor,
    roughness: 0.74,
    metalness: 0.03,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshPhysicalMaterial({
    color: options.shoeColor || '#78350f',
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    bumpMap: leatherBump,
    bumpScale: 0.003,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.42,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: options.eyeColor,
    map: irisTex,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.14,
    clearcoat: 0.85,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#050507', roughness: 0.1 });
  const corneaHighlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const collarMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.62 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.32, metalness: 0.55 });
  const tieMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.42, metalness: 0.08 });
  const beltMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.48 });

  // Contact shadow
  const shadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Pelvis + Anatomical Torso Group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.82;
  bodyPivot.add(torsoGroup);

  const pelvis = new THREE.Mesh(geos.pelvisGeo, pantsMat);
  pelvis.position.y = -0.02;
  pelvis.castShadow = true;
  torsoGroup.add(pelvis);

  const chestMesh = new THREE.Mesh(geos.torsoGeo, outfitMat);
  chestMesh.position.y = 0.02;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torsoGroup.add(chestMesh);

  // Belt & Metallic Buckle
  const beltGroup = new THREE.Group();
  const beltStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.045, 16), beltMat);
  beltStrap.scale.set(1.16, 1, 0.76);
  beltStrap.position.y = 0.035;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.052, 0.02), accentMat);
  buckle.position.set(0, 0.035, 0.13);
  beltGroup.add(beltStrap, buckle);
  torsoGroup.add(beltGroup);

  // Flowing Boubou Robe & Gold-Embroidered V-Placket
  const boubouSkirt = new THREE.Mesh(geos.boubouGeo, waxOutfitMat);
  boubouSkirt.position.y = -0.15;
  boubouSkirt.castShadow = true;
  torsoGroup.add(boubouSkirt);

  const boubouPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.28, 0.025), accentMat);
  boubouPlacket.position.set(0, 0.36, 0.138);
  torsoGroup.add(boubouPlacket);

  // Traditional Pagne Wrap Skirt
  const pagneWrap = new THREE.Mesh(geos.pagneGeo, waxOutfitMat);
  pagneWrap.position.y = -0.22;
  pagneWrap.castShadow = true;
  torsoGroup.add(pagneWrap);

  // Sculpted Shirt Collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 8, 16), collarMat);
  collar.rotation.x = Math.PI * 0.44;
  collar.position.set(0, 0.56, 0.01);
  torsoGroup.add(collar);

  const varsityBadge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.02), accentMat);
  varsityBadge.position.set(0.11, 0.39, 0.132);
  torsoGroup.add(varsityBadge);

  // Tailored Suit Lapels, Tie & Buttons
  const tieMesh = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.27, 0.024), tieMat);
  tieMesh.position.set(0, 0.37, 0.138);
  torsoGroup.add(tieMesh);

  const suitGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.24, 0.024), collarMat);
    lapel.position.set(side * 0.054, 0.43, 0.134);
    lapel.rotation.z = side * -0.22;
    suitGroup.add(lapel);
  });
  [0.24, 0.16].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), accentMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, by, 0.142);
    suitGroup.add(btn);
  });
  torsoGroup.add(suitGroup);

  const hoodMesh = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.055, 8, 16), outfitMat);
  hoodMesh.rotation.x = Math.PI * 0.36;
  hoodMesh.position.set(0, 0.53, -0.06);
  torsoGroup.add(hoodMesh);

  const hoodiePocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.032), outfitMat);
  hoodiePocket.position.set(0, 0.14, 0.132);
  torsoGroup.add(hoodiePocket);

  // School Backpack
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 0.29, -0.17);
  const packMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.72 });
  const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 0.13), packMat);
  packBody.castShadow = true;
  const packPocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.15, 0.045),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.7 }),
  );
  packPocket.position.set(0, -0.06, -0.07);
  backpackGroup.add(packBody, packPocket);
  torsoGroup.add(backpackGroup);

  // -------------------------------------------------------------------------
  // Photorealistic Sculpted Head & Facial Anatomy
  // -------------------------------------------------------------------------
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.60;
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(geos.neckGeo, skinMat);
  neck.position.y = -0.02;
  headGroup.add(neck);

  // Sculpted Cranium + Cheekbones + Tapered Jawline/Chin
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 20), skinMat);
  cranium.scale.set(0.88, 1.06, 0.96);
  cranium.position.set(0, 0.185, -0.005);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 14), skinMat);
  jaw.scale.set(0.84, 0.92, 0.88);
  jaw.position.set(0, 0.108, 0.025);
  jaw.castShadow = true;
  headGroup.add(jaw);

  // Subtle Cheekbone fullness
  [-0.072, 0.072].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), skinMat);
    cheek.scale.set(1.0, 0.82, 0.95);
    cheek.position.set(cx, 0.155, 0.118);
    headGroup.add(cheek);
  });

  // Sculpted Ears with Outer Helix
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), skinMat);
    ear.scale.set(0.45, 1.25, 0.78);
    ear.position.set(side * 0.162, 0.175, -0.01);
    ear.rotation.z = side * -0.15;
    headGroup.add(ear);
  });

  // Multi-Layered Glossy Realistic Eyes + Upper Eyelids
  const makeRealisticEye = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.192, 0.152);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), scleraMat);
    sclera.scale.set(1.18, 0.78, 0.56);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 12), eyeMat);
    iris.scale.set(1.0, 1.0, 0.45);
    iris.position.z = 0.011;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0078, 10, 10), pupilMat);
    pupil.position.z = 0.0165;
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 6), corneaHighlightMat);
    glint.position.set(0.004, 0.004, 0.0195);
    const upperLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.0055, 6, 12, Math.PI),
      skinMat,
    );
    upperLid.position.set(0, 0.006, 0.006);
    g.add(sclera, iris, pupil, glint, upperLid);
    return g;
  };
  headGroup.add(makeRealisticEye(-0.062), makeRealisticEye(0.062));

  // Arched Sculpted Eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.008, 0.048, 4, 8);
  browGeo.rotateZ(Math.PI / 2);
  const browLeft = new THREE.Mesh(browGeo, hairMat);
  browLeft.position.set(-0.062, 0.228, 0.158);
  const browRight = new THREE.Mesh(browGeo, hairMat);
  browRight.position.set(0.062, 0.228, 0.158);
  headGroup.add(browLeft, browRight);

  // Sculpted Nose Bridge + Tip + Nostrils
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.042, 4, 8), skinMat);
  noseBridge.position.set(0, 0.168, 0.172);
  noseBridge.rotation.x = -0.35;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), skinMat);
  noseTip.scale.set(1.05, 0.85, 1.0);
  noseTip.position.set(0, 0.145, 0.184);
  [-0.014, 0.014].forEach((nx) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), skinMat);
    nostril.position.set(nx, 0.142, 0.174);
    headGroup.add(nostril);
  });
  headGroup.add(noseBridge, noseTip);

  // Contoured Upper & Lower Lips
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.098, 0.156);
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.036, 4, 8), lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, 0.006, 0.004);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.032, 4, 8), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.007, 0.003);
  mouthGroup.add(upperLip, lowerLip);
  headGroup.add(mouthGroup);

  // Traditional Headwrap / Foulard (for pagne/wax/boubou)
  const headwrapMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.168, 0.056, 10, 18),
    waxOutfitMat,
  );
  headwrapMesh.rotation.x = Math.PI * 0.42;
  headwrapMesh.position.set(0, 0.285, -0.015);
  headGroup.add(headwrapMesh);

  // Senior Beard & Mustache
  const seniorBeardGroup = new THREE.Group();
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), hairMat);
  beard.scale.set(0.95, 0.9, 0.72);
  beard.position.set(0, 0.055, 0.085);
  const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.068, 4, 8), hairMat);
  mustache.rotation.z = Math.PI / 2;
  mustache.position.set(0, 0.118, 0.156);
  seniorBeardGroup.add(beard, mustache);
  seniorBeardGroup.visible = false;
  headGroup.add(seniorBeardGroup);

  const hairVariants = buildHairVariants(hairMat);
  Object.values(hairVariants).forEach((hg) => headGroup.add(hg));

  // 3D Protective Motorcycle Helmet
  const helmetGroup = new THREE.Group();
  const helmetShellMat = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    metalness: 0.35,
    roughness: 0.2,
    clearcoat: 0.9,
  });
  const helmetStripeMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.35,
    metalness: 0.25,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#020617',
    metalness: 0.4,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.85,
  });
  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.235, 20, 16), helmetShellMat);
  helmetShell.position.y = 0.185;
  helmetShell.castShadow = true;
  const helmetStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.23, 0.42), helmetStripeMat);
  helmetStripe.position.set(0, 0.295, 0);
  const helmetVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.238, 0.238, 0.115, 16, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
    visorMat,
  );
  helmetVisor.position.set(0, 0.19, 0.02);
  const chinGuard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.20, 0.095, 14, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
    helmetShellMat,
  );
  chinGuard.position.set(0, 0.075, 0.02);
  helmetGroup.add(helmetShell, helmetStripe, helmetVisor, chinGuard);
  helmetGroup.visible = false;
  headGroup.add(helmetGroup);

  // -------------------------------------------------------------------------
  // Articulated Anatomical Arms & Sculpted Hands (Deltoid -> Upper Arm -> Forearm -> Palm+Thumb+Fingers)
  // -------------------------------------------------------------------------
  const makeArticulatedArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.245, 0.49, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), sleeveMat);
    deltoid.position.y = -0.01;
    deltoid.castShadow = true;
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 6, 10), sleeveMat);
    sleeve.position.y = -0.13;
    sleeve.castShadow = true;
    arm.add(deltoid, sleeve);

    const forearm = new THREE.Group();
    forearm.position.y = -0.255;
    const forearmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.22, 10), skinMat);
    forearmMesh.position.y = -0.11;
    forearmMesh.castShadow = true;

    // Sculpted Hand (Palm + Fingers Block + Angled Thumb)
    const handGroup = new THREE.Group();
    handGroup.position.y = -0.245;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.062, 0.056), skinMat);
    palm.castShadow = true;
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.054, 0.048), skinMat);
    fingers.position.set(0, -0.052, 0.004);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.032, 4, 6), skinMat);
    thumb.position.set(side * -0.012, -0.014, 0.034);
    thumb.rotation.x = 0.55;
    handGroup.add(palm, fingers, thumb);

    forearm.add(forearmMesh, handGroup);
    arm.add(forearm);

    return { arm, forearm, sleeve };
  };

  const leftArmBuilt = makeArticulatedArm(-1);
  const rightArmBuilt = makeArticulatedArm(1);
  const leftArm = leftArmBuilt.arm;
  const rightArm = rightArmBuilt.arm;
  const leftForearm = leftArmBuilt.forearm;
  const rightForearm = rightArmBuilt.forearm;
  torsoGroup.add(leftArm, rightArm);

  // Briefcase attached to Left Forearm
  const briefcaseGroup = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#451a03',
    roughness: 0.4,
    metalness: 0.12,
    bumpMap: leatherBump,
    bumpScale: 0.003,
  });
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.38), leatherMat);
  caseBody.position.set(-0.04, -0.36, 0.02);
  caseBody.castShadow = true;
  briefcaseGroup.add(caseBody);
  leftForearm.add(briefcaseGroup);

  // Walking Cane attached to Right Forearm (Senior 60+)
  const caneGroup = new THREE.Group();
  const caneWoodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.38, metalness: 0.1 });
  const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.013, 0.78, 8), caneWoodMat);
  caneShaft.position.set(0.04, -0.56, 0.08);
  caneShaft.castShadow = true;
  const caneHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.14), caneWoodMat);
  caneHandle.position.set(0.04, -0.18, 0.04);
  caneGroup.add(caneShaft, caneHandle);
  rightForearm.add(caneGroup);

  // -------------------------------------------------------------------------
  // Articulated Anatomical Legs + 4 Multi-Part Sculpted Shoe Styles
  // -------------------------------------------------------------------------
  const shoeStyleGroups: Record<ShoeStyle | 'barefoot', THREE.Group[]> = {
    sneakers: [],
    loafers: [],
    sandals: [],
    boots: [],
    barefoot: [],
  };

  const makeArticulatedLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.112, -0.06, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.068, 0.34, 12), pantsMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), pantsMat);
    knee.position.y = -0.35;
    leg.add(thigh, knee);

    const shin = new THREE.Group();
    shin.position.y = -0.36;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.048, 0.33, 12), pantsMat);
    calf.position.y = -0.165;
    calf.castShadow = true;
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.040, 0.08, 10), skinMat);
    ankle.position.y = -0.34;

    const shoeAnchor = new THREE.Group();
    shoeAnchor.position.set(0, -0.382, 0.015);
    const builtShoes = buildSculptedShoeRig(shoeMat, shoeAccentMat, skinMat, side);
    (Object.keys(builtShoes) as Array<ShoeStyle | 'barefoot'>).forEach((k) => {
      shoeAnchor.add(builtShoes[k]);
      shoeStyleGroups[k].push(builtShoes[k]);
    });

    shin.add(calf, ankle, shoeAnchor);
    leg.add(shin);

    return { leg, shin };
  };

  const leftLegBuilt = makeArticulatedLeg(-1);
  const rightLegBuilt = makeArticulatedLeg(1);
  const leftLeg = leftLegBuilt.leg;
  const rightLeg = rightLegBuilt.leg;
  const leftShin = leftLegBuilt.shin;
  const rightShin = rightLegBuilt.shin;
  torsoGroup.add(leftLeg, rightLeg);

  // Composite Drivable Hyper-Realistic Motorcycle / Sportbike / Tricycle
  const motoPaintMat = new THREE.MeshPhysicalMaterial({
    color: '#dc2626',
    metalness: 0.68,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.86, roughness: 0.2 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.88 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 1.5,
  });

  const motoBuilt = buildRealisticMotorcycle({
    variant: 'street',
    color: '#dc2626',
    includeRider: false,
    sharedPaintMat: motoPaintMat,
    sharedMetalMat: metalMat,
    sharedSeatMat: seatMat,
    sharedTireMat: tireMat,
    sharedHeadlightMat: headlightMat,
  });
  const motoGroup = motoBuilt.group;
  motoGroup.visible = false;
  root.add(motoGroup);
  const motoWheels = motoBuilt.wheels;
  const motoCanopy = motoBuilt.tricycleGroup;

  // Composite Drivable Sculpted Cars (Sedan, Taxi, SUV, Supercar, Cabriolet, Pickup, Limousine)
  const carPaintMat = new THREE.MeshPhysicalMaterial({
    color: '#2563eb',
    metalness: 0.68,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bae6fd',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.36,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.2,
  });

  const carBuilt = buildRealisticCar({
    variant: 'sedan',
    color: '#2563eb',
    transparentCabin: true,
    sharedPaintMat: carPaintMat,
    sharedGlassMat: glassMat,
    sharedTireMat: tireMat,
    sharedMetalMat: metalMat,
    sharedHeadlightMat: headlightMat,
    sharedTailLightMat: tailLightMat,
  });
  const carGroup = carBuilt.group;
  carGroup.visible = false;
  root.add(carGroup);
  const carWheels = carBuilt.wheels;
  const carTaxiSign = carBuilt.taxiSign;

  // Composite Drivable Bicycle (usable 8+ yrs)
  const bikeGroup = new THREE.Group();
  bikeGroup.visible = false;
  root.add(bikeGroup);

  const bikePaintMat = new THREE.MeshPhysicalMaterial({
    color: '#10b981',
    metalness: 0.6,
    roughness: 0.25,
    clearcoat: 0.85,
  });
  const bikeWheels: THREE.Mesh[] = [];
  const bikeTireGeo = new THREE.TorusGeometry(0.32, 0.036, 8, 20);
  bikeTireGeo.rotateY(Math.PI / 2);
  const bikeSpokeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6);
  const makeBikeWheel = (z: number) => {
    const w = new THREE.Mesh(bikeTireGeo, tireMat);
    w.position.set(0, 0.34, z);
    w.castShadow = true;
    const sp1 = new THREE.Mesh(bikeSpokeGeo, metalMat);
    const sp2 = new THREE.Mesh(bikeSpokeGeo, metalMat);
    sp2.rotation.x = Math.PI / 2;
    w.add(sp1, sp2);
    bikeGroup.add(w);
    bikeWheels.push(w);
    return w;
  };
  makeBikeWheel(0.62);
  makeBikeWheel(-0.58);
  const bikeTopTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), bikePaintMat);
  bikeTopTube.rotation.x = Math.PI / 2;
  bikeTopTube.position.set(0, 0.74, 0.04);
  const bikeDownTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.74, 8), bikePaintMat);
  bikeDownTube.rotation.x = 0.85;
  bikeDownTube.position.set(0, 0.55, 0.22);
  const bikeSeatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.45, 8), bikePaintMat);
  bikeSeatPost.rotation.x = -0.22;
  bikeSeatPost.position.set(0, 0.62, -0.18);
  const bikeSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.26), seatMat);
  bikeSaddle.position.set(0, 0.85, -0.24);
  const bikeFork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8), metalMat);
  bikeFork.rotation.x = -0.28;
  bikeFork.position.set(0, 0.62, 0.52);
  const bikeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.64, 8), metalMat);
  bikeBar.rotation.z = Math.PI / 2;
  bikeBar.position.set(0, 0.96, 0.42);
  bikeGroup.add(bikeTopTube, bikeDownTube, bikeSeatPost, bikeSaddle, bikeFork, bikeBar);

  // Composite Drivable Realistic SOTRACO Bus
  const busBuilt = buildRealisticSotracoBus({
    sharedGlassMat: glassMat,
    sharedTireMat: tireMat,
    sharedHeadlightMat: headlightMat,
  });
  const busGroup = busBuilt.group;
  busGroup.visible = false;
  root.add(busGroup);
  const busWheels = busBuilt.wheels;

  // Composite Flyable Realistic Airplane
  const planePaintMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    metalness: 0.45,
    roughness: 0.18,
    clearcoat: 0.95,
  });
  const planeBuilt = buildRealisticAirplane({
    sharedPaintMat: planePaintMat,
    sharedGlassMat: glassMat,
    sharedTireMat: tireMat,
    sharedMetalMat: metalMat,
  });
  const planeGroup = planeBuilt.group;
  planeGroup.visible = false;
  root.add(planeGroup);
  const propellerGroup = planeBuilt.propellerGroup;

  // Nametag + Speech Bubble Sprite
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 512;
  nameCanvas.height = 160;
  const nameTexture = new THREE.CanvasTexture(nameCanvas);
  nameTexture.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({
    map: nameTexture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const nameSprite = new THREE.Sprite(spriteMat);
  nameSprite.scale.set(2.8, 0.88, 1);
  nameSprite.position.set(0, 2.3, 0);
  nameSprite.visible = options.showNametag !== false;
  root.add(nameSprite);

  // Floating Circular Profile Photo Sprite
  const photoMat = new THREE.SpriteMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const photoSprite = new THREE.Sprite(photoMat);
  photoSprite.scale.set(0.95, 0.95, 1);
  photoSprite.position.set(0, 3.25, 0);
  photoSprite.visible = false;
  root.add(photoSprite);

  const rig: CharacterRig = {
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    shoeStyleGroups,
    hairVariants,
    headwrapMesh,
    sleeveLeftMesh: leftArmBuilt.sleeve,
    sleeveRightMesh: rightArmBuilt.sleeve,
    chestMesh,
    boubouSkirt,
    boubouPlacket,
    pagneWrap,
    tieMesh,
    suitGroup,
    hoodMesh,
    hoodiePocket,
    varsityBadge,
    beltGroup,
    backpackGroup,
    briefcaseGroup,
    caneGroup,
    seniorBeardGroup,
    browLeft,
    browRight,
    mouthGroup,
    bikeGroup,
    bikeWheels,
    bikePaintMat,
    motoGroup,
    motoWheels,
    motoCanopy,
    motoPaintMat,
    motoBuilt,
    carGroup,
    carWheels,
    carPaintMat,
    carTaxiSign,
    carBuilt,
    carSeatY: 0.52,
    busGroup,
    busWheels,
    planeGroup,
    propellerGroup,
    planePaintMat,
    helmetGroup,
    contactShadow,
    nameSprite,
    nameCanvas,
    nameTexture,
    photoSprite,
    lastPhotoUrl: null,
    skinMat,
    lipMat,
    hairMat,
    outfitMat,
    waxOutfitMat,
    sleeveMat,
    pantsMat,
    shoeMat,
    shoeAccentMat,
    eyeMat,
    lastLabelKey: '',
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (!m.geometry.userData?.shared) {
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      waxTex.dispose();
      shadowMat.dispose();
      nameTexture.dispose();
      spriteMat.dispose();
      photoMat.dispose();
    },
  };

  applyCharacterAppearance(rig, options);
  return rig;
}

// ---------------------------------------------------------------------------
// Volumetric Photorealistic Hairstyles
// ---------------------------------------------------------------------------
function buildHairVariants(hairMat: THREE.Material): Record<HairStyle, THREE.Group> {
  const fade = new THREE.Group();
  const fadeBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.190, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
  );
  fadeBase.scale.set(0.89, 1.04, 0.97);
  fadeBase.position.set(0, 0.20, -0.006);
  fadeBase.rotation.x = -0.14;
  fade.add(fadeBase);
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), hairMat);
    curl.position.set((col - 1.5) * 0.056, 0.355 - row * 0.014, 0.06 - row * 0.062);
    fade.add(curl);
  }

  const curly = new THREE.Group();
  const curlCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.208, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  curlCore.scale.set(0.92, 1.05, 0.98);
  curlCore.position.set(0, 0.205, -0.01);
  curly.add(curlCore);
  for (let i = 0; i < 18; i++) {
    const phi = (i / 18) * Math.PI * 2;
    const ring = i < 10 ? 0.145 : 0.095;
    const h = i < 10 ? 0.275 : 0.355;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.058, 9, 8), hairMat);
    puff.position.set(Math.cos(phi) * ring, h, Math.sin(phi) * ring * 0.92 - 0.01);
    curly.add(puff);
  }

  const short = new THREE.Group();
  const shortCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.193, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.57),
    hairMat,
  );
  shortCap.scale.set(0.89, 1.05, 0.98);
  shortCap.position.set(0, 0.195, -0.008);
  shortCap.rotation.x = -0.16;
  short.add(shortCap);

  const wavy = new THREE.Group();
  const wavyCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.198, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  wavyCap.scale.set(0.91, 1.05, 0.99);
  wavyCap.position.set(0, 0.20, -0.012);
  wavy.add(wavyCap);
  for (let i = -2; i <= 2; i++) {
    const waveCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(i * 0.048, 0.34, 0.06),
      new THREE.Vector3(i * 0.064, 0.30, -0.06),
      new THREE.Vector3(i * 0.072, 0.16, -0.165),
      new THREE.Vector3(i * 0.066, 0.05, -0.155),
    ]);
    const lock = new THREE.Mesh(new THREE.TubeGeometry(waveCurve, 10, 0.032, 7, false), hairMat);
    wavy.add(lock);
  }

  const dreads = new THREE.Group();
  const dreadCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.194, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  dreadCap.scale.set(0.89, 1.04, 0.98);
  dreadCap.position.set(0, 0.20, -0.01);
  dreads.add(dreadCap);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 1.55 - Math.PI * 0.775;
    const rx = Math.sin(a) * 0.168;
    const rz = -Math.cos(a) * 0.165;
    const dreadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx * 0.65, 0.31, rz * 0.65),
      new THREE.Vector3(rx * 1.05, 0.18, rz * 1.05),
      new THREE.Vector3(rx * 1.12, -0.02, rz * 1.08),
    ]);
    const strand = new THREE.Mesh(new THREE.TubeGeometry(dreadCurve, 8, 0.022, 6, false), hairMat);
    dreads.add(strand);
  }

  const long = new THREE.Group();
  const longCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.198, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.60),
    hairMat,
  );
  longCap.scale.set(0.91, 1.05, 0.99);
  longCap.position.set(0, 0.20, -0.012);
  long.add(longCap);
  for (let i = -4; i <= 4; i++) {
    const xOff = i * 0.042;
    const zBack = -0.155 + Math.abs(i) * 0.026;
    const lockCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff * 0.55, 0.34, 0.02),
      new THREE.Vector3(xOff * 1.05, 0.20, zBack),
      new THREE.Vector3(xOff * 1.12, 0.02, zBack - 0.02),
      new THREE.Vector3(xOff * 1.04, -0.14, zBack + 0.01),
    ]);
    const lock = new THREE.Mesh(new THREE.TubeGeometry(lockCurve, 10, 0.032, 7, false), hairMat);
    long.add(lock);
  }

  return { fade, curly, short, wavy, dreads, long };
}

function getCarVariantFromVehicleId(vehicleId: string | null | undefined): Exclude<CarVariant, 'police'> {
  switch (vehicleId) {
    case 'taxi_urbain':
      return 'taxi';
    case 'pickup_4x4':
    case 'suv_prestige':
      return 'suv';
    case 'pickup_ranger':
      return 'pickup';
    case 'supercar_gt':
      return 'supercar';
    case 'cabriolet_luxe':
      return 'cabriolet';
    case 'berline_presidentielle':
      return 'limo';
    default:
      return 'sedan';
  }
}

export function applyCharacterAppearance(
  rig: CharacterRig,
  params: {
    name: string;
    ageYears: number;
    gender?: Gender;
    faceStyle?: number;
    hairStyle?: HairStyle;
    outfitStyle?: OutfitStyle;
    shoeStyle?: ShoeStyle;
    shoeColor?: string;
    photoUrl?: string | null;
    showPhoto?: boolean;
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
    drivingVehicleId?: string | null;
    wearingHelmet?: boolean;
    speechText?: string;
  },
): void {
  const morph = getCharacterMorph(params.ageYears);
  const hairStyle: HairStyle = params.hairStyle || 'fade';
  const outfitStyle: OutfitStyle = params.outfitStyle || 'boubou';
  const shoeStyle: ShoeStyle = params.shoeStyle || 'sneakers';
  const faceStyle = params.faceStyle ?? 0;

  rig.skinMat.color.set(params.skinColor);
  _skinColorTmp.set(params.skinColor).lerp(_lipTargetColor, 0.42);
  rig.lipMat.color.copy(_skinColorTmp);
  rig.eyeMat.color.set(params.eyeColor);

  _baseHairColor.set(params.hairColor);
  _baseHairColor.lerp(_silverColor, morph.silverHairFactor);
  rig.hairMat.color.copy(_baseHairColor);

  const isBaby = params.ageYears < 4;
  const isBike = Boolean(params.drivingVehicleId && isBicycleVehicle(params.drivingVehicleId) && params.ageYears >= 8);
  const isDrivingMotor = Boolean(params.drivingVehicleId && !isBike && params.ageYears >= 18);
  const isCar = isDrivingMotor && isCarVehicle(params.drivingVehicleId);
  const isBus = isDrivingMotor && isBusVehicle(params.drivingVehicleId);
  const isPlane = isDrivingMotor && isPlaneVehicle(params.drivingVehicleId);
  const isMoto = isDrivingMotor && !isCar && !isBus && !isPlane;
  const isAnyVehicle = isBike || isDrivingMotor;
  const showHelmet = Boolean(params.wearingHelmet && !isBaby && (isMoto || isBike));

  rig.helmetGroup.visible = showHelmet;
  (Object.keys(rig.hairVariants) as HairStyle[]).forEach((k) => {
    rig.hairVariants[k].visible = !showHelmet && k === hairStyle;
  });

  rig.browLeft.rotation.z = faceStyle === 1 ? 0.12 : faceStyle === 2 ? -0.1 : 0.02;
  rig.browRight.rotation.z = -rig.browLeft.rotation.z;
  const browScale = faceStyle === 3 ? 1.25 : 1.0;
  rig.browLeft.scale.y = browScale;
  rig.browRight.scale.y = browScale;
  rig.mouthGroup.scale.setScalar(faceStyle === 4 ? 1.18 : 1.0);

  const isKidOrTeen = params.ageYears >= 4 && params.ageYears < 18;
  const isAdult = params.ageYears >= 36 && params.ageYears < 60;
  const isSenior = params.ageYears >= 60;

  if (isBaby) {
    rig.outfitMat.color.set('#fbbf24');
    rig.waxOutfitMat.color.set('#fbbf24');
    rig.sleeveMat.color.set('#fbbf24');
    rig.pantsMat.color.set('#f8fafc');
    rig.shoeMat.color.set(params.skinColor);
    (Object.keys(rig.shoeStyleGroups) as Array<ShoeStyle | 'barefoot'>).forEach((styleKey) => {
      rig.shoeStyleGroups[styleKey].forEach((g) => {
        g.visible = styleKey === 'barefoot';
      });
    });
  } else {
    rig.outfitMat.color.set(params.outfitColor);
    rig.waxOutfitMat.color.set(params.outfitColor);
    if (outfitStyle === 'varsity') {
      rig.sleeveMat.color.set('#f1f5f9');
    } else if (outfitStyle === 'jersey') {
      rig.sleeveMat.color.set(params.skinColor);
    } else {
      rig.sleeveMat.color.set(params.outfitColor);
    }
    rig.pantsMat.color.set(
      outfitStyle === 'suit' ? '#334155' : outfitStyle === 'boubou' ? params.outfitColor : '#1e293b',
    );
    const activeShoeHex = params.shoeColor || (outfitStyle === 'suit' || isSenior ? '#3f2314' : '#92400e');
    rig.shoeMat.color.set(activeShoeHex);
    _shoeColorTmp.set(activeShoeHex);
    // Contrast stripe/accent on sneakers
    rig.shoeAccentMat.color.set(_shoeColorTmp.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? '#0f172a' : '#f8fafc');

    (Object.keys(rig.shoeStyleGroups) as Array<ShoeStyle | 'barefoot'>).forEach((styleKey) => {
      rig.shoeStyleGroups[styleKey].forEach((g) => {
        g.visible = styleKey === shoeStyle;
      });
    });
  }

  const usesWaxMaterial = outfitStyle === 'wax' || outfitStyle === 'pagne' || outfitStyle === 'boubou';
  rig.chestMesh.material = usesWaxMaterial ? rig.waxOutfitMat : rig.outfitMat;

  rig.boubouSkirt.visible = !isBaby && outfitStyle === 'boubou';
  rig.boubouPlacket.visible = !isBaby && outfitStyle === 'boubou';
  rig.pagneWrap.visible = !isBaby && (outfitStyle === 'pagne' || outfitStyle === 'wax');
  rig.headwrapMesh.visible =
    !showHelmet && !isBaby && params.gender === 'feminine' && (outfitStyle === 'pagne' || outfitStyle === 'wax' || outfitStyle === 'boubou');
  rig.varsityBadge.visible = !isBaby && outfitStyle === 'varsity';
  rig.tieMesh.visible = !isBaby && outfitStyle === 'suit';
  rig.suitGroup.visible = !isBaby && outfitStyle === 'suit';
  rig.hoodMesh.visible = !isBaby && outfitStyle === 'hoodie';
  rig.hoodiePocket.visible = !isBaby && outfitStyle === 'hoodie';
  rig.beltGroup.visible = !isBaby && !usesWaxMaterial && outfitStyle !== 'hoodie';
  rig.backpackGroup.visible = isKidOrTeen;
  rig.briefcaseGroup.visible = isAdult && outfitStyle === 'suit';
  rig.caneGroup.visible = isSenior && !isAnyVehicle;
  rig.seniorBeardGroup.visible = isSenior && params.gender !== 'feminine';

  const unitHeight = 1.76;
  const s = morph.height / unitHeight;
  const genderBroadness = params.gender === 'feminine' ? 0.93 : params.gender === 'masculine' ? 1.03 : 0.98;
  rig.bodyPivot.scale.set(s * morph.torsoWidth * genderBroadness, s, s * morph.torsoWidth);
  rig.headGroup.scale.setScalar(morph.headScale);

  rig.bodyPivot.visible = true;
  rig.bikeGroup.visible = isBike;
  rig.motoGroup.visible = isMoto;
  rig.carGroup.visible = isCar;
  rig.busGroup.visible = isBus;
  rig.planeGroup.visible = isPlane;

  if (isPlane && params.drivingVehicleId) {
    const vItem = SHOP_CATALOG.find((c) => c.id === params.drivingVehicleId);
    if (vItem?.vehicleColor) {
      rig.planePaintMat.color.set(vItem.vehicleColor);
    }
    rig.contactShadow.scale.set(4.8, 5.2, 1);
    rig.nameSprite.position.y = 3.2;
  } else if (isBus) {
    rig.contactShadow.scale.set(3.2, 6.2, 1);
    rig.nameSprite.position.y = 3.35;
  } else if (isCar && params.drivingVehicleId) {
    const vItem = SHOP_CATALOG.find((c) => c.id === params.drivingVehicleId);
    if (vItem?.vehicleColor) {
      rig.carPaintMat.color.set(vItem.vehicleColor);
    }
    const carVar = getCarVariantFromVehicleId(params.drivingVehicleId);
    rig.carBuilt.setVariant?.(carVar);
    rig.carSeatY =
      carVar === 'supercar'
        ? 0.40
        : carVar === 'cabriolet'
        ? 0.48
        : carVar === 'suv' || carVar === 'pickup'
        ? 0.62
        : 0.52;
    rig.contactShadow.scale.set(carVar === 'limo' ? 2.5 : 2.3, carVar === 'limo' ? 5.2 : 4.3, 1);
    rig.nameSprite.position.y = carVar === 'supercar' ? 2.35 : 2.68;
  } else if (isBike && params.drivingVehicleId) {
    const vItem = SHOP_CATALOG.find((c) => c.id === params.drivingVehicleId);
    if (vItem?.vehicleColor) {
      rig.bikePaintMat.color.set(vItem.vehicleColor);
    }
    rig.contactShadow.scale.set(1.1, 1.9, 1);
    rig.nameSprite.position.y = 2.35;
  } else if (isMoto && params.drivingVehicleId) {
    const vItem = SHOP_CATALOG.find((c) => c.id === params.drivingVehicleId);
    if (vItem?.vehicleColor) {
      rig.motoPaintMat.color.set(vItem.vehicleColor);
    }
    const isTricycle = params.drivingVehicleId === 'tricycle_cargo';
    rig.motoCanopy.visible = isTricycle;
    rig.motoBuilt.rearSingleWheel.visible = !isTricycle;
    rig.contactShadow.scale.set(isTricycle ? 1.85 : 1.35, 2.35, 1);
    rig.nameSprite.position.y = 2.45;
  } else {
    const shadowScale = Math.max(0.55, s);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
    rig.nameSprite.position.y = morph.height + 0.55;
  }

  // Floating Profile Photo Sprite above nametag
  if (params.showPhoto && params.photoUrl && rig.nameSprite.visible) {
    if (rig.lastPhotoUrl !== params.photoUrl) {
      rig.lastPhotoUrl = params.photoUrl;
      const mat = rig.photoSprite.material as THREE.SpriteMaterial;
      mat.map = getOrLoadCircularPhotoTexture(params.photoUrl);
      mat.needsUpdate = true;
    }
    rig.photoSprite.position.y = rig.nameSprite.position.y + 0.96;
    rig.photoSprite.visible = true;
  } else {
    rig.photoSprite.visible = false;
  }

  const labelKey = `${params.name}|${Math.floor(params.ageYears)}|${params.speechText || ''}`;
  if (labelKey !== rig.lastLabelKey) {
    rig.lastLabelKey = labelKey;
    drawNameSprite(rig.nameCanvas, rig.nameTexture, params.name, params.ageYears, params.speechText);
  }
}

function drawNameSprite(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  name: string,
  ageYears: number,
  speechText?: string,
): void {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (speechText) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    roundRect(ctx, 24, 6, 464, 58, 18);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const clipped = speechText.length > 34 ? `${speechText.slice(0, 32)}…` : speechText;
    ctx.fillText(clipped, 256, 35);
  }

  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  roundRect(ctx, 76, 84, 360, 56, 14);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 25px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${name} · ${formatAge(ageYears)}`, 256, 112);

  texture.needsUpdate = true;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function animateCharacterRig(
  rig: CharacterRig,
  dt: number,
  speed: number,
  isJumping: boolean,
  ageYears: number,
  elapsed: number,
  poseAction: PoseAction = 'auto',
): void {
  const morph = getCharacterMorph(ageYears);
  const isBaby = ageYears < 4;
  const moving = speed > 0.2;

  // 1a. Airplane Pilot Pose
  if (rig.planeGroup.visible) {
    rig.propellerGroup.rotation.z += dt * (speed > 1.5 ? 28 : 10);
    rig.torsoGroup.position.set(0, 0.98, 1.42);
    rig.torsoGroup.rotation.set(0.06, 0, 0);
    rig.headGroup.rotation.set(-0.04, 0, 0);
    rig.leftArm.rotation.set(-0.92, 0, 0.14);
    rig.rightArm.rotation.set(-0.92, 0, -0.14);
    rig.leftForearm.rotation.set(-0.4, 0, 0);
    rig.rightForearm.rotation.set(-0.4, 0, 0);
    rig.leftLeg.rotation.set(-Math.PI * 0.45, 0, 0);
    rig.rightLeg.rotation.set(-Math.PI * 0.45, 0, 0);
    rig.leftShin.rotation.set(Math.PI * 0.42, 0, 0);
    rig.rightShin.rotation.set(Math.PI * 0.42, 0, 0);
    return;
  }

  // 1b. SOTRACO Bus Driver Pose
  if (rig.busGroup.visible) {
    for (const wheel of rig.busWheels) {
      wheel.rotation.x += speed * dt * 2.0;
    }
    rig.torsoGroup.position.set(0, 1.25, 2.2);
    rig.torsoGroup.rotation.set(0.04, 0, 0);
    rig.headGroup.rotation.set(-0.02, 0, 0);
    rig.leftArm.rotation.set(-0.88, 0, 0.15);
    rig.rightArm.rotation.set(-0.88, 0, -0.15);
    rig.leftForearm.rotation.set(-0.42, 0, 0);
    rig.rightForearm.rotation.set(-0.42, 0, 0);
    rig.leftLeg.rotation.set(-Math.PI * 0.46, 0, 0);
    rig.rightLeg.rotation.set(-Math.PI * 0.46, 0, 0);
    rig.leftShin.rotation.set(Math.PI * 0.44, 0, 0);
    rig.rightShin.rotation.set(Math.PI * 0.44, 0, 0);
    return;
  }

  // 1c. Car Driving Pose
  if (rig.carGroup.visible) {
    for (const wheel of rig.carWheels) {
      wheel.rotation.x += speed * dt * 2.4;
    }
    rig.torsoGroup.position.set(-0.34, rig.carSeatY, -0.14);
    rig.torsoGroup.rotation.set(0.08, 0, 0);
    rig.headGroup.rotation.set(-0.04, 0, 0);

    rig.leftArm.rotation.set(-0.92, 0, 0.16);
    rig.rightArm.rotation.set(-0.92, 0, -0.16);
    rig.leftForearm.rotation.set(-0.45, 0, 0);
    rig.rightForearm.rotation.set(-0.45, 0, 0);

    rig.leftLeg.rotation.set(-Math.PI * 0.45, 0, 0);
    rig.rightLeg.rotation.set(-Math.PI * 0.45, 0, 0);
    rig.leftShin.rotation.set(Math.PI * 0.42, 0, 0);
    rig.rightShin.rotation.set(Math.PI * 0.42, 0, 0);
    return;
  }

  // 1d. Bicycle Pedaling Pose
  if (rig.bikeGroup.visible) {
    for (const wheel of rig.bikeWheels) {
      wheel.rotation.x += speed * dt * 3.0;
    }
    const pedal = elapsed * Math.max(2, speed * 1.1);
    rig.torsoGroup.position.set(0, 0.94, -0.18);
    rig.torsoGroup.rotation.set(0.26, 0, 0);
    rig.headGroup.rotation.set(-0.22, 0, 0);
    rig.leftArm.rotation.set(-0.95, 0, 0.12);
    rig.rightArm.rotation.set(-0.95, 0, -0.12);
    rig.leftForearm.rotation.set(-0.25, 0, 0);
    rig.rightForearm.rotation.set(-0.25, 0, 0);
    const amp = moving ? 0.36 : 0.04;
    rig.leftLeg.rotation.set(-0.82 + Math.sin(pedal) * amp, 0, -0.18);
    rig.rightLeg.rotation.set(-0.82 - Math.sin(pedal) * amp, 0, 0.18);
    rig.leftShin.rotation.set(0.95 - Math.cos(pedal) * amp * 0.8, 0, 0);
    rig.rightShin.rotation.set(0.95 + Math.cos(pedal) * amp * 0.8, 0, 0);
    return;
  }

  // 1e. Motorcycle Riding Pose
  if (rig.motoGroup.visible) {
    for (const wheel of rig.motoWheels) {
      wheel.rotation.x += speed * dt * 2.8;
    }
    rig.torsoGroup.position.set(0, 0.80, -0.20);
    rig.torsoGroup.rotation.set(0.22, 0, 0);
    rig.headGroup.rotation.set(-0.18, 0, 0);

    rig.leftArm.rotation.set(-0.85, 0, 0.14);
    rig.rightArm.rotation.set(-0.85, 0, -0.14);
    rig.leftForearm.rotation.set(-0.35, 0, 0);
    rig.rightForearm.rotation.set(-0.35, 0, 0);

    rig.leftLeg.rotation.set(-0.78, 0, -0.32);
    rig.rightLeg.rotation.set(-0.78, 0, 0.32);
    rig.leftShin.rotation.set(1.05, 0, 0);
    rig.rightShin.rotation.set(1.05, 0, 0);
    return;
  }

  // 2. Baby Crawling
  if (isBaby) {
    rig.torsoGroup.rotation.set(Math.PI * 0.44, 0, 0);
    rig.torsoGroup.position.set(0, 0.36, 0);
    rig.headGroup.rotation.set(-Math.PI * 0.38, 0, 0);

    const crawlCycle = moving ? elapsed * 9.5 : elapsed * 2.0;
    const amp = moving ? 0.55 : 0.06;

    rig.leftArm.rotation.set(-Math.PI * 0.35 + Math.sin(crawlCycle) * amp, 0, 0);
    rig.rightArm.rotation.set(-Math.PI * 0.35 - Math.sin(crawlCycle) * amp, 0, 0);
    rig.leftForearm.rotation.set(-0.2, 0, 0);
    rig.rightForearm.rotation.set(-0.2, 0, 0);
    rig.leftLeg.rotation.set(-Math.PI * 0.25 - Math.sin(crawlCycle) * amp, 0, 0);
    rig.rightLeg.rotation.set(-Math.PI * 0.25 + Math.sin(crawlCycle) * amp, 0, 0);
    rig.leftShin.rotation.set(0.75, 0, 0);
    rig.rightShin.rotation.set(0.75, 0, 0);
    return;
  }

  // 3. Seated / Dining Pose
  if (!moving && !isJumping && (poseAction === 'sit' || poseAction === 'dine')) {
    rig.torsoGroup.position.set(0, 0.56, 0);
    rig.torsoGroup.rotation.set(0.06, 0, 0);
    rig.headGroup.rotation.set(
      poseAction === 'dine' ? 0.08 + Math.sin(elapsed * 2.4) * 0.05 : -0.04,
      Math.sin(elapsed * 0.8) * 0.08,
      0,
    );

    rig.leftLeg.rotation.set(-Math.PI * 0.48, 0, 0);
    rig.rightLeg.rotation.set(-Math.PI * 0.48, 0, 0);
    rig.leftShin.rotation.set(Math.PI * 0.48, 0, 0);
    rig.rightShin.rotation.set(Math.PI * 0.48, 0, 0);

    if (poseAction === 'dine') {
      const eat = Math.sin(elapsed * 3.1) * 0.28;
      rig.leftArm.rotation.set(-0.55, 0, 0.08);
      rig.leftForearm.rotation.set(-0.55, 0, 0);
      rig.rightArm.rotation.set(-0.72 + eat * 0.5, 0, -0.1);
      rig.rightForearm.rotation.set(-1.1 + eat, 0, 0);
    } else {
      rig.leftArm.rotation.set(-0.45, 0, 0.08);
      rig.rightArm.rotation.set(-0.45, 0, -0.08);
      rig.leftForearm.rotation.set(-0.45, 0, 0);
      rig.rightForearm.rotation.set(-0.45, 0, 0);
    }
    return;
  }

  // 3b. Physical Work Pose
  if (!moving && !isJumping && poseAction === 'work') {
    const workCycle = elapsed * 6.5;
    const swing = Math.sin(workCycle);
    rig.torsoGroup.position.set(0, 0.78 + Math.abs(swing) * 0.04, 0);
    rig.torsoGroup.rotation.set(0.24 + swing * 0.14, 0, 0);
    rig.headGroup.rotation.set(0.12 - swing * 0.08, 0, 0);

    rig.leftArm.rotation.set(-0.95 + swing * 0.65, 0, 0.14);
    rig.rightArm.rotation.set(-1.15 - swing * 0.65, 0, -0.14);
    rig.leftForearm.rotation.set(-0.65, 0, 0);
    rig.rightForearm.rotation.set(-0.75 + swing * 0.35, 0, 0);

    rig.leftLeg.rotation.set(-0.22, 0, -0.08);
    rig.rightLeg.rotation.set(0.18, 0, 0.08);
    rig.leftShin.rotation.set(0.32, 0, 0);
    rig.rightShin.rotation.set(0.16, 0, 0);
    return;
  }

  // 4. Festive West African Dance Pose
  if (!moving && !isJumping && poseAction === 'dance') {
    const beat = elapsed * 8.2;
    const bounce = Math.abs(Math.sin(beat)) * 0.09;
    rig.torsoGroup.position.set(Math.sin(beat * 0.5) * 0.05, 0.78 + bounce, 0);
    rig.torsoGroup.rotation.set(0.08 + Math.sin(beat) * 0.06, Math.sin(beat * 0.5) * 0.16, Math.sin(beat * 0.5) * 0.06);
    rig.headGroup.rotation.set(-0.04, -Math.sin(beat * 0.5) * 0.12, Math.cos(beat) * 0.06);

    rig.leftArm.rotation.set(-0.65 + Math.sin(beat) * 0.55, 0, 0.35 + Math.cos(beat) * 0.18);
    rig.rightArm.rotation.set(-0.65 - Math.sin(beat) * 0.55, 0, -0.35 - Math.cos(beat) * 0.18);
    rig.leftForearm.rotation.set(-0.85 + Math.cos(beat) * 0.35, 0, 0);
    rig.rightForearm.rotation.set(-0.85 - Math.cos(beat) * 0.35, 0, 0);

    rig.leftLeg.rotation.set(-0.22 + Math.sin(beat) * 0.25, 0, 0);
    rig.rightLeg.rotation.set(-0.22 - Math.sin(beat) * 0.25, 0, 0);
    rig.leftShin.rotation.set(0.42 + Math.max(0, -Math.sin(beat)) * 0.35, 0, 0);
    rig.rightShin.rotation.set(0.42 + Math.max(0, Math.sin(beat)) * 0.35, 0, 0);
    return;
  }

  // 5. Standing / Walking / Running / Jumping
  rig.torsoGroup.position.set(0, 0.82, 0);
  rig.torsoGroup.rotation.set(morph.postureTilt, 0, 0);
  rig.headGroup.rotation.set(-morph.postureTilt * 0.5, 0, 0);

  if (isJumping) {
    rig.leftArm.rotation.set(THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.95, 10, dt), 0, 0.15);
    rig.rightArm.rotation.set(THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.95, 10, dt), 0, -0.15);
    rig.leftForearm.rotation.set(-0.5, 0, 0);
    rig.rightForearm.rotation.set(-0.5, 0, 0);
    rig.leftLeg.rotation.set(THREE.MathUtils.damp(rig.leftLeg.rotation.x, -0.45, 10, dt), 0, 0);
    rig.rightLeg.rotation.set(THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0.35, 10, dt), 0, 0);
    rig.leftShin.rotation.set(0.75, 0, 0);
    rig.rightShin.rotation.set(0.4, 0, 0);
    return;
  }

  if (moving) {
    const isRun = speed > 6.2;
    const strideFreq = isRun ? 12.5 : 8.5;
    const strideAmp = isRun ? 0.82 : 0.56;
    const phase = elapsed * strideFreq;

    rig.leftLeg.rotation.set(Math.sin(phase) * strideAmp, 0, 0);
    rig.rightLeg.rotation.set(-Math.sin(phase) * strideAmp, 0, 0);
    rig.leftShin.rotation.set(Math.max(0.06, -Math.cos(phase) * (isRun ? 0.72 : 0.42)), 0, 0);
    rig.rightShin.rotation.set(Math.max(0.06, Math.cos(phase) * (isRun ? 0.72 : 0.42)), 0, 0);

    rig.leftArm.rotation.set(-Math.sin(phase) * strideAmp * 0.82, 0, 0.05);
    rig.rightArm.rotation.set(
      ageYears >= 60 ? Math.sin(phase) * 0.25 - 0.22 : Math.sin(phase) * strideAmp * 0.82,
      0,
      -0.05,
    );
    rig.leftForearm.rotation.set(isRun ? -0.75 : -0.32, 0, 0);
    rig.rightForearm.rotation.set(isRun ? -0.75 : -0.32, 0, 0);
    rig.torsoGroup.position.y = 0.82 + Math.abs(Math.sin(phase)) * 0.045;
  } else {
    const breath = Math.sin(elapsed * 2.1) * 0.03;
    rig.leftLeg.rotation.set(THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt), 0, 0);
    rig.rightLeg.rotation.set(THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt), 0, 0);
    rig.leftShin.rotation.set(THREE.MathUtils.damp(rig.leftShin.rotation.x, 0, 10, dt), 0, 0);
    rig.rightShin.rotation.set(THREE.MathUtils.damp(rig.rightShin.rotation.x, 0, 10, dt), 0, 0);
    rig.leftArm.rotation.set(THREE.MathUtils.damp(rig.leftArm.rotation.x, breath, 10, dt), 0, 0.04);
    rig.rightArm.rotation.set(
      THREE.MathUtils.damp(rig.rightArm.rotation.x, ageYears >= 60 ? -0.18 : -breath, 10, dt),
      0,
      -0.04,
    );
    rig.leftForearm.rotation.set(THREE.MathUtils.damp(rig.leftForearm.rotation.x, -0.12, 10, dt), 0, 0);
    rig.rightForearm.rotation.set(THREE.MathUtils.damp(rig.rightForearm.rotation.x, -0.12, 10, dt), 0, 0);
  }
}
