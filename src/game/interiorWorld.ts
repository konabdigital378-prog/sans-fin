import * as THREE from 'three';
import {
  formatFcfa,
  SHOP_CATALOG,
} from '../shared/gameData.ts';
import type {
  BuildingZone,
  CharacterData,
  ChildRecord,
  InteriorStation,
} from '../shared/types.ts';
import {
  animateCharacterRig,
  buildSculptedShoeRig,
  CharacterRig,
  createCharacterRig,
} from './characterMesh.ts';
import type { BuildingCollider } from './cityWorld.ts';
import type { CityTextureSet } from './textures.ts';
import {
  buildRealisticAirplane,
  buildRealisticCar,
  buildRealisticMotorcycle,
  buildRealisticSotracoBus,
  type CarVariant,
} from './vehicles.ts';

export interface InteriorWorldController {
  roomHalfW: number;
  roomHalfD: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  colliders: BuildingCollider[];
  stations: InteriorStation[];
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const textureLoader = new THREE.TextureLoader();
const sharedPhotoCache = new Map<string, THREE.Texture>();

function getCachedPhotoTexture(url: string): THREE.Texture {
  const existing = sharedPhotoCache.get(url);
  if (existing) return existing;
  const tex = textureLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedPhotoCache.set(url, tex);
  return tex;
}

export function buildInteriorWorld(
  scene: THREE.Scene,
  textures: CityTextureSet,
  zone: BuildingZone,
  character: CharacterData,
  childrenList: ChildRecord[],
  diningPartnerName?: string | null,
): InteriorWorldController {
  const roomGroup = new THREE.Group();
  scene.add(roomGroup);

  const isLarge =
    zone.category === 'market' ||
    zone.category === 'mechanic' ||
    zone.category === 'clinic' ||
    zone.category === 'office' ||
    zone.category === 'city_hall' ||
    zone.category === 'mosque' ||
    zone.category === 'church' ||
    zone.category === 'bus_station' ||
    zone.category === 'restaurant' ||
    zone.category === 'fashion_shop' ||
    zone.category === 'airport' ||
    zone.category === 'stadium' ||
    zone.category === 'bank' ||
    zone.category === 'police_station';

  const roomW = isLarge ? 22 : 16;
  const roomD = isLarge ? 18 : 14;
  const roomH = 5.4;
  const halfW = roomW / 2;
  const halfD = roomD / 2;

  const colliders: BuildingCollider[] = [];
  const stations: InteriorStation[] = [];
  const beaconRings: THREE.Mesh[] = [];
  const disposableTextures: THREE.Texture[] = [];

  // Lighting inside room
  const ceilingLight = new THREE.PointLight('#fff7ed', 2.4, 34, 1.1);
  ceilingLight.position.set(0, roomH - 0.7, 0);
  roomGroup.add(ceilingLight);

  const fillLight = new THREE.PointLight('#e0f2fe', 1.1, 28, 1.2);
  fillLight.position.set(-halfW * 0.45, roomH - 1.1, halfD * 0.35);
  roomGroup.add(fillLight);

  // Materials matching building style
  const isBanco = zone.category === 'home' || zone.category === 'maquis';
  const wallColor =
    zone.category === 'home'
      ? '#d49460'
      : zone.category === 'home_dur'
      ? '#f1f5f9'
      : zone.category === 'clinic'
      ? '#f8fafc'
      : zone.category === 'mechanic'
      ? '#475569'
      : zone.category === 'maquis'
      ? '#9a3412'
      : zone.category === 'restaurant'
      ? '#7f1d1d'
      : zone.category === 'fashion_shop'
      ? '#fdf2f8'
      : zone.category === 'airport'
      ? '#e2e8f0'
      : zone.category === 'police_station'
      ? '#1e3a8a'
      : zone.category === 'bank'
      ? '#064e3b'
      : zone.category === 'mosque'
      ? '#f0fdf4'
      : zone.category === 'church'
      ? '#fef3c7'
      : '#e2e8f0';

  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    map: isBanco ? textures.banco : undefined,
    roughness: isBanco ? 0.92 : 0.72,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color:
      zone.category === 'mechanic'
        ? '#334155'
        : zone.category === 'home'
        ? '#b47849'
        : zone.category === 'mosque'
        ? '#059669'
        : zone.category === 'stadium'
        ? '#16a34a'
        : zone.category === 'restaurant'
        ? '#78350f'
        : '#cbd5e1',
    map: zone.category === 'mechanic' || zone.category === 'home_dur' ? textures.sidewalk : undefined,
    roughness: 0.78,
  });

  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.75 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.5, roughness: 0.3 });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.2, roomD), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(roomW + 0.4, 0.25, roomD + 0.4),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }),
  );
  ceiling.position.set(0, roomH + 0.12, 0);
  roomGroup.add(ceiling);

  // 4 Solid Outer Walls + Wall Colliders (impossible to walk through)
  const wallThick = 0.6;
  const makeWall = (x: number, z: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, roomH, d), wallMat);
    mesh.position.set(x, roomH / 2, z);
    mesh.receiveShadow = true;
    roomGroup.add(mesh);
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });
  };
  makeWall(0, -halfD - wallThick / 2, roomW + wallThick * 2, wallThick); // North back wall
  makeWall(0, halfD + wallThick / 2, roomW + wallThick * 2, wallThick);  // South front wall
  makeWall(-halfW - wallThick / 2, 0, wallThick, roomD);                 // West wall
  makeWall(halfW + wallThick / 2, 0, wallThick, roomD);                  // East wall

  // Windows on East/West walls
  const windowMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
  [-halfD * 0.4, halfD * 0.3].forEach((wz) => {
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 2.4), windowMat);
    winL.position.set(-halfW + 0.06, 2.5, wz);
    const winR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 2.4), windowMat);
    winR.position.set(halfW - 0.06, 2.5, wz);
    roomGroup.add(winL, winR);
  });

  // Back wall Room Title Signboard
  const titleTex = makeInteriorLabelTexture(zone.name, zone.subtitle, zone.accentColor);
  disposableTextures.push(titleTex);
  const titleSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.5),
    new THREE.MeshBasicMaterial({ map: titleTex }),
  );
  titleSign.position.set(0, roomH - 1.25, -halfD + 0.08);
  roomGroup.add(titleSign);

  // Exit Door on South Wall (z = +halfD)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 0.28), woodMat);
  doorFrame.position.set(0, 1.55, halfD - 0.12);
  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 2.8, 0.18),
    new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.65 }),
  );
  doorPanel.position.set(0, 1.4, halfD - 0.16);
  const exitSignTex = makeInteriorLabelTexture('SORTIE', '[E] Retourner dehors', '#22c55e');
  disposableTextures.push(exitSignTex);
  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.55),
    new THREE.MeshBasicMaterial({ map: exitSignTex }),
  );
  exitSign.position.set(0, 3.45, halfD - 0.08);
  exitSign.rotation.y = Math.PI;
  roomGroup.add(doorFrame, doorPanel, exitSign);

  const exitMat = new THREE.MeshBasicMaterial({
    color: '#22c55e',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const exitRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.35, 24), exitMat);
  exitRing.rotation.x = -Math.PI / 2;
  exitRing.position.set(0, 0.03, halfD - 1.25);
  roomGroup.add(exitRing);
  beaconRings.push(exitRing);

  stations.push({
    id: 'exit_door',
    kind: 'exit',
    label: 'Sortir du bâtiment',
    subtitle: 'Retourner dans la ville',
    x: 0,
    z: halfD - 1.25,
    radius: 1.75,
  });

  // Helper to place a solid box obstacle + interaction ring
  const addBeacon = (x: number, z: number, color: string) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.05, 22),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.03, z);
    roomGroup.add(ring);
    beaconRings.push(ring);
  };

  const addSolidProp = (x: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    roomGroup.add(mesh);
    colliders.push({
      minX: x - w / 2 - 0.1,
      maxX: x + w / 2 + 0.1,
      minZ: z - d / 2 - 0.1,
      maxZ: z + d / 2 + 0.1,
    });
    return mesh;
  };

  // Helper to build a physical 3D Product Display Stand with REAL PRODUCT IMAGE + 3D Prop + Label
  const addProductStand = (
    itemId: string,
    x: number,
    z: number,
    rotY = 0,
  ) => {
    const item = SHOP_CATALOG.find((c) => c.id === itemId);
    if (!item) return;

    const standG = new THREE.Group();
    standG.position.set(x, 0, z);
    standG.rotation.y = rotY;

    // Counter / Stall Base
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.95, 1.15), woodMat);
    base.position.y = 0.475;
    base.castShadow = true;
    base.receiveShadow = true;
    standG.add(base);

    // Back Display Board with REAL Product Image
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.45, 0.1), darkMetalMat);
    boardFrame.position.set(0, 1.85, -0.45);
    standG.add(boardFrame);

    const photoTex = getCachedPhotoTexture(item.imageUrl);
    const photoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.95, 1.25),
      new THREE.MeshBasicMaterial({ map: photoTex }),
    );
    photoPlane.position.set(0, 1.85, -0.39);
    standG.add(photoPlane);

    // Crisp Product Name & Price Plaque
    const plaqueTex = makeInteriorLabelTexture(item.name, formatFcfa(item.price), zone.accentColor);
    disposableTextures.push(plaqueTex);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.48),
      new THREE.MeshBasicMaterial({ map: plaqueTex }),
    );
    plaque.position.set(0, 0.65, 0.59);
    standG.add(plaque);

    // 3D Product Props sitting on the counter top
    if (item.category === 'food') {
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.18, 0.18, 12),
        new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 }),
      );
      bowl.position.set(-0.35, 1.05, 0.08);
      const foodMound = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.7 }),
      );
      foodMound.position.set(-0.35, 1.14, 0.08);
      standG.add(bowl, foodMound);
    } else if (item.category === 'drink') {
      [-0.35, 0, 0.35].forEach((bx, i) => {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.1, 0.38, 10),
          new THREE.MeshStandardMaterial({
            color: i === 0 ? '#be123c' : i === 1 ? '#facc15' : '#38bdf8',
            roughness: 0.25,
          }),
        );
        bottle.position.set(bx, 1.14, 0.05);
        standG.add(bottle);
      });
    } else if (item.category === 'clothing') {
      const fabric = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.22, 0.55),
        new THREE.MeshStandardMaterial({
          color: item.outfitColor || '#d97706',
          map: textures.waxFabric,
          roughness: 0.65,
        }),
      );
      fabric.position.set(0, 1.08, 0.05);
      standG.add(fabric);
    } else if (item.category === 'shoes') {
      const sMat = new THREE.MeshPhysicalMaterial({
        color: item.shoeColor || '#1e293b',
        roughness: 0.34,
        clearcoat: 0.45,
        bumpMap: textures.leatherGrain,
        bumpScale: 0.003,
      });
      const accMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
      const skMat = new THREE.MeshStandardMaterial({ color: '#8d5524', roughness: 0.6 });
      const styleKey = item.shoeStyle || 'sneakers';
      [-0.20, 0.20].forEach((sx, idx) => {
        const pair = buildSculptedShoeRig(sMat, accMat, skMat, idx === 0 ? -1 : 1);
        const shoeMesh = pair[styleKey];
        shoeMesh.scale.setScalar(1.45);
        shoeMesh.position.set(sx, 0.99, 0.06);
        shoeMesh.rotation.y = idx === 0 ? 0.25 : -0.25;
        standG.add(shoeMesh);
      });
    } else if (item.id === 'casque_moto') {
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 14, 12),
        new THREE.MeshPhysicalMaterial({ color: '#0f172a', clearcoat: 0.9, roughness: 0.2 }),
      );
      helmet.position.set(0, 1.2, 0.08);
      standG.add(helmet);
    } else if (item.category === 'vehicle') {
      const col = item.vehicleColor || '#2563eb';
      if (item.vehicleKind === 'plane') {
        const pl = buildRealisticAirplane({ color: col });
        pl.group.scale.setScalar(0.16);
        pl.group.position.set(0, 1.0, 0.06);
        pl.group.rotation.y = 0.5;
        standG.add(pl.group);
      } else if (item.vehicleKind === 'bus') {
        const bs = buildRealisticSotracoBus();
        bs.group.scale.setScalar(0.22);
        bs.group.position.set(0, 0.96, 0.06);
        bs.group.rotation.y = 0.5;
        standG.add(bs.group);
      } else if (item.vehicleKind === 'moto' || item.vehicleKind === 'tricycle') {
        const mt = buildRealisticMotorcycle({
          variant: item.vehicleKind === 'tricycle' ? 'tricycle' : 'street',
          color: col,
        });
        mt.group.scale.setScalar(0.42);
        mt.group.position.set(0, 0.96, 0.06);
        mt.group.rotation.y = 0.65;
        standG.add(mt.group);
      } else {
        const cv: CarVariant =
          item.id === 'supercar_gt'
            ? 'supercar'
            : item.id === 'cabriolet_luxe'
            ? 'cabriolet'
            : item.id === 'pickup_ranger'
            ? 'pickup'
            : item.id === 'berline_presidentielle'
            ? 'limo'
            : item.id === 'pickup_4x4' || item.id === 'suv_prestige'
            ? 'suv'
            : item.id === 'taxi_urbain'
            ? 'taxi'
            : 'sedan';
        const cr = buildRealisticCar({ variant: cv, color: col });
        cr.group.scale.multiplyScalar(0.28);
        cr.group.position.set(0, 0.96, 0.06);
        cr.group.rotation.y = 0.55;
        standG.add(cr.group);
      }
    } else {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.32, 0.4),
        new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.4 }),
      );
      box.position.set(0, 1.12, 0.05);
      standG.add(box);
    }

    roomGroup.add(standG);

    // Collider for stand itself
    const cosR = Math.abs(Math.cos(rotY));
    const sinR = Math.abs(Math.sin(rotY));
    const cw = 2.3 * cosR + 1.15 * sinR;
    const cd = 1.15 * cosR + 2.3 * sinR;
    colliders.push({
      minX: x - cw / 2 - 0.1,
      maxX: x + cw / 2 + 0.1,
      minZ: z - cd / 2 - 0.1,
      maxZ: z + cd / 2 + 0.1,
    });

    // Interaction hotspot in front of the stand
    const frontX = x + Math.sin(rotY) * 1.45;
    const frontZ = z + Math.cos(rotY) * 1.45;
    addBeacon(frontX, frontZ, zone.accentColor);
    stations.push({
      id: `prod_${item.id}`,
      kind: 'product',
      label: `Prendre / Voir : ${item.name}`,
      subtitle: formatFcfa(item.price),
      x: frontX,
      z: frontZ,
      radius: 1.8,
      itemId: item.id,
    });
  };

  // --- POPULATE ROOM BY BUILDING CATEGORY ---
  const productsHere = SHOP_CATALOG.filter((item) => item.soldAt.includes(zone.category));

  if (zone.category === 'home' || zone.category === 'home_dur') {
    const isDur = zone.category === 'home_dur';
    // Living room rug
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 4.0),
      new THREE.MeshStandardMaterial({ color: isDur ? '#0284c7' : '#d97706', map: textures.waxFabric, roughness: 0.85 }),
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.02, 0.5);
    roomGroup.add(rug);

    // Bed (West side)
    addSolidProp(-halfW + 2.1, -halfD + 2.2, 2.4, 0.65, 3.2, woodMat);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.25, 2.9),
      new THREE.MeshStandardMaterial({ color: isDur ? '#e0f2fe' : '#fef3c7', roughness: 0.8 }),
    );
    mattress.position.set(-halfW + 2.1, 0.72, -halfD + 2.2);
    roomGroup.add(mattress);
    addBeacon(-halfW + 3.9, -halfD + 2.2, '#818cf8');
    stations.push({
      id: 'home_sleep',
      kind: 'service',
      label: 'Dormir dans votre lit',
      subtitle: 'Sommeil 100% & récupération',
      x: -halfW + 3.9,
      z: -halfD + 2.2,
      radius: 2.0,
      actionId: 'sleep',
    });

    // Shower Cabin (East side)
    addSolidProp(halfW - 1.8, -halfD + 1.8, 2.2, 2.6, 2.2, new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.3 }));
    addBeacon(halfW - 3.4, -halfD + 1.8, '#22d3ee');
    stations.push({
      id: 'home_shower',
      kind: 'service',
      label: 'Prendre une douche',
      subtitle: 'Hygiène 100% & prévention maladies',
      x: halfW - 3.4,
      z: -halfD + 1.8,
      radius: 2.0,
      actionId: 'shower',
    });

    // Family Dining Table
    addSolidProp(0, -halfD + 2.4, 2.8, 0.85, 1.5, woodMat);
  } else if (productsHere.length > 0 && zone.category !== 'mechanic' && zone.category !== 'clinic') {
    // Market, Maquis, Kiosk, Bus Station, City Hall, Office product stalls arranged cleanly around room
    const slots: Array<[number, number, number]> = isLarge
      ? [
          [-6.5, -5.2, 0],
          [-2.2, -5.2, 0],
          [2.2, -5.2, 0],
          [6.5, -5.2, 0],
          [-7.5, -0.5, Math.PI / 2],
          [-7.5, 3.8, Math.PI / 2],
          [7.5, -0.5, -Math.PI / 2],
          [7.5, 3.8, -Math.PI / 2],
        ]
      : [
          [-4.2, -4.4, 0],
          [0, -4.4, 0],
          [4.2, -4.4, 0],
          [-5.2, 0.5, Math.PI / 2],
          [5.2, 0.5, -Math.PI / 2],
        ];
    productsHere.slice(0, slots.length).forEach((item, idx) => {
      const [sx, sz, srot] = slots[idx];
      addProductStand(item.id, sx, sz, srot);
    });
  }

  // Specialized interior furniture & service stations
  if (zone.category === 'mechanic') {
    // Hydraulic Workshop Bay in center-left with realistic supercar on lift
    addSolidProp(-4.5, -2.5, 4.2, 0.45, 2.4, darkMetalMat);
    const liftedCar = buildRealisticCar({ variant: 'supercar', color: '#f97316' });
    liftedCar.group.position.set(-4.5, 0.52, -2.5);
    liftedCar.group.rotation.y = Math.PI / 2;
    roomGroup.add(liftedCar.group);

    // Mechanic Counter & Products (Helmet + Motos + Cars)
    const mechSlots: Array<[number, number, number]> = [
      [0.5, -5.5, 0],
      [4.5, -5.5, 0],
      [7.6, -1.2, -Math.PI / 2],
      [7.6, 2.8, -Math.PI / 2],
      [-7.6, 2.5, Math.PI / 2],
      [-4.2, 3.5, 0],
      [0.5, 3.5, 0],
    ];
    productsHere.slice(0, mechSlots.length).forEach((item, idx) => {
      const [sx, sz, srot] = mechSlots[idx];
      addProductStand(item.id, sx, sz, srot);
    });

    addBeacon(-4.5, 0.2, '#f97316');
    stations.push({
      id: 'mechanic_bay',
      kind: 'repair',
      label: 'Pont de réparation & Factures',
      subtitle: 'Vérifier et régler la réparation du véhicule',
      x: -4.5,
      z: 0.2,
      radius: 2.2,
    });
  } else if (zone.category === 'clinic') {
    // CSPS Consultation Desk & Hospital Beds
    addSolidProp(0, -4.8, 4.5, 1.0, 1.4, new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    addBeacon(0, -2.8, '#14b8a6');
    stations.push({
      id: 'clinic_heal_desk',
      kind: 'service',
      label: 'Consultation & Soins CSPS',
      subtitle: 'Guérir maladies, blessures et récupérer 100% Santé',
      x: 0,
      z: -2.8,
      radius: 2.2,
      actionId: 'clinic_heal',
    });

    addSolidProp(-6.5, -3.5, 2.2, 0.75, 3.2, new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }));
    addSolidProp(-6.5, 1.5, 2.2, 0.75, 3.2, new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }));

    productsHere.slice(0, 3).forEach((item, idx) => {
      addProductStand(item.id, 6.8, -4.0 + idx * 3.6, -Math.PI / 2);
    });
  } else if (zone.category === 'maquis') {
    // Festive tables + dance floor zone
    addBeacon(0, 1.5, '#fbbf24');
    stations.push({
      id: 'maquis_dance',
      kind: 'service',
      label: 'Danser & se détendre au Maquis',
      subtitle: '+24 Bonheur & +12 Énergie',
      x: 0,
      z: 1.5,
      radius: 2.2,
      actionId: 'relax',
    });
  } else if (zone.category === 'school' || zone.category === 'school_private') {
    // Desks + Blackboard
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 2.2, 0.15),
      new THREE.MeshStandardMaterial({ color: '#064e3b', roughness: 0.85 }),
    );
    board.position.set(0, 2.3, -halfD + 0.12);
    roomGroup.add(board);
    [-3.2, 0, 3.2].forEach((dx) => {
      addSolidProp(dx, -1.2, 1.9, 0.8, 1.0, woodMat);
      addSolidProp(dx, 1.5, 1.9, 0.8, 1.0, woodMat);
    });
    addBeacon(0, -3.5, zone.accentColor);
    stations.push({
      id: 'school_desk',
      kind: 'service',
      label: zone.category === 'school_private' ? 'Suivre cours Privé (15 000 FCFA)' : 'Suivre cours Public (Gratuit)',
      subtitle: zone.category === 'school_private' ? '+2 Niv. & bonus salaire +25%' : '+1 Niveau d’éducation',
      x: 0,
      z: -3.5,
      radius: 2.3,
      actionId: zone.category === 'school_private' ? 'study_private' : 'study_public',
    });
  } else if (zone.category === 'mosque' || zone.category === 'church') {
    // Prayer mats / Pews
    [-3.5, 0, 3.5].forEach((px) => {
      if (zone.category === 'church') {
        addSolidProp(px, -1.0, 2.4, 0.85, 0.9, woodMat);
      } else {
        const mat = new THREE.Mesh(
          new THREE.PlaneGeometry(2.2, 3.4),
          new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.9 }),
        );
        mat.rotation.x = -Math.PI / 2;
        mat.position.set(px, 0.025, -1.0);
        roomGroup.add(mat);
      }
    });
    addBeacon(-2.6, -4.4, '#10b981');
    stations.push({
      id: 'worship_pray',
      kind: 'service',
      label: 'Prier & se recueillir',
      subtitle: '+26 Bonheur & sérénité',
      x: -2.6,
      z: -4.4,
      radius: 2.2,
      actionId: 'pray',
    });
    addBeacon(2.6, -4.4, '#f59e0b');
    stations.push({
      id: 'worship_charity',
      kind: 'service',
      label: 'Faire un don solidaire (2 000 FCFA)',
      subtitle: '+30 Bonheur communautaire',
      x: 2.6,
      z: -4.4,
      radius: 2.2,
      actionId: 'charity',
    });
  } else if (zone.category === 'office' || zone.category === 'city_hall' || zone.category === 'bank' || zone.category === 'police_station') {
    addSolidProp(0, -1.5, 4.5, 1.0, 1.4, woodMat);
    addBeacon(0, 0.6, zone.accentColor);
    stations.push({
      id: 'civic_services',
      kind: 'service',
      label:
        zone.category === 'office'
          ? 'Guichet Métiers, Banque & Tontine'
          : zone.category === 'bank'
          ? 'Guichet Banque & Épargne'
          : zone.category === 'police_station'
          ? 'Guichet Police & Sécurité Routière'
          : 'Guichet Mairie, État Civil & Bus SOTRACO',
      subtitle: 'Ouvrir les services du guichet',
      x: 0,
      z: 0.6,
      radius: 2.2,
      actionId: 'open_drawer',
    });
  } else if (zone.category === 'restaurant') {
    // Candlelit Dining Tables inside Restaurant Le Prestige
    const clothMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
    [
      { x: 0, z: 0.8 },
      { x: -5.2, z: 1.5 },
      { x: 5.2, z: 1.5 },
    ].forEach((tbl) => {
      addSolidProp(tbl.x, tbl.z, 2.2, 0.85, 1.4, clothMat);
      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.25, 8),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.8 }),
      );
      candle.position.set(tbl.x, 1.0, tbl.z);
      roomGroup.add(candle);
    });
    addBeacon(0, 2.4, '#f59e0b');
    stations.push({
      id: 'restaurant_dine',
      kind: 'service',
      label: diningPartnerName
        ? `Dîner aux chandelles avec ${diningPartnerName}`
        : 'S’attabler et savourer un repas (+45 Faim, +35 Bonheur)',
      subtitle: 'Dîner gastronomique au Restaurant Le Prestige',
      x: 0,
      z: 2.4,
      radius: 2.3,
      actionId: 'dine_restaurant',
    });
  } else if (zone.category === 'airport') {
    // Check-in Counter & Departures Display Board
    addSolidProp(0, -1.6, 6.4, 1.05, 1.3, new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 }));
    addBeacon(0, 0.6, '#38bdf8');
    stations.push({
      id: 'airport_counter',
      kind: 'service',
      label: 'Comptoir Vols & Brevet Pilote',
      subtitle: 'Ouvrir les services aériens & hangar',
      x: 0,
      z: 0.6,
      radius: 2.3,
      actionId: 'open_drawer',
    });
  } else if (zone.category === 'stadium') {
    // Track lines + Sports Training Beacon
    addBeacon(0, -1.5, '#facc15');
    stations.push({
      id: 'stadium_train',
      kind: 'service',
      label: 'S’entraîner sur la pelouse (+30 Bonheur, +15 Santé)',
      subtitle: 'Athlétisme & football au Stade Municipal',
      x: 0,
      z: -1.5,
      radius: 2.6,
      actionId: 'train_stadium',
    });
  }

  // Live 3D Family & Children inside Home (`home` / `home_dur`)!
  const npcRigs: Array<{
    rig: CharacterRig;
    baseX: number;
    baseZ: number;
    ageYears: number;
    phase: number;
  }> = [];

  if (zone.category === 'home' || zone.category === 'home_dur') {
    // Render Spouse if married
    if (character.spouseName) {
      const spouseRig = createCharacterRig(textures.contactShadow, {
        name: character.spouseName,
        ageYears: Math.max(18, character.ageYears),
        gender: character.gender === 'masculine' ? 'feminine' : 'masculine',
        hairStyle: 'wavy',
        outfitStyle: 'wax',
        skinColor: character.skinColor,
        hairColor: '#12100e',
        outfitColor: '#059669',
        eyeColor: '#1c1917',
      });
      spouseRig.root.position.set(2.4, 0, -1.0);
      roomGroup.add(spouseRig.root);
      npcRigs.push({
        rig: spouseRig,
        baseX: 2.4,
        baseZ: -1.0,
        ageYears: Math.max(18, character.ageYears),
        phase: 0.7,
      });
    }

    // Render ALL real Children in real time inside the house
    childrenList.forEach((child, idx) => {
      const cx = -2.2 + (idx % 3) * 2.1;
      const cz = -0.2 + Math.floor(idx / 3) * 2.2;
      const childRig = createCharacterRig(textures.contactShadow, {
        name: child.name,
        ageYears: child.ageYears,
        gender: idx % 2 === 0 ? 'feminine' : 'masculine',
        hairStyle: 'curly',
        outfitStyle: 'pagne',
        skinColor: child.skinColor,
        hairColor: child.hairColor,
        outfitColor: child.outfitColor,
        eyeColor: '#1c1917',
      });
      childRig.root.position.set(cx, 0, cz);
      roomGroup.add(childRig.root);
      npcRigs.push({
        rig: childRig,
        baseX: cx,
        baseZ: cz,
        ageYears: child.ageYears,
        phase: idx * 1.4,
      });

      stations.push({
        id: `child_${child.id}`,
        kind: 'child',
        label: `S'occuper de ${child.name}`,
        subtitle: 'Jouer & faire grandir votre enfant (+0.5 an)',
        x: cx,
        z: cz,
        radius: 2.1,
        childId: child.id,
      });
    });
  } else if (zone.category === 'mechanic') {
    // Mechanic NPC standing by the repair bay
    const mechRig = createCharacterRig(textures.contactShadow, {
      name: 'Moussa (Mécanicien)',
      ageYears: 34,
      gender: 'masculine',
      hairStyle: 'fade',
      outfitStyle: 'varsity',
      skinColor: '#63371e',
      hairColor: '#12100e',
      outfitColor: '#f97316',
      eyeColor: '#1c1917',
    });
    mechRig.root.position.set(-2.5, 0, -0.5);
    mechRig.root.rotation.y = Math.PI * 0.25;
    roomGroup.add(mechRig.root);
    npcRigs.push({ rig: mechRig, baseX: -2.5, baseZ: -0.5, ageYears: 34, phase: 0 });
  } else if (zone.category === 'restaurant') {
    const waiterRig = createCharacterRig(textures.contactShadow, {
      name: 'Chef Aminata',
      ageYears: 29,
      gender: 'feminine',
      hairStyle: 'wavy',
      outfitStyle: 'suit',
      skinColor: '#7c4627',
      hairColor: '#12100e',
      outfitColor: '#f8fafc',
      eyeColor: '#1c1917',
    });
    waiterRig.root.position.set(-3.2, 0, -1.6);
    roomGroup.add(waiterRig.root);
    npcRigs.push({ rig: waiterRig, baseX: -3.2, baseZ: -1.6, ageYears: 29, phase: 0.4 });

    if (diningPartnerName) {
      const partnerRig = createCharacterRig(textures.contactShadow, {
        name: diningPartnerName,
        ageYears: 24,
        gender: character.gender === 'masculine' ? 'feminine' : 'masculine',
        hairStyle: 'long',
        outfitStyle: 'wax',
        skinColor: '#63371e',
        hairColor: '#12100e',
        outfitColor: '#ec4899',
        eyeColor: '#1c1917',
        poseAction: 'dine',
      });
      partnerRig.root.position.set(0, 0, -0.35);
      roomGroup.add(partnerRig.root);
      npcRigs.push({ rig: partnerRig, baseX: 0, baseZ: -0.35, ageYears: 24, phase: 1.1 });
    }
  } else if (zone.category === 'airport' || zone.category === 'fashion_shop' || zone.category === 'clinic' || zone.category === 'market') {
    const staffName =
      zone.category === 'airport'
        ? 'Commandant Ouedraogo'
        : zone.category === 'fashion_shop'
        ? 'Styliste Aïcha'
        : zone.category === 'clinic'
        ? 'Dr. Sawadogo (CSPS)'
        : 'Marchande Mariam';
    const staffRig = createCharacterRig(textures.contactShadow, {
      name: staffName,
      ageYears: 35,
      gender: zone.category === 'airport' ? 'masculine' : 'feminine',
      hairStyle: zone.category === 'airport' ? 'fade' : 'dreads',
      outfitStyle: zone.category === 'airport' ? 'suit' : 'wax',
      skinColor: '#63371e',
      hairColor: '#12100e',
      outfitColor: zone.accentColor,
      eyeColor: '#1c1917',
    });
    staffRig.root.position.set(0, 0, -2.7);
    roomGroup.add(staffRig.root);
    npcRigs.push({ rig: staffRig, baseX: 0, baseZ: -2.7, ageYears: 35, phase: 0.2 });
  }

  void goldMat;

  return {
    roomHalfW: halfW,
    roomHalfD: halfD,
    spawnX: 0,
    spawnZ: halfD - 2.6,
    spawnYaw: Math.PI,
    colliders,
    stations,
    update: (dt: number, elapsed: number) => {
      const scale = 1 + Math.sin(elapsed * 3.4) * 0.08;
      for (const ring of beaconRings) {
        ring.scale.set(scale, scale, 1);
      }

      for (const npc of npcRigs) {
        const wanderSpeed = npc.ageYears < 13 ? 1.1 : 0.45;
        const wx = npc.baseX + Math.sin(elapsed * wanderSpeed + npc.phase) * (npc.ageYears < 18 ? 0.9 : 0.35);
        const wz = npc.baseZ + Math.cos(elapsed * wanderSpeed * 0.8 + npc.phase) * (npc.ageYears < 18 ? 0.7 : 0.25);
        const vx = wx - npc.rig.root.position.x;
        const vz = wz - npc.rig.root.position.z;
        const moveSpd = Math.hypot(vx, vz) / Math.max(dt, 0.016);
        npc.rig.root.position.set(wx, 0, wz);
        if (moveSpd > 0.15) {
          npc.rig.root.rotation.y = Math.atan2(vx, vz);
        }
        animateCharacterRig(npc.rig, dt, Math.min(2.6, moveSpd), false, npc.ageYears, elapsed, 'auto');
      }
    },
    dispose: () => {
      for (const npc of npcRigs) {
        npc.rig.dispose();
      }
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      roomGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (!m.geometry.userData?.shared) {
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      scene.remove(roomGroup);
    },
  };
}

function makeInteriorLabelTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 28px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clippedTitle = title.length > 28 ? `${title.slice(0, 26)}…` : title;
  ctx.fillText(clippedTitle, 256, 44);

  ctx.fillStyle = accent;
  ctx.font = '700 22px Inter, sans-serif';
  const clippedSub = subtitle.length > 36 ? `${subtitle.slice(0, 34)}…` : subtitle;
  ctx.fillText(clippedSub, 256, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
