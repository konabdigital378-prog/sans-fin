import * as THREE from 'three';

export type CarVariant =
  | 'sedan'
  | 'taxi'
  | 'suv'
  | 'police'
  | 'supercar'
  | 'cabriolet'
  | 'pickup'
  | 'limo';
export type MotoVariant = 'street' | 'sport' | 'tricycle';

export interface BuiltCarRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  paintMat: THREE.MeshPhysicalMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  tailLightMat: THREE.MeshStandardMaterial;
  taxiSign: THREE.Group;
  suvGroup: THREE.Group;
  sedanSpoiler: THREE.Mesh;
  chassisGroup: THREE.Group;
  redLightMat?: THREE.MeshStandardMaterial;
  blueLightMat?: THREE.MeshStandardMaterial;
  setVariant?: (variant: Exclude<CarVariant, 'police'>) => void;
}

export interface BuiltMotoRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  paintMat: THREE.MeshPhysicalMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  tricycleGroup: THREE.Group;
  rearSingleWheel: THREE.Mesh;
}

export interface BuiltBusRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
}

export interface BuiltPlaneRig {
  group: THREE.Group;
  propellerGroup: THREE.Group;
  paintMat: THREE.MeshPhysicalMaterial;
}

// ---------------------------------------------------------------------------
// Shared Cached Geometries (tagged userData.shared = true so rig.dispose skips them)
// ---------------------------------------------------------------------------
function markShared<T extends THREE.BufferGeometry>(geo: T): T {
  geo.userData.shared = true;
  return geo;
}

interface SharedVehicleGeos {
  carTire: THREE.BufferGeometry;
  carRimOuter: THREE.BufferGeometry;
  carRimCenter: THREE.BufferGeometry;
  carSpoke: THREE.BufferGeometry;
  carRotor: THREE.BufferGeometry;
  carCaliper: THREE.BufferGeometry;
  carBodySedan: THREE.BufferGeometry;
  carCabinSedan: THREE.BufferGeometry;
  carCabinSuv: THREE.BufferGeometry;
  carBodySupercar: THREE.BufferGeometry;
  carCabinSupercar: THREE.BufferGeometry;
  carBodyPickup: THREE.BufferGeometry;
  carCabinPickup: THREE.BufferGeometry;
  motoTire: THREE.BufferGeometry;
  motoRim: THREE.BufferGeometry;
  motoSpoke: THREE.BufferGeometry;
  motoRotor: THREE.BufferGeometry;
  motoTank: THREE.BufferGeometry;
  motoExhaust: THREE.BufferGeometry;
  busTire: THREE.BufferGeometry;
  busRim: THREE.BufferGeometry;
}

let _sharedGeos: SharedVehicleGeos | null = null;

function getSharedVehicleGeos(): SharedVehicleGeos {
  if (_sharedGeos) return _sharedGeos;

  // 1. Sculpted Car Tire via LatheGeometry (rounded shoulder + tread)
  const tirePts = [
    new THREE.Vector2(0.22, -0.115),
    new THREE.Vector2(0.32, -0.125),
    new THREE.Vector2(0.355, -0.10),
    new THREE.Vector2(0.362, 0.0),
    new THREE.Vector2(0.355, 0.10),
    new THREE.Vector2(0.32, 0.125),
    new THREE.Vector2(0.22, 0.115),
  ];
  const carTire = markShared(new THREE.LatheGeometry(tirePts, 22));
  carTire.rotateZ(Math.PI / 2);

  const carRimOuter = markShared(new THREE.CylinderGeometry(0.225, 0.225, 0.21, 18, 1, true));
  carRimOuter.rotateZ(Math.PI / 2);

  const carRimCenter = markShared(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 12));
  carRimCenter.rotateZ(Math.PI / 2);

  const carSpoke = markShared(new THREE.BoxGeometry(0.04, 0.38, 0.045));

  const carRotor = markShared(new THREE.CylinderGeometry(0.175, 0.175, 0.03, 16));
  carRotor.rotateZ(Math.PI / 2);

  const carCaliper = markShared(new THREE.BoxGeometry(0.06, 0.11, 0.075));

  // 2. Sculpted Sedan/GT Lower Body Silhouette (ExtrudeGeometry)
  const sedanBodyShape = new THREE.Shape();
  sedanBodyShape.moveTo(-2.02, 0.28);
  sedanBodyShape.lineTo(1.98, 0.28);
  sedanBodyShape.lineTo(2.08, 0.44);
  sedanBodyShape.lineTo(2.04, 0.68);
  sedanBodyShape.quadraticCurveTo(1.88, 0.80, 1.32, 0.84);
  sedanBodyShape.lineTo(0.84, 0.89);
  sedanBodyShape.lineTo(-1.35, 0.92);
  sedanBodyShape.lineTo(-1.96, 0.88);
  sedanBodyShape.lineTo(-2.06, 0.72);
  sedanBodyShape.lineTo(-2.06, 0.38);
  sedanBodyShape.closePath();

  const carBodySedan = markShared(
    new THREE.ExtrudeGeometry(sedanBodyShape, {
      depth: 1.78,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
      curveSegments: 8,
    }),
  );
  carBodySedan.translate(0, 0, -0.89);
  carBodySedan.rotateY(-Math.PI / 2);

  // 3. Sculpted Fastback Cabin Greenhouse Profile
  const sedanCabinShape = new THREE.Shape();
  sedanCabinShape.moveTo(-1.32, 0.88);
  sedanCabinShape.lineTo(0.86, 0.88);
  sedanCabinShape.lineTo(0.32, 1.44);
  sedanCabinShape.quadraticCurveTo(0.0, 1.49, -0.78, 1.44);
  sedanCabinShape.closePath();

  const carCabinSedan = markShared(
    new THREE.ExtrudeGeometry(sedanCabinShape, {
      depth: 1.44,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  carCabinSedan.translate(0, 0, -0.72);
  carCabinSedan.rotateY(-Math.PI / 2);

  // 4. Muscular SUV Cabin Profile
  const suvCabinShape = new THREE.Shape();
  suvCabinShape.moveTo(-1.82, 0.88);
  suvCabinShape.lineTo(0.86, 0.88);
  suvCabinShape.lineTo(0.38, 1.56);
  suvCabinShape.lineTo(-1.58, 1.56);
  suvCabinShape.closePath();

  const carCabinSuv = markShared(
    new THREE.ExtrudeGeometry(suvCabinShape, {
      depth: 1.54,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  carCabinSuv.translate(0, 0, -0.77);
  carCabinSuv.rotateY(-Math.PI / 2);

  // 4b. Low Wedge Supercar Body + Aerodynamic Canopy
  const superBodyShape = new THREE.Shape();
  superBodyShape.moveTo(-2.06, 0.24);
  superBodyShape.lineTo(2.06, 0.24);
  superBodyShape.lineTo(2.14, 0.38);
  superBodyShape.quadraticCurveTo(1.85, 0.68, 1.05, 0.74);
  superBodyShape.lineTo(-1.15, 0.80);
  superBodyShape.quadraticCurveTo(-1.72, 0.88, -2.06, 0.76);
  superBodyShape.lineTo(-2.12, 0.44);
  superBodyShape.closePath();
  const carBodySupercar = markShared(
    new THREE.ExtrudeGeometry(superBodyShape, {
      depth: 1.88,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 2,
      curveSegments: 8,
    }),
  );
  carBodySupercar.translate(0, 0, -0.94);
  carBodySupercar.rotateY(-Math.PI / 2);

  const superCabinShape = new THREE.Shape();
  superCabinShape.moveTo(-1.26, 0.75);
  superCabinShape.lineTo(0.88, 0.73);
  superCabinShape.quadraticCurveTo(0.24, 1.24, -0.45, 1.22);
  superCabinShape.lineTo(-1.26, 0.79);
  superCabinShape.closePath();
  const carCabinSupercar = markShared(
    new THREE.ExtrudeGeometry(superCabinShape, {
      depth: 1.38,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    }),
  );
  carCabinSupercar.translate(0, 0, -0.69);
  carCabinSupercar.rotateY(-Math.PI / 2);

  // 4c. True Double-Cab Pickup with Open Cargo Bed
  const pickupBodyShape = new THREE.Shape();
  pickupBodyShape.moveTo(-2.08, 0.34);
  pickupBodyShape.lineTo(2.04, 0.34);
  pickupBodyShape.lineTo(2.12, 0.62);
  pickupBodyShape.lineTo(2.02, 0.94);
  pickupBodyShape.lineTo(1.06, 0.98);
  pickupBodyShape.lineTo(-0.48, 0.98);
  pickupBodyShape.lineTo(-0.52, 0.66); // bed recess floor
  pickupBodyShape.lineTo(-2.04, 0.66);
  pickupBodyShape.lineTo(-2.12, 0.94); // tailgate lip
  pickupBodyShape.lineTo(-2.14, 0.48);
  pickupBodyShape.closePath();
  const carBodyPickup = markShared(
    new THREE.ExtrudeGeometry(pickupBodyShape, {
      depth: 1.84,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.045,
      bevelSegments: 2,
    }),
  );
  carBodyPickup.translate(0, 0, -0.92);
  carBodyPickup.rotateY(-Math.PI / 2);

  const pickupCabinShape = new THREE.Shape();
  pickupCabinShape.moveTo(-0.44, 0.96);
  pickupCabinShape.lineTo(0.92, 0.96);
  pickupCabinShape.lineTo(0.46, 1.58);
  pickupCabinShape.lineTo(-0.36, 1.58);
  pickupCabinShape.closePath();
  const carCabinPickup = markShared(
    new THREE.ExtrudeGeometry(pickupCabinShape, {
      depth: 1.56,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  carCabinPickup.translate(0, 0, -0.78);
  carCabinPickup.rotateY(-Math.PI / 2);

  // 5. Motorcycle Tire (rounded sport profile via LatheGeometry)
  const motoTirePts = [
    new THREE.Vector2(0.20, -0.055),
    new THREE.Vector2(0.26, -0.068),
    new THREE.Vector2(0.305, -0.045),
    new THREE.Vector2(0.315, 0.0),
    new THREE.Vector2(0.305, 0.045),
    new THREE.Vector2(0.26, 0.068),
    new THREE.Vector2(0.20, 0.055),
  ];
  const motoTire = markShared(new THREE.LatheGeometry(motoTirePts, 20));
  motoTire.rotateZ(Math.PI / 2);

  const motoRim = markShared(new THREE.CylinderGeometry(0.205, 0.205, 0.095, 16, 1, true));
  motoRim.rotateZ(Math.PI / 2);

  const motoSpoke = markShared(new THREE.BoxGeometry(0.024, 0.36, 0.028));
  const motoRotor = markShared(new THREE.CylinderGeometry(0.145, 0.145, 0.018, 14));
  motoRotor.rotateZ(Math.PI / 2);

  // Sculpted Teardrop Fuel Tank
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.08, 0.64);
  tankShape.lineTo(0.42, 0.68);
  tankShape.quadraticCurveTo(0.52, 0.85, 0.34, 0.94);
  tankShape.quadraticCurveTo(0.12, 0.97, -0.06, 0.78);
  tankShape.closePath();
  const motoTank = markShared(
    new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 8,
    }),
  );
  motoTank.translate(0, 0, -0.13);
  motoTank.rotateY(-Math.PI / 2);

  // Swept Exhaust Header + Muffler Curve via TubeGeometry
  const exhaustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, 0.42, 0.25),
    new THREE.Vector3(0.16, 0.25, 0.14),
    new THREE.Vector3(0.18, 0.21, -0.15),
    new THREE.Vector3(0.20, 0.30, -0.54),
    new THREE.Vector3(0.21, 0.42, -0.82),
  ]);
  const motoExhaust = markShared(new THREE.TubeGeometry(exhaustCurve, 16, 0.036, 8, false));

  // 6. Bus Wheel
  const busTire = markShared(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 18));
  busTire.rotateZ(Math.PI / 2);
  const busRim = markShared(new THREE.CylinderGeometry(0.27, 0.27, 0.33, 14));
  busRim.rotateZ(Math.PI / 2);

  _sharedGeos = {
    carTire,
    carRimOuter,
    carRimCenter,
    carSpoke,
    carRotor,
    carCaliper,
    carBodySedan,
    carCabinSedan,
    carCabinSuv,
    carBodySupercar,
    carCabinSupercar,
    carBodyPickup,
    carCabinPickup,
    motoTire,
    motoRim,
    motoSpoke,
    motoRotor,
    motoTank,
    motoExhaust,
    busTire,
    busRim,
  };
  return _sharedGeos;
}

// ---------------------------------------------------------------------------
// Realistic Wheel Assemblies
// ---------------------------------------------------------------------------
function createCarWheelAssembly(
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  rotorMat: THREE.Material,
  caliperMat: THREE.Material,
  side: -1 | 1,
): THREE.Mesh {
  const geos = getSharedVehicleGeos();
  const tire = new THREE.Mesh(geos.carTire, tireMat);
  tire.castShadow = true;

  const rimOuter = new THREE.Mesh(geos.carRimOuter, alloyMat);
  const rimCenter = new THREE.Mesh(geos.carRimCenter, alloyMat);
  tire.add(rimOuter, rimCenter);

  // 5-Spoke Alloy Pattern
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(geos.carSpoke, alloyMat);
    spoke.rotation.x = (i / 5) * Math.PI * 2;
    spoke.position.x = side * 0.055;
    tire.add(spoke);
  }

  // Brake Rotor & Red Caliper
  const rotor = new THREE.Mesh(geos.carRotor, rotorMat);
  rotor.position.x = -side * 0.02;
  const caliper = new THREE.Mesh(geos.carCaliper, caliperMat);
  caliper.position.set(side * 0.015, 0.09, -0.09);
  tire.add(rotor, caliper);

  return tire;
}

function createMotoWheelAssembly(
  tireMat: THREE.Material,
  alloyMat: THREE.Material,
  rotorMat: THREE.Material,
  caliperMat: THREE.Material,
): THREE.Mesh {
  const geos = getSharedVehicleGeos();
  const wheel = new THREE.Mesh(geos.motoTire, tireMat);
  wheel.castShadow = true;

  const rim = new THREE.Mesh(geos.motoRim, alloyMat);
  const hub = new THREE.Mesh(geos.carRimCenter, alloyMat);
  hub.scale.set(0.6, 0.7, 0.7);
  wheel.add(rim, hub);

  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(geos.motoSpoke, alloyMat);
    spoke.rotation.x = (i / 3) * Math.PI;
    wheel.add(spoke);
  }

  const rotor = new THREE.Mesh(geos.motoRotor, rotorMat);
  rotor.position.x = 0.055;
  const caliper = new THREE.Mesh(geos.carCaliper, caliperMat);
  caliper.scale.set(0.7, 0.75, 0.75);
  caliper.position.set(0.055, 0.08, -0.08);
  wheel.add(rotor, caliper);

  return wheel;
}

// ---------------------------------------------------------------------------
// 1. Hyper-Realistic GTA 6 Car Builder
// ---------------------------------------------------------------------------
export function buildRealisticCar(options: {
  variant: CarVariant;
  color: string;
  transparentCabin?: boolean;
  sharedPaintMat?: THREE.MeshPhysicalMaterial;
  sharedGlassMat?: THREE.MeshPhysicalMaterial;
  sharedTireMat?: THREE.Material;
  sharedMetalMat?: THREE.Material;
  sharedHeadlightMat?: THREE.MeshStandardMaterial;
  sharedTailLightMat?: THREE.MeshStandardMaterial;
}): BuiltCarRig {
  const geos = getSharedVehicleGeos();
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const paintMat =
    options.sharedPaintMat ||
    new THREE.MeshPhysicalMaterial({
      color: options.color,
      metalness: 0.68,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.65,
    metalness: 0.25,
  });
  const alloyMat =
    options.sharedMetalMat ||
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.88,
      roughness: 0.18,
    });
  const tireMat =
    options.sharedTireMat ||
    new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.88,
      metalness: 0.04,
    });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.8,
    roughness: 0.32,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    metalness: 0.35,
    roughness: 0.35,
  });
  const glassMat = options.transparentCabin
    ? options.sharedGlassMat ||
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.34,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#0b1220',
        roughness: 0.06,
        metalness: 0.55,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      });

  const headlightMat =
    options.sharedHeadlightMat ||
    new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fef08a',
      emissiveIntensity: 1.6,
    });
  const drlMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#e0f2fe',
    emissiveIntensity: 1.8,
  });
  const tailLightMat =
    options.sharedTailLightMat ||
    new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 1.4,
    });
  const plateMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.4,
    metalness: 0.2,
  });

  // Sculpted lower body (standard sedan/taxi/suv/cabrio/limo vs supercar vs pickup)
  const lowerBody = new THREE.Mesh(geos.carBodySedan, paintMat);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  chassisGroup.add(lowerBody);

  const supercarBody = new THREE.Mesh(geos.carBodySupercar, paintMat);
  supercarBody.castShadow = true;
  supercarBody.receiveShadow = true;
  supercarBody.visible = false;
  chassisGroup.add(supercarBody);

  const pickupBody = new THREE.Mesh(geos.carBodyPickup, paintMat);
  pickupBody.castShadow = true;
  pickupBody.receiveShadow = true;
  pickupBody.visible = false;
  chassisGroup.add(pickupBody);

  // Underbody floor + side rocker skirts + front splitter + rear diffuser
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 4.02), darkTrimMat);
  floorPan.position.set(0, 0.28, 0.0);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.28), darkTrimMat);
  splitter.position.set(0, 0.26, 2.02);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.22), darkTrimMat);
  diffuser.position.set(0, 0.32, -2.02);
  const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.0), darkTrimMat);
  skirtL.position.set(-0.91, 0.30, 0.0);
  const skirtR = skirtL.clone();
  skirtR.position.x = 0.91;
  chassisGroup.add(floorPan, splitter, diffuser, skirtL, skirtR);

  // Recessed Front Grille & Chrome Surround
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 0.08), darkTrimMat);
  grille.position.set(0, 0.56, 2.09);
  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.05), alloyMat);
  grilleFrame.position.set(0, 0.56, 2.06);
  const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.08), darkTrimMat);
  lowerIntake.position.set(0, 0.36, 2.09);
  chassisGroup.add(grille, grilleFrame, lowerIntake);

  // Twin Projector Headlights + Aggressive LED DRL Strips
  [-0.68, 0.68].forEach((hx) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.12), darkTrimMat);
    housing.position.set(hx, 0.65, 2.03);
    const projector = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 10), headlightMat);
    projector.rotation.x = Math.PI / 2;
    projector.position.set(hx, 0.65, 2.08);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.05), drlMat);
    drl.position.set(hx, 0.71, 2.08);
    chassisGroup.add(housing, projector, drl);
  });

  // Full-Width Sculpted Red LED Tail-Light Bar + Outer Pods + Reverse Accents
  const tailCenterBar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.055, 0.06), tailLightMat);
  tailCenterBar.position.set(0, 0.78, -2.07);
  [-0.68, 0.68].forEach((tx) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), tailLightMat);
    pod.position.set(tx, 0.76, -2.06);
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.09), plateMat);
    rev.position.set(tx * 0.85, 0.71, -2.06);
    chassisGroup.add(pod, rev);
  });
  chassisGroup.add(tailCenterBar);

  // Twin Chrome Exhaust Tips + License Plates
  [-0.54, -0.42, 0.42, 0.54].forEach((ex) => {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 10), alloyMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.28, -2.09);
    chassisGroup.add(tip);
  });
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), plateMat);
  frontPlate.position.set(0, 0.41, 2.11);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.04), plateMat);
  rearPlate.position.set(0, 0.54, -2.09);
  chassisGroup.add(frontPlate, rearPlate);

  // Wheel Arch Fender Flares
  const archGeo = new THREE.TorusGeometry(0.43, 0.055, 6, 14, Math.PI);
  archGeo.rotateY(Math.PI / 2);
  [
    [-0.90, 1.28],
    [0.90, 1.28],
    [-0.90, -1.28],
    [0.90, -1.28],
  ].forEach(([ax, az]) => {
    const arch = new THREE.Mesh(archGeo, darkTrimMat);
    arch.position.set(ax, 0.38, az);
    chassisGroup.add(arch);
  });

  // Wing Mirrors on Sculpted Stalks
  [-0.98, 0.98].forEach((mx) => {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.06), darkTrimMat);
    stalk.position.set(mx * 0.92, 0.94, 0.62);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.13), paintMat);
    housing.position.set(mx, 0.96, 0.60);
    chassisGroup.add(stalk, housing);
  });

  // Standard Closed Cabin Group (sedan, taxi, suv, limo)
  const closedCabinGroup = new THREE.Group();
  chassisGroup.add(closedCabinGroup);
  let opaqueCabinMesh: THREE.Mesh | null = null;
  let opaqueRoofMesh: THREE.Mesh | null = null;

  if (options.transparentCabin) {
    const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 1.48), paintMat);
    roofMesh.position.set(0, 1.56, -0.32);
    roofMesh.castShadow = true;

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.78, 0.05), glassMat);
    windshield.position.set(0, 1.22, 0.59);
    windshield.rotation.x = -0.68;

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.74, 0.05), glassMat);
    rearGlass.position.set(0, 1.23, -1.18);
    rearGlass.rotation.x = 0.72;

    const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 1.42), glassMat);
    sideWinL.position.set(-0.74, 1.24, -0.28);
    const sideWinR = sideWinL.clone();
    sideWinR.position.x = 0.74;

    const aPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.80, 0.09), darkTrimMat);
    aPillarL.position.set(-0.74, 1.22, 0.56);
    aPillarL.rotation.x = -0.68;
    const aPillarR = aPillarL.clone();
    aPillarR.position.x = 0.74;

    const cPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.78, 0.11), paintMat);
    cPillarL.position.set(-0.74, 1.23, -1.14);
    cPillarL.rotation.x = 0.72;
    const cPillarR = cPillarL.clone();
    cPillarR.position.x = 0.74;

    closedCabinGroup.add(
      roofMesh,
      windshield,
      rearGlass,
      sideWinL,
      sideWinR,
      aPillarL,
      aPillarR,
      cPillarL,
      cPillarR,
    );
  } else {
    const glassCabin = new THREE.Mesh(
      options.variant === 'suv' ? geos.carCabinSuv : geos.carCabinSedan,
      glassMat,
    );
    glassCabin.castShadow = true;
    opaqueCabinMesh = glassCabin;

    const roofLen = options.variant === 'suv' ? 2.02 : 1.18;
    const roofZ = options.variant === 'suv' ? -0.62 : -0.25;
    const roofY = options.variant === 'suv' ? 1.59 : 1.48;
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, roofLen), paintMat);
    roofCap.position.set(0, roofY, roofZ);
    opaqueRoofMesh = roofCap;

    if (options.variant === 'police') {
      const whiteMat = new THREE.MeshPhysicalMaterial({
        color: '#f8fafc',
        metalness: 0.35,
        roughness: 0.2,
        clearcoat: 0.95,
      });
      roofCap.material = whiteMat;
      const whiteDoors = new THREE.Mesh(new THREE.BoxGeometry(1.89, 0.46, 1.58), whiteMat);
      whiteDoors.position.set(0, 0.61, -0.12);
      chassisGroup.add(whiteDoors);
    }

    closedCabinGroup.add(glassCabin, roofCap);
  }

  // Interior Cockpit (visible on transparent player car & open-top cabriolet!)
  const interiorGroup = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65, metalness: 0.08 });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.36), darkTrimMat);
  dash.position.set(0, 0.90, 0.56);
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 6, 14), darkTrimMat);
  steering.position.set(-0.36, 1.02, 0.38);
  steering.rotation.x = 0.45;
  [-0.38, 0.38].forEach((sx) => {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.12), leatherMat);
    seatBack.position.set(sx, 0.94, -0.35);
    seatBack.rotation.x = -0.14;
    const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.09), leatherMat);
    headRest.position.set(sx, 1.24, -0.40);
    interiorGroup.add(seatBack, headRest);
  });
  interiorGroup.add(dash, steering);
  interiorGroup.visible = Boolean(options.transparentCabin);
  chassisGroup.add(interiorGroup);

  // Sport Trunk Spoiler (Sedan)
  const sedanSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.22), darkTrimMat);
  sedanSpoiler.position.set(0, 0.98, -1.86);
  const spL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.12), darkTrimMat);
  spL.position.set(-0.56, -0.04, 0);
  const spR = spL.clone();
  spR.position.x = 0.56;
  sedanSpoiler.add(spL, spR);
  sedanSpoiler.visible = options.variant === 'sedan';
  chassisGroup.add(sedanSpoiler);

  // Taxi Roof Beacon
  const taxiSign = new THREE.Group();
  const taxiBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.26), darkTrimMat);
  const taxiGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.16, 0.22),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.5,
    }),
  );
  taxiGlow.position.y = 0.1;
  taxiSign.add(taxiBase, taxiGlow);
  taxiSign.position.set(0, 1.54, 0.02);
  taxiSign.visible = options.variant === 'taxi';
  chassisGroup.add(taxiSign);

  // SUV 4x4 Roof Rack + Tailgate Spare Tire
  const suvGroup = new THREE.Group();
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.52), alloyMat);
  railL.position.set(-0.62, 1.56, -0.38);
  const railR = railL.clone();
  railR.position.x = 0.62;
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 0.08), darkTrimMat);
  cross1.position.set(0, 1.59, 0.1);
  const cross2 = cross1.clone();
  cross2.position.z = -0.85;
  const spareTire = new THREE.Mesh(geos.carTire, tireMat);
  spareTire.rotation.y = Math.PI / 2;
  spareTire.scale.setScalar(0.88);
  spareTire.position.set(0, 0.86, -2.14);
  const spareCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 14), paintMat);
  spareCap.rotation.x = Math.PI / 2;
  spareTire.add(spareCap);
  suvGroup.add(railL, railR, cross1, cross2, spareTire);
  suvGroup.visible = options.variant === 'suv';
  chassisGroup.add(suvGroup);

  // SUPERCAR V8 GT Group (Aerodynamic canopy, rear V8 engine louver, gooseneck GT wing, side vents)
  const supercarGroup = new THREE.Group();
  const superCanopy = new THREE.Mesh(
    geos.carCabinSupercar,
    options.transparentCabin
      ? new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.36, roughness: 0.08, clearcoat: 1.0 })
      : glassMat,
  );
  const superRoofSpine = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.96), darkTrimMat);
  superRoofSpine.position.set(0, 1.24, -0.14);
  // Gooseneck GT Carbon Wing
  const gtWing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 0.34), darkTrimMat);
  gtWing.position.set(0, 1.18, -1.96);
  gtWing.rotation.x = 0.12;
  [-0.52, 0.52].forEach((wx) => {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.18), darkTrimMat);
    pylon.position.set(wx, 0.98, -1.90);
    pylon.rotation.x = -0.25;
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.42), paintMat);
    endplate.position.set(wx < 0 ? -0.95 : 0.95, 1.18, -1.96);
    supercarGroup.add(pylon, endplate);
  });
  // V8 Mid-Engine Plenum visible under rear glass louvre + side scoops
  const v8Block = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.18, 0.68), alloyMat);
  v8Block.position.set(0, 0.80, -1.16);
  [-0.22, 0.22].forEach((vx) => {
    const valve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.62), caliperMat);
    valve.position.set(vx, 0.86, -1.16);
    const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.64), darkTrimMat);
    sideVent.position.set(vx < 0 ? -0.95 : 0.95, 0.58, -0.52);
    supercarGroup.add(valve, sideVent);
  });
  supercarGroup.add(superCanopy, superRoofSpine, gtWing, v8Block);
  supercarGroup.visible = false;
  chassisGroup.add(supercarGroup);

  // CABRIOLET Open-Top Roadster Group (Raked chrome windshield + aluminum roll-over hoops + tonneau cover)
  const cabrioGroup = new THREE.Group();
  const cabrioWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.66, 0.05), glassMat);
  cabrioWindshield.position.set(0, 1.15, 0.56);
  cabrioWindshield.rotation.x = -0.76;
  const cabrioFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.07), alloyMat);
  cabrioFrameTop.position.set(0, 1.40, 0.32);
  [-0.38, 0.38].forEach((rx) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 14, Math.PI), alloyMat);
    hoop.position.set(rx, 1.06, -0.56);
    cabrioGroup.add(hoop);
  });
  const tonneau = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 0.64), darkTrimMat);
  tonneau.position.set(0, 0.94, -0.84);
  cabrioGroup.add(cabrioWindshield, cabrioFrameTop, tonneau);
  cabrioGroup.visible = false;
  chassisGroup.add(cabrioGroup);

  // PICKUP RANGER 4x4 Group (Double cab + bedliner + chrome roll-bar with rally lights + front bullbar + side steps)
  const pickupGroup = new THREE.Group();
  const pickupCab = new THREE.Mesh(
    geos.carCabinPickup,
    options.transparentCabin
      ? new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.34, roughness: 0.08, clearcoat: 0.9 })
      : glassMat,
  );
  const pickupRoof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.94), paintMat);
  pickupRoof.position.set(0, 1.60, 0.06);
  const bedLiner = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.05, 1.52), darkTrimMat);
  bedLiner.position.set(0, 0.68, -1.28);
  // Chrome Bed Roll-Bar + Twin Amber Rally Spots
  const rollBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.46, 10), alloyMat);
  rollBarTop.rotation.z = Math.PI / 2;
  rollBarTop.position.set(0, 1.58, -0.66);
  [-0.68, 0.68].forEach((bx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.66, 8), alloyMat);
    post.position.set(bx, 1.26, -0.66);
    const sideStep = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.56), alloyMat);
    sideStep.position.set(bx * 1.44, 0.34, 0.12);
    const rallyLight = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), headlightMat);
    rallyLight.rotation.x = Math.PI / 2;
    rallyLight.position.set(bx * 0.48, 1.66, -0.62);
    pickupGroup.add(post, sideStep, rallyLight);
  });
  const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.12), alloyMat);
  bullBar.position.set(0, 0.60, 2.15);
  pickupGroup.add(pickupCab, pickupRoof, bedLiner, rollBarTop, bullBar);
  pickupGroup.visible = false;
  chassisGroup.add(pickupGroup);

  // LIMOUSINE PRESIDENTIELLE Group (Maybach chrome multi-slat grille, hood ornament, twin fender flags)
  const limoGroup = new THREE.Group();
  const chromeBeltL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 3.65), alloyMat);
  chromeBeltL.position.set(-0.92, 0.90, -0.05);
  const chromeBeltR = chromeBeltL.clone();
  chromeBeltR.position.x = 0.92;
  const maybachGrille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.30, 0.10), alloyMat);
  maybachGrille.position.set(0, 0.58, 2.11);
  const ornamentStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.12, 8), alloyMat);
  ornamentStem.position.set(0, 0.88, 1.94);
  const flagMatL = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.5 });
  const flagMatR = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.5 });
  [-0.84, 0.84].forEach((fx, idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), alloyMat);
    pole.position.set(fx, 1.04, 1.72);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.24), idx === 0 ? flagMatL : flagMatR);
    cloth.position.set(fx, 1.15, 1.60);
    limoGroup.add(pole, cloth);
  });
  limoGroup.add(chromeBeltL, chromeBeltR, maybachGrille, ornamentStem);
  limoGroup.visible = false;
  chassisGroup.add(limoGroup);

  // Police Interceptor Bull-Bar & Flashing LED Lightbar
  let redLightMat: THREE.MeshStandardMaterial | undefined;
  let blueLightMat: THREE.MeshStandardMaterial | undefined;
  if (options.variant === 'police') {
    const pushBarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.14), darkTrimMat);
    pushBarL.position.set(-0.42, 0.50, 2.15);
    const pushBarR = pushBarL.clone();
    pushBarR.position.x = 0.42;
    const pushCrossTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.12), darkTrimMat);
    pushCrossTop.position.set(0, 0.66, 2.16);
    const pushCrossMid = pushCrossTop.clone();
    pushCrossMid.position.y = 0.45;
    chassisGroup.add(pushBarL, pushBarR, pushCrossTop, pushCrossMid);

    redLightMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0.6,
    });
    blueLightMat = new THREE.MeshStandardMaterial({
      color: '#3b82f6',
      emissive: '#3b82f6',
      emissiveIntensity: 0.6,
    });
    const barCenter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.28), darkTrimMat);
    barCenter.position.set(0, 1.56, -0.15);
    const podR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.26), redLightMat);
    podR.position.set(-0.36, 1.56, -0.15);
    const podB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.26), blueLightMat);
    podB.position.set(0.36, 1.56, -0.15);
    chassisGroup.add(barCenter, podR, podB);
  }

  // 4 Detailed Multi-Spoke Wheels with Brake Discs & Red Calipers
  const wheels: THREE.Mesh[] = [];
  const wheelCoords: Array<[number, number, -1 | 1]> = [
    [-0.90, 1.28, -1],
    [0.90, 1.28, 1],
    [-0.90, -1.28, -1],
    [0.90, -1.28, 1],
  ];
  for (const [wx, wz, side] of wheelCoords) {
    const w = createCarWheelAssembly(tireMat, alloyMat, rotorMat, caliperMat, side);
    w.position.set(wx, 0.36, wz);
    group.add(w);
    wheels.push(w);
  }

  const applyVariant = (v: Exclude<CarVariant, 'police'>) => {
    const isSuper = v === 'supercar';
    const isCabrio = v === 'cabriolet';
    const isPickup = v === 'pickup';
    const isLimo = v === 'limo';
    const isSuv = v === 'suv';

    lowerBody.visible = !isSuper && !isPickup;
    supercarBody.visible = isSuper;
    pickupBody.visible = isPickup;

    closedCabinGroup.visible = !isSuper && !isCabrio && !isPickup;
    supercarGroup.visible = isSuper;
    cabrioGroup.visible = isCabrio;
    pickupGroup.visible = isPickup;
    limoGroup.visible = isLimo;

    interiorGroup.visible = Boolean(options.transparentCabin) || isCabrio;
    taxiSign.visible = v === 'taxi';
    suvGroup.visible = isSuv;
    sedanSpoiler.visible = v === 'sedan';

    if (opaqueCabinMesh && opaqueRoofMesh) {
      opaqueCabinMesh.geometry = isSuv ? geos.carCabinSuv : geos.carCabinSedan;
      opaqueRoofMesh.scale.set(1, 1, isSuv ? 1.7 : 1.0);
      opaqueRoofMesh.position.set(0, isSuv ? 1.59 : 1.48, isSuv ? -0.62 : -0.25);
    }

    chassisGroup.position.y = isSuv || isPickup ? 0.09 : isSuper ? -0.05 : 0;
    if (isLimo) {
      group.scale.set(1.03, 1.0, 1.24);
    } else if (isSuv || isPickup) {
      group.scale.setScalar(1.08);
    } else if (isSuper) {
      group.scale.set(1.04, 0.94, 1.03);
    } else {
      group.scale.setScalar(1.0);
    }
  };
  if (options.variant !== 'police') {
    applyVariant(options.variant);
  }

  return {
    group,
    wheels,
    paintMat,
    headlightMat,
    tailLightMat,
    taxiSign,
    suvGroup,
    sedanSpoiler,
    chassisGroup,
    redLightMat,
    blueLightMat,
    setVariant: applyVariant,
  };
}

// ---------------------------------------------------------------------------
// 2. Hyper-Realistic Mechanical Motorcycle / Sportbike / Tricycle Builder
// ---------------------------------------------------------------------------
export function buildRealisticMotorcycle(options: {
  variant: MotoVariant;
  color: string;
  includeRider?: boolean;
  sharedPaintMat?: THREE.MeshPhysicalMaterial;
  sharedMetalMat?: THREE.Material;
  sharedSeatMat?: THREE.Material;
  sharedTireMat?: THREE.Material;
  sharedHeadlightMat?: THREE.MeshStandardMaterial;
}): BuiltMotoRig {
  const geos = getSharedVehicleGeos();
  const group = new THREE.Group();

  const paintMat =
    options.sharedPaintMat ||
    new THREE.MeshPhysicalMaterial({
      color: options.color,
      metalness: 0.65,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
  const alloyMat =
    options.sharedMetalMat ||
    new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.86,
      roughness: 0.2,
    });
  const goldForkMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    metalness: 0.82,
    roughness: 0.22,
  });
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.55,
    roughness: 0.45,
  });
  const seatMat =
    options.sharedSeatMat ||
    new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.78,
    });
  const tireMat =
    options.sharedTireMat ||
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.88,
    });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.8,
    roughness: 0.3,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    metalness: 0.4,
    roughness: 0.35,
  });
  const headlightMat =
    options.sharedHeadlightMat ||
    new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fef08a',
      emissiveIntensity: 1.6,
    });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.4,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.7,
    clearcoat: 1.0,
  });

  // Trellis Frame + Engine Block with Silver Cooling Fins
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.08), darkFrameMat);
  spine.position.set(0, 0.58, 0.04);
  const crankcase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), darkFrameMat);
  crankcase.position.set(0, 0.36, 0.08);
  const cylHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), alloyMat);
  cylHead.position.set(0, 0.50, 0.14);
  cylHead.rotation.x = 0.28;
  // Cooling fin ribs
  for (let f = 0; f < 4; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.02, 0.26), alloyMat);
    fin.position.set(0, 0.43 + f * 0.045, 0.14);
    fin.rotation.x = 0.28;
    group.add(fin);
  }
  const clutchCover = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.31, 12), alloyMat);
  clutchCover.rotation.z = Math.PI / 2;
  clutchCover.position.set(0, 0.34, 0.06);

  // Rear Swingarm + Angled Yellow Shock Absorber
  const swingL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.62), alloyMat);
  swingL.position.set(-0.12, 0.33, -0.44);
  const swingR = swingL.clone();
  swingR.position.x = 0.12;
  const shockCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.32, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.4 }),
  );
  shockCoil.position.set(0, 0.48, -0.32);
  shockCoil.rotation.x = -0.6;

  // Sculpted Teardrop Fuel Tank + Monza Fuel Cap
  const fuelTank = new THREE.Mesh(geos.motoTank, paintMat);
  fuelTank.castShadow = true;
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 10), alloyMat);
  fuelCap.position.set(0, 0.94, 0.24);

  // Stepped Leather Saddle + Tail Fairing + LED Taillight + License Plate
  const riderSeat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.10, 0.42), seatMat);
  riderSeat.position.set(0, 0.72, -0.18);
  const pillionSeat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.32), seatMat);
  pillionSeat.position.set(0, 0.78, -0.52);
  pillionSeat.rotation.x = -0.14;
  const tailCowl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.44), paintMat);
  tailCowl.position.set(0, 0.72, -0.58);
  tailCowl.rotation.x = -0.18;
  const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), tailMat);
  tailLamp.position.set(0, 0.76, -0.82);
  const plateHolder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.03), darkFrameMat);
  plateHolder.position.set(0, 0.62, -0.84);
  plateHolder.rotation.x = 0.42;

  // Swept Chrome Exhaust Pipe + Titanium Muffler Canister
  const exhaustPipe = new THREE.Mesh(geos.motoExhaust, alloyMat);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.42, 12), alloyMat);
  muffler.rotation.x = Math.PI / 2 - 0.32;
  muffler.position.set(0.21, 0.43, -0.74);
  const mufflerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.08, 10), darkFrameMat);
  mufflerTip.rotation.x = Math.PI / 2 - 0.32;
  mufflerTip.position.set(0.21, 0.49, -0.94);

  // Inverted Telescopic Front Forks + Mudguard + Cowling + Visor + Bars + Mirrors
  [-0.095, 0.095].forEach((fx) => {
    const upperFork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.48, 8), goldForkMat);
    upperFork.position.set(fx, 0.78, 0.56);
    upperFork.rotation.x = -0.35;
    const lowerFork = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), alloyMat);
    lowerFork.position.set(fx, 0.46, 0.69);
    lowerFork.rotation.x = -0.35;
    group.add(upperFork, lowerFork);
  });

  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.14, 12, 1, true, -Math.PI * 0.32, Math.PI * 0.64),
    paintMat,
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, 0.34, 0.74);

  // Sport Cowling & Angular LED Headlight + Visor
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), paintMat);
  cowl.position.set(0, 0.90, 0.66);
  cowl.rotation.x = 0.25;
  const ledHeadlamp = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 0.08), headlightMat);
  ledHeadlamp.position.set(0, 0.88, 0.79);
  const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.04), visorMat);
  windscreen.position.set(0, 1.07, 0.62);
  windscreen.rotation.x = -0.58;

  // Handlebars, Grips, Gauges & Twin Wing Mirrors
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8), darkFrameMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.02, 0.48);
  const speedo = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.05, 0.08),
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 1.0 }),
  );
  speedo.position.set(0, 1.04, 0.56);
  speedo.rotation.x = -0.5;
  [-0.28, 0.28].forEach((mx) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), darkFrameMat);
    stalk.position.set(mx, 1.11, 0.50);
    stalk.rotation.z = mx < 0 ? 0.38 : -0.38;
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), darkFrameMat);
    mirror.position.set(mx * 1.18, 1.19, 0.49);
    group.add(stalk, mirror);
  });

  group.add(
    spine,
    crankcase,
    cylHead,
    clutchCover,
    swingL,
    swingR,
    shockCoil,
    fuelTank,
    fuelCap,
    riderSeat,
    pillionSeat,
    tailCowl,
    tailLamp,
    plateHolder,
    exhaustPipe,
    muffler,
    mufflerTip,
    frontFender,
    cowl,
    ledHeadlamp,
    windscreen,
    bar,
    speedo,
  );

  // Wheels
  const wheels: THREE.Mesh[] = [];
  const frontWheel = createMotoWheelAssembly(tireMat, alloyMat, rotorMat, caliperMat);
  frontWheel.position.set(0, 0.32, 0.74);
  group.add(frontWheel);
  wheels.push(frontWheel);

  const rearSingleWheel = createMotoWheelAssembly(tireMat, alloyMat, rotorMat, caliperMat);
  rearSingleWheel.position.set(0, 0.32, -0.72);
  group.add(rearSingleWheel);
  wheels.push(rearSingleWheel);

  // Tricycle Cargo Conversion Group
  const tricycleGroup = new THREE.Group();
  const cargoBed = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.96), paintMat);
  cargoBed.position.set(0, 0.50, -0.78);
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 1.16), paintMat);
  canopyRoof.position.set(0, 1.62, -0.72);
  [-0.54, 0.54].forEach((px) => {
    const postRear = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.12, 6), alloyMat);
    postRear.position.set(px, 1.06, -1.22);
    const postFront = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), alloyMat);
    postFront.position.set(px, 1.16, -0.22);
    const triWheel = createMotoWheelAssembly(tireMat, alloyMat, rotorMat, caliperMat);
    triWheel.position.set(px * 1.06, 0.31, -0.78);
    tricycleGroup.add(postRear, postFront, triWheel);
    wheels.push(triWheel);
  });
  tricycleGroup.add(cargoBed, canopyRoof);
  tricycleGroup.visible = options.variant === 'tricycle';
  rearSingleWheel.visible = options.variant !== 'tricycle';
  group.add(tricycleGroup);

  if (options.includeRider) {
    const jacketMat = new THREE.MeshStandardMaterial({
      color: options.variant === 'tricycle' ? '#1d4ed8' : '#1e293b',
      roughness: 0.72,
    });
    const jeansMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.85 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 });

    const driverTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.30, 6, 12), jacketMat);
    driverTorso.position.set(0, 1.08, -0.08);
    driverTorso.rotation.x = 0.34;
    const riderHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#7c4627', roughness: 0.65 }),
    );
    riderHead.position.set(0, 1.44, 0.05);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 16, 14),
      new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.16, clearcoat: 0.95 }),
    );
    helmet.position.set(0, 1.46, 0.05);
    const helmetVisor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.11), visorMat);
    helmetVisor.position.set(0, 1.45, 0.17);
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.32, 4, 8), jacketMat);
      arm.position.set(side * 0.24, 1.12, 0.22);
      arm.rotation.set(-0.92, 0, side * -0.18);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 4, 8), jeansMat);
      leg.position.set(side * 0.16, 0.66, -0.02);
      leg.rotation.x = -0.58;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.10, 0.21), bootMat);
      boot.position.set(side * 0.18, 0.38, -0.08);
      group.add(arm, leg, boot);
    });
    group.add(driverTorso, riderHead, helmet, helmetVisor);
  }

  return {
    group,
    wheels,
    paintMat,
    headlightMat,
    tricycleGroup,
    rearSingleWheel,
  };
}

// ---------------------------------------------------------------------------
// 3. Upgraded Realistic SOTRACO Municipal Bus
// ---------------------------------------------------------------------------
export function buildRealisticSotracoBus(options?: {
  sharedGlassMat?: THREE.Material;
  sharedTireMat?: THREE.Material;
  sharedHeadlightMat?: THREE.Material;
}): BuiltBusRig {
  const geos = getSharedVehicleGeos();
  const group = new THREE.Group();

  const greenMat = new THREE.MeshPhysicalMaterial({
    color: '#15803d',
    roughness: 0.28,
    metalness: 0.25,
    clearcoat: 0.75,
  });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.42 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 });
  const tireMat = options?.sharedTireMat || new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
  const glassMat =
    options?.sharedGlassMat ||
    new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      roughness: 0.1,
      metalness: 0.45,
      clearcoat: 0.95,
    });
  const hlMat =
    options?.sharedHeadlightMat ||
    new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fef08a', emissiveIntensity: 1.4 });
  const tlMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 1.2 });

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.02, 6.4), greenMat);
  lowerBody.position.set(0, 0.94, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;

  const goldBand = new THREE.Mesh(new THREE.BoxGeometry(2.41, 0.22, 6.42), yellowMat);
  goldBand.position.set(0, 1.28, 0);

  const upperRoof = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 6.32), roofMat);
  upperRoof.position.set(0, 2.40, 0);
  upperRoof.castShadow = true;

  // AC Pods on Bus Roof
  [-1.2, 1.2].forEach((az) => {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.25), roofMat);
    ac.position.set(0, 2.62, az);
    group.add(ac);
  });

  // Panoramic Glazed Windows + Dark Pillars
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.88, 0.1), glassMat);
  windshield.position.set(0, 1.88, 3.18);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.1), glassMat);
  rearWin.position.set(0, 1.88, -3.18);
  const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 5.4), glassMat);
  sideWinL.position.set(-1.18, 1.88, -0.05);
  const sideWinR = sideWinL.clone();
  sideWinR.position.x = 1.18;

  // Destination LED Display
  const destLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.22, 0.12),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 1.3 }),
  );
  destLed.position.set(0, 2.38, 3.18);

  // Bumpers + Headlights + Taillights + Side Mirrors
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 0.2), darkMat);
  fBumper.position.set(0, 0.45, 3.22);
  const rBumper = fBumper.clone();
  rBumper.position.z = -3.22;

  [-0.84, 0.84].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), hlMat);
    hl.position.set(lx, 0.74, 3.22);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), tlMat);
    tl.position.set(lx, 0.85, -3.22);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.14), darkMat);
    mirror.position.set(lx * 1.48, 1.85, 3.15);
    group.add(hl, tl, mirror);
  });

  group.add(lowerBody, goldBand, upperRoof, windshield, rearWin, sideWinL, sideWinR, destLed, fBumper, rBumper);

  const wheels: THREE.Mesh[] = [];
  [
    [-1.12, 1.98],
    [1.12, 1.98],
    [-1.12, -1.92],
    [1.12, -1.92],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(geos.busTire, tireMat);
    w.position.set(wx, 0.46, wz);
    w.castShadow = true;
    const rim = new THREE.Mesh(geos.busRim, alloyMat);
    w.add(rim);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels };
}

// ---------------------------------------------------------------------------
// 4. Upgraded Realistic Regional Airplane / Private Jet
// ---------------------------------------------------------------------------
export function buildRealisticAirplane(options?: {
  color?: string;
  sharedPaintMat?: THREE.MeshPhysicalMaterial;
  sharedGlassMat?: THREE.Material;
  sharedTireMat?: THREE.Material;
  sharedMetalMat?: THREE.Material;
  accentColor?: string;
}): BuiltPlaneRig {
  const group = new THREE.Group();
  const paintMat =
    options?.sharedPaintMat ||
    new THREE.MeshPhysicalMaterial({
      color: options?.color || '#f8fafc',
      metalness: 0.45,
      roughness: 0.18,
      clearcoat: 0.95,
    });
  const accentMat = new THREE.MeshStandardMaterial({
    color: options?.accentColor || '#0284c7',
    metalness: 0.4,
    roughness: 0.28,
  });
  const metalMat =
    options?.sharedMetalMat ||
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 });
  const tireMat =
    options?.sharedTireMat ||
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
  const glassMat =
    options?.sharedGlassMat ||
    new THREE.MeshPhysicalMaterial({
      color: '#0f172a',
      roughness: 0.08,
      metalness: 0.5,
      clearcoat: 1.0,
    });

  // Sculpted Fuselage via LatheGeometry (sleek nose cone -> cabin -> tapered tailcone)
  const fusePts = [
    new THREE.Vector2(0.01, 3.65),
    new THREE.Vector2(0.32, 3.15),
    new THREE.Vector2(0.62, 2.35),
    new THREE.Vector2(0.72, 1.4),
    new THREE.Vector2(0.72, -1.2),
    new THREE.Vector2(0.45, -2.6),
    new THREE.Vector2(0.14, -3.45),
    new THREE.Vector2(0.01, -3.55),
  ];
  const fuselageGeo = new THREE.LatheGeometry(fusePts, 20);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, paintMat);
  fuselage.position.set(0, 1.18, 0.1);
  fuselage.castShadow = true;

  const cockpitGlass = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 12), glassMat);
  cockpitGlass.scale.set(0.95, 0.68, 1.45);
  cockpitGlass.position.set(0, 1.56, 1.75);

  // Swept Main Wings + Winglets + Twin Underwing Engines
  const makeWing = (side: -1 | 1) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.13, 1.38), paintMat);
    wing.position.set(side * 2.15, 0.98, 0.12);
    wing.rotation.y = side * -0.22;
    wing.castShadow = true;
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.52), accentMat);
    winglet.position.set(side * 3.98, 1.24, -0.30);
    winglet.rotation.z = side * -0.24;
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.15, 14), metalMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(side * 1.72, 0.72, 0.36);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.1, 14), tireMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(side * 1.72, 0.72, 0.94);
    group.add(wing, winglet, nacelle, intake);
  };
  makeWing(-1);
  makeWing(1);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 1.15), accentMat);
  tailFin.position.set(0, 1.98, -2.55);
  tailFin.rotation.x = -0.28;
  const tailStab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.10, 0.68), paintMat);
  tailStab.position.set(0, 1.35, -2.75);

  // Tricycle Landing Gear with Struts
  [
    [-0.95, 0.32],
    [0.95, 0.32],
    [0, 2.25],
  ].forEach(([gx, gz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.75, 8), metalMat);
    strut.position.set(gx, 0.58, gz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 12), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, 0.21, gz);
    group.add(strut, wheel);
  });

  const propellerGroup = new THREE.Group();
  propellerGroup.position.set(0, 1.18, 3.76);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.04), tireMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.85, 0.04), tireMat);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 12), metalMat);
  spinner.rotation.x = Math.PI / 2;
  propellerGroup.add(b1, b2, spinner);

  group.add(fuselage, cockpitGlass, tailFin, tailStab, propellerGroup);
  return { group, propellerGroup, paintMat };
}
