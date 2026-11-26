import * as THREE from 'three';
import { BUILDING_ZONES, SOTRACO_BUS_STOPS, WORLD_BOUNDARY } from '../shared/gameData.ts';
import type {
  BusBoardingState,
  BusStopDefinition,
  NpcCitizenInfo,
  NpcDialogueResult,
  NpcInteractionAction,
  TrafficLightPhase,
  WeatherType,
  WorldTimeState,
} from '../shared/types.ts';
import type { CityTextureSet } from './textures.ts';
import {
  buildBoulevardPalms,
  buildCantileverTrafficLight,
  buildCityLandmark,
  buildRealisticBancoHouse,
  buildRealisticVilla,
  type BuildingCollider,
} from './buildings.ts';
import {
  buildRealisticCar,
  buildRealisticMotorcycle,
  buildRealisticSotracoBus,
  type CarVariant,
} from './vehicles.ts';
import { buildSculptedShoeRig } from './characterMesh.ts';

export type { BuildingCollider };

export interface CityTickInput {
  playerPos: THREE.Vector3;
  playerSpeed: number;
  playerYaw: number;
  isDriving: boolean;
  isPlayerCar: boolean;
  isPlayerPlane?: boolean;
  ridingBusIndex?: number | null;
  policePursuitActive: boolean;
  interiorActive: boolean;
}

export interface CityTickEvents {
  lightPhase: TrafficLightPhase;
  trafficV2VCrash: boolean;
  playerVehicleCrash: { vehicleKind: 'car' | 'moto'; speed: number } | null;
  playerHitOnFoot: boolean;
  ranRedLight: boolean;
  policeCaughtPlayer: boolean;
  policeDistance: number;
  nearestBusStop: BusStopDefinition | null;
  boardingBus: BusBoardingState | null;
}

interface TrafficVehicle {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMat: THREE.MeshStandardMaterial;
  smokeGroup: THREE.Group;
  kind: 'car' | 'moto';
  radius: number;
  // Route state along city grid avenues & national highways
  axis: 'x' | 'z';
  roadCoord: number;
  dir: 1 | -1;
  pos: number; // position along travel axis
  minPos: number;
  maxPos: number;
  speed: number;
  baseSpeed: number;
  crashTimer: number;
  recklessCooldown: number;
  isReckless: boolean;
}

interface SotracoAiBus {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  x: number;
  z: number;
  yaw: number;
  route: Array<[number, number]>;
  segIndex: number;
  segProgress: number;
  pauseTimer: number;
  speed: number;
  cruisingSpeed: number;
  currentStopName: string | null;
  lastStopId: string;
}

interface HumanoidNpc {
  id: string;
  name: string;
  role: string;
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  mode: 'walk' | 'wait';
  axis?: 'x' | 'z';
  fixedCoord?: number;
  pos?: number;
  dir?: 1 | -1;
  minPos?: number;
  maxPos?: number;
  baseSpeed: number;
  phase: number;
  talkTimer: number;
  talkYaw: number;
  wavePhase: number;
  speechSprite: THREE.Sprite | null;
  speechTex: THREE.CanvasTexture | null;
}

interface TrafficLightPole {
  nsRed: THREE.MeshStandardMaterial;
  nsYellow: THREE.MeshStandardMaterial;
  nsGreen: THREE.MeshStandardMaterial;
  ewRed: THREE.MeshStandardMaterial;
  ewYellow: THREE.MeshStandardMaterial;
  ewGreen: THREE.MeshStandardMaterial;
}

export function getTrafficLightPhase(elapsed: number): TrafficLightPhase {
  const t = ((elapsed % 18) + 18) % 18;
  if (t < 7) return 'ns_green';
  if (t < 9) return 'ns_yellow';
  if (t < 16) return 'ew_green';
  return 'ew_yellow';
}

export interface CityWorldController {
  colliders: BuildingCollider[];
  setVisible: (visible: boolean) => void;
  setWorkCheckpointTarget: (target: { x: number; z: number } | null) => void;
  getBusTransform: (index: number) => { x: number; z: number; yaw: number } | null;
  findNearestNpc: (x: number, z: number, maxDist?: number) => NpcCitizenInfo | null;
  interactWithNpc: (
    npcId: string,
    action: NpcInteractionAction,
    worldTime: WorldTimeState,
    playerName: string,
    playerX: number,
    playerZ: number,
  ) => NpcDialogueResult | null;
  update: (
    dt: number,
    elapsed: number,
    worldTime: WorldTimeState,
    input: CityTickInput,
  ) => CityTickEvents;
  dispose: () => void;
}

const _skyDay = new THREE.Color('#7dd3fc');
const _skySunset = new THREE.Color('#f59e0b');
const _skyNight = new THREE.Color('#091026');
const _skyHarmattan = new THREE.Color('#d6b384');
const _skyRain = new THREE.Color('#64748b');
const _skySnow = new THREE.Color('#cbd5e1');
const _skyFog = new THREE.Color('#d8e0ea');
const _skyCurrent = new THREE.Color();
const _sunColorDay = new THREE.Color('#fffbeb');
const _sunColorSunset = new THREE.Color('#fb923c');
const _sunColorNight = new THREE.Color('#64748b');
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

export function buildCityWorld(
  scene: THREE.Scene,
  textures: CityTextureSet,
  sunLight: THREE.DirectionalLight,
  hemiLight: THREE.HemisphereLight,
  isSoftwareGl = false,
): CityWorldController {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const colliders: BuildingCollider[] = [];
  const beaconRings: THREE.Mesh[] = [];
  const streetLampBulbs: THREE.MeshStandardMaterial[] = [];
  const buildingFacadeMats: THREE.MeshStandardMaterial[] = [];
  const stringBulbMats: THREE.MeshStandardMaterial[] = [];
  const billboardScreenMats: THREE.MeshStandardMaterial[] = [];

  // 1. Extended Country Savanna Ground Plane (1500m x 1500m)
  const grassTex = textures.grass.clone();
  grassTex.needsUpdate = true;
  grassTex.repeat.set(64, 64);
  const groundGeo = new THREE.PlaneGeometry(1500, 1500);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. Urban District Pads (Ouaga-Centre + Bobo-Sya + Koudougou-Cité + Banfora-Cascades)
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.88,
    metalness: 0.03,
  });
  const addDistrictPad = (x: number, z: number, w: number, d: number) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), sidewalkMat);
    pad.position.set(x, 0.02, z);
    pad.receiveShadow = true;
    worldGroup.add(pad);
  };
  addDistrictPad(0, 0, 246, 246); // Ouaga-Centre
  addDistrictPad(-195, -175, 132, 108); // Bobo-Sya
  addDistrictPad(195, -175, 132, 108); // Koudougou-Cité
  addDistrictPad(0, 210, 140, 108); // Banfora-Cascades

  const lateriteMat = new THREE.MeshStandardMaterial({
    map: textures.laterite,
    roughness: 0.95,
    metalness: 0.0,
  });
  const addLateriteStrip = (x: number, z: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), lateriteMat);
    mesh.position.set(x, 0.035, z);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  };
  addLateriteStrip(-46, -30, 48, 34);
  addLateriteStrip(44, -42, 46, 36);
  addLateriteStrip(-44, 30, 46, 30);
  addLateriteStrip(44, 30, 46, 30);
  addLateriteStrip(-92, 32, 34, 34);
  addLateriteStrip(92, 32, 34, 34);
  addLateriteStrip(-195, -175, 42, 36);
  addLateriteStrip(195, -175, 42, 36);
  addLateriteStrip(0, 210, 46, 34);

  // Paved avenues & intercity highways
  const addRoad = (x: number, z: number, w: number, d: number, rotY = 0, yOffset = 0.058) => {
    const tex = textures.asphalt.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, Math.max(2, Math.round(Math.max(w, d) / 8)));
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.08,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat);
    mesh.position.set(x, yOffset, z);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  };

  // Ouaga-Centre Inner + Mid + Outer Avenues
  [-118, -70, -18, 18, 70, 118].forEach((coord) => {
    addRoad(coord, 0, 8.2, 246);
    addRoad(0, coord, 8.2, 246, Math.PI / 2);
  });

  // National Highways connecting the 4 cities
  // 1) RN14 Trans-Nord (Bobo-Sya <-> Nord-Ouaga <-> Koudougou-Cité) along z = -175
  addRoad(0, -175, 8.8, 512, Math.PI / 2, 0.054);
  // 2) North-South connectors from RN14 (-175) into Ouaga (-118)
  addRoad(-118, -146.5, 8.2, 65, 0, 0.055);
  addRoad(0, -146.5, 8.2, 65, 0, 0.055);
  addRoad(118, -146.5, 8.2, 65, 0, 0.055);
  // 3) RN7 Autoroute du Sud (Ouaga +118 <-> River Bridge z=150 <-> Banfora +252)
  addRoad(0, 185, 8.6, 140, 0, 0.056);

  // Local avenues inside Bobo-Sya (-195, -175)
  [-228, -195, -162].forEach((bx) => addRoad(bx, -175, 7.6, 102));
  [-196, -152].forEach((bz) => addRoad(-195, bz, 7.6, 126, Math.PI / 2));

  // Local avenues inside Koudougou-Cité (+195, -175)
  [162, 195, 228].forEach((kx) => addRoad(kx, -175, 7.6, 102));
  [-196, -152].forEach((kz) => addRoad(195, kz, 7.6, 126, Math.PI / 2));

  // Local avenues inside Banfora-Cascades (0, +210) & Aérodrome runway strip
  [-34, 34].forEach((fx) => addRoad(fx, 210, 7.6, 102));
  [188, 210, 232].forEach((fz) => addRoad(0, fz, 7.6, 134, Math.PI / 2));
  addRoad(82, 220, 7.4, 58, Math.PI / 2, 0.054); // Banfora regional runway apron

  // City Welcome Arches along entry boulevards
  const addCityArch = (x: number, z: number, label: string, accentHex: string, rotY = 0) => {
    const arch = new THREE.Group();
    arch.position.set(x, 0, z);
    arch.rotation.y = rotY;
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.35 });
    const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), pillarMat);
    leftP.position.set(-5.2, 3.1, 0);
    const rightP = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), pillarMat);
    rightP.position.set(5.2, 3.1, 0);
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 1.35, 0.75),
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, metalness: 0.2 }),
    );
    beam.position.set(0, 6.1, 0);
    const signTex = makeBuildingSignTexture(label, accentHex);
    const signSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
    signSprite.position.set(0, 7.6, 0);
    signSprite.scale.set(10.5, 2.5, 1);
    arch.add(leftP, rightP, beam, signSprite);
    worldGroup.add(arch);
    colliders.push(
      { minX: x - 5.7, maxX: x - 4.7, minZ: z - 0.5, maxZ: z + 0.5 },
      { minX: x + 4.7, maxX: x + 5.7, minZ: z - 0.5, maxZ: z + 0.5 },
    );
  };
  addCityArch(-142, -175, 'BIENVENUE À BOBO-SYA', '#10b981', Math.PI / 2);
  addCityArch(142, -175, 'KOUDOUGOU-CITÉ', '#38bdf8', Math.PI / 2);
  addCityArch(0, 169, 'BANFORA-CASCADES', '#22d3ee', 0);

  // Crosswalks
  const crosswalkMat = new THREE.MeshStandardMaterial({
    map: textures.crosswalk,
    transparent: true,
    roughness: 0.8,
  });
  const crosswalkGeo = new THREE.PlaneGeometry(6.8, 3.0);
  crosswalkGeo.rotateX(-Math.PI / 2);
  const intersections: Array<[number, number]> = [
    [-18, -18],
    [18, -18],
    [-18, 18],
    [18, 18],
  ];
  for (const [ix, iz] of intersections) {
    [
      [ix, iz - 5.2, 0],
      [ix, iz + 5.2, 0],
      [ix - 5.2, iz, Math.PI / 2],
      [ix + 5.2, iz, Math.PI / 2],
    ].forEach(([cx, cz, rot]) => {
      const cw = new THREE.Mesh(crosswalkGeo, crosswalkMat);
      cw.position.set(cx, 0.095, cz);
      cw.rotation.y = rot;
      cw.receiveShadow = true;
      worldGroup.add(cw);
    });
  }

  // Solar Street Lamps along avenues
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.35 });
  const solarPanelMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.6, roughness: 0.25 });
  const lampPositions: Array<[number, number]> = [
    [-13.5, -13.5],
    [13.5, -13.5],
    [-13.5, 13.5],
    [13.5, 13.5],
    [-22, -38],
    [22, -38],
    [-22, 38],
    [22, 38],
    [-38, -13.5],
    [38, -13.5],
    [-38, 13.5],
    [38, 13.5],
    [-190, -170],
    [-200, -180],
    [190, -170],
    [200, -180],
    [-5.5, 194],
    [5.5, 224],
    [-5.5, 150],
    [5.5, 150],
  ];
  for (const [lx, lz] of lampPositions) {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.8, 8), poleMat);
    pole.position.y = 2.4;
    pole.castShadow = true;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.45), solarPanelMat);
    panel.position.set(0, 4.9, 0);
    panel.rotation.x = 0.28;
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fbbf24',
      emissiveIntensity: 0.25,
    });
    streetLampBulbs.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bulbMat);
    bulb.position.set(0, 4.65, 0.28);
    lamp.add(pole, panel, bulb);
    lamp.position.set(lx, 0, lz);
    worldGroup.add(lamp);

    colliders.push({
      minX: lx - 0.35,
      maxX: lx + 0.35,
      minZ: lz - 0.35,
      maxZ: lz + 0.35,
    });
  }

  // 2b. Overhead Cantilever 3D Traffic Lights (Feux Tricolores) at the 4 main intersections
  const trafficLightPoles: TrafficLightPole[] = [];
  const housingMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.65 });
  for (const [ix, iz] of intersections) {
    const builtTl = buildCantileverTrafficLight(ix, iz, poleMat, housingMat);
    trafficLightPoles.push(builtTl.refs);
    worldGroup.add(builtTl.group);
    colliders.push({
      minX: builtTl.cornerX - 0.35,
      maxX: builtTl.cornerX + 0.35,
      minZ: builtTl.cornerZ - 0.35,
      maxZ: builtTl.cornerZ + 0.35,
    });
  }

  // Shared architectural & structural materials
  const woodBeamMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.9 });
  const whiteConcreteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.38 });

  // 3. Comoé River (z = 150), Highway Bridge, Waterfalls & Distant Sahelian Plateaus
  const riverTex = textures.riverWater.clone();
  riverTex.needsUpdate = true;
  const riverMat = new THREE.MeshPhysicalMaterial({
    map: riverTex,
    color: '#0ea5e9',
    roughness: 0.16,
    metalness: 0.18,
    clearcoat: 0.9,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(1480, 26), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.04, 150);
  river.receiveShadow = true;
  worldGroup.add(river);

  // Concrete 2-lane Highway Bridge across the river at (0, 150)
  const bridgeConcreteMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 });
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.42, 30), bridgeConcreteMat);
  bridgeDeck.position.set(0, 0.22, 150);
  bridgeDeck.receiveShadow = true;
  worldGroup.add(bridgeDeck);
  addRoad(0, 150, 8.6, 30, 0, 0.45);
  [-5.1, 5.1].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 30), bridgeConcreteMat);
    rail.position.set(rx, 0.72, 150);
    rail.castShadow = true;
    worldGroup.add(rail);
    colliders.push({ minX: rx - 0.3, maxX: rx + 0.3, minZ: 135, maxZ: 165 });
  });
  [-4.2, 4.2].forEach((px) => {
    [-10, 0, 10].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.4, 8), darkMetalMat);
      pier.position.set(px, -0.35, 150 + pz);
      worldGroup.add(pier);
    });
  });

  // Cascades Cliffs & Whitewater Foam near Banfora River
  const cliffMat = new THREE.MeshStandardMaterial({ color: '#785134', roughness: 0.95 });
  const foamMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.85 });
  [-112, 112].forEach((cx) => {
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(10, 16, 11, 10), cliffMat);
    cliff.position.set(cx, 4.5, 168);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    const cascade = new THREE.Mesh(new THREE.BoxGeometry(6.5, 9.5, 1.2), foamMat);
    cascade.position.set(cx, 4.2, 159.5);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(7.2, 14), foamMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(cx, 0.08, 156);
    worldGroup.add(cliff, cascade, pool);
    colliders.push({ minX: cx - 14, maxX: cx + 14, minZ: 158, maxZ: 180 });
  });

  // Distant Sahelian Plateaus encircling the 4-city country (radius 325..390)
  const hillMat = new THREE.MeshStandardMaterial({
    color: '#9a6b42',
    roughness: 0.95,
    metalness: 0.0,
  });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const dist = 335 + (i % 4) * 24;
    const radius = 30 + (i % 4) * 10;
    const plateau = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.65, radius, 16 + (i % 4) * 6, 14),
      hillMat,
    );
    plateau.position.set(Math.cos(angle) * dist, 6, Math.sin(angle) * dist);
    plateau.receiveShadow = true;
    worldGroup.add(plateau);
  }

  // 4. Instanced Baobab & Mango Trees (central plaza ring + regional belts & outer savanna)
  const treeCount = 210;
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.68, 3.2, 9);
  trunkGeo.translate(0, 1.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4f3a', roughness: 0.94 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const canopyGeo = new THREE.SphereGeometry(2.35, 11, 8);
  canopyGeo.scale(1.28, 0.62, 1.28);
  canopyGeo.translate(0, 3.9, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88 });
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const foliagePalette = ['#3f6212', '#4d7c0f', '#65a30d', '#365314', '#4f772d'];
  for (let i = 0; i < treeCount; i++) {
    let tx = 0;
    let tz = 0;
    if (i < 12) {
      const a = (i / 12) * Math.PI * 2;
      tx = Math.cos(a) * 12.2;
      tz = Math.sin(a) * 12.2;
      colliders.push({
        minX: tx - 0.78,
        maxX: tx + 0.78,
        minZ: tz - 0.78,
        maxZ: tz + 0.78,
      });
    } else if (i < 60) {
      // Decorative regional groves flanking Bobo, Koudougou & Banfora outside roads
      const band = i % 3;
      const side = i % 2 === 0 ? 1 : -1;
      if (band === 0) {
        tx = -195 + ((i * 19) % 130) - 65;
        tz = -175 + side * (60 + (i % 4) * 5);
      } else if (band === 1) {
        tx = 195 + ((i * 19) % 130) - 65;
        tz = -175 + side * (60 + (i % 4) * 5);
      } else {
        tx = ((i * 29) % 150) - 75;
        if (Math.abs(tx) < 12) tx += 22 * side;
        tz = 266 + (i % 4) * 6;
      }
    } else {
      const a = ((i - 60) / (treeCount - 60)) * Math.PI * 2 + (i % 5) * 0.14;
      const r = 278 + (i % 6) * 10;
      tx = Math.cos(a) * r;
      tz = Math.sin(a) * r;
    }
    const sc = 0.85 + (i % 5) * 0.12;
    _dummy.position.set(tx, 0, tz);
    _dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
    _dummy.scale.setScalar(sc);
    _dummy.updateMatrix();
    trunkInst.setMatrixAt(i, _dummy.matrix);
    canopyInst.setMatrixAt(i, _dummy.matrix);

    _tempColor.set(foliagePalette[i % foliagePalette.length]);
    canopyInst.setColorAt(i, _tempColor);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  worldGroup.add(trunkInst, canopyInst);
  worldGroup.add(buildBoulevardPalms(textures, colliders));

  // 5. Realistic GTA-Grade Architecture for all Building Zones
  const beaconGeo = new THREE.RingGeometry(1.15, 1.55, 28);
  beaconGeo.rotateX(-Math.PI / 2);

  for (const zone of BUILDING_ZONES) {
    const bGroup = buildCityLandmark(
      zone,
      textures,
      { buildingFacadeMats, stringBulbMats },
      colliders,
    );

    // Rooftop Signboard Sprite
    const signTex = makeBuildingSignTexture(zone.name, zone.accentColor);
    const signMat = new THREE.SpriteMaterial({ map: signTex, transparent: true });
    const signSprite = new THREE.Sprite(signMat);
    signSprite.position.set(0, zone.height + 3.4, 0);
    signSprite.scale.set(9.2, 2.3, 1);
    bGroup.add(signSprite);

    worldGroup.add(bGroup);

    // Interactive Zone Beacon on ground
    const beaconMat = new THREE.MeshBasicMaterial({
      color: zone.accentColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(zone.interactX, 0.12, zone.interactZ);
    worldGroup.add(beacon);
    beaconRings.push(beacon);
  }

  // Parked Taxi-Brousse Minibus at Gare Routière
  const parkedTaxiBrousse = makeTaxiBrousse('#f8fafc', '#10b981');
  parkedTaxiBrousse.position.set(4.6, 0.08, 43.8);
  worldGroup.add(parkedTaxiBrousse);

  // 6. Realistic Neighborhood Villas, Banco Compounds & Modern Apartment Towers
  const neighborhoodSpecs = [
    { x: -75, z: -48, w: 10, d: 9, h: 5.5, banco: true, rotY: 0 },
    { x: -75, z: -12, w: 10, d: 10, h: 6.0, banco: true, rotY: Math.PI / 2 },
    { x: -46, z: -60, w: 12, d: 10, h: 8.2, banco: false, rotY: 0 },
    { x: 14, z: -74, w: 12, d: 11, h: 14.0, banco: false, rotY: Math.PI },
    { x: 76, z: -46, w: 11, d: 11, h: 9.0, banco: false, rotY: -Math.PI / 2 },
    { x: 76, z: 12, w: 12, d: 12, h: 15.0, banco: false, rotY: -Math.PI / 2 },
    { x: 76, z: 54, w: 13, d: 12, h: 22.0, banco: false, rotY: -Math.PI / 2 },
    { x: -75, z: 54, w: 11, d: 10, h: 7.0, banco: true, rotY: Math.PI / 2 },
  ];

  neighborhoodSpecs.forEach((nb, idx) => {
    if (nb.banco) {
      const house = buildRealisticBancoHouse(nb.w, nb.h, nb.d, textures, {
        buildingFacadeMats,
        stringBulbMats,
      });
      house.position.set(nb.x, 0, nb.z);
      house.rotation.y = nb.rotY;
      worldGroup.add(house);
    } else if (nb.h <= 10.5) {
      const villa = buildRealisticVilla(nb.w, nb.h, nb.d, textures, {
        buildingFacadeMats,
        stringBulbMats,
      }, {
        roofType: idx % 2 === 0 ? 'terracotta' : 'modern',
        accentColor: idx % 2 === 0 ? '#475569' : '#0f172a',
        includeFence: true,
      });
      villa.position.set(nb.x, 0, nb.z);
      villa.rotation.y = nb.rotY;
      worldGroup.add(villa);
    } else {
      // Multi-story GTA modern apartment/commercial tower
      const glassTex = textures.modernGlass.clone();
      glassTex.needsUpdate = true;
      glassTex.repeat.set(Math.max(2, Math.round(nb.w / 4)), Math.max(2, Math.round(nb.h / 4)));
      const glassEmissive = textures.modernGlassEmissive.clone();
      glassEmissive.needsUpdate = true;
      glassEmissive.repeat.copy(glassTex.repeat);
      const towerMat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        map: glassTex,
        emissive: '#fde68a',
        emissiveMap: glassEmissive,
        emissiveIntensity: 0.22,
        roughness: 0.24,
        metalness: 0.45,
      });
      buildingFacadeMats.push(towerMat);

      const towerGroup = new THREE.Group();
      towerGroup.position.set(nb.x, 0, nb.z);
      const podium = new THREE.Mesh(
        new THREE.BoxGeometry(nb.w + 1.0, 3.2, nb.d + 1.0),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65 }),
      );
      podium.position.y = 1.6;
      podium.castShadow = true;
      podium.receiveShadow = true;

      const shaft = new THREE.Mesh(new THREE.BoxGeometry(nb.w, nb.h - 2.6, nb.d), towerMat);
      shaft.position.y = 3.2 + (nb.h - 2.6) / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;

      const crown = new THREE.Mesh(new THREE.BoxGeometry(nb.w + 0.7, 0.75, nb.d + 0.7), darkMetalMat);
      crown.position.y = nb.h + 0.6;
      const acPenthouse = new THREE.Mesh(new THREE.BoxGeometry(nb.w * 0.5, 1.8, nb.d * 0.5), whiteConcreteMat);
      acPenthouse.position.y = nb.h + 1.5;

      towerGroup.add(podium, shaft, crown, acPenthouse);
      worldGroup.add(towerGroup);
    }

    colliders.push({
      minX: nb.x - nb.w / 2 - 0.6,
      maxX: nb.x + nb.w / 2 + 0.6,
      minZ: nb.z - nb.d / 2 - 0.6,
      maxZ: nb.z + nb.d / 2 + 0.6,
    });
  });

  // 6b. 3D Arrêts de Bus SOTRACO + Waiting Commuter Humanoids
  const sotracoGreenMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 });
  const sotracoGoldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.4 });
  for (const stop of SOTRACO_BUS_STOPS) {
    const sg = new THREE.Group();
    sg.position.set(stop.x, 0, stop.z);
    sg.rotation.y = stop.yaw;

    const shelterRoof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.7), sotracoGreenMat);
    shelterRoof.position.set(0, 2.45, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.2, 0.12), whiteConcreteMat);
    backWall.position.set(0, 1.2, -0.75);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.55), woodBeamMat);
    bench.position.set(-0.3, 0.52, -0.35);
    const totem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.9, 8), sotracoGoldMat);
    totem.position.set(2.3, 1.45, 0);
    const totemSign = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.16), sotracoGreenMat);
    totemSign.position.set(2.3, 2.75, 0);

    sg.add(shelterRoof, backWall, bench, totem, totemSign);
    worldGroup.add(sg);

    const stopRing = new THREE.Mesh(
      beaconGeo,
      new THREE.MeshBasicMaterial({ color: '#22c55e', side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    stopRing.position.set(stop.x, 0.12, stop.z);
    worldGroup.add(stopRing);
    beaconRings.push(stopRing);
  }

  // 6b2. Realistic GTA-style Roadside & Highway Billboards (Fictional Brands)
  if (textures.billboards.length > 0) {
    const billboardSteelMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      metalness: 0.78,
      roughness: 0.36,
    });
    const billboardTrimMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.65,
      roughness: 0.32,
    });
    const billboardPlinthMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      roughness: 0.9,
      metalness: 0.04,
    });
    const billboardPlacements: Array<{
      x: number;
      z: number;
      rotY: number;
      brandIdx: number;
      scale?: number;
      doubleSided?: boolean;
    }> = [
      // Ouaga-Centre Avenues
      { x: -24.5, z: -54, rotY: Math.PI * 0.32, brandIdx: 0 },
      { x: 11, z: -56, rotY: -Math.PI * 0.32, brandIdx: 2 },
      { x: -24.5, z: 52, rotY: Math.PI * 0.68, brandIdx: 1, doubleSided: true },
      { x: 24.5, z: 52, rotY: -Math.PI * 0.68, brandIdx: 4, doubleSided: true },
      { x: -52, z: 77, rotY: Math.PI, brandIdx: 1 },
      { x: 54, z: 77, rotY: Math.PI, brandIdx: 4 },
      { x: 42, z: -77, rotY: 0, brandIdx: 3 },
      { x: -64, z: -77, rotY: 0, brandIdx: 5 },
      { x: 82, z: 14, rotY: -Math.PI / 2, brandIdx: 5 },
      { x: -82, z: -14, rotY: Math.PI / 2, brandIdx: 0 },
      // National Highways & Regional Cities (Bobo-Sya, Koudougou-Cité, Banfora-Cascades)
      { x: -150, z: -166, rotY: Math.PI * 0.85, brandIdx: 2, scale: 1.2, doubleSided: true },
      { x: -195, z: -214, rotY: 0, brandIdx: 1, scale: 1.15 },
      { x: 150, z: -166, rotY: -Math.PI * 0.85, brandIdx: 4, scale: 1.2, doubleSided: true },
      { x: 195, z: -214, rotY: 0, brandIdx: 0, scale: 1.15 },
      { x: 11, z: 129, rotY: -Math.PI * 0.65, brandIdx: 3, scale: 1.22, doubleSided: true },
      { x: -18, z: 174, rotY: Math.PI * 0.22, brandIdx: 1, scale: 1.1 },
    ];

    for (const bp of billboardPlacements) {
      const tex = textures.billboards[bp.brandIdx % textures.billboards.length];
      const built = makeRoadsideBillboard(
        tex,
        billboardSteelMat,
        billboardTrimMat,
        billboardPlinthMat,
        Boolean(bp.doubleSided),
      );
      const sc = bp.scale ?? 1.0;
      built.group.position.set(bp.x, 0, bp.z);
      built.group.rotation.y = bp.rotY;
      built.group.scale.setScalar(sc);
      worldGroup.add(built.group);

      billboardScreenMats.push(...built.screenMats);
      streetLampBulbs.push(...built.spotBulbMats);

      colliders.push({
        minX: bp.x - 0.78 * sc,
        maxX: bp.x + 0.78 * sc,
        minZ: bp.z - 0.78 * sc,
        maxZ: bp.z + 0.78 * sc,
      });
    }
  }

  // 6c. Live Golden Work Checkpoint Beacon (visible when player has an active physical job mission)
  const workBeaconGroup = new THREE.Group();
  const workBeaconRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.05, 32),
    new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
  );
  workBeaconRing.rotation.x = -Math.PI / 2;
  workBeaconRing.position.y = 0.15;
  const workBeaconPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.9, 12, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  workBeaconPillar.position.y = 6;
  workBeaconGroup.add(workBeaconRing, workBeaconPillar);
  workBeaconGroup.visible = false;
  worldGroup.add(workBeaconGroup);

  // 7. Mixed City & National Highway Traffic (Supercars, Cabriolets, Pick-ups, Limos, SUVs, Taxis & Motos)
  const trafficVehicles: TrafficVehicle[] = [];
  const trafficSpecs: Array<{
    kind: 'car' | 'moto';
    color: string;
    variant?: CarVariant;
    tricycle?: boolean;
    axis: 'x' | 'z';
    roadCoord: number;
    dir: 1 | -1;
    pos: number;
    minPos?: number;
    maxPos?: number;
    speed: number;
    reckless?: boolean;
  }> = [
    // Ouaga-Centre Urban Fleet
    { kind: 'car', color: '#f59e0b', variant: 'taxi', axis: 'x', roadCoord: 18, dir: 1, pos: -55, speed: 9.8 },
    { kind: 'car', color: '#ef4444', variant: 'supercar', axis: 'x', roadCoord: 18, dir: -1, pos: 48, speed: 12.6, reckless: true },
    { kind: 'car', color: '#e2e8f0', variant: 'taxi', axis: 'x', roadCoord: -18, dir: 1, pos: -36, speed: 9.2 },
    { kind: 'car', color: '#059669', variant: 'suv', axis: 'x', roadCoord: -18, dir: -1, pos: 62, speed: 10.2 },
    { kind: 'car', color: '#eab308', variant: 'cabriolet', axis: 'z', roadCoord: -18, dir: 1, pos: -46, speed: 10.8, reckless: true },
    { kind: 'car', color: '#f59e0b', variant: 'taxi', axis: 'z', roadCoord: -18, dir: -1, pos: 52, speed: 9.4 },
    { kind: 'car', color: '#0f172a', variant: 'limo', axis: 'z', roadCoord: 18, dir: 1, pos: -32, speed: 10.0 },
    { kind: 'car', color: '#2563eb', variant: 'pickup', axis: 'z', roadCoord: 18, dir: -1, pos: 40, speed: 10.2 },
    { kind: 'car', color: '#f59e0b', variant: 'taxi', axis: 'x', roadCoord: 70, dir: 1, pos: -45, speed: 10.4 },
    { kind: 'car', color: '#0f172a', variant: 'suv', axis: 'z', roadCoord: 70, dir: -1, pos: 45, speed: 10.0 },
    { kind: 'moto', color: '#eab308', tricycle: false, axis: 'x', roadCoord: 18, dir: 1, pos: 8, speed: 11.2 },
    { kind: 'moto', color: '#dc2626', tricycle: true, axis: 'z', roadCoord: 18, dir: -1, pos: -8, speed: 8.6 },
    { kind: 'moto', color: '#10b981', tricycle: false, axis: 'x', roadCoord: -18, dir: -1, pos: 2, speed: 11.5 },
    { kind: 'moto', color: '#f97316', tricycle: true, axis: 'z', roadCoord: -18, dir: 1, pos: 12, speed: 8.9 },
    // RN14 Trans-Nord Intercity Highway (Bobo-Sya <-> Koudougou-Cité)
    { kind: 'car', color: '#dc2626', variant: 'supercar', axis: 'x', roadCoord: -175, dir: 1, pos: -180, minPos: -245, maxPos: 245, speed: 15.8 },
    { kind: 'car', color: '#0ea5e9', variant: 'cabriolet', axis: 'x', roadCoord: -175, dir: -1, pos: 140, minPos: -245, maxPos: 245, speed: 13.5 },
    { kind: 'car', color: '#1d4ed8', variant: 'pickup', axis: 'x', roadCoord: -175, dir: 1, pos: 20, minPos: -245, maxPos: 245, speed: 12.2 },
    { kind: 'car', color: '#111827', variant: 'limo', axis: 'x', roadCoord: -175, dir: -1, pos: -60, minPos: -245, maxPos: 245, speed: 12.8 },
    // RN7 Autoroute du Sud (Ouaga <-> Pont Comoé <-> Banfora-Cascades)
    { kind: 'car', color: '#f97316', variant: 'supercar', axis: 'z', roadCoord: 0, dir: 1, pos: 145, minPos: 124, maxPos: 246, speed: 14.2 },
    { kind: 'car', color: '#10b981', variant: 'pickup', axis: 'z', roadCoord: 0, dir: -1, pos: 215, minPos: 124, maxPos: 246, speed: 12.0 },
    // Banfora & Bobo local traffic
    { kind: 'car', color: '#f59e0b', variant: 'taxi', axis: 'x', roadCoord: 210, dir: 1, pos: -20, minPos: -58, maxPos: 58, speed: 9.2 },
    { kind: 'moto', color: '#dc2626', tricycle: false, axis: 'z', roadCoord: -195, dir: 1, pos: -175, minPos: -218, maxPos: -132, speed: 10.6 },
    { kind: 'car', color: '#38bdf8', variant: 'sedan', axis: 'z', roadCoord: 195, dir: -1, pos: -165, minPos: -218, maxPos: -132, speed: 9.8 },
  ];

  for (const spec of trafficSpecs) {
    const built =
      spec.kind === 'car'
        ? makeAmbientCar(spec.color, spec.variant ?? 'sedan')
        : makeAmbientMototaxi(spec.color, Boolean(spec.tricycle));
    const v: TrafficVehicle = {
      group: built.group,
      wheels: built.wheels,
      headlightMat: built.headlightMat,
      smokeGroup: built.smokeGroup,
      kind: spec.kind,
      radius: spec.kind === 'car' ? 1.55 : 0.95,
      axis: spec.axis,
      roadCoord: spec.roadCoord,
      dir: spec.dir,
      pos: spec.pos,
      minPos: spec.minPos ?? -122,
      maxPos: spec.maxPos ?? 122,
      speed: spec.speed,
      baseSpeed: spec.speed,
      crashTimer: 0,
      recklessCooldown: spec.reckless ? 5 : 999,
      isReckless: Boolean(spec.reckless),
    };
    worldGroup.add(v.group);
    trafficVehicles.push(v);
  }

  // 7a. 2 Ouaga Urban SOTRACO Buses + 1 National Express Bus connecting Bobo-Sya, Koudougou, Ouaga & Banfora
  const sotracoLoopCorners: Array<[number, number]> = [
    [-18, -70],
    [-18, 70],
    [70, 70],
    [70, -70],
  ];
  const intercityExpressCorners: Array<[number, number]> = [
    [-178, -175],
    [178, -175],
    [118, -175],
    [118, 118],
    [0, 118],
    [0, 196],
    [0, 118],
    [-118, 118],
    [-118, -175],
  ];
  const sotracoBusConfigs: Array<{ route: Array<[number, number]>; startSeg: number; progress: number; cruise: number }> = [
    { route: sotracoLoopCorners, startSeg: 0, progress: 0.48, cruise: 9.0 },
    { route: sotracoLoopCorners, startSeg: 2, progress: 0.25, cruise: 9.0 },
    { route: intercityExpressCorners, startSeg: 0, progress: 0.15, cruise: 13.5 },
  ];
  const sotracoBuses: SotracoAiBus[] = sotracoBusConfigs.map((cfg) => {
    const built = makeSotracoAiBusMesh();
    worldGroup.add(built.group);
    const [sx, sz] = cfg.route[cfg.startSeg];
    return {
      group: built.group,
      wheels: built.wheels,
      x: sx,
      z: sz,
      yaw: 0,
      route: cfg.route,
      segIndex: cfg.startSeg,
      segProgress: cfg.progress,
      pauseTimer: 0,
      speed: cfg.cruise,
      cruisingSpeed: cfg.cruise,
      currentStopName: null,
      lastStopId: '',
    };
  });

  // 7b. Articulated Photorealistic Humanoid Citizens across Ouaga, Bobo-Sya, Koudougou & Banfora
  const humanoidNpcs: HumanoidNpc[] = [];
  const outfitColors = ['#eab308', '#0ea5e9', '#10b981', '#ec4899', '#f97316', '#f8fafc', '#a855f7'];
  const skinColors = ['#4b2a17', '#63371e', '#7c4627', '#995d32', '#b87444'];
  const shoeColors = ['#f8fafc', '#1e293b', '#7c2d12', '#dc2626', '#0f172a'];
  const citizenNames = [
    'Moussa Ouédraogo',
    'Aminata Kaboré',
    'Boureima Sawadogo',
    'Fatimata Compaoré',
    'Issouf Traoré',
    'Salimata Zongo',
    'Adama Diallo',
    'Mariam Sanogo',
    'Souleymane Bado',
    'Aïssata Ilboudo',
    'Drissa Coulibaly',
    'Rasmata Barry',
    'Yacouba Tapsoba',
    'Nadine Nacoulma',
    'Hamidou Kindo',
    'Bibata Yaméogo',
    'Seydou Nébié',
    'Clarisse Somé',
    'Ibrahim Dabiré',
    'Zenabou Ouattara',
    'Mahamadi Sankara',
    'Kadiatou Bamba',
    'Oumarou Kafando',
    'Sita Héma',
    'Jean-Paul Kouraogo',
    'Maïmouna Cissé',
    'Abdoulaye Nikièma',
    'Bintou Konaté',
    'Lassané Tiendrébéogo',
    'Haoua Dao',
    'Karim Zoungrana',
    'Safiatou Balima',
    'Toussaint Méda',
    'Fanta Diarra',
    'Daouda Bagoro',
    'Josiane Bonkoungou',
  ];
  const citizenRoles = [
    'Commerçant',
    'Étudiante',
    'Artisan',
    'Couturière',
    'Livreur',
    'Enseignante',
    'Commerçante',
    'Musicien',
    'Infirmière',
    'Tailleur',
  ];
  // 18 Ouaga sidewalk walkers
  for (let i = 0; i < 18; i++) {
    const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const roadOptions = [-18, 18, -70, 70];
    const rc = roadOptions[i % roadOptions.length] + (i % 3 === 0 ? 5.2 : -5.2);
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const minPos = -108;
    const maxPos = 108;
    const startPos = minPos + ((i * 23) % 210);
    const npcMesh = makeHumanoidNpcMesh(
      skinColors[i % skinColors.length],
      outfitColors[i % outfitColors.length],
      shoeColors[i % shoeColors.length],
      i,
    );
    worldGroup.add(npcMesh.group);
    humanoidNpcs.push({
      id: `npc_ouaga_${i}`,
      name: citizenNames[i % citizenNames.length],
      role: citizenRoles[i % citizenRoles.length],
      ...npcMesh,
      mode: 'walk',
      axis,
      fixedCoord: rc,
      pos: startPos,
      dir,
      minPos,
      maxPos,
      baseSpeed: 1.85 + (i % 4) * 0.25,
      phase: i * 0.85,
      talkTimer: 0,
      talkYaw: 0,
      wavePhase: 0,
      speechSprite: null,
      speechTex: null,
    });
  }
  // 9 regional walkers (3 in Bobo-Sya, 3 in Koudougou, 3 in Banfora)
  [
    { axis: 'x' as const, fixedCoord: -157, minPos: -236, maxPos: -154, startPos: -210 },
    { axis: 'z' as const, fixedCoord: -190, minPos: -206, maxPos: -144, startPos: -175 },
    { axis: 'x' as const, fixedCoord: -191, minPos: -236, maxPos: -154, startPos: -180 },
    { axis: 'x' as const, fixedCoord: -157, minPos: 154, maxPos: 236, startPos: 185 },
    { axis: 'z' as const, fixedCoord: 190, minPos: -206, maxPos: -144, startPos: -172 },
    { axis: 'x' as const, fixedCoord: -191, minPos: 154, maxPos: 236, startPos: 215 },
    { axis: 'x' as const, fixedCoord: 193, minPos: -52, maxPos: 52, startPos: -18 },
    { axis: 'x' as const, fixedCoord: 226, minPos: -52, maxPos: 52, startPos: 24 },
    { axis: 'z' as const, fixedCoord: 6, minPos: 182, maxPos: 238, startPos: 204 },
  ].forEach((rw, idx) => {
    const npcMesh = makeHumanoidNpcMesh(
      skinColors[(idx + 1) % skinColors.length],
      outfitColors[(idx + 2) % outfitColors.length],
      shoeColors[(idx + 1) % shoeColors.length],
      idx + 18,
    );
    worldGroup.add(npcMesh.group);
    humanoidNpcs.push({
      id: `npc_region_${idx}`,
      name: citizenNames[(18 + idx) % citizenNames.length],
      role: citizenRoles[(idx + 3) % citizenRoles.length],
      ...npcMesh,
      mode: 'walk',
      axis: rw.axis,
      fixedCoord: rw.fixedCoord,
      pos: rw.startPos,
      dir: idx % 2 === 0 ? 1 : -1,
      minPos: rw.minPos,
      maxPos: rw.maxPos,
      baseSpeed: 1.75 + (idx % 3) * 0.25,
      phase: idx * 1.1,
      talkTimer: 0,
      talkYaw: 0,
      wavePhase: 0,
      speechSprite: null,
      speechTex: null,
    });
  });

  // Commuters waiting near all SOTRACO Bus Stops across the country
  SOTRACO_BUS_STOPS.forEach((stop, idx) => {
    const npcMesh = makeHumanoidNpcMesh(
      skinColors[(idx + 2) % skinColors.length],
      outfitColors[(idx + 3) % outfitColors.length],
      shoeColors[(idx + 2) % shoeColors.length],
      idx + 30,
    );
    npcMesh.group.position.set(stop.x + (idx % 2 === 0 ? -1.0 : 1.0), 0, stop.z + (idx % 2 === 0 ? 0.5 : -0.5));
    npcMesh.group.rotation.y = stop.yaw;
    worldGroup.add(npcMesh.group);
    humanoidNpcs.push({
      id: `npc_stop_${stop.id}`,
      name: citizenNames[(27 + idx) % citizenNames.length],
      role: 'Voyageur SOTRACO',
      ...npcMesh,
      mode: 'wait',
      baseSpeed: 0,
      phase: idx * 1.3,
      talkTimer: 0,
      talkYaw: stop.yaw,
      wavePhase: 0,
      speechSprite: null,
      speechTex: null,
    });
  });

  // 7c. Police Patrol Cruiser (chases player on red light / riding moto without helmet)
  const policeUnit = makePoliceCruiser();
  policeUnit.group.position.set(-18, 0.08, -42);
  worldGroup.add(policeUnit.group);
  let policeX = -18;
  let policeZ = -42;
  let policeYaw = 0;
  let policePatrolProgress = 0;
  let prevPlayerX = 0;
  let prevPlayerZ = 12;
  let hasPrevPlayerPos = false;
  let redLightCooldown = 0;
  let playerCrashCooldown = 0;
  let onFootHitCooldown = 0;
  let v2vCrashCooldown = 0;

  // Parked motorcycles & showcase luxury cars (with colliders)
  [
    { x: 26, z: 24, yaw: Math.PI / 5, color: '#dc2626', tricycle: false },
    { x: 38, z: 24, yaw: -Math.PI / 4, color: '#eab308', tricycle: true },
    { x: -7, z: 36, yaw: Math.PI / 2, color: '#0ea5e9', tricycle: true },
  ].forEach((pm) => {
    const parked = makeAmbientMototaxi(pm.color, pm.tricycle);
    parked.group.position.set(pm.x, 0.08, pm.z);
    parked.group.rotation.y = pm.yaw;
    worldGroup.add(parked.group);
    colliders.push({
      minX: pm.x - 0.85,
      maxX: pm.x + 0.85,
      minZ: pm.z - 0.85,
      maxZ: pm.z + 0.85,
    });
  });

  // Showcase Real Cars parked near Place & Mairie, Bobo Concession & Banfora Restaurant
  [
    { x: -13, z: -8, yaw: Math.PI / 3, variant: 'limo' as CarVariant, color: '#0f172a' },
    { x: -176, z: -186, yaw: -Math.PI / 4, variant: 'supercar' as CarVariant, color: '#ef4444' },
    { x: -182, z: -186, yaw: -Math.PI / 6, variant: 'cabriolet' as CarVariant, color: '#facc15' },
    { x: -16, z: 180, yaw: Math.PI / 5, variant: 'pickup' as CarVariant, color: '#1d4ed8' },
  ].forEach((pc) => {
    const parkedCar = makeAmbientCar(pc.color, pc.variant);
    parkedCar.group.position.set(pc.x, 0.08, pc.z);
    parkedCar.group.rotation.y = pc.yaw;
    worldGroup.add(parkedCar.group);
    colliders.push({
      minX: pc.x - 1.5,
      maxX: pc.x + 1.5,
      minZ: pc.z - 1.5,
      maxZ: pc.z + 1.5,
    });
  });

  // 8. Weather Particle Systems (Rain streaks, Snowflakes, Volumetric Fog puffs, Harmattan dust)
  // 8a. Rain (slanted 3D streaks via LineSegments for crispness & high FPS)
  const rainCount = isSoftwareGl ? 280 : 640;
  const rainPositions = new Float32Array(rainCount * 2 * 3);
  const rainSpeeds = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 88;
    const ry = Math.random() * 26;
    const rz = (Math.random() - 0.5) * 88;
    const idx = i * 6;
    rainPositions[idx] = rx;
    rainPositions[idx + 1] = ry;
    rainPositions[idx + 2] = rz;
    rainPositions[idx + 3] = rx - 0.22;
    rainPositions[idx + 4] = ry - 1.1;
    rainPositions[idx + 5] = rz - 0.08;
    rainSpeeds[i] = 21 + Math.random() * 8;
  }
  const rainGeo = new THREE.BufferGeometry();
  const rainPosAttr = new THREE.BufferAttribute(rainPositions, 3);
  rainPosAttr.setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position', rainPosAttr);
  const rainMat = new THREE.LineBasicMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);

  // 8b. Snow (soft fluttering crystalline flakes)
  const snowCount = isSoftwareGl ? 300 : 720;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowPhases = new Float32Array(snowCount);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 88;
    snowPositions[i * 3 + 1] = Math.random() * 26;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 88;
    snowPhases[i] = Math.random() * Math.PI * 2;
    snowSpeeds[i] = 1.6 + Math.random() * 1.4;
  }
  const snowGeo = new THREE.BufferGeometry();
  const snowPosAttr = new THREE.BufferAttribute(snowPositions, 3);
  snowPosAttr.setUsage(THREE.DynamicDrawUsage);
  snowGeo.setAttribute('position', snowPosAttr);
  const snowMat = new THREE.PointsMaterial({
    color: '#f8fafc',
    size: 0.42,
    sizeAttenuation: true,
    map: textures.snowflake,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  snowPoints.visible = false;
  scene.add(snowPoints);

  // 8c. Fog (low-lying drifting mist particles complementing FogExp2)
  const fogCount = isSoftwareGl ? 60 : 140;
  const fogPositions = new Float32Array(fogCount * 3);
  const fogPhases = new Float32Array(fogCount);
  const fogSpeeds = new Float32Array(fogCount);
  for (let i = 0; i < fogCount; i++) {
    fogPositions[i * 3] = (Math.random() - 0.5) * 88;
    fogPositions[i * 3 + 1] = 1.0 + Math.random() * 7.2;
    fogPositions[i * 3 + 2] = (Math.random() - 0.5) * 88;
    fogPhases[i] = Math.random() * Math.PI * 2;
    fogSpeeds[i] = 0.7 + Math.random() * 1.1;
  }
  const fogGeo = new THREE.BufferGeometry();
  const fogPosAttr = new THREE.BufferAttribute(fogPositions, 3);
  fogPosAttr.setUsage(THREE.DynamicDrawUsage);
  fogGeo.setAttribute('position', fogPosAttr);
  const fogMat = new THREE.PointsMaterial({
    color: '#e2e8f0',
    size: 12.0,
    sizeAttenuation: true,
    map: textures.fogPuff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const fogPoints = new THREE.Points(fogGeo, fogMat);
  fogPoints.frustumCulled = false;
  fogPoints.visible = false;
  scene.add(fogPoints);

  // 8d. Harmattan (warm Saharan golden dust drift)
  const dustCount = isSoftwareGl ? 240 : 520;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 90;
    dustPositions[i * 3 + 1] = Math.random() * 26;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const dustGeo = new THREE.BufferGeometry();
  const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
  dustPosAttr.setUsage(THREE.DynamicDrawUsage);
  dustGeo.setAttribute('position', dustPosAttr);
  const dustMat = new THREE.PointsMaterial({
    color: '#e6c28f',
    size: 0.34,
    sizeAttenuation: true,
    map: textures.particle,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const harmattanPoints = new THREE.Points(dustGeo, dustMat);
  harmattanPoints.frustumCulled = false;
  harmattanPoints.visible = false;
  scene.add(harmattanPoints);

  let currentWeather: WeatherType = 'dry';

  // 9. Sky Clouds across the 4-city country
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(4.8, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(3.6, 10, 8), cloudMat);
    p2.position.set(3.8, -0.6, 0.5);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), cloudMat);
    p3.position.set(-3.6, -0.8, -0.4);
    cg.add(p1, p2, p3);
    cg.position.set(-300 + i * 40, 56 + (i % 3) * 8, -240 + (i % 5) * 115);
    cg.scale.set(1.7, 0.68, 1.2);
    worldGroup.add(cg);
    clouds.push(cg);
  }

  return {
    colliders,
    setVisible: (visible: boolean) => {
      worldGroup.visible = visible;
      if (!visible) {
        rainLines.visible = false;
        snowPoints.visible = false;
        fogPoints.visible = false;
        harmattanPoints.visible = false;
      }
    },
    setWorkCheckpointTarget: (target: { x: number; z: number } | null) => {
      if (!target) {
        workBeaconGroup.visible = false;
      } else {
        workBeaconGroup.visible = true;
        workBeaconGroup.position.set(target.x, 0, target.z);
      }
    },
    getBusTransform: (index: number) => {
      const bus = sotracoBuses[index];
      if (!bus) return null;
      return { x: bus.x, z: bus.z, yaw: bus.yaw };
    },
    findNearestNpc: (x: number, z: number, maxDist = 3.2): NpcCitizenInfo | null => {
      let best: HumanoidNpc | null = null;
      let bestDist = maxDist;
      for (const npc of humanoidNpcs) {
        const d = Math.hypot(npc.group.position.x - x, npc.group.position.z - z);
        if (d < bestDist) {
          bestDist = d;
          best = npc;
        }
      }
      if (!best) return null;
      return {
        id: best.id,
        name: best.name,
        role: best.role,
        x: best.group.position.x,
        z: best.group.position.z,
        distance: bestDist,
      };
    },
    interactWithNpc: (
      npcId: string,
      action: NpcInteractionAction,
      worldTime: WorldTimeState,
      playerName: string,
      playerX: number,
      playerZ: number,
    ): NpcDialogueResult | null => {
      const npc = humanoidNpcs.find((n) => n.id === npcId);
      if (!npc) return null;

      npc.talkYaw = Math.atan2(playerX - npc.group.position.x, playerZ - npc.group.position.z);
      npc.talkTimer = 4.8;
      npc.wavePhase = 0;

      const reply = buildNpcCitizenReply(action, worldTime, playerName, npc.mode === 'wait', npc.phase);
      if (!npc.speechSprite || !npc.speechTex) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 192;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.set(0, 2.26, 0);
        sprite.scale.set(2.45, 0.92, 1);
        npc.group.add(sprite);
        npc.speechSprite = sprite;
        npc.speechTex = tex;
      }
      drawNpcSpeechBubbleCanvas(
        npc.speechTex.image as HTMLCanvasElement,
        npc.name,
        npc.role,
        reply,
        action,
      );
      npc.speechTex.needsUpdate = true;
      npc.speechSprite.visible = true;

      return {
        npcId: npc.id,
        npcName: npc.name,
        npcRole: npc.role,
        action,
        reply,
      };
    },
    update: (
      dt: number,
      elapsed: number,
      worldTime: WorldTimeState,
      input: CityTickInput,
    ): CityTickEvents => {
      const {
        playerPos,
        playerSpeed,
        isDriving,
        isPlayerCar,
        isPlayerPlane,
        ridingBusIndex,
        policePursuitActive,
        interiorActive,
      } = input;

      for (const cg of clouds) {
        cg.position.x += dt * 1.4;
        if (cg.position.x > 340) cg.position.x = -340;
      }
      riverTex.offset.x = (riverTex.offset.x + dt * 0.035) % 1;

      const scale = 1 + Math.sin(elapsed * 3) * 0.08;
      for (const ring of beaconRings) {
        ring.scale.set(scale, scale, 1);
      }
      if (workBeaconGroup.visible) {
        workBeaconRing.scale.set(1 + Math.sin(elapsed * 5) * 0.14, 1 + Math.sin(elapsed * 5) * 0.14, 1);
        workBeaconPillar.rotation.y += dt * 1.4;
      }

      // Update Traffic Light Phase & 3D Bulbs
      const lightPhase = getTrafficLightPhase(elapsed);
      const nsIsGreen = lightPhase === 'ns_green';
      const nsIsYellow = lightPhase === 'ns_yellow';
      const ewIsGreen = lightPhase === 'ew_green';
      const ewIsYellow = lightPhase === 'ew_yellow';

      for (const pole of trafficLightPoles) {
        pole.nsGreen.emissiveIntensity = nsIsGreen ? 2.4 : 0.06;
        pole.nsYellow.emissiveIntensity = nsIsYellow ? 2.4 : 0.06;
        pole.nsRed.emissiveIntensity = !nsIsGreen && !nsIsYellow ? 2.4 : 0.06;

        pole.ewGreen.emissiveIntensity = ewIsGreen ? 2.4 : 0.06;
        pole.ewYellow.emissiveIntensity = ewIsYellow ? 2.4 : 0.06;
        pole.ewRed.emissiveIntensity = !ewIsGreen && !ewIsYellow ? 2.4 : 0.06;
      }

      redLightCooldown = Math.max(0, redLightCooldown - dt);
      playerCrashCooldown = Math.max(0, playerCrashCooldown - dt);
      onFootHitCooldown = Math.max(0, onFootHitCooldown - dt);
      v2vCrashCooldown = Math.max(0, v2vCrashCooldown - dt);

      let trafficV2VCrash = false;
      let playerVehicleCrash: { vehicleKind: 'car' | 'moto'; speed: number } | null = null;
      let playerHitOnFoot = false;
      let ranRedLight = false;
      let policeCaughtPlayer = false;

      // Update AI SOTRACO Buses (Urban Ouaga Loop + National Express across all 4 cities)
      for (const bus of sotracoBuses) {
        if (bus.pauseTimer > 0) {
          bus.pauseTimer = Math.max(0, bus.pauseTimer - dt);
          bus.speed = 0;
          if (bus.pauseTimer <= 0) {
            bus.currentStopName = null;
          }
        } else {
          const [ax, az] = bus.route[bus.segIndex];
          const [bx, bz] = bus.route[(bus.segIndex + 1) % bus.route.length];
          const segLen = Math.hypot(bx - ax, bz - az) || 1;
          const isHoriz = Math.abs(bx - ax) > Math.abs(bz - az);
          const busLightGreen = isHoriz ? ewIsGreen || ewIsYellow : nsIsGreen || nsIsYellow;

          let desiredSpd = bus.cruisingSpeed;
          if (!busLightGreen && Math.abs(bus.x) < 85 && Math.abs(bus.z) < 85) {
            const distInter = Math.hypot(bus.x - (isHoriz ? 18 : bus.x), bus.z - (isHoriz ? bus.z : 18));
            const distInter2 = Math.hypot(bus.x - (isHoriz ? -18 : bus.x), bus.z - (isHoriz ? bus.z : -18));
            if ((distInter > 4.2 && distInter < 11.2) || (distInter2 > 4.2 && distInter2 < 11.2)) {
              desiredSpd = 0;
            }
          }
          bus.speed = THREE.MathUtils.damp(bus.speed, desiredSpd, 5, dt);
          bus.segProgress += (bus.speed * dt) / segLen;
          if (bus.segProgress >= 1) {
            bus.segProgress -= 1;
            bus.segIndex = (bus.segIndex + 1) % bus.route.length;
          }
          const [p1x, p1z] = bus.route[bus.segIndex];
          const [p2x, p2z] = bus.route[(bus.segIndex + 1) % bus.route.length];
          bus.x = THREE.MathUtils.lerp(p1x, p2x, bus.segProgress);
          bus.z = THREE.MathUtils.lerp(p1z, p2z, bus.segProgress);
          bus.yaw = Math.atan2(p2x - p1x, p2z - p1z);

          // Pause ~5.5s when passing beside any SOTRACO Bus Stop
          for (const stop of SOTRACO_BUS_STOPS) {
            const dStop = Math.hypot(bus.x - stop.x, bus.z - stop.z);
            if (dStop < 9.5 && bus.lastStopId !== stop.id) {
              bus.lastStopId = stop.id;
              bus.pauseTimer = 5.5;
              bus.currentStopName = stop.name;
              bus.speed = 0;
              break;
            }
          }
        }
        bus.group.position.set(bus.x, 0.08, bus.z);
        bus.group.rotation.y = bus.yaw;
        for (const w of bus.wheels) {
          w.rotation.x += bus.speed * dt * 1.9;
        }
      }

      // Animate 36 Humanoid Citizens outdoors (walk / wait / turn & wave during dialogue)
      for (const npc of humanoidNpcs) {
        if (npc.talkTimer > 0) {
          npc.talkTimer = Math.max(0, npc.talkTimer - dt);
          npc.wavePhase += dt;
          const angleDiff = Math.atan2(
            Math.sin(npc.talkYaw - npc.group.rotation.y),
            Math.cos(npc.talkYaw - npc.group.rotation.y),
          );
          npc.group.rotation.y += THREE.MathUtils.damp(0, angleDiff, 10, dt);
          npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 12, dt);
          npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 12, dt);
          npc.leftArm.rotation.x = THREE.MathUtils.damp(npc.leftArm.rotation.x, 0, 10, dt);
          npc.rightArm.rotation.x = THREE.MathUtils.damp(
            npc.rightArm.rotation.x,
            -2.25 + Math.sin(npc.wavePhase * 6) * 0.14,
            12,
            dt,
          );
          npc.rightArm.rotation.z = THREE.MathUtils.damp(
            npc.rightArm.rotation.z,
            0.35 + Math.sin(npc.wavePhase * 9.5) * 0.34,
            14,
            dt,
          );
          if (npc.talkTimer <= 0 && npc.speechSprite) {
            npc.speechSprite.visible = false;
          }
        } else if (npc.mode === 'walk' && npc.axis && npc.fixedCoord !== undefined && npc.pos !== undefined && npc.dir !== undefined) {
          npc.pos += npc.dir * npc.baseSpeed * dt;
          if (npc.pos > (npc.maxPos ?? 108)) npc.dir = -1;
          else if (npc.pos < (npc.minPos ?? -108)) npc.dir = 1;
          if (npc.axis === 'x') {
            npc.group.position.set(npc.pos, 0, npc.fixedCoord);
            npc.group.rotation.y = npc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          } else {
            npc.group.position.set(npc.fixedCoord, 0, npc.pos);
            npc.group.rotation.y = npc.dir > 0 ? 0 : Math.PI;
          }
          const swing = Math.sin(elapsed * 5.8 + npc.phase) * 0.45;
          npc.leftLeg.rotation.x = swing;
          npc.rightLeg.rotation.x = -swing;
          npc.leftArm.rotation.x = -swing * 0.8;
          npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, swing * 0.8, 12, dt);
          npc.rightArm.rotation.z = THREE.MathUtils.damp(npc.rightArm.rotation.z, 0, 12, dt);
        } else {
          const idleBob = Math.sin(elapsed * 2.2 + npc.phase) * 0.08;
          npc.leftArm.rotation.x = idleBob;
          npc.rightArm.rotation.x = THREE.MathUtils.damp(npc.rightArm.rotation.x, -idleBob, 10, dt);
          npc.rightArm.rotation.z = THREE.MathUtils.damp(npc.rightArm.rotation.z, 0, 10, dt);
        }
      }

      // Update Traffic Vehicles (Cars, Taxis, Motos) with red-light stopping + following distance
      for (let i = 0; i < trafficVehicles.length; i++) {
        const v = trafficVehicles[i];
        if (v.crashTimer > 0) {
          v.crashTimer = Math.max(0, v.crashTimer - dt);
          v.speed = 0;
          v.smokeGroup.visible = true;
          v.smokeGroup.rotation.y += dt * 3;
          v.smokeGroup.position.y = 1.45 + Math.sin(elapsed * 8) * 0.25;
        } else {
          v.smokeGroup.visible = false;
          let targetSpeed = v.baseSpeed;

          // Check red lights ahead on intersecting avenues (-18 and +18)
          const myGreen = v.axis === 'z' ? nsIsGreen : ewIsGreen;
          if (!myGreen) {
            for (const crossCoord of [-18, 18]) {
              const distToCenter = (crossCoord - v.pos) * v.dir;
              if (distToCenter > 4.2 && distToCenter < 11.5) {
                if (v.isReckless && v.recklessCooldown <= 0) {
                  v.recklessCooldown = 26;
                } else {
                  targetSpeed = 0;
                }
              }
            }
          }
          if (v.isReckless) {
            v.recklessCooldown -= dt;
          }

          // Maintain distance behind vehicles in same lane
          for (let j = 0; j < trafficVehicles.length; j++) {
            if (i === j) continue;
            const other = trafficVehicles[j];
            if (other.axis === v.axis && other.roadCoord === v.roadCoord && other.dir === v.dir) {
              const aheadDist = (other.pos - v.pos) * v.dir;
              if (aheadDist > 0 && aheadDist < 6.8) {
                targetSpeed = Math.min(targetSpeed, aheadDist < 4.5 ? 0 : other.speed * 0.6);
              }
            }
          }

          v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, 5.5, dt);
          v.pos += v.dir * v.speed * dt;
          if (v.pos > v.maxPos) v.pos = v.minPos;
          if (v.pos < v.minPos) v.pos = v.maxPos;
        }

        const laneShift = 1.85;
        let vx = 0;
        let vz = 0;
        let vyaw = 0;
        if (v.axis === 'x') {
          vx = v.pos;
          vz = v.roadCoord + (v.dir > 0 ? laneShift : -laneShift);
          vyaw = v.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          vx = v.roadCoord + (v.dir > 0 ? -laneShift : laneShift);
          vz = v.pos;
          vyaw = v.dir > 0 ? 0 : Math.PI;
        }

        v.group.position.set(vx, 0.08, vz);
        v.group.rotation.y = vyaw;
        for (const w of v.wheels) {
          w.rotation.x += v.speed * dt * 2.2;
        }
      }

      // Pairwise Vehicle-to-Vehicle Collisions
      for (let i = 0; i < trafficVehicles.length; i++) {
        const a = trafficVehicles[i];
        for (let j = i + 1; j < trafficVehicles.length; j++) {
          const b = trafficVehicles[j];
          if (a.crashTimer > 0 && b.crashTimer > 0) continue;
          const dx = a.group.position.x - b.group.position.x;
          const dz = a.group.position.z - b.group.position.z;
          const minSep = a.radius + b.radius - 0.15;
          if (dx * dx + dz * dz < minSep * minSep && (a.speed > 1.5 || b.speed > 1.5)) {
            a.crashTimer = 4.2;
            b.crashTimer = 4.2;
            a.speed = 0;
            b.speed = 0;
            a.pos -= a.dir * 1.4;
            b.pos -= b.dir * 1.4;
            if (v2vCrashCooldown <= 0 && !interiorActive) {
              v2vCrashCooldown = 3.0;
              trafficV2VCrash = true;
            }
          }
        }
      }

      // Check nearest SOTRACO Bus Stop & boarding bus
      let nearestBusStop: BusStopDefinition | null = null;
      let boardingBus: BusBoardingState | null = null;
      if (!interiorActive && playerPos.y < 3.0) {
        let bestStopD = 6.2;
        for (const st of SOTRACO_BUS_STOPS) {
          const d = Math.hypot(playerPos.x - st.x, playerPos.z - st.z);
          if (d < bestStopD) {
            bestStopD = d;
            nearestBusStop = st;
          }
        }
        let bestBusD = 6.2;
        sotracoBuses.forEach((bus, idx) => {
          const d = Math.hypot(playerPos.x - bus.x, playerPos.z - bus.z);
          if (d < bestBusD && (bus.pauseTimer > 0 || ridingBusIndex === idx)) {
            bestBusD = d;
            boardingBus = {
              busIndex: idx,
              busX: bus.x,
              busZ: bus.z,
              busYaw: bus.yaw,
              stopName: bus.currentStopName,
            };
          }
        });
      }

      // Player vs Traffic Collisions & Red Light Violation Check (skip while flying high or riding AI bus)
      const isRidingAiBus = typeof ridingBusIndex === 'number' && ridingBusIndex >= 0;
      if (!interiorActive && !isRidingAiBus && !(isPlayerPlane && playerPos.y > 4.0)) {
        for (const v of trafficVehicles) {
          const dx = playerPos.x - v.group.position.x;
          const dz = playerPos.z - v.group.position.z;
          const distSq = dx * dx + dz * dz;
          const playerR = isDriving ? (isPlayerCar ? 1.55 : 0.95) : 0.55;
          const hitDist = playerR + v.radius - 0.15;
          if (distSq < hitDist * hitDist) {
            if (isDriving && playerCrashCooldown <= 0 && (playerSpeed > 1.2 || v.speed > 1.2)) {
              playerCrashCooldown = 5.0;
              v.crashTimer = 4.5;
              v.speed = 0;
              playerVehicleCrash = {
                vehicleKind: isPlayerCar ? 'car' : 'moto',
                speed: Math.max(playerSpeed, v.speed),
              };
            } else if (!isDriving && onFootHitCooldown <= 0 && v.speed > 2.0) {
              onFootHitCooldown = 2.6;
              v.crashTimer = 2.4;
              v.speed = 0;
              playerHitOnFoot = true;
            }
          }
        }

        // Red-Light Violation Detection when driving motor vehicle through (±18, ±18)
        if (hasPrevPlayerPos && isDriving && !isPlayerPlane && playerSpeed > 1.8 && redLightCooldown <= 0) {
          for (const [ix, iz] of intersections) {
            const wasInside = Math.abs(prevPlayerX - ix) < 4.1 && Math.abs(prevPlayerZ - iz) < 4.1;
            const nowInside = Math.abs(playerPos.x - ix) < 4.1 && Math.abs(playerPos.z - iz) < 4.1;
            if (!wasInside && nowInside) {
              const dxMove = Math.abs(playerPos.x - prevPlayerX);
              const dzMove = Math.abs(playerPos.z - prevPlayerZ);
              const movingNS = dzMove >= dxMove;
              const lightAllows = movingNS
                ? lightPhase === 'ns_green' || lightPhase === 'ns_yellow'
                : lightPhase === 'ew_green' || lightPhase === 'ew_yellow';
              if (!lightAllows) {
                redLightCooldown = 5.0;
                ranRedLight = true;
              }
            }
          }
        }
        prevPlayerX = playerPos.x;
        prevPlayerZ = playerPos.z;
        hasPrevPlayerPos = true;
      } else {
        hasPrevPlayerPos = false;
      }

      // Police Cruiser Patrol / Active Pursuit
      if (policePursuitActive && !interiorActive) {
        const dx = playerPos.x - policeX;
        const dz = playerPos.z - policeZ;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.1) {
          const chaseSpeed = 18.0;
          const stepX = (dx / dist) * chaseSpeed * dt;
          const stepZ = (dz / dist) * chaseSpeed * dt;
          let nextPX = THREE.MathUtils.clamp(policeX + stepX, -WORLD_BOUNDARY, WORLD_BOUNDARY);
          let nextPZ = THREE.MathUtils.clamp(policeZ + stepZ, -WORLD_BOUNDARY, WORLD_BOUNDARY);
          // Steer cleanly around building colliders
          for (const box of colliders) {
            const cx = THREE.MathUtils.clamp(nextPX, box.minX, box.maxX);
            const cz = THREE.MathUtils.clamp(nextPZ, box.minZ, box.maxZ);
            const bx = nextPX - cx;
            const bz = nextPZ - cz;
            if (bx * bx + bz * bz < 2.1 * 2.1) {
              const bd = Math.sqrt(bx * bx + bz * bz);
              if (bd > 0.001) {
                nextPX += (bx / bd) * (2.1 - bd);
                nextPZ += (bz / bd) * (2.1 - bd);
              }
            }
          }
          policeX = nextPX;
          policeZ = nextPZ;
          policeYaw = Math.atan2(dx, dz);
        }
        // Flashing Red / Blue Siren Lights
        const flash = Math.floor(elapsed * 12) % 2 === 0;
        policeUnit.redLightMat.emissiveIntensity = flash ? 3.2 : 0.15;
        policeUnit.blueLightMat.emissiveIntensity = flash ? 0.15 : 3.2;

        if (dist < 2.5) {
          policeCaughtPlayer = true;
        }
      } else {
        // Calm outer/avenue patrol
        policePatrolProgress = (policePatrolProgress + dt * 0.032) % 1;
        const p = policePatrolProgress * 4;
        const seg = Math.floor(p);
        const t = p - seg;
        const pr = 19.8;
        if (seg === 0) {
          policeX = -pr + t * pr * 2;
          policeZ = pr;
          policeYaw = Math.PI / 2;
        } else if (seg === 1) {
          policeX = pr;
          policeZ = pr - t * pr * 2;
          policeYaw = Math.PI;
        } else if (seg === 2) {
          policeX = pr - t * pr * 2;
          policeZ = -pr;
          policeYaw = -Math.PI / 2;
        } else {
          policeX = -pr;
          policeZ = -pr + t * pr * 2;
          policeYaw = 0;
        }
        policeUnit.redLightMat.emissiveIntensity = 0.25;
        policeUnit.blueLightMat.emissiveIntensity = 0.25;
      }

      policeUnit.group.position.set(policeX, 0.08, policeZ);
      policeUnit.group.rotation.y = policeYaw;
      for (const w of policeUnit.wheels) {
        w.rotation.x += dt * (policePursuitActive ? 22 : 9);
      }

      const policeDistance = Math.hypot(playerPos.x - policeX, playerPos.z - policeZ);

      // Day / Night & African Weather Lighting Cycle
      const hour = worldTime.hourOfDay;
      const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
      const sunHeight = Math.sin(sunAngle);
      const dayFactor = THREE.MathUtils.clamp(sunHeight * 1.4 + 0.25, 0, 1);
      const twilightFactor = THREE.MathUtils.clamp(1 - Math.abs(sunHeight) * 3.2, 0, 1);

      sunLight.position.set(
        playerPos.x + Math.cos(sunAngle) * 75,
        Math.max(16, sunHeight * 85),
        playerPos.z + 40,
      );
      sunLight.target.position.set(playerPos.x, 0, playerPos.z);
      sunLight.target.updateMatrixWorld();
      sunLight.intensity = interiorActive ? 0.45 : 0.35 + dayFactor * 1.55;
      sunLight.color
        .copy(_sunColorNight)
        .lerp(_sunColorDay, dayFactor)
        .lerp(_sunColorSunset, twilightFactor * 0.65);

      hemiLight.intensity = interiorActive ? 0.92 : 0.38 + dayFactor * 0.55;

      _skyCurrent
        .copy(_skyNight)
        .lerp(_skyDay, dayFactor)
        .lerp(_skySunset, twilightFactor * 0.55);

      if (worldTime.weather === 'harmattan') {
        _skyCurrent.lerp(_skyHarmattan, 0.58);
      } else if (worldTime.weather === 'rain') {
        _skyCurrent.lerp(_skyRain, 0.54);
        sunLight.intensity *= 0.74;
      } else if (worldTime.weather === 'snow') {
        _skyCurrent.lerp(_skySnow, 0.56);
        sunLight.intensity *= 0.84;
      } else if (worldTime.weather === 'fog') {
        _skyCurrent.lerp(_skyFog, 0.72);
        sunLight.intensity *= 0.64;
      }

      if (interiorActive) {
        _skyCurrent.set('#0f172a');
      }

      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_skyCurrent);
      } else {
        scene.background = _skyCurrent.clone();
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyCurrent);
        scene.fog.density = interiorActive
          ? 0.001
          : worldTime.weather === 'fog'
          ? 0.022
          : worldTime.weather === 'harmattan'
          ? 0.012
          : worldTime.weather === 'snow'
          ? 0.0095
          : worldTime.weather === 'rain'
          ? 0.0075
          : 0.0024;
      }

      const nightGlow = THREE.MathUtils.clamp(1 - dayFactor * 1.3, 0.1, 1.3);
      for (const fm of buildingFacadeMats) fm.emissiveIntensity = nightGlow;
      for (const bm of streetLampBulbs) bm.emissiveIntensity = nightGlow * 1.5;
      for (const sm of stringBulbMats) sm.emissiveIntensity = 0.5 + nightGlow * 1.4;
      for (const bsm of billboardScreenMats) bsm.emissiveIntensity = 0.16 + nightGlow * 0.82;
      for (const tv of trafficVehicles) tv.headlightMat.emissiveIntensity = 0.4 + nightGlow * 1.4;

      // Weather particles centered around player (hidden inside building interiors)
      currentWeather = worldTime.weather;
      rainLines.visible = false;
      snowPoints.visible = false;
      fogPoints.visible = false;
      harmattanPoints.visible = false;

      if (!interiorActive) {
        if (currentWeather === 'rain') {
          rainLines.visible = true;
          rainLines.position.set(playerPos.x, 0, playerPos.z);
          const windX = -3.8 * dt;
          const windZ = -1.2 * dt;
          for (let i = 0; i < rainCount; i++) {
            const idx = i * 6;
            let rx = rainPositions[idx] + windX;
            let ry = rainPositions[idx + 1] - rainSpeeds[i] * dt;
            let rz = rainPositions[idx + 2] + windZ;
            if (ry < 0) ry += 26;
            if (rx < -44) rx += 88;
            else if (rx > 44) rx -= 88;
            if (rz < -44) rz += 88;
            else if (rz > 44) rz -= 88;
            rainPositions[idx] = rx;
            rainPositions[idx + 1] = ry;
            rainPositions[idx + 2] = rz;
            rainPositions[idx + 3] = rx - 0.22;
            rainPositions[idx + 4] = ry - 1.1;
            rainPositions[idx + 5] = rz - 0.08;
          }
          rainPosAttr.needsUpdate = true;
        } else if (currentWeather === 'snow') {
          snowPoints.visible = true;
          snowPoints.position.set(playerPos.x, 0, playerPos.z);
          for (let i = 0; i < snowCount; i++) {
            const idx = i * 3;
            const phase = snowPhases[i];
            let sx = snowPositions[idx] + Math.sin(elapsed * 1.4 + phase) * 1.1 * dt;
            let sy = snowPositions[idx + 1] - snowSpeeds[i] * dt;
            let sz = snowPositions[idx + 2] + Math.cos(elapsed * 1.1 + phase * 0.7) * 0.8 * dt;
            if (sy < 0) sy += 26;
            if (sx < -44) sx += 88;
            else if (sx > 44) rxWrap: {
              sx -= 88;
              break rxWrap;
            }
            if (sz < -44) sz += 88;
            else if (sz > 44) sz -= 88;
            snowPositions[idx] = sx;
            snowPositions[idx + 1] = sy;
            snowPositions[idx + 2] = sz;
          }
          snowPosAttr.needsUpdate = true;
        } else if (currentWeather === 'fog') {
          fogPoints.visible = true;
          fogPoints.position.set(playerPos.x, 0, playerPos.z);
          fogMat.color.copy(_skyCurrent).lerp(_skyFog, 0.35);
          fogMat.opacity = 0.24 + Math.sin(elapsed * 0.45) * 0.03;
          for (let i = 0; i < fogCount; i++) {
            const idx = i * 3;
            const phase = fogPhases[i];
            let fx = fogPositions[idx] + fogSpeeds[i] * dt;
            let fy = fogPositions[idx + 1] + Math.sin(elapsed * 0.55 + phase) * 0.16 * dt;
            let fz = fogPositions[idx + 2] + Math.cos(elapsed * 0.35 + phase) * 0.45 * dt;
            if (fx > 44) fx -= 88;
            else if (fx < -44) fx += 88;
            if (fz > 44) fz -= 88;
            else if (fz < -44) fz += 88;
            if (fy < 1.0) fy = 1.0;
            else if (fy > 8.2) fy = 8.2;
            fogPositions[idx] = fx;
            fogPositions[idx + 1] = fy;
            fogPositions[idx + 2] = fz;
          }
          fogPosAttr.needsUpdate = true;
        } else if (currentWeather === 'harmattan') {
          harmattanPoints.visible = true;
          harmattanPoints.position.set(playerPos.x, 0, playerPos.z);
          for (let i = 0; i < dustCount; i++) {
            const idx = i * 3;
            let dx = dustPositions[idx] + 9.5 * dt;
            let dy = dustPositions[idx + 1] - 1.8 * dt;
            if (dy < 0) dy += 26;
            if (dx > 45) dx -= 90;
            dustPositions[idx] = dx;
            dustPositions[idx + 1] = dy;
          }
          dustPosAttr.needsUpdate = true;
        }
      }

      return {
        lightPhase,
        trafficV2VCrash,
        playerVehicleCrash,
        playerHitOnFoot,
        ranRedLight,
        policeCaughtPlayer,
        policeDistance,
        nearestBusStop,
        boardingBus,
      };
    },
    dispose: () => {
      worldGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh | THREE.Points;
          if (!m.geometry.userData?.shared) {
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        } else if ((obj as THREE.Sprite).isSprite) {
          const sp = obj as THREE.Sprite;
          sp.material.map?.dispose();
          sp.material.dispose();
        }
      });
      for (const npc of humanoidNpcs) {
        npc.speechTex?.dispose();
        npc.speechTex = null;
      }
      rainGeo.dispose();
      rainMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      fogGeo.dispose();
      fogMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      scene.remove(worldGroup);
      scene.remove(rainLines);
      scene.remove(snowPoints);
      scene.remove(fogPoints);
      scene.remove(harmattanPoints);
    },
  };
}

function buildNpcCitizenReply(
  action: NpcInteractionAction,
  worldTime: WorldTimeState,
  playerName: string,
  isBusWaiter: boolean,
  seed: number,
): string {
  const hourFloat = ((worldTime.hourOfDay % 24) + 24) % 24;
  const hh = Math.floor(hourFloat);
  const mm = Math.floor((hourFloat - hh) * 60);
  const hhStr = String(hh).padStart(2, '0');
  const mmStr = String(mm).padStart(2, '0');
  const shortName = playerName.trim().split(/\s+/)[0] || 'l’ami';

  if (action === 'ask_time') {
    if (worldTime.weather === 'rain') {
      return `Il est ${hhStr} h ${mmStr}. Couvrez-vous bien avec cette pluie !`;
    }
    if (worldTime.weather === 'harmattan') {
      return `Il est ${hhStr} h ${mmStr}. L’harmattan lève pas mal de poussière.`;
    }
    if (hh >= 5 && hh < 12) {
      return `Il est ${hhStr} h ${mmStr}. Bonne matinée à vous, ${shortName} !`;
    }
    if (hh >= 12 && hh < 18) {
      return isBusWaiter
        ? `Il est ${hhStr} h ${mmStr}. Le bus SOTRACO ne devrait plus tarder.`
        : `Il est ${hhStr} h ${mmStr}. La ville est bien animée cet après-midi !`;
    }
    return `Il est ${hhStr} h ${mmStr}. La soirée est agréable dans le quartier.`;
  }

  const pick = Math.floor(seed * 3 + hh) % 3;
  if (hh >= 5 && hh < 12) {
    if (pick === 0) return `Bonjour ${shortName} ! Passez une excellente journée !`;
    if (pick === 1) return `Salut ${shortName} ! En route pour le travail ce matin ?`;
    return `Bonjour ! Il fait bon marcher sur le boulevard aujourd’hui.`;
  }
  if (hh >= 12 && hh < 18) {
    if (isBusWaiter) return `Bonjour ${shortName} ! J’attends le prochain bus SOTRACO.`;
    if (pick === 0) return `Bonjour ${shortName} ! Ravi de vous croiser en ville !`;
    if (pick === 1) return `Salut ${shortName} ! Toujours du monde sur l’avenue !`;
    return `Bonjour ! Bon courage pour vos activités de l’après-midi.`;
  }
  if (pick === 0) return `Bonsoir ${shortName} ! Profitez bien de votre soirée !`;
  if (pick === 1) return `Bonsoir ! Faites attention sur la route ce soir.`;
  return `Salut ${shortName}, belle soirée dans nos quartiers !`;
}

function drawNpcSpeechBubbleCanvas(
  canvas: HTMLCanvasElement,
  npcName: string,
  npcRole: string,
  reply: string,
  action: NpcInteractionAction,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const accent = action === 'greet' ? '#fbbf24' : '#38bdf8';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.beginPath();
  ctx.roundRect(14, 10, canvas.width - 28, canvas.height - 32, 22);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Small downward pointer triangle
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.beginPath();
  ctx.moveTo(238, canvas.height - 23);
  ctx.lineTo(256, canvas.height - 4);
  ctx.lineTo(274, canvas.height - 23);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.font = '700 20px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`${npcName} · ${npcRole}`, canvas.width / 2, 24);

  // Word-wrap reply into at most 2 crisp lines
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 23px Inter, sans-serif';
  const words = reply.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > canvas.width - 68 && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const displayLines = lines.slice(0, 3);
  const startY = displayLines.length === 1 ? 88 : displayLines.length === 2 ? 70 : 58;
  displayLines.forEach((ln, idx) => {
    ctx.fillText(ln, canvas.width / 2, startY + idx * 30);
  });
}

function makeCrashSmokeGroup(): THREE.Group {
  const smokeGroup = new THREE.Group();
  const smokeMat = new THREE.MeshBasicMaterial({
    color: '#94a3b8',
    transparent: true,
    opacity: 0.68,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + i * 0.12, 8, 6), smokeMat);
    puff.position.set((i - 1) * 0.25, i * 0.35, 0);
    smokeGroup.add(puff);
  }
  smokeGroup.visible = false;
  return smokeGroup;
}

function makeAmbientCar(
  colorHex: string,
  variant: CarVariant = 'sedan',
): { group: THREE.Group; wheels: THREE.Mesh[]; headlightMat: THREE.MeshStandardMaterial; smokeGroup: THREE.Group } {
  const built = buildRealisticCar({
    variant,
    color: colorHex,
    transparentCabin: false,
  });
  const smokeGroup = makeCrashSmokeGroup();
  smokeGroup.position.set(0, 1.4, 1.15);
  built.group.add(smokeGroup);
  return {
    group: built.group,
    wheels: built.wheels,
    headlightMat: built.headlightMat,
    smokeGroup,
  };
}

function makePoliceCruiser(): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  redLightMat: THREE.MeshStandardMaterial;
  blueLightMat: THREE.MeshStandardMaterial;
} {
  const built = buildRealisticCar({
    variant: 'police',
    color: '#1e3a8a',
    transparentCabin: false,
  });
  return {
    group: built.group,
    wheels: built.wheels,
    redLightMat: built.redLightMat!,
    blueLightMat: built.blueLightMat!,
  };
}

function makeAmbientMototaxi(
  colorHex: string,
  isTricycle: boolean,
): { group: THREE.Group; wheels: THREE.Mesh[]; headlightMat: THREE.MeshStandardMaterial; smokeGroup: THREE.Group } {
  const built = buildRealisticMotorcycle({
    variant: isTricycle ? 'tricycle' : 'street',
    color: colorHex,
    includeRider: true,
  });
  const smokeGroup = makeCrashSmokeGroup();
  smokeGroup.position.set(0, 1.15, 0.42);
  built.group.add(smokeGroup);
  return {
    group: built.group,
    wheels: built.wheels,
    headlightMat: built.headlightMat,
    smokeGroup,
  };
}

function makeTaxiBrousse(bodyColor: string, stripeColor: string): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.55, 4.4),
    new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.3, clearcoat: 0.8 }),
  );
  body.position.y = 1.05;
  body.castShadow = true;
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.35, 4.42),
    new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.45 }),
  );
  stripe.position.y = 0.9;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.56, 3.8),
    new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.5, clearcoat: 1.0 }),
  );
  glass.position.set(0, 1.48, 0.15);
  const rack = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.22, 3.2),
    new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.35 }),
  );
  rack.position.y = 1.92;
  g.add(body, stripe, glass, rack);

  const wGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
  wGeo.rotateZ(Math.PI / 2);
  const rGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.25, 10);
  rGeo.rotateZ(Math.PI / 2);
  const tMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
  const rMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.25 });
  [
    [-1.0, 1.3],
    [1.0, 1.3],
    [-1.0, -1.3],
    [1.0, -1.3],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wGeo, tMat);
    w.position.set(wx, 0.36, wz);
    w.add(new THREE.Mesh(rGeo, rMat));
    g.add(w);
  });
  return g;
}

function makeBuildingSignTexture(title: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 104, 22);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSotracoAiBusMesh(): { group: THREE.Group; wheels: THREE.Mesh[] } {
  return buildRealisticSotracoBus();
}

function makeHumanoidNpcMesh(
  skinHex: string,
  outfitHex: string,
  shoeHex: string,
  seed = 0,
): {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
} {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    roughness: 0.48,
    sheen: 0.25,
    sheenRoughness: 0.55,
  });
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitHex, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#12100e', roughness: 0.65 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeHex, roughness: 0.42, metalness: 0.08 });
  const shoeAccentMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.38 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });

  // Anatomical tapered torso + belt + neck
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.165, 0.56, 12), outfitMat);
  torso.scale.set(1.06, 1, 0.72);
  torso.position.y = 1.07;
  torso.castShadow = true;
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.15, 0.16, 12), pantsMat);
  pelvis.scale.set(1.04, 1, 0.72);
  pelvis.position.y = 0.75;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.12, 10), skinMat);
  neck.position.y = 1.38;

  // Sculpted head + jawline + nose + eyes + hair
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.54;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  cranium.castShadow = true;
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.075, 0.11, 10), skinMat);
  jaw.position.set(0, -0.075, 0.02);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.05, 0.04), skinMat);
  nose.position.set(0, -0.015, 0.14);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), irisMat);
  eyeL.position.set(-0.048, 0.02, 0.13);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), irisMat);
  eyeR.position.set(0.048, 0.02, 0.13);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.152, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.y = 0.018;
  hair.scale.set(0.94, 1.06, 1.0);
  headGroup.add(cranium, jaw, nose, eyeL, eyeR, hair);
  group.add(torso, pelvis, neck, headGroup);

  // Arms with shoulder caps & sculpted hands
  const upperArmGeo = new THREE.CylinderGeometry(0.056, 0.046, 0.44, 10);
  upperArmGeo.translate(0, -0.22, 0);
  const handGeo = new THREE.SphereGeometry(0.044, 8, 6);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.255, 1.31, 0);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.set(0, -0.46, 0);
  leftArm.add(new THREE.Mesh(upperArmGeo, outfitMat), lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.255, 1.31, 0);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rHand.position.set(0, -0.46, 0);
  rightArm.add(new THREE.Mesh(upperArmGeo, outfitMat), rHand);

  // Legs with distinct multi-part sculpted 3D shoes
  const legGeo = new THREE.CylinderGeometry(0.072, 0.054, 0.62, 10);
  legGeo.translate(0, -0.31, 0);
  const shoeStyleList = ['sneakers', 'loafers', 'sandals', 'boots'] as const;
  const npcShoeStyle = shoeStyleList[seed % shoeStyleList.length];

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.095, 0.71, 0);
  const lShoes = buildSculptedShoeRig(shoeMat, shoeAccentMat, skinMat, -1);
  const lShoe = lShoes[npcShoeStyle];
  lShoe.position.set(0, -0.62, 0.02);
  leftLeg.add(new THREE.Mesh(legGeo, pantsMat), lShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.095, 0.71, 0);
  const rShoes = buildSculptedShoeRig(shoeMat, shoeAccentMat, skinMat, 1);
  const rShoe = rShoes[npcShoeStyle];
  rShoe.position.set(0, -0.62, 0.02);
  rightLeg.add(new THREE.Mesh(legGeo, pantsMat), rShoe);

  group.add(leftArm, rightArm, leftLeg, rightLeg);
  return { group, leftArm, rightArm, leftLeg, rightLeg };
}

function makeRoadsideBillboard(
  posterTex: THREE.CanvasTexture,
  steelMat: THREE.MeshStandardMaterial,
  trimMat: THREE.MeshStandardMaterial,
  plinthMat: THREE.MeshStandardMaterial,
  doubleSided: boolean,
): {
  group: THREE.Group;
  screenMats: THREE.MeshStandardMaterial[];
  spotBulbMats: THREE.MeshStandardMaterial[];
} {
  const group = new THREE.Group();
  const screenMats: THREE.MeshStandardMaterial[] = [];
  const spotBulbMats: THREE.MeshStandardMaterial[] = [];

  // 1. Concrete Foundation Plinth grounded at y = 0
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.55, 1.45), plinthMat);
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  // 2. Galvanized Steel Monopole Column + Upper Collar
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 4.9, 12), steelMat);
  pole.position.y = 2.7;
  pole.castShadow = true;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.4, 12), trimMat);
  collar.position.y = 5.05;

  // 3. Rear Steel Horizontal Support Beams
  const boardW = 7.4;
  const boardH = 3.7;
  const boardY = 7.05;

  [-1.05, 1.05].forEach((offsetY) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(boardW - 0.8, 0.18, 0.22), steelMat);
    beam.position.set(0, boardY + offsetY, -0.02);
    beam.castShadow = true;
    group.add(beam);
  });

  // 4. Outer Beveled Steel Frame Trim
  const frameDepth = 0.34;
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.3, 0.18, frameDepth), trimMat);
  topTrim.position.set(0, boardY + boardH / 2 + 0.08, 0);
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.3, 0.18, frameDepth), trimMat);
  botTrim.position.set(0, boardY - boardH / 2 - 0.08, 0);
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, boardH + 0.18, frameDepth), trimMat);
  leftTrim.position.set(-boardW / 2 - 0.06, boardY, 0);
  const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, boardH + 0.18, frameDepth), trimMat);
  rightTrim.position.set(boardW / 2 + 0.06, boardY, 0);
  group.add(plinth, pole, collar, topTrim, botTrim, leftTrim, rightTrim);

  // 5. Structural Core Backing Plate
  const core = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.18), steelMat);
  core.position.set(0, boardY, 0);
  core.castShadow = true;
  group.add(core);

  // 6. Front Poster Face (Backlit LED / Illuminated Vinyl)
  const makePosterMat = () =>
    new THREE.MeshStandardMaterial({
      map: posterTex,
      emissiveMap: posterTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.22,
      roughness: 0.42,
      metalness: 0.05,
    });

  const frontPosterMat = makePosterMat();
  screenMats.push(frontPosterMat);
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.06, boardH - 0.06), frontPosterMat);
  frontFace.position.set(0, boardY, 0.105);
  group.add(frontFace);

  if (doubleSided) {
    const backPosterMat = makePosterMat();
    screenMats.push(backPosterMat);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.06, boardH - 0.06), backPosterMat);
    backFace.position.set(0, boardY, -0.105);
    backFace.rotation.y = Math.PI;
    group.add(backFace);
  } else {
    // Diagonal steel bracing struts on rear when single-sided
    [-1.9, 1.9].forEach((bx) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), steelMat);
      brace.position.set(bx, boardY - 1.15, -0.45);
      brace.rotation.x = 0.42;
      group.add(brace);
    });
  }

  // 7. Maintenance Catwalk Deck + Safety Guardrail along bottom front
  const catwalk = new THREE.Mesh(new THREE.BoxGeometry(boardW, 0.08, 0.62), steelMat);
  catwalk.position.set(0, boardY - boardH / 2 - 0.14, 0.42);
  const safetyRail = new THREE.Mesh(new THREE.BoxGeometry(boardW, 0.06, 0.06), steelMat);
  safetyRail.position.set(0, boardY - boardH / 2 + 0.56, 0.70);
  group.add(catwalk, safetyRail);
  [-3.2, -1.1, 1.1, 3.2].forEach((px) => {
    const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), steelMat);
    rPost.position.set(px, boardY - boardH / 2 + 0.22, 0.70);
    group.add(rPost);
  });

  // 8. 3 Overhead Gooseneck Floodlight Arms & Warm Lamp Housings
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  spotBulbMats.push(bulbMat);
  [-2.35, 0, 2.35].forEach((lx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), trimMat);
    arm.position.set(lx, boardY + boardH / 2 + 0.18, 0.58);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.26), trimMat);
    hood.position.set(lx, boardY + boardH / 2 + 0.14, 1.12);
    hood.rotation.x = 0.45;
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.18), bulbMat);
    lens.position.set(lx, boardY + boardH / 2 + 0.08, 1.10);
    lens.rotation.x = 0.45;
    group.add(arm, hood, lens);
  });

  return { group, screenMats, spotBulbMats };
}

