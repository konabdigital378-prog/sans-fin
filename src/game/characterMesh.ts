import * as THREE from 'three';
import { formatAge, getCharacterMorph, SHOP_CATALOG } from '../shared/gameData.ts';
import type { Gender, HairStyle, OutfitStyle } from '../shared/types.ts';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hairVariants: Record<HairStyle, THREE.Group>;
  sleeveLeftMesh: THREE.Mesh;
  sleeveRightMesh: THREE.Mesh;
  chestMesh: THREE.Mesh;
  tieMesh: THREE.Mesh;
  hoodMesh: THREE.Mesh;
  varsityBadge: THREE.Mesh;
  backpackGroup: THREE.Group;
  briefcaseGroup: THREE.Group;
  caneGroup: THREE.Group;
  seniorBeardGroup: THREE.Group;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  mouthMesh: THREE.Mesh;
  carGroup: THREE.Group;
  carWheels: THREE.Mesh[];
  carPaintMat: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.Mesh;
  nameSprite: THREE.Sprite;
  nameCanvas: HTMLCanvasElement;
  nameTexture: THREE.CanvasTexture;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  outfitMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  lastLabelKey: string;
  dispose: () => void;
}

const _baseHairColor = new THREE.Color();
const _silverColor = new THREE.Color('#e2e8f0');

export function createCharacterRig(
  contactShadowTex: THREE.Texture,
  options: {
    name: string;
    ageYears: number;
    gender?: Gender;
    faceStyle?: number;
    hairStyle?: HairStyle;
    outfitStyle?: OutfitStyle;
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
    drivingVehicleId?: string | null;
    showNametag?: boolean;
  },
): CharacterRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: options.skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: options.hairColor,
    roughness: 0.58,
    metalness: 0.04,
  });
  const outfitMat = new THREE.MeshStandardMaterial({
    color: options.outfitColor,
    roughness: 0.78,
    metalness: 0.05,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: options.outfitColor,
    roughness: 0.76,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.85,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.36,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: options.eyeColor,
    roughness: 0.18,
    metalness: 0.12,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.2,
    metalness: 0.0,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: '#09090b',
    roughness: 0.15,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.68,
    metalness: 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.45,
    metalness: 0.15,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    roughness: 0.45,
    metalness: 0.1,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: '#7f1d1d',
    roughness: 0.5,
  });

  // Contact shadow disc
  const shadowGeo = new THREE.PlaneGeometry(1.15, 1.15);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Pelvis + Torso Group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.82;
  bodyPivot.add(torsoGroup);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.22), pantsMat);
  pelvis.position.y = -0.02;
  pelvis.castShadow = true;
  torsoGroup.add(pelvis);

  const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.5, 0.24), outfitMat);
  chestMesh.position.y = 0.29;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torsoGroup.add(chestMesh);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.08, 12), collarMat);
  collar.position.y = 0.55;
  torsoGroup.add(collar);

  // Varsity Badge / Stripe
  const varsityBadge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), accentMat);
  varsityBadge.position.set(0.1, 0.36, 0.125);
  torsoGroup.add(varsityBadge);

  // Suit Tie
  const tieMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.025), tieMat);
  tieMesh.position.set(0, 0.34, 0.125);
  torsoGroup.add(tieMesh);

  // Hoodie Hood at back of collar
  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.18), outfitMat);
  hoodMesh.position.set(0, 0.52, -0.14);
  hoodMesh.rotation.x = 0.28;
  torsoGroup.add(hoodMesh);

  // School Backpack (Child / Teen)
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 0.29, -0.19);
  const packMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.72 });
  const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.14), packMat);
  packBody.castShadow = true;
  const packPocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.05),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.7 }),
  );
  packPocket.position.set(0, -0.06, -0.08);
  backpackGroup.add(packBody, packPocket);
  torsoGroup.add(backpackGroup);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.62;
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 10), skinMat);
  neck.position.y = -0.02;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 18), skinMat);
  cranium.position.y = 0.17;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Left & Right Ears
  const earGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.2, 0.16, 0);
  const earR = new THREE.Mesh(earGeo, skinMat);
  earR.position.set(0.2, 0.16, 0);
  headGroup.add(earL, earR);

  // Detailed Eyes (Sclera + Iris + Pupil)
  const makeEye = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.185, 0.175);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), scleraMat);
    sclera.scale.set(1.15, 0.9, 0.55);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 10), eyeMat);
    iris.position.z = 0.011;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pupilMat);
    pupil.position.z = 0.019;
    g.add(sclera, iris, pupil);
    return g;
  };
  headGroup.add(makeEye(-0.072), makeEye(0.072));

  // Eyebrows
  const browGeo = new THREE.BoxGeometry(0.075, 0.018, 0.02);
  const browLeft = new THREE.Mesh(browGeo, hairMat);
  browLeft.position.set(-0.072, 0.232, 0.182);
  const browRight = new THREE.Mesh(browGeo, hairMat);
  browRight.position.set(0.072, 0.232, 0.182);
  headGroup.add(browLeft, browRight);

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.06, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.145, 0.205);
  headGroup.add(nose);

  // Mouth / Smile
  const mouthMesh = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI), mouthMat);
  mouthMesh.rotation.z = Math.PI;
  mouthMesh.position.set(0, 0.095, 0.185);
  headGroup.add(mouthMesh);

  // Senior Beard & Glasses Group
  const seniorBeardGroup = new THREE.Group();
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), hairMat);
  beard.position.set(0, 0.04, 0.145);
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.03), hairMat);
  mustache.position.set(0, 0.115, 0.188);
  seniorBeardGroup.add(beard, mustache);
  seniorBeardGroup.visible = false;
  headGroup.add(seniorBeardGroup);

  // 6 Distinct 3D Hairstyles
  const hairVariants = buildHairVariants(hairMat);
  Object.values(hairVariants).forEach((hg) => headGroup.add(hg));

  // Arms (pivoted at shoulder)
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.265, 0.49, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 4, 8), sleeveMat);
    sleeve.position.y = -0.16;
    sleeve.castShadow = true;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.21, 4, 8), skinMat);
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), skinMat);
    hand.position.y = -0.52;
    arm.add(sleeve, forearm, hand);
    return { arm, sleeve };
  };

  const leftArmBuilt = makeArm(-1);
  const rightArmBuilt = makeArm(1);
  const leftArm = leftArmBuilt.arm;
  const rightArm = rightArmBuilt.arm;
  torsoGroup.add(leftArm, rightArm);

  // Briefcase attached to Left Hand (Adult in Suit)
  const briefcaseGroup = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.45, metalness: 0.1 });
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.38), leatherMat);
  caseBody.position.set(-0.04, -0.68, 0.02);
  caseBody.castShadow = true;
  briefcaseGroup.add(caseBody);
  leftArm.add(briefcaseGroup);

  // Walking Cane attached to Right Hand (Senior 60+)
  const caneGroup = new THREE.Group();
  const caneWoodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.4, metalness: 0.1 });
  const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.86, 8), caneWoodMat);
  caneShaft.position.set(0.04, -0.82, 0.08);
  caneShaft.castShadow = true;
  const caneHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.14), caneWoodMat);
  caneHandle.position.set(0.04, -0.4, 0.04);
  caneGroup.add(caneShaft, caneHandle);
  rightArm.add(caneGroup);

  // Legs (pivoted at hip)
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, -0.06, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.34, 4, 8), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.32, 4, 8), pantsMat);
    shin.position.y = -0.54;
    shin.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.095, 0.23), shoeMat);
    shoe.position.set(0, -0.73, 0.04);
    shoe.castShadow = true;
    leg.add(thigh, shin, shoe);
    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  torsoGroup.add(leftLeg, rightLeg);

  // Composite Drivable Car
  const carGroup = new THREE.Group();
  carGroup.visible = false;
  root.add(carGroup);

  const carPaintMat = new THREE.MeshPhysicalMaterial({
    color: '#ef4444',
    metalness: 0.72,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.45,
    roughness: 0.1,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.85,
    metalness: 0.1,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.22,
    metalness: 0.9,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 1.4,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 3.65), carPaintMat);
  chassis.position.y = 0.5;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  carGroup.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 1.8), cabinGlassMat);
  cabin.position.set(0, 0.98, -0.12);
  cabin.castShadow = true;
  carGroup.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 1.5), carPaintMat);
  roof.position.set(0, 1.24, -0.12);
  carGroup.add(roof);

  const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.08), headlightMat);
  hlLeft.position.set(-0.56, 0.53, 1.82);
  const hlRight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.08), headlightMat);
  hlRight.position.set(0.56, 0.53, 1.82);
  carGroup.add(hlLeft, hlRight);

  const carWheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const wheelCoords: Array<[number, number]> = [
    [-0.86, 1.1],
    [0.86, 1.1],
    [-0.86, -1.1],
    [0.86, -1.1],
  ];
  for (const [wx, wz] of wheelCoords) {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(wx, 0.34, wz);
    wheel.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    wheel.add(hub);
    carGroup.add(wheel);
    carWheels.push(wheel);
  }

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

  const rig: CharacterRig = {
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hairVariants,
    sleeveLeftMesh: leftArmBuilt.sleeve,
    sleeveRightMesh: rightArmBuilt.sleeve,
    chestMesh,
    tieMesh,
    hoodMesh,
    varsityBadge,
    backpackGroup,
    briefcaseGroup,
    caneGroup,
    seniorBeardGroup,
    browLeft,
    browRight,
    mouthMesh,
    carGroup,
    carWheels,
    carPaintMat,
    contactShadow,
    nameSprite,
    nameCanvas,
    nameTexture,
    skinMat,
    hairMat,
    outfitMat,
    sleeveMat,
    pantsMat,
    shoeMat,
    eyeMat,
    lastLabelKey: '',
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      skinMat.dispose();
      hairMat.dispose();
      outfitMat.dispose();
      sleeveMat.dispose();
      pantsMat.dispose();
      shoeMat.dispose();
      eyeMat.dispose();
      scleraMat.dispose();
      pupilMat.dispose();
      collarMat.dispose();
      accentMat.dispose();
      tieMat.dispose();
      mouthMat.dispose();
      packMat.dispose();
      leatherMat.dispose();
      caneWoodMat.dispose();
      shadowMat.dispose();
      carPaintMat.dispose();
      cabinGlassMat.dispose();
      tireMat.dispose();
      rimMat.dispose();
      headlightMat.dispose();
      nameTexture.dispose();
      spriteMat.dispose();
    },
  };

  applyCharacterAppearance(rig, options);
  return rig;
}

function buildHairVariants(hairMat: THREE.Material): Record<HairStyle, THREE.Group> {
  // 1. Fade (textured high-top crop matching hero in reference)
  const fade = new THREE.Group();
  const fadeBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.212, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat,
  );
  fadeBase.position.y = 0.19;
  fadeBase.rotation.x = -0.15;
  const fadeTop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.24), hairMat);
  fadeTop.position.set(0, 0.36, 0.01);
  fade.add(fadeBase, fadeTop);

  // 2. Curly (rounded fluffy curls)
  const curly = new THREE.Group();
  const curlCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  curlCore.position.y = 0.2;
  curly.add(curlCore);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), hairMat);
    puff.position.set(Math.cos(a) * 0.14, 0.31, Math.sin(a) * 0.14);
    curly.add(puff);
  }

  // 3. Short (clean classic side crop)
  const short = new THREE.Group();
  const shortCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  shortCap.position.y = 0.185;
  shortCap.rotation.x = -0.18;
  short.add(shortCap);

  // 4. Wavy (medium tousled locks)
  const wavy = new THREE.Group();
  const wavyCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.222, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat,
  );
  wavyCap.position.y = 0.19;
  const wavyBangs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.1), hairMat);
  wavyBangs.position.set(0, 0.29, 0.16);
  wavyBangs.rotation.x = 0.35;
  const wavyBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.14), hairMat);
  wavyBack.position.set(0, 0.13, -0.15);
  wavy.add(wavyCap, wavyBangs, wavyBack);

  // 5. Dreads / Braids
  const dreads = new THREE.Group();
  const dreadCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat,
  );
  dreads.add(dreadCap);
  dreadCap.position.y = 0.19;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 1.5 - Math.PI * 0.75;
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.34, 6), hairMat);
    strand.position.set(Math.sin(a) * 0.19, 0.11, -Math.cos(a) * 0.18);
    strand.rotation.z = -Math.sin(a) * 0.2;
    dreads.add(strand);
  }

  // 6. Long (long flowing hair)
  const long = new THREE.Group();
  const longCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.218, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  longCap.position.y = 0.19;
  const longBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.14), hairMat);
  longBack.position.set(0, 0.04, -0.15);
  const longSideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.16), hairMat);
  longSideL.position.set(-0.19, 0.08, -0.02);
  const longSideR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.16), hairMat);
  longSideR.position.set(0.19, 0.08, -0.02);
  long.add(longCap, longBack, longSideL, longSideR);

  return { fade, curly, short, wavy, dreads, long };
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
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
    drivingVehicleId?: string | null;
    speechText?: string;
  },
): void {
  const morph = getCharacterMorph(params.ageYears);
  const hairStyle: HairStyle = params.hairStyle || 'fade';
  const outfitStyle: OutfitStyle = params.outfitStyle || 'varsity';
  const faceStyle = params.faceStyle ?? 0;

  rig.skinMat.color.set(params.skinColor);
  rig.eyeMat.color.set(params.eyeColor);

  // Gradual silvering of hair starting at age 48+
  _baseHairColor.set(params.hairColor);
  _baseHairColor.lerp(_silverColor, morph.silverHairFactor);
  rig.hairMat.color.copy(_baseHairColor);

  // Hairstyle visibility
  (Object.keys(rig.hairVariants) as HairStyle[]).forEach((k) => {
    rig.hairVariants[k].visible = k === hairStyle;
  });

  // Face variations (brows & mouth)
  rig.browLeft.rotation.z = faceStyle === 1 ? 0.12 : faceStyle === 2 ? -0.1 : 0.02;
  rig.browRight.rotation.z = -rig.browLeft.rotation.z;
  const browScale = faceStyle === 3 ? 1.25 : 1.0;
  rig.browLeft.scale.y = browScale;
  rig.browRight.scale.y = browScale;
  rig.mouthMesh.scale.setScalar(faceStyle === 4 ? 1.2 : 1.0);

  // Age-adapted clothing & accessories
  const isBaby = params.ageYears < 4;
  const isKidOrTeen = params.ageYears >= 4 && params.ageYears < 18;
  const isAdult = params.ageYears >= 36 && params.ageYears < 60;
  const isSenior = params.ageYears >= 60;

  if (isBaby) {
    rig.outfitMat.color.set('#38bdf8');
    rig.sleeveMat.color.set('#38bdf8');
    rig.pantsMat.color.set('#f8fafc');
    rig.shoeMat.color.set(params.skinColor);
  } else {
    rig.outfitMat.color.set(params.outfitColor);
    if (outfitStyle === 'varsity') {
      rig.sleeveMat.color.set('#f1f5f9');
    } else if (outfitStyle === 'jersey') {
      rig.sleeveMat.color.set(params.skinColor);
    } else {
      rig.sleeveMat.color.set(params.outfitColor);
    }
    rig.pantsMat.color.set(
      outfitStyle === 'suit' ? '#334155' : isSenior ? '#785a3c' : '#1e293b',
    );
    rig.shoeMat.color.set(outfitStyle === 'suit' || isSenior ? '#3f2314' : '#f8fafc');
  }

  rig.varsityBadge.visible = !isBaby && outfitStyle === 'varsity';
  rig.tieMesh.visible = !isBaby && outfitStyle === 'suit';
  rig.hoodMesh.visible = !isBaby && outfitStyle === 'hoodie';
  rig.backpackGroup.visible = isKidOrTeen;
  rig.briefcaseGroup.visible = isAdult && outfitStyle === 'suit';
  rig.caneGroup.visible = isSenior;
  rig.seniorBeardGroup.visible = isSenior && params.gender !== 'feminine';

  // Height & proportion morph
  const unitHeight = 1.76;
  const s = morph.height / unitHeight;
  rig.bodyPivot.scale.set(s * morph.torsoWidth, s, s * morph.torsoWidth);
  rig.headGroup.scale.setScalar(morph.headScale);

  // Car driving mode
  const isDriving = Boolean(params.drivingVehicleId && params.ageYears >= 18);
  rig.bodyPivot.visible = !isDriving;
  rig.carGroup.visible = isDriving;
  if (isDriving && params.drivingVehicleId) {
    const vItem = SHOP_CATALOG.find((c) => c.id === params.drivingVehicleId);
    if (vItem?.vehicleColor) {
      rig.carPaintMat.color.set(vItem.vehicleColor);
    }
    rig.contactShadow.scale.set(2.2, 3.6, 1);
    rig.nameSprite.position.y = 2.25;
  } else {
    const shadowScale = Math.max(0.55, s);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
    rig.nameSprite.position.y = morph.height + 0.55;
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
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
): void {
  if (rig.carGroup.visible) {
    for (const wheel of rig.carWheels) {
      wheel.rotation.x += speed * dt * 2.2;
    }
    return;
  }

  const morph = getCharacterMorph(ageYears);
  const isBaby = ageYears < 4;
  const moving = speed > 0.2;

  if (isBaby) {
    rig.torsoGroup.rotation.x = Math.PI * 0.44;
    rig.torsoGroup.position.y = 0.36;
    rig.headGroup.rotation.x = -Math.PI * 0.38;

    const crawlCycle = moving ? elapsed * 9.5 : elapsed * 2.0;
    const amp = moving ? 0.55 : 0.06;

    rig.leftArm.rotation.x = -Math.PI * 0.35 + Math.sin(crawlCycle) * amp;
    rig.rightArm.rotation.x = -Math.PI * 0.35 - Math.sin(crawlCycle) * amp;
    rig.leftLeg.rotation.x = -Math.PI * 0.25 - Math.sin(crawlCycle) * amp;
    rig.rightLeg.rotation.x = -Math.PI * 0.25 + Math.sin(crawlCycle) * amp;
    return;
  }

  rig.torsoGroup.position.y = 0.82;
  rig.torsoGroup.rotation.x = morph.postureTilt;
  rig.headGroup.rotation.x = -morph.postureTilt * 0.5;

  if (isJumping) {
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -0.9, 10, dt);
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.9, 10, dt);
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.35, 10, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.25, 10, dt);
    return;
  }

  if (moving) {
    const strideFreq = speed > 6.2 ? 12.5 : 8.5;
    const strideAmp = speed > 6.2 ? 0.82 : 0.56;
    const phase = elapsed * strideFreq;

    rig.leftLeg.rotation.x = Math.sin(phase) * strideAmp;
    rig.rightLeg.rotation.x = -Math.sin(phase) * strideAmp;
    rig.leftArm.rotation.x = -Math.sin(phase) * strideAmp * 0.82;
    rig.rightArm.rotation.x =
      ageYears >= 60 ? Math.sin(phase) * 0.28 - 0.22 : Math.sin(phase) * strideAmp * 0.82;
    rig.torsoGroup.position.y = 0.82 + Math.abs(Math.sin(phase)) * 0.045;
  } else {
    const breath = Math.sin(elapsed * 2.1) * 0.03;
    rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
    rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
    rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, breath, 10, dt);
    rig.rightArm.rotation.x = THREE.MathUtils.damp(
      rig.rightArm.rotation.x,
      ageYears >= 60 ? -0.18 : -breath,
      10,
      dt,
    );
  }
}
