import * as THREE from 'three';
import { BUILDING_ZONES, WORLD_BOUNDARY } from '../shared/gameData.ts';
import type { WeatherType, WorldTimeState } from '../shared/types.ts';
import type { CityTextureSet } from './textures.ts';

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface TrafficCar {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMat: THREE.MeshStandardMaterial;
  progress: number;
  speed: number;
  laneOffset: number;
}

export interface CityWorldController {
  colliders: BuildingCollider[];
  update: (dt: number, elapsed: number, worldTime: WorldTimeState, playerPos: THREE.Vector3) => void;
  dispose: () => void;
}

const _skyDay = new THREE.Color('#8ecae6');
const _skySunset = new THREE.Color('#f4a261');
const _skyNight = new THREE.Color('#0b132b');
const _skyFogRain = new THREE.Color('#64748b');
const _skyCurrent = new THREE.Color();
const _sunColorDay = new THREE.Color('#fff5e0');
const _sunColorSunset = new THREE.Color('#ff8c5a');
const _sunColorNight = new THREE.Color('#64748b');
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

export function buildCityWorld(
  scene: THREE.Scene,
  textures: CityTextureSet,
  sunLight: THREE.DirectionalLight,
  hemiLight: THREE.HemisphereLight,
): CityWorldController {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const colliders: BuildingCollider[] = [];
  const beaconRings: THREE.Mesh[] = [];
  const streetLampBulbs: THREE.MeshStandardMaterial[] = [];
  const buildingFacadeMats: THREE.MeshStandardMaterial[] = [];
  let fountainWaterMesh: THREE.Mesh | null = null;

  // 1. Extended Ground Plane (never floating in empty void)
  const groundGeo = new THREE.PlaneGeometry(520, 520);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. Central Plaza & Road Network (stacked Y offsets >= 0.02 to prevent Z-fighting)
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.85,
    metalness: 0.05,
  });
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(108, 0.08, 108), sidewalkMat);
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  worldGroup.add(plaza);

  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.78,
    metalness: 0.08,
  });

  // Ring road & cross avenues
  const addRoad = (x: number, z: number, w: number, d: number, rotY = 0) => {
    const tex = textures.asphalt.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, Math.max(2, Math.round(Math.max(w, d) / 8)));
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.68,
      metalness: 0.12,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat);
    mesh.position.set(x, 0.055, z);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  };

  // North-South Avenues
  addRoad(-18, 0, 7.5, 168);
  addRoad(18, 0, 7.5, 168);
  // East-West Avenues
  addRoad(0, -18, 7.5, 168, Math.PI / 2);
  addRoad(0, 18, 7.5, 168, Math.PI / 2);

  // Outer perimeter ring roads
  addRoad(-60, 0, 7.5, 140);
  addRoad(60, 0, 7.5, 140);
  addRoad(0, -60, 7.5, 140, Math.PI / 2);
  addRoad(0, 60, 7.5, 140, Math.PI / 2);

  // Zebra pedestrian crosswalks at central intersections (±18, ±18)
  const crosswalkMat = new THREE.MeshStandardMaterial({
    map: textures.crosswalk,
    transparent: true,
    roughness: 0.8,
  });
  const crosswalkGeo = new THREE.PlaneGeometry(6.8, 3.2);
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

  // Traffic Light Poles at intersections
  const trafficSignalPoleMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.78,
    roughness: 0.3,
  });
  const signalGreenMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 1.4,
  });
  const signalRedMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 1.1,
  });
  [
    [-13.8, -13.8, 0],
    [13.8, -13.8, -Math.PI / 2],
    [13.8, 13.8, Math.PI],
    [-13.8, 13.8, Math.PI / 2],
  ].forEach(([tx, tz, rot], idx) => {
    const tl = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.4, 8), trafficSignalPoleMat);
    post.position.y = 2.2;
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), trafficSignalPoleMat);
    arm.position.set(0.75, 4.2, 0);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.85, 0.32), trafficSignalPoleMat);
    housing.position.set(1.25, 3.85, 0);
    const greenLens = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      idx % 2 === 0 ? signalGreenMat : signalRedMat,
    );
    greenLens.position.set(1.25, 3.62, 0.16);
    tl.add(post, arm, housing, greenLens);
    tl.position.set(tx, 0, tz);
    tl.rotation.y = rot;
    worldGroup.add(tl);
  });

  // 3. Natural Perimeter: Distant Rolling Hills & River
  const riverMat = new THREE.MeshPhysicalMaterial({
    color: '#0ea5e9',
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 0.9,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(520, 38), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.04, 128);
  river.receiveShadow = true;
  worldGroup.add(river);

  const hillMat = new THREE.MeshStandardMaterial({
    color: '#2d6a4f',
    roughness: 0.95,
    metalness: 0.0,
  });
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 148 + (i % 3) * 18;
    const radius = 24 + (i % 4) * 8;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hillMat,
    );
    hill.position.set(Math.cos(angle) * dist, -2, Math.sin(angle) * dist);
    hill.scale.set(1.6, 0.55 + (i % 3) * 0.15, 1.3);
    hill.receiveShadow = true;
    worldGroup.add(hill);
  }

  // Boundary low stone/hedge curb at WORLD_BOUNDARY
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#1b4332', roughness: 0.9 });
  const addFence = (x: number, z: number, w: number, d: number) => {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), hedgeMat);
    hedge.position.set(x, 0.55, z);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    worldGroup.add(hedge);
  };
  const b = WORLD_BOUNDARY + 2;
  addFence(0, -b, b * 2, 1.2);
  addFence(0, b, b * 2, 1.2);
  addFence(-b, 0, 1.2, b * 2);
  addFence(b, 0, 1.2, b * 2);

  // 4. Instanced Forest Belt & Park Trees (trunk + foliage canopy)
  const treeCount = 160;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.4, 8);
  trunkGeo.translate(0, 1.2, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const canopyGeo = new THREE.ConeGeometry(1.65, 4.2, 9);
  canopyGeo.translate(0, 4.1, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const foliagePalette = ['#2d6a4f', '#40916c', '#52b788', '#386641'];
  for (let i = 0; i < treeCount; i++) {
    let tx = 0;
    let tz = 0;
    if (i < 16) {
      // Park perimeter trees
      const a = (i / 16) * Math.PI * 2;
      tx = Math.cos(a) * 11.5;
      tz = Math.sin(a) * 11.5;
    } else {
      // Outer woodland grove
      const a = ((i - 16) / (treeCount - 16)) * Math.PI * 2 + (i % 5) * 0.12;
      const r = 93 + (i % 7) * 5.5;
      tx = Math.cos(a) * r;
      tz = Math.sin(a) * r;
    }
    const sc = 0.85 + (i % 5) * 0.08;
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

  // 5. Iconic Building Zones (composite 4-10 part architecture + interaction beacons)
  const beaconGeo = new THREE.RingGeometry(1.15, 1.55, 28);
  beaconGeo.rotateX(-Math.PI / 2);

  for (const zone of BUILDING_ZONES) {
    if (zone.category === 'park') {
      // Parc Éternel: lush grass pad, central multi-tier fountain, 4 benches
      const parkGrass = new THREE.Mesh(
        new THREE.BoxGeometry(zone.width, 0.1, zone.depth),
        new THREE.MeshStandardMaterial({ color: '#40916c', roughness: 0.9 }),
      );
      parkGrass.position.set(zone.x, 0.06, zone.z);
      parkGrass.receiveShadow = true;
      worldGroup.add(parkGrass);

      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.6, 0.7, 24),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 }),
      );
      basin.position.set(0, 0.4, 0);
      basin.castShadow = true;
      basin.receiveShadow = true;
      worldGroup.add(basin);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.65, 2.2, 16),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.5 }),
      );
      pillar.position.set(0, 1.3, 0);
      pillar.castShadow = true;
      worldGroup.add(pillar);

      fountainWaterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(2.85, 2.85, 0.2, 24),
        new THREE.MeshPhysicalMaterial({
          color: '#38bdf8',
          roughness: 0.1,
          metalness: 0.1,
          clearcoat: 1,
        }),
      );
      fountainWaterMesh.position.set(0, 0.72, 0);
      worldGroup.add(fountainWaterMesh);

      // 4 Park benches
      const woodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });
      const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.7 });
      [
        [0, 6.2, 0],
        [0, -6.2, Math.PI],
        [6.2, 0, Math.PI / 2],
        [-6.2, 0, -Math.PI / 2],
      ].forEach(([bx, bz, rot]) => {
        const bench = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), woodMat);
        seat.position.y = 0.48;
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.1), woodMat);
        back.position.set(0, 0.78, -0.28);
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.6), legMat);
        legL.position.set(-0.9, 0.24, 0);
        const legR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.6), legMat);
        legR.position.set(0.9, 0.24, 0);
        bench.add(seat, back, legL, legR);
        bench.position.set(bx, 0.1, bz);
        bench.rotation.y = rot;
        worldGroup.add(bench);
      });
    } else {
      // Composite Architecture for each city landmark
      const bGroup = new THREE.Group();
      bGroup.position.set(zone.x, 0, zone.z);

      const facadeTex = textures.facade.clone();
      facadeTex.needsUpdate = true;
      facadeTex.repeat.set(Math.max(2, Math.round(zone.width / 5)), Math.max(1, Math.round(zone.height / 5)));

      const emissiveTex = textures.facadeEmissive.clone();
      emissiveTex.needsUpdate = true;
      emissiveTex.repeat.copy(facadeTex.repeat);

      const isGlassArchitecture =
        zone.category === 'office' ||
        zone.category === 'boutique' ||
        zone.category === 'school' ||
        zone.category === 'clinic';

      const wallMat = isGlassArchitecture
        ? new THREE.MeshPhysicalMaterial({
            color: zone.color,
            map: facadeTex,
            emissive: '#fef08a',
            emissiveMap: emissiveTex,
            emissiveIntensity: 0.15,
            roughness: 0.16,
            metalness: 0.42,
            clearcoat: 0.9,
            envMapIntensity: 1.35,
          })
        : new THREE.MeshStandardMaterial({
            color: zone.color,
            map: facadeTex,
            emissive: '#fef08a',
            emissiveMap: emissiveTex,
            emissiveIntensity: 0.15,
            roughness: 0.65,
            metalness: 0.12,
          });
      buildingFacadeMats.push(wallMat);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(zone.width, zone.height, zone.depth),
        wallMat,
      );
      body.position.y = zone.height / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);

      const trimMat = new THREE.MeshStandardMaterial({
        color: zone.accentColor,
        roughness: 0.38,
        metalness: 0.45,
      });

      // Roof / Cornice / Crown
      if (zone.category === 'home') {
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(Math.max(zone.width, zone.depth) * 0.76, 4.2, 4),
          new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.75 }),
        );
        roof.position.y = zone.height + 2.1;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        bGroup.add(roof);
      } else if (zone.category === 'city_hall') {
        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(zone.width + 0.8, 0.7, zone.depth + 0.8),
          trimMat,
        );
        cornice.position.y = zone.height + 0.35;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(3.4, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.75, roughness: 0.25 }),
        );
        dome.position.y = zone.height + 0.6;
        bGroup.add(cornice, dome);
      } else {
        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(zone.width + 0.6, 0.6, zone.depth + 0.6),
          trimMat,
        );
        cornice.position.y = zone.height + 0.3;
        bGroup.add(cornice);

        if (zone.category === 'office') {
          const spire = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.35, 5.5, 10),
            new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.2 }),
          );
          spire.position.y = zone.height + 3.2;
          bGroup.add(spire);
        }
      }

      // Entrance Portico facing interact point
      const dirX = Math.sign(zone.interactX - zone.x);
      const dirZ = Math.sign(zone.interactZ - zone.z);
      const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 3.2, 0.8),
        trimMat,
      );
      doorFrame.position.set(
        dirX * (zone.width / 2),
        1.6,
        dirZ * (zone.depth / 2),
      );
      if (dirX !== 0) doorFrame.rotation.y = Math.PI / 2;
      bGroup.add(doorFrame);

      // Bistro outdoor terrace & awning on Grand Restaurant / Market
      if (zone.category === 'market') {
        const awningMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });
        const awning = new THREE.Mesh(new THREE.BoxGeometry(zone.width - 1.2, 0.35, 2.6), awningMat);
        awning.position.set(0, 3.4, -zone.depth / 2 - 1.1);
        awning.rotation.x = 0.22;
        awning.castShadow = true;
        bGroup.add(awning);

        const tableTopMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
        const umbrellaMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 });
        [-3.2, 0, 3.2].forEach((tx) => {
          const table = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 12), tableTopMat);
          table.position.set(tx, 0.78, -zone.depth / 2 - 2.6);
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.76, 8), trafficSignalPoleMat);
          leg.position.set(tx, 0.38, -zone.depth / 2 - 2.6);
          const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 8), umbrellaMat);
          umbrella.position.set(tx, 2.25, -zone.depth / 2 - 2.6);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), trafficSignalPoleMat);
          stem.position.set(tx, 1.5, -zone.depth / 2 - 2.6);
          bGroup.add(table, leg, umbrella, stem);
        });
      } else if (zone.category === 'boutique') {
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(zone.width - 1.5, 0.25, 2.8),
          new THREE.MeshPhysicalMaterial({
            color: '#f472b6',
            roughness: 0.15,
            metalness: 0.25,
            clearcoat: 0.9,
          }),
        );
        canopy.position.set(0, 3.5, zone.depth / 2 + 1.2);
        bGroup.add(canopy);
      }

      // Rooftop / Facade Signboard Sprite
      const signTex = makeBuildingSignTexture(zone.name, zone.accentColor);
      const signMat = new THREE.SpriteMaterial({ map: signTex, transparent: true });
      const signSprite = new THREE.Sprite(signMat);
      signSprite.position.set(0, zone.height + 3.6, 0);
      signSprite.scale.set(9.5, 2.4, 1);
      bGroup.add(signSprite);

      worldGroup.add(bGroup);

      // Solid physics collider
      colliders.push({
        minX: zone.x - zone.width / 2 - 0.5,
        maxX: zone.x + zone.width / 2 + 0.5,
        minZ: zone.z - zone.depth / 2 - 0.5,
        maxZ: zone.z + zone.depth / 2 + 0.5,
      });
    }

    // Glowing Interactive Zone Beacon on pavement
    const beaconMat = new THREE.MeshBasicMaterial({
      color: zone.accentColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(zone.interactX, 0.12, zone.interactZ);
    worldGroup.add(beacon);
    beaconRings.push(beacon);
  }

  // 6. Neighborhood Houses & Apartment Blocks (atmospheric city depth)
  const neighborhoodSpecs = [
    { x: -52, z: -48, w: 11, d: 10, h: 14, c: '#dbeafe' },
    { x: -34, z: -52, w: 9, d: 8, h: 7, c: '#fef3c7' },
    { x: 34, z: -52, w: 12, d: 9, h: 16, c: '#e2e8f0' },
    { x: 54, z: -34, w: 10, d: 10, h: 11, c: '#fce7f3' },
    { x: 54, z: 34, w: 11, d: 11, h: 19, c: '#cbd5e1' },
    { x: -54, z: 34, w: 10, d: 10, h: 12, c: '#dcfce7' },
    { x: -16, z: 46, w: 10, d: 9, h: 15, c: '#f1f5f9' },
    { x: 16, z: 46, w: 10, d: 9, h: 13, c: '#ede9fe' },
    // Downtown Skyscrapers framing the skyline
    { x: -74, z: -74, w: 14, d: 14, h: 38, c: '#93c5fd' },
    { x: -42, z: -76, w: 13, d: 12, h: 46, c: '#bfdbfe' },
    { x: 24, z: -76, w: 14, d: 13, h: 52, c: '#bae6fd' },
    { x: 74, z: -72, w: 15, d: 14, h: 42, c: '#cbd5e1' },
    { x: 76, z: -18, w: 12, d: 14, h: 36, c: '#e0f2fe' },
    { x: 76, z: 46, w: 14, d: 14, h: 48, c: '#93c5fd' },
    { x: -76, z: 48, w: 14, d: 14, h: 40, c: '#dbeafe' },
    { x: -76, z: -18, w: 12, d: 14, h: 34, c: '#e2e8f0' },
  ];

  for (const b of neighborhoodSpecs) {
    const fTex = textures.facade.clone();
    fTex.needsUpdate = true;
    fTex.repeat.set(2, Math.max(1, Math.round(b.h / 5)));
    const eTex = textures.facadeEmissive.clone();
    eTex.needsUpdate = true;
    eTex.repeat.copy(fTex.repeat);
    const mat = b.h >= 30
      ? new THREE.MeshPhysicalMaterial({
          color: b.c,
          map: fTex,
          emissive: '#fde68a',
          emissiveMap: eTex,
          emissiveIntensity: 0.15,
          roughness: 0.15,
          metalness: 0.45,
          clearcoat: 0.9,
          envMapIntensity: 1.35,
        })
      : new THREE.MeshStandardMaterial({
          color: b.c,
          map: fTex,
          emissive: '#fde68a',
          emissiveMap: eTex,
          emissiveIntensity: 0.15,
          roughness: 0.7,
          metalness: 0.1,
        });
    buildingFacadeMats.push(mat);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
    mesh.position.set(b.x, b.h / 2, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.5, 0.5, b.d + 0.5),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 }),
    );
    cap.position.set(b.x, b.h + 0.25, b.z);
    worldGroup.add(cap);

    colliders.push({
      minX: b.x - b.w / 2 - 0.4,
      maxX: b.x + b.w / 2 + 0.4,
      minZ: b.z - b.d / 2 - 0.4,
      maxZ: b.z + b.d / 2 + 0.4,
    });
  }

  // 7. Street Lamps along avenues
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75, roughness: 0.35 });
  const lampPositions: Array<[number, number]> = [
    [-14, -14],
    [14, -14],
    [-14, 14],
    [14, 14],
    [-22, -38],
    [22, -38],
    [-22, 38],
    [22, 38],
    [-38, -14],
    [38, -14],
  ];
  for (const [lx, lz] of lampPositions) {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.6, 8), poleMat);
    pole.position.y = 2.3;
    pole.castShadow = true;
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fef9c3',
      emissive: '#fbbf24',
      emissiveIntensity: 0.2,
    });
    streetLampBulbs.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bulbMat);
    bulb.position.y = 4.7;
    lamp.add(pole, bulb);
    lamp.position.set(lx, 0, lz);
    worldGroup.add(lamp);
  }

  // 8. Ambient Moving Vehicles & Parked Display Cars
  const trafficCars: TrafficCar[] = [];
  const trafficColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#f97316', '#8b5cf6'];
  for (let i = 0; i < 6; i++) {
    const car = makeAmbientTrafficCar(trafficColors[i % trafficColors.length]);
    car.progress = i / 6;
    car.speed = 0.032 + (i % 2) * 0.008;
    car.laneOffset = i % 2 === 0 ? 1.7 : -1.7;
    worldGroup.add(car.group);
    trafficCars.push(car);
  }

  // Parked display vehicles near Galerie & Concessions and Résidence
  [
    { x: -5.5, z: -34.5, yaw: Math.PI / 6, color: '#ef4444' },
    { x: 5.5, z: -34.5, yaw: -Math.PI / 6, color: '#38bdf8' },
    { x: -24.5, z: -26, yaw: Math.PI / 2, color: '#f8fafc' },
  ].forEach((pc) => {
    const parked = makeAmbientTrafficCar(pc.color);
    parked.group.position.set(pc.x, 0.08, pc.z);
    parked.group.rotation.y = pc.yaw;
    worldGroup.add(parked.group);
  });

  // Animated Fountain Water Spray Jets in Parc Éternel
  const sprayCount = 96;
  const sprayPositions = new Float32Array(sprayCount * 3);
  const sprayPhases = new Float32Array(sprayCount);
  const sprayAngles = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) {
    sprayPhases[i] = Math.random();
    sprayAngles[i] = (i / sprayCount) * Math.PI * 2;
    sprayPositions[i * 3] = 0;
    sprayPositions[i * 3 + 1] = 2.4;
    sprayPositions[i * 3 + 2] = 0;
  }
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
  const sprayMat = new THREE.PointsMaterial({
    color: '#bae6fd',
    size: 0.22,
    map: textures.particle,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const fountainSpray = new THREE.Points(sprayGeo, sprayMat);
  worldGroup.add(fountainSpray);

  // 9. Weather Particle System (Rain / Snow)
  const particleCount = 900;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 90;
    particlePositions[i * 3 + 1] = Math.random() * 26;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: '#e2e8f0',
    size: 0.32,
    map: textures.particle,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const weatherParticles = new THREE.Points(particleGeo, particleMat);
  weatherParticles.visible = false;
  scene.add(weatherParticles);

  let currentWeather: WeatherType = 'clear';

  // 10. Fluffy 3D Sky Clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.95,
    metalness: 0.0,
  });
  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(4.5, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), cloudMat);
    p2.position.set(3.8, -0.6, 0.5);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), cloudMat);
    p3.position.set(-3.6, -0.8, -0.4);
    cg.add(p1, p2, p3);
    cg.position.set(-140 + i * 26, 48 + (i % 3) * 6, -95 + (i % 4) * 58);
    cg.scale.set(1.5, 0.72, 1.1);
    worldGroup.add(cg);
    clouds.push(cg);
  }

  return {
    colliders,
    update: (dt: number, elapsed: number, worldTime: WorldTimeState, playerPos: THREE.Vector3) => {
      // Drift clouds lazily across the sky
      for (const cg of clouds) {
        cg.position.x += dt * 1.4;
        if (cg.position.x > 160) cg.position.x = -160;
      }

      // Pulse interaction beacons gently
      const scale = 1 + Math.sin(elapsed * 3) * 0.08;
      for (const ring of beaconRings) {
        ring.scale.set(scale, scale, 1);
      }

      if (fountainWaterMesh) {
        fountainWaterMesh.position.y = 0.72 + Math.sin(elapsed * 2.5) * 0.03;
      }

      // Animate fountain water spray arcs (zero GC)
      const sprayAttr = sprayGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < sprayCount; i++) {
        sprayPhases[i] = (sprayPhases[i] + dt * 0.85) % 1;
        const p = sprayPhases[i];
        const ang = sprayAngles[i];
        const radius = p * 2.25;
        const py = 2.4 + (p * (1 - p)) * 4.4 - p * 1.45;
        sprayAttr.setXYZ(i, Math.cos(ang) * radius, Math.max(0.75, py), Math.sin(ang) * radius);
      }
      sprayAttr.needsUpdate = true;

      // Update ambient traffic along the square avenue loop (±18)
      const loopHalf = 18;
      for (const car of trafficCars) {
        car.progress = (car.progress + car.speed * dt) % 1;
        const p = car.progress * 4;
        const seg = Math.floor(p);
        const t = p - seg;
        const r = loopHalf + car.laneOffset;

        let cx = 0;
        let cz = 0;
        let yaw = 0;
        if (seg === 0) {
          cx = -r + t * r * 2;
          cz = r;
          yaw = Math.PI / 2;
        } else if (seg === 1) {
          cx = r;
          cz = r - t * r * 2;
          yaw = Math.PI;
        } else if (seg === 2) {
          cx = r - t * r * 2;
          cz = -r;
          yaw = -Math.PI / 2;
        } else {
          cx = -r;
          cz = -r + t * r * 2;
          yaw = 0;
        }

        car.group.position.set(cx, 0.08, cz);
        car.group.rotation.y = yaw;
        for (const w of car.wheels) {
          w.rotation.x += dt * 7;
        }
      }

      // Day / Night & Weather Lighting Cycle
      const hour = worldTime.hourOfDay;
      // Daylight factor: 0 at midnight, 1 at noon
      const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
      const sunHeight = Math.sin(sunAngle);
      const dayFactor = THREE.MathUtils.clamp(sunHeight * 1.4 + 0.25, 0, 1);
      const twilightFactor = THREE.MathUtils.clamp(1 - Math.abs(sunHeight) * 3.2, 0, 1);

      sunLight.position.set(
        Math.cos(sunAngle) * 75,
        Math.max(12, sunHeight * 85),
        40,
      );
      sunLight.intensity = 0.3 + dayFactor * 1.5;
      sunLight.color
        .copy(_sunColorNight)
        .lerp(_sunColorDay, dayFactor)
        .lerp(_sunColorSunset, twilightFactor * 0.65);

      hemiLight.intensity = 0.35 + dayFactor * 0.55;

      _skyCurrent
        .copy(_skyNight)
        .lerp(_skyDay, dayFactor)
        .lerp(_skySunset, twilightFactor * 0.55);

      if (worldTime.weather === 'rain' || worldTime.weather === 'fog') {
        _skyCurrent.lerp(_skyFogRain, 0.45);
      }

      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_skyCurrent);
      } else {
        scene.background = _skyCurrent.clone();
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyCurrent);
        scene.fog.density = worldTime.weather === 'fog' ? 0.016 : 0.0052;
      }

      // Night window & street lamp glow
      const nightGlow = THREE.MathUtils.clamp(1 - dayFactor * 1.3, 0.1, 1.3);
      for (const fm of buildingFacadeMats) {
        fm.emissiveIntensity = nightGlow;
      }
      for (const bm of streetLampBulbs) {
        bm.emissiveIntensity = nightGlow * 1.5;
      }
      for (const car of trafficCars) {
        car.headlightMat.emissiveIntensity = 0.4 + nightGlow * 1.4;
      }

      // Weather particles centered around player
      currentWeather = worldTime.weather;
      if (currentWeather === 'rain' || currentWeather === 'snow') {
        weatherParticles.visible = true;
        weatherParticles.position.set(playerPos.x, 0, playerPos.z);
        const isSnow = currentWeather === 'snow';
        particleMat.size = isSnow ? 0.48 : 0.25;
        particleMat.opacity = isSnow ? 0.85 : 0.55;

        const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
        const fallSpeed = isSnow ? 3.5 : 19.0;
        const drift = isSnow ? Math.sin(elapsed * 1.5) * 1.2 : 1.5;
        for (let i = 0; i < particleCount; i++) {
          let py = posAttr.getY(i) - fallSpeed * dt;
          let px = posAttr.getX(i) + drift * dt;
          if (py < 0) py = 26;
          if (px > 45) px = -45;
          posAttr.setXY(i, px, py);
        }
        posAttr.needsUpdate = true;
      } else {
        weatherParticles.visible = false;
      }
    },
    dispose: () => {
      worldGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const m = obj as THREE.Mesh | THREE.Points;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      particleGeo.dispose();
      particleMat.dispose();
      scene.remove(worldGroup);
      scene.remove(weatherParticles);
    },
  };
}

function makeAmbientTrafficCar(colorHex: string): TrafficCar {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.65,
    roughness: 0.25,
    clearcoat: 0.9,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.15,
    metalness: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.8,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 3.5), bodyMat);
  chassis.position.y = 0.5;
  chassis.castShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.8), glassMat);
  cabin.position.set(0, 1.0, -0.1);
  cabin.castShadow = true;
  group.add(cabin);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headlightMat);
  hlL.position.set(-0.55, 0.52, 1.75);
  const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headlightMat);
  hlR.position.set(0.55, 0.52, 1.75);
  group.add(hlL, hlR);

  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const coords: Array<[number, number]> = [
    [-0.84, 1.05],
    [0.84, 1.05],
    [-0.84, -1.05],
    [0.84, -1.05],
  ];
  for (const [wx, wz] of coords) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    group.add(w);
    wheels.push(w);
  }

  return { group, wheels, headlightMat, progress: 0, speed: 0.03, laneOffset: 1.7 };
}

function makeBuildingSignTexture(title: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 104, 22);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
