import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase.ts';
import {
  AGING_SPEED_MULTIPLIERS,
  CULTURAL_EVENTS,
  FAMILY_ORIGINS,
  formatFcfa,
  getIllnessDetails,
  getLifeStage,
  ILLNESS_DEFINITIONS,
  JOBS,
  LIFE_STAGES,
  SHOP_CATALOG,
  WORLD_BOUNDARY,
} from '../shared/gameData.ts';
import type {
  AgingSpeed,
  CallSignalRecord,
  CharacterData,
  ChatMessage,
  ChildRecord,
  CulturalEventId,
  Gender,
  HairStyle,
  HousingType,
  IllnessId,
  IllnessState,
  LifeMode,
  LocationShare,
  NeedsState,
  OutfitStyle,
  PoseAction,
  PrivateMessage,
  RelationshipRecord,
  RemotePlayerState,
  SchoolTrack,
  ShoeStyle,
  SocialNotification,
  TransactionRecord,
  WeatherType,
  WorldTimeState,
} from '../shared/types.ts';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const WEATHER_CYCLE: WeatherType[] = ['dry', 'harmattan', 'rain', 'fog', 'snow', 'dry'];

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

const COORD_EXACT_LIMIT = 120;
const COORD_WIRE_LIMIT = 156;

function encodeFirestoreCoord(val: number): number {
  const c = clamp(val, -WORLD_BOUNDARY, WORLD_BOUNDARY);
  if (Math.abs(c) <= COORD_EXACT_LIMIT) return c;
  const spanWorld = Math.max(1, WORLD_BOUNDARY - COORD_EXACT_LIMIT);
  const spanWire = COORD_WIRE_LIMIT - COORD_EXACT_LIMIT;
  const sign = c < 0 ? -1 : 1;
  return sign * (COORD_EXACT_LIMIT + ((Math.abs(c) - COORD_EXACT_LIMIT) / spanWorld) * spanWire);
}

function decodeFirestoreCoord(raw: unknown, fallback = 0): number {
  const n = Number(raw ?? fallback);
  if (!Number.isFinite(n)) return fallback;
  if (Math.abs(n) <= COORD_EXACT_LIMIT) return n;
  // Handle both compressed wire values (120..156) and raw values up to WORLD_BOUNDARY safely
  if (Math.abs(n) <= COORD_WIRE_LIMIT) {
    const spanWorld = Math.max(1, WORLD_BOUNDARY - COORD_EXACT_LIMIT);
    const spanWire = COORD_WIRE_LIMIT - COORD_EXACT_LIMIT;
    const sign = n < 0 ? -1 : 1;
    return clamp(sign * (COORD_EXACT_LIMIT + ((Math.abs(n) - COORD_EXACT_LIMIT) / spanWire) * spanWorld), -WORLD_BOUNDARY, WORLD_BOUNDARY);
  }
  return clamp(n, -WORLD_BOUNDARY, WORLD_BOUNDARY);
}

function normalizeYaw(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0;
  return Math.atan2(Math.sin(yaw), Math.cos(yaw));
}

function clampHex(color: unknown, fallback: string): string {
  return typeof color === 'string' && HEX_RE.test(color) ? color : fallback;
}

function sanitizeNeeds(
  raw: Partial<NeedsState> | undefined,
  lifeMode: LifeMode = 'eternal',
  fallback?: NeedsState,
): NeedsState {
  const base = fallback ?? {
    hunger: 88,
    thirst: 88,
    sleep: 92,
    hygiene: 95,
    happiness: 85,
    health: 100,
    energy: 95,
  };
  const minHealth = lifeMode === 'mortal' ? 0 : 5;
  return {
    hunger: clamp(Number(raw?.hunger ?? base.hunger), 0, 100),
    thirst: clamp(Number(raw?.thirst ?? base.thirst), 0, 100),
    sleep: clamp(Number(raw?.sleep ?? base.sleep), 0, 100),
    hygiene: clamp(Number(raw?.hygiene ?? base.hygiene), 0, 100),
    happiness: clamp(Number(raw?.happiness ?? base.happiness), 0, 100),
    health: clamp(Number(raw?.health ?? base.health), minHealth, 100),
    energy: clamp(Number(raw?.energy ?? base.energy), 0, 100),
  };
}

function sanitizeIllness(raw: unknown): IllnessState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = r.id as IllnessId;
  if (id !== 'malaria' && id !== 'typhoid' && id !== 'harmattan_flu') return null;
  return {
    id,
    name: typeof r.name === 'string' ? r.name.slice(0, 40) : ILLNESS_DEFINITIONS[id].name,
    severity: clamp(Math.round(Number(r.severity ?? 1)), 1, 3),
    diagnosedAt: Number(r.diagnosedAt ?? Date.now()),
  };
}

function sanitizePoseAction(raw: unknown): PoseAction {
  if (raw === 'sit' || raw === 'dance' || raw === 'work' || raw === 'dine') return raw;
  return 'auto';
}

function sanitizeShoeStyle(raw: unknown): ShoeStyle {
  if (raw === 'sneakers' || raw === 'loafers' || raw === 'sandals' || raw === 'boots') return raw;
  return 'sneakers';
}

function sanitizePhotoUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 38000) return null;
  return trimmed;
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function timestampToMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function deriveUsername(user: User): string {
  const emailPart = user.email ? user.email.split('@')[0] : '';
  const raw = (emailPart || user.displayName || `citoyen_${user.uid.slice(0, 6)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 32);
  if (raw.length >= 2) return raw;
  return `u_${user.uid.slice(0, 8)}`;
}

export function getSynchronizedWorldTime(nowMs = Date.now()): WorldTimeState {
  // 1 virtual hour = 10 real seconds -> 240 real seconds per virtual day.
  const totalVirtualHours = nowMs / 10000;
  const totalDays = Math.floor(totalVirtualHours / 24);
  const hourOfDay = totalVirtualHours % 24;
  const epochDayOffset = totalDays % (365 * 50);
  const year = Math.floor(epochDayOffset / 365) + 1;
  const dayOfYear = (epochDayOffset % 365) + 1;
  const weatherSlot = Math.floor(nowMs / 90000) % WEATHER_CYCLE.length;

  let activeEvent: CulturalEventId | null = null;
  if (dayOfYear >= 355 || dayOfYear <= 3) activeEvent = 'new_year';
  else if (dayOfYear % 60 >= 1 && dayOfYear % 60 <= 3) activeEvent = 'tabaski';
  else if (dayOfYear % 45 === 15) activeEvent = 'wedding';
  else if (dayOfYear % 75 === 30) activeEvent = 'funeral';

  return {
    year,
    dayOfYear,
    hourOfDay,
    weather: WEATHER_CYCLE[weatherSlot],
    activeEvent,
  };
}

export function subscribeAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function docToCharacter(data: Record<string, unknown>, uid: string): CharacterData {
  const lifeMode: LifeMode = data.lifeMode === 'mortal' ? 'mortal' : 'eternal';
  return {
    userId: String(data.uid || uid),
    username: String(data.username || 'citoyen'),
    name: String(data.name || 'Citoyen'),
    familyName: typeof data.familyName === 'string' && data.familyName.trim() ? data.familyName : 'Kaboré',
    originNeighborhood:
      typeof data.originNeighborhood === 'string' && data.originNeighborhood.trim()
        ? data.originNeighborhood
        : 'Quartier Banco',
    lifeMode,
    schoolType:
      data.schoolType === 'public' || data.schoolType === 'private' ? (data.schoolType as SchoolTrack) : 'none',
    housingType: data.housingType === 'dur' ? 'dur' : 'banco',
    illness: sanitizeIllness(data.illness),
    generation: clamp(Math.round(Number(data.generation ?? 1)), 1, 1000),
    isDeceased: Boolean(data.isDeceased),
    deathReason: typeof data.deathReason === 'string' ? data.deathReason : null,
    poseAction: sanitizePoseAction(data.poseAction),
    photoUrl: sanitizePhotoUrl(data.photoUrl),
    shoeColor: clampHex(data.shoeColor, '#f8fafc'),
    shoeStyle: sanitizeShoeStyle(data.shoeStyle),
    gender: (data.gender as Gender) || 'neutral',
    faceStyle: clamp(Math.round(Number(data.faceStyle ?? 0)), 0, 4),
    hairStyle: (data.hairStyle as HairStyle) || 'fade',
    outfitStyle: (data.outfitStyle as OutfitStyle) || 'boubou',
    skinColor: clampHex(data.skinColor, '#7c4627'),
    hairColor: clampHex(data.hairColor, '#12100e'),
    outfitColor: clampHex(data.outfitColor, '#1d4ed8'),
    eyeColor: clampHex(data.eyeColor, '#1c1917'),
    ageYears: clamp(Number(data.ageYears ?? 0.25), 0, 10000),
    agingSpeed: (data.agingSpeed as AgingSpeed) || 'normal',
    x: decodeFirestoreCoord(data.x, 0),
    y: clamp(Number(data.y ?? 0), 0, 80),
    z: decodeFirestoreCoord(data.z, 12),
    yaw: normalizeYaw(Number(data.yaw ?? 0)),
    money: clamp(Number(data.money ?? 0), 0, 1_000_000_000),
    bankSavings: clamp(Number(data.bankSavings ?? 0), 0, 1_000_000_000),
    educationLevel: clamp(Math.round(Number(data.educationLevel ?? 0)), 0, 10),
    jobId: typeof data.jobId === 'string' ? data.jobId : null,
    businessName: typeof data.businessName === 'string' ? data.businessName : null,
    businessLevel: clamp(Math.round(Number(data.businessLevel ?? 0)), 0, 100),
    investments: clamp(Number(data.investments ?? 0), 0, 1_000_000_000),
    needs: sanitizeNeeds(data.needs as Partial<NeedsState> | undefined, lifeMode),
    inventory: Array.isArray(data.inventory) ? (data.inventory as CharacterData['inventory']).slice(0, 45) : [],
    properties: Array.isArray(data.properties) ? (data.properties as string[]).slice(0, 15) : [],
    vehicles: Array.isArray(data.vehicles) ? (data.vehicles as string[]).slice(0, 16) : [],
    drivingVehicleId: typeof data.drivingVehicleId === 'string' ? data.drivingVehicleId : null,
    spouseUserId: typeof data.spouseUid === 'string' ? data.spouseUid : null,
    spouseName: typeof data.spouseName === 'string' ? data.spouseName : null,
  };
}

export async function fetchCharacterOnce(uid: string): Promise<CharacterData | null> {
  const path = `characters/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'characters', uid));
    if (!snap.exists()) return null;
    return docToCharacter(snap.data() as Record<string, unknown>, uid);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createCharacterInFirestore(params: {
  user: User;
  name: string;
  familyName: string;
  lifeMode: LifeMode;
  photoUrl?: string | null;
  shoeColor?: string;
  shoeStyle?: ShoeStyle;
  gender: Gender;
  faceStyle: number;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  eyeColor: string;
}): Promise<CharacterData> {
  const uid = params.user.uid;
  const cleanName = params.name.trim().slice(0, 28);
  if (cleanName.length < 2) {
    throw new Error('Le nom du personnage doit contenir au moins 2 caractères.');
  }
  const origin =
    FAMILY_ORIGINS.find((f) => f.familyName === params.familyName) ?? FAMILY_ORIGINS[0];
  const username = deriveUsername(params.user);
  const needs = sanitizeNeeds(undefined, params.lifeMode);
  const startX = origin.housing === 'dur' ? -56 : -32;
  const startZ = -19;
  const cleanPhotoUrl = sanitizePhotoUrl(params.photoUrl ?? params.user.photoURL);
  const cleanShoeColor = clampHex(params.shoeColor, '#f8fafc');
  const cleanShoeStyle = sanitizeShoeStyle(params.shoeStyle);

  const payload = {
    uid,
    username,
    name: cleanName,
    familyName: origin.familyName,
    originNeighborhood: origin.neighborhood,
    lifeMode: params.lifeMode,
    schoolType: 'none' as SchoolTrack,
    housingType: origin.housing as HousingType,
    illness: null,
    generation: 1,
    isDeceased: false,
    deathReason: null,
    poseAction: 'auto' as PoseAction,
    photoUrl: cleanPhotoUrl,
    shoeColor: cleanShoeColor,
    shoeStyle: cleanShoeStyle,
    gender: params.gender,
    faceStyle: clamp(Math.round(params.faceStyle), 0, 4),
    hairStyle: params.hairStyle,
    outfitStyle: params.outfitStyle,
    skinColor: clampHex(params.skinColor, '#7c4627'),
    hairColor: clampHex(params.hairColor, '#12100e'),
    outfitColor: clampHex(params.outfitColor, '#1d4ed8'),
    eyeColor: clampHex(params.eyeColor, '#1c1917'),
    ageYears: 0.25,
    agingSpeed: 'normal' as AgingSpeed,
    x: startX,
    y: 0,
    z: startZ,
    yaw: 0,
    money: origin.starterMoney,
    bankSavings: 0,
    educationLevel: 0,
    jobId: null,
    businessName: null,
    businessLevel: 0,
    investments: 0,
    needs,
    inventory: [
      { id: 'to_sauce', name: 'Plat de Tô Sauce Gombo', category: 'food', quantity: 2 },
      { id: 'bissap', name: 'Jus de Bissap Glacé', category: 'drink', quantity: 2 },
    ],
    properties: [
      origin.housing === 'dur' ? 'Maison Familiale en Dur' : 'Concession Familiale en Banco',
    ],
    vehicles: [],
    drivingVehicleId: null,
    spouseUid: null,
    spouseName: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const charPath = `characters/${uid}`;
  try {
    await setDoc(doc(db, 'characters', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, charPath);
  }

  const txId = `tx_birth_${Date.now()}`;
  const txPath = `characters/${uid}/transactions/${txId}`;
  try {
    await setDoc(doc(db, 'characters', uid, 'transactions', txId), {
      uid,
      type: 'gift',
      amount: origin.starterMoney,
      description: `Cadeau de baptême — Famille ${origin.familyName}`,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, txPath);
  }

  const created = docToCharacter(payload, uid);
  await setOnlinePresence(created);
  return created;
}

async function addTransaction(
  uid: string,
  type: TransactionRecord['type'],
  amount: number,
  description: string,
): Promise<void> {
  const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `characters/${uid}/transactions/${txId}`;
  try {
    await setDoc(doc(db, 'characters', uid, 'transactions', txId), {
      uid,
      type,
      amount: Math.round(amount),
      description: description.trim().slice(0, 120) || 'Opération',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function syncCharacterProgressToFirestore(
  char: CharacterData,
  prevSavedAgeYears?: number,
): Promise<void> {
  const uid = char.userId;
  const path = `characters/${uid}`;
  const cleanNeeds = sanitizeNeeds(char.needs, char.lifeMode);
  const clampedAge = clamp(char.ageYears, 0, 10000);
  const clampedX = encodeFirestoreCoord(char.x);
  const clampedY = clamp(char.y, 0, 80);
  const clampedZ = encodeFirestoreCoord(char.z);
  const clampedYaw = normalizeYaw(char.yaw);

  try {
    await updateDoc(doc(db, 'characters', uid), {
      x: clampedX,
      y: clampedY,
      z: clampedZ,
      yaw: clampedYaw,
      ageYears: clampedAge,
      agingSpeed: char.agingSpeed in AGING_SPEED_MULTIPLIERS ? char.agingSpeed : 'normal',
      needs: cleanNeeds,
      illness: char.illness ? sanitizeIllness(char.illness) : null,
      isDeceased: Boolean(char.isDeceased),
      deathReason: char.deathReason ? char.deathReason.slice(0, 120) : null,
      poseAction: sanitizePoseAction(char.poseAction),
      outfitColor: clampHex(char.outfitColor, '#1d4ed8'),
      outfitStyle: char.outfitStyle,
      shoeColor: clampHex(char.shoeColor, '#f8fafc'),
      shoeStyle: sanitizeShoeStyle(char.shoeStyle),
      drivingVehicleId: char.drivingVehicleId ? char.drivingVehicleId.slice(0, 40) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  if (typeof prevSavedAgeYears === 'number' && clampedAge > prevSavedAgeYears) {
    const delta = Math.min(25, clampedAge - prevSavedAgeYears);
    if (delta > 0.001) {
      await growChildrenInFirestore(uid, delta);
    }
  }
}

export async function growChildrenInFirestore(uid: string, deltaYears: number): Promise<void> {
  const childrenPath = `characters/${uid}/children`;
  try {
    const q = query(collection(db, 'characters', uid, 'children'), where('uid', '==', uid));
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.forEach((docSnap) => {
      const currentAge = Number(docSnap.data().ageYears ?? 0);
      batch.update(docSnap.ref, {
        ageYears: clamp(currentAge + deltaYears, 0, 10000),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, childrenPath);
  }
}

export async function performActivityInFirestore(
  char: CharacterData,
  action: string,
  itemId?: string,
): Promise<{ character: CharacterData; feedback: string }> {
  const next: CharacterData = {
    ...char,
    needs: { ...char.needs },
    inventory: char.inventory.map((i) => ({ ...i })),
    properties: [...char.properties],
  };
  const stage = LIFE_STAGES[getLifeStage(next.ageYears, next.lifeMode)];
  let feedback = '';
  let txDelta = 0;
  let txDesc = '';

  switch (action) {
    case 'sleep':
      next.needs.sleep = 100;
      next.needs.energy = next.illness ? 65 : 100;
      next.needs.health = Math.min(100, next.needs.health + (next.housingType === 'dur' ? 16 : 10));
      feedback =
        next.housingType === 'dur'
          ? 'Nuit paisible dans votre maison en dur : Sommeil 100% & récupération renforcée.'
          : 'Repos réparateur dans la fraîcheur du banco : Sommeil 100%.';
      break;
    case 'shower':
      next.needs.hygiene = 100;
      next.needs.happiness = Math.min(100, next.needs.happiness + 10);
      feedback = 'Douche fraîche terminée ! Hygiène 100%.';
      break;
    case 'relax':
      next.needs.happiness = Math.min(100, next.needs.happiness + 24);
      next.needs.energy = Math.min(100, next.needs.energy + 12);
      next.poseAction = 'dance';
      feedback = 'Ambiance chaleureuse au Maquis Le Baobab : moral au beau fixe !';
      break;
    case 'pray':
      next.needs.happiness = Math.min(100, next.needs.happiness + 26);
      next.needs.energy = Math.min(100, next.needs.energy + 15);
      next.poseAction = 'sit';
      feedback = 'Moment de recueillement et de paix intérieure partagé.';
      break;
    case 'charity': {
      const gift = 2000;
      if (next.money < gift) throw new Error(`Fonds insuffisants (${formatFcfa(gift)} requis).`);
      next.money -= gift;
      next.needs.happiness = Math.min(100, next.needs.happiness + 30);
      txDelta = -gift;
      txDesc = 'Don communautaire (solidarité)';
      feedback = `Don de ${formatFcfa(gift)} effectué ! Bénédictions et +30 Bonheur.`;
      break;
    }
    case 'clinic_heal': {
      const illnessInfo = getIllnessDetails(next.illness);
      const cureCost = illnessInfo ? illnessInfo.cureCostFcfa : 1500;
      if (next.money < cureCost) {
        throw new Error(`Le soin au CSPS coûte ${formatFcfa(cureCost)}.`);
      }
      next.money -= cureCost;
      const hadIllness = next.illness?.name;
      next.illness = null;
      next.needs.health = 100;
      next.needs.energy = Math.min(100, next.needs.energy + 25);
      txDelta = -cureCost;
      txDesc = hadIllness ? `Traitement CSPS (${hadIllness})` : 'Bilan médical CSPS';
      feedback = hadIllness
        ? `Guéri de : ${hadIllness} au CSPS (-${formatFcfa(cureCost)}) !`
        : `Bilan médical complet effectué au CSPS (-${formatFcfa(cureCost)}).`;
      break;
    }
    case 'dine_restaurant': {
      const mealCost = 4500;
      if (next.money < mealCost) {
        throw new Error(`Le dîner au Restaurant Le Prestige coûte ${formatFcfa(mealCost)}.`);
      }
      next.money -= mealCost;
      next.needs.hunger = Math.min(100, next.needs.hunger + 65);
      next.needs.thirst = Math.min(100, next.needs.thirst + 40);
      next.needs.happiness = Math.min(100, next.needs.happiness + 32);
      next.poseAction = 'dine';
      txDelta = -mealCost;
      txDesc = 'Dîner au Restaurant Le Prestige';
      feedback = `Délicieux dîner au Restaurant Le Prestige (-${formatFcfa(mealCost)}) ! +65 Faim, +32 Bonheur.`;
      break;
    }
    case 'train_stadium':
      next.needs.happiness = Math.min(100, next.needs.happiness + 20);
      next.needs.health = Math.min(100, next.needs.health + 10);
      next.needs.energy = Math.max(0, next.needs.energy - 18);
      next.needs.hygiene = Math.max(0, next.needs.hygiene - 12);
      next.poseAction = 'work';
      feedback = 'Entraînement sportif au Stade Municipal terminé ! +20 Bonheur, +10 Santé.';
      break;
    case 'study':
    case 'study_public':
      if (!stage.canStudy) {
        throw new Error('Vous êtes encore un bébé (0-3 ans) pour aller à l’école.');
      }
      if (next.needs.energy < 15) {
        throw new Error('Énergie trop basse pour étudier. Reposez-vous d’abord.');
      }
      next.schoolType = next.schoolType === 'private' ? 'private' : 'public';
      next.educationLevel = Math.min(10, Math.round(next.educationLevel + 1));
      next.needs.energy = Math.max(0, next.needs.energy - 16);
      next.needs.hunger = Math.max(0, next.needs.hunger - 8);
      next.needs.happiness = Math.min(100, next.needs.happiness + 6);
      feedback = `Cours à l’École Publique terminé ! Niveau d'éducation : ${next.educationLevel}/10.`;
      break;
    case 'study_private': {
      if (!stage.canStudy) {
        throw new Error('Vous êtes encore un bébé (0-3 ans) pour aller à l’école.');
      }
      if (next.needs.energy < 15) {
        throw new Error('Énergie trop basse pour étudier. Reposez-vous d’abord.');
      }
      const tuition = 15000;
      if (next.money < tuition) {
        throw new Error(`Frais de scolarité de l’Institut Privé : ${formatFcfa(tuition)}.`);
      }
      next.money -= tuition;
      next.schoolType = 'private';
      next.educationLevel = Math.min(10, Math.round(next.educationLevel + 2));
      next.needs.energy = Math.max(0, next.needs.energy - 14);
      next.needs.hunger = Math.max(0, next.needs.hunger - 6);
      next.needs.happiness = Math.min(100, next.needs.happiness + 10);
      txDelta = -tuition;
      txDesc = 'Scolarité Institut Privé (+2 Niv. & bonus +25%)';
      feedback = `Cours d’excellence terminé (-${formatFcfa(tuition)}) ! Éducation ${next.educationLevel}/10 (bonus salaire +25%).`;
      break;
    }
    case 'consume': {
      const invIndex = next.inventory.findIndex((i) => i.id === itemId && i.quantity > 0);
      if (invIndex === -1) {
        throw new Error('Objet absent de votre inventaire.');
      }
      const catalogItem = SHOP_CATALOG.find((c) => c.id === itemId);
      const invItem = next.inventory[invIndex];
      if (invItem.category === 'clothing') {
        if (invItem.outfitColor) next.outfitColor = clampHex(invItem.outfitColor, next.outfitColor);
        if (invItem.outfitStyle) next.outfitStyle = invItem.outfitStyle;
        feedback = `Vous portez maintenant : ${invItem.name}.`;
      } else if (invItem.category === 'shoes') {
        if (invItem.shoeColor) next.shoeColor = clampHex(invItem.shoeColor, next.shoeColor ?? '#f8fafc');
        if (invItem.shoeStyle) next.shoeStyle = invItem.shoeStyle;
        feedback = `Chaussures équipées : ${invItem.name}.`;
      } else if (invItem.id === 'casque_moto') {
        feedback = 'Utilisez le bouton Casque Moto sur le HUD ou à moto pour le mettre / retirer.';
      } else {
        if (catalogItem?.curesIllness) {
          if (!next.illness && next.needs.health >= 99) {
            throw new Error('Vous êtes déjà en parfaite santé.');
          }
          const curedName = next.illness?.name;
          next.illness = null;
          next.needs.health = Math.min(100, next.needs.health + (catalogItem.healthRestore ?? 35));
          feedback = curedName
            ? `Traitement pris : vous êtes guéri de ${curedName} !`
            : `Premiers soins appliqués (+${catalogItem.healthRestore ?? 35} Santé).`;
        } else {
          if (catalogItem?.hungerRestore) {
            next.needs.hunger = Math.min(100, next.needs.hunger + catalogItem.hungerRestore);
          }
          if (catalogItem?.thirstRestore) {
            next.needs.thirst = Math.min(100, next.needs.thirst + catalogItem.thirstRestore);
          }
          if (catalogItem?.happinessRestore) {
            next.needs.happiness = Math.min(100, next.needs.happiness + catalogItem.happinessRestore);
          }
          if (catalogItem?.energyRestore) {
            next.needs.energy = Math.min(100, next.needs.energy + catalogItem.energyRestore);
          }
          if (catalogItem?.hygieneRestore) {
            next.needs.hygiene = Math.min(100, next.needs.hygiene + catalogItem.hygieneRestore);
          }
          if (catalogItem?.healthRestore) {
            next.needs.health = Math.min(100, next.needs.health + catalogItem.healthRestore);
          } else {
            next.needs.health = Math.min(100, next.needs.health + 4);
          }
          feedback = `Utilisé : ${invItem.name}.`;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) {
          next.inventory.splice(invIndex, 1);
        }
      }
      break;
    }
    default:
      throw new Error('Action inconnue.');
  }

  next.needs = sanitizeNeeds(next.needs, next.lifeMode);
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: next.money,
      educationLevel: next.educationLevel,
      schoolType: next.schoolType,
      illness: next.illness,
      poseAction: sanitizePoseAction(next.poseAction),
      needs: next.needs,
      inventory: next.inventory.slice(0, 45),
      outfitColor: next.outfitColor,
      outfitStyle: next.outfitStyle,
      shoeColor: clampHex(next.shoeColor, '#f8fafc'),
      shoeStyle: sanitizeShoeStyle(next.shoeStyle),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  if (txDelta !== 0) {
    await addTransaction(char.userId, 'purchase', txDelta, txDesc);
  }

  return { character: next, feedback };
}

export async function validateSchoolQuizInFirestore(params: {
  char: CharacterData;
  track: 'public' | 'private';
  score: number;
  total: number;
}): Promise<{ character: CharacterData; passed: boolean; feedback: string }> {
  const { char, track, score, total } = params;
  const stage = LIFE_STAGES[getLifeStage(char.ageYears, char.lifeMode)];
  if (!stage.canStudy) {
    throw new Error('Vous êtes encore un bébé (0-3 ans) pour passer un examen scolaire.');
  }
  if (char.needs.energy < 12) {
    throw new Error('Énergie trop basse pour passer l’examen. Reposez-vous d’abord.');
  }

  const next: CharacterData = {
    ...char,
    needs: { ...char.needs },
  };
  let txDelta = 0;
  let txDesc = '';
  if (track === 'private') {
    const tuition = 15000;
    if (next.money < tuition) {
      throw new Error(`Frais de scolarité de l’Institut Privé : ${formatFcfa(tuition)}.`);
    }
    next.money -= tuition;
    next.schoolType = 'private';
    txDelta = -tuition;
    txDesc = 'Scolarité & Examen Institut Privé';
  } else if (next.schoolType !== 'private') {
    next.schoolType = 'public';
  }

  const requiredScore = Math.ceil(total * 0.75);
  const passed = score >= requiredScore;
  if (passed) {
    const gain = track === 'private' ? 2 : 1;
    next.educationLevel = Math.min(10, Math.round(next.educationLevel + gain));
    next.needs.energy = Math.max(0, next.needs.energy - 14);
    next.needs.hunger = Math.max(0, next.needs.hunger - 6);
    next.needs.happiness = Math.min(100, next.needs.happiness + 12);
  } else {
    next.needs.energy = Math.max(0, next.needs.energy - 8);
    next.needs.happiness = Math.max(0, next.needs.happiness - 4);
  }

  next.needs = sanitizeNeeds(next.needs, next.lifeMode);
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: next.money,
      educationLevel: next.educationLevel,
      schoolType: next.schoolType,
      needs: next.needs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  if (txDelta !== 0) {
    await addTransaction(char.userId, 'purchase', txDelta, txDesc);
  }

  return {
    character: next,
    passed,
    feedback: passed
      ? `Examen réussi (${score}/${total}) ! Année validée : Niveau scolaire ${next.educationLevel}/10.`
      : `Score insuffisant (${score}/${total}, minimum ${requiredScore}). Révisez et repassez le quiz !`,
  };
}

export async function toggleLifeModeInFirestore(
  char: CharacterData,
  lifeMode: LifeMode,
): Promise<{ character: CharacterData; feedback: string }> {
  const nextNeeds = sanitizeNeeds(char.needs, lifeMode);
  const next = { ...char, lifeMode, needs: nextNeeds };
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      lifeMode,
      needs: nextNeeds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return {
    character: next,
    feedback:
      lifeMode === 'mortal'
        ? 'Mode Mortel activé : maladies et vieillesse sont réelles, avec héritage familial.'
        : 'Mode « Vie Éternelle » activé : votre personnage ne peut pas mourir.',
  };
}

export async function celebrateEventInFirestore(
  char: CharacterData,
  eventId: CulturalEventId,
): Promise<{ character: CharacterData; feedback: string }> {
  const ev = CULTURAL_EVENTS[eventId];
  if (char.money < ev.costFcfa) {
    throw new Error(`Budget requis pour ${ev.title} : ${formatFcfa(ev.costFcfa)}.`);
  }
  const nextMoney = char.money - ev.costFcfa;
  const nextNeeds = sanitizeNeeds(
    {
      ...char.needs,
      happiness: char.needs.happiness + ev.happinessBoost,
      hunger: Math.min(100, char.needs.hunger + 15),
    },
    char.lifeMode,
  );
  const next: CharacterData = {
    ...char,
    money: nextMoney,
    needs: nextNeeds,
    poseAction: eventId === 'funeral' ? 'sit' : 'dance',
  };
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: nextMoney,
      needs: nextNeeds,
      poseAction: next.poseAction,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'gift', -ev.costFcfa, ev.title);
  await sendGlobalChatMessage(next, `Célèbre : ${ev.title} !`);

  return {
    character: next,
    feedback: `${ev.title} célébré (-${formatFcfa(ev.costFcfa)}) ! +${ev.happinessBoost} Bonheur.`,
  };
}

export async function applyJobInFirestore(
  char: CharacterData,
  jobId: string,
): Promise<{ character: CharacterData; feedback: string }> {
  const job = JOBS.find((j) => j.id === jobId);
  if (!job) throw new Error('Métier introuvable.');
  if (char.ageYears < job.minAge) throw new Error(`Âge minimum requis : ${job.minAge} ans.`);
  if (char.educationLevel < job.minEducation) {
    throw new Error(`Niveau d'éducation requis : ${job.minEducation}/10.`);
  }

  const next = { ...char, jobId: job.id };
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      jobId: job.id,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return {
    character: next,
    feedback: `Félicitations ! Vous exercez désormais le métier de ${job.title}.`,
  };
}

export async function workShiftInFirestore(
  char: CharacterData,
): Promise<{ character: CharacterData; feedback: string }> {
  const stage = LIFE_STAGES[getLifeStage(char.ageYears, char.lifeMode)];
  if (!stage.canWork) throw new Error('Vous devez avoir au moins 13 ans pour travailler.');
  const job = JOBS.find((j) => j.id === char.jobId);
  if (!job) throw new Error('Choisissez d’abord un métier à la Caisse & Tontine.');
  if (char.illness && (job.id === 'agriculteur' || job.id === 'taximan_moto' || job.id === 'mecanicien')) {
    throw new Error(
      `Maladie active (${char.illness.name}) : soignez-vous au CSPS avant ce travail physique !`,
    );
  }
  if (char.needs.energy < job.energyCost) {
    throw new Error('Pas assez d’énergie pour travailler. Dormez ou prenez un café Touba !');
  }

  const basePay = job.payPerShift + char.educationLevel * 1500;
  const privateBonus = char.schoolType === 'private' ? Math.round(basePay * 0.25) : 0;
  const illnessPenalty = char.illness ? Math.round((basePay + privateBonus) * 0.3) : 0;
  const salary = Math.max(1000, basePay + privateBonus - illnessPenalty);

  const nextNeeds = sanitizeNeeds(
    {
      ...char.needs,
      energy: char.needs.energy - job.energyCost,
      hunger: char.needs.hunger - 12,
      thirst: char.needs.thirst - 14,
      hygiene: char.needs.hygiene - 10,
    },
    char.lifeMode,
  );
  const nextMoney = clamp(char.money + salary, 0, 1_000_000_000);

  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: nextMoney,
      needs: nextNeeds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'salary', salary, `Salaire : ${job.title}`);

  return {
    character: { ...char, money: nextMoney, needs: nextNeeds },
    feedback: `Service accompli ! +${formatFcfa(salary)} versés${privateBonus > 0 ? ' (dont prime Institut Privé)' : ''}.`,
  };
}

export async function completePhysicalWorkMissionInFirestore(
  char: CharacterData,
): Promise<{ character: CharacterData; feedback: string; salary: number }> {
  const stage = LIFE_STAGES[getLifeStage(char.ageYears, char.lifeMode)];
  if (!stage.canWork) throw new Error('Vous devez avoir au moins 13 ans pour travailler.');
  const job = JOBS.find((j) => j.id === char.jobId);
  if (!job) throw new Error('Choisissez d’abord un métier à la Caisse & Tontine.');
  if (char.needs.energy < Math.min(10, job.energyCost)) {
    throw new Error('Pas assez d’énergie pour terminer votre tâche physique.');
  }

  const basePay = job.payPerShift + char.educationLevel * 1500;
  const privateBonus = char.schoolType === 'private' ? Math.round(basePay * 0.25) : 0;
  const illnessPenalty = char.illness ? Math.round((basePay + privateBonus) * 0.3) : 0;
  const salary = Math.max(1000, basePay + privateBonus - illnessPenalty);

  const nextNeeds = sanitizeNeeds(
    {
      ...char.needs,
      energy: char.needs.energy - job.energyCost,
      hunger: char.needs.hunger - 14,
      thirst: char.needs.thirst - 14,
      hygiene: char.needs.hygiene - 12,
    },
    char.lifeMode,
  );
  const nextMoney = clamp(char.money + salary, 0, 1_000_000_000);

  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: nextMoney,
      needs: nextNeeds,
      poseAction: 'auto',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'salary', salary, `Travail physique : ${job.title}`);

  return {
    character: { ...char, money: nextMoney, needs: nextNeeds, poseAction: 'auto' },
    salary,
    feedback: `Mission de terrain (${job.title}) terminée ! +${formatFcfa(salary)} gagnés${privateBonus > 0 ? ' (bonus Institut Privé inclus)' : ''}.`,
  };
}

export async function buyItemInFirestore(
  char: CharacterData,
  itemId: string,
): Promise<{ character: CharacterData; feedback: string }> {
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) throw new Error('Article introuvable.');
  if (char.money < item.price) throw new Error(`Fonds insuffisants (${formatFcfa(item.price)} requis).`);

  const next: CharacterData = {
    ...char,
    inventory: char.inventory.map((i) => ({ ...i })),
    properties: [...char.properties],
    vehicles: [...char.vehicles],
  };

  if (item.category === 'property') {
    if (next.properties.includes(item.name)) {
      throw new Error('Vous possédez déjà cette propriété.');
    }
    if (next.properties.length >= 15) {
      throw new Error('Limite maximale de 15 propriétés atteinte.');
    }
    next.properties.push(item.name.slice(0, 60));
    if (item.housingUpgrade) {
      next.housingType = item.housingUpgrade;
    }
  } else if (item.category === 'vehicle') {
    if (next.vehicles.includes(item.id)) {
      throw new Error('Vous possédez déjà ce véhicule.');
    }
    if (next.vehicles.length >= 16) {
      throw new Error('Limite maximale de 16 véhicules atteinte.');
    }
    next.vehicles.push(item.id.slice(0, 40));
    next.drivingVehicleId = item.id.slice(0, 40);
  } else if (item.category === 'clothing') {
    if (!next.inventory.some((i) => i.id === item.id)) {
      if (next.inventory.length >= 45) throw new Error('Inventaire plein (45 max).');
      next.inventory.push({
        id: item.id,
        name: item.name,
        category: 'clothing',
        quantity: 1,
        outfitColor: item.outfitColor,
        outfitStyle: item.outfitStyle,
      });
    }
    if (item.outfitColor) next.outfitColor = clampHex(item.outfitColor, next.outfitColor);
    if (item.outfitStyle) next.outfitStyle = item.outfitStyle;
  } else if (item.category === 'shoes') {
    if (!next.inventory.some((i) => i.id === item.id)) {
      if (next.inventory.length >= 45) throw new Error('Inventaire plein (45 max).');
      next.inventory.push({
        id: item.id,
        name: item.name,
        category: 'shoes',
        quantity: 1,
        shoeColor: item.shoeColor,
        shoeStyle: item.shoeStyle,
      });
    }
    if (item.shoeColor) next.shoeColor = clampHex(item.shoeColor, next.shoeColor ?? '#f8fafc');
    if (item.shoeStyle) next.shoeStyle = item.shoeStyle;
  } else {
    const existing = next.inventory.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      if (next.inventory.length >= 45) throw new Error('Inventaire plein (45 max).');
      next.inventory.push({
        id: item.id,
        name: item.name,
        category: item.category,
        quantity: 1,
      });
    }
  }

  next.money = clamp(next.money - item.price, 0, 1_000_000_000);
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: next.money,
      housingType: next.housingType,
      inventory: next.inventory,
      properties: next.properties,
      vehicles: next.vehicles,
      drivingVehicleId: next.drivingVehicleId,
      outfitColor: next.outfitColor,
      outfitStyle: next.outfitStyle,
      shoeColor: clampHex(next.shoeColor, '#f8fafc'),
      shoeStyle: sanitizeShoeStyle(next.shoeStyle),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'purchase', -item.price, `Achat : ${item.name}`);

  return {
    character: next,
    feedback: `Achat confirmé : ${item.name} (-${formatFcfa(item.price)}).`,
  };
}

export async function payChargeInFirestore(
  char: CharacterData,
  amountFcfa: number,
  description: string,
): Promise<{ character: CharacterData; feedback: string }> {
  const cost = Math.max(0, Math.round(amountFcfa));
  const totalAvailable = char.money + char.bankSavings;
  if (totalAvailable < cost) {
    throw new Error(`Fonds insuffisants (${formatFcfa(cost)} requis entre portefeuille et épargne).`);
  }

  let nextMoney = char.money;
  let nextBank = char.bankSavings;
  if (nextMoney >= cost) {
    nextMoney -= cost;
  } else {
    const remainder = cost - nextMoney;
    nextMoney = 0;
    nextBank = Math.max(0, nextBank - remainder);
  }

  const next: CharacterData = {
    ...char,
    money: clamp(nextMoney, 0, 1_000_000_000),
    bankSavings: clamp(nextBank, 0, 1_000_000_000),
  };

  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: next.money,
      bankSavings: next.bankSavings,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  if (cost > 0) {
    await addTransaction(char.userId, 'purchase', -cost, description);
  }

  return {
    character: next,
    feedback: `Paiement réglé : ${description} (-${formatFcfa(cost)}).`,
  };
}

export async function mechanicHelperShiftInFirestore(
  char: CharacterData,
  billAmount: number,
): Promise<{ character: CharacterData; feedback: string }> {
  const nextNeeds = sanitizeNeeds(
    {
      ...char.needs,
      energy: Math.max(5, char.needs.energy - 18),
      hygiene: Math.max(5, char.needs.hygiene - 15),
    },
    char.lifeMode,
  );
  const next: CharacterData = {
    ...char,
    money: 0,
    needs: nextNeeds,
  };
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: 0,
      needs: nextNeeds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(
    char.userId,
    'purchase',
    -Math.min(billAmount, Math.round(char.money)),
    `Travail compensatoire atelier mécanicien (Facture ${formatFcfa(billAmount)})`,
  );
  return {
    character: next,
    feedback: `Vous avez aidé le mécanicien à l'atelier pour solder la facture de ${formatFcfa(billAmount)}.`,
  };
}

export async function bankActionInFirestore(
  char: CharacterData,
  mode: 'deposit' | 'withdraw' | 'invest' | 'harvest_investments',
  amount?: number,
): Promise<{ character: CharacterData; feedback: string }> {
  const next = { ...char };
  let feedback = '';
  let txAmount = 0;
  let txDesc = '';

  if (mode === 'harvest_investments') {
    if (next.investments <= 0) throw new Error('Aucun capital investi dans la tontine.');
    const yieldPct = 0.08 + Math.random() * 0.14;
    const profit = Math.round(next.investments * yieldPct);
    const total = next.investments + profit;
    next.investments = 0;
    next.money = clamp(next.money + total, 0, 1_000_000_000);
    txAmount = total;
    txDesc = `Part de Tontine encaissée (+${formatFcfa(profit)} gain)`;
    feedback = `Tontine encaissée : +${formatFcfa(total)} (dont +${formatFcfa(profit)} de gain).`;
  } else {
    const val = Math.floor(Number(amount));
    if (!Number.isFinite(val) || val <= 0) throw new Error('Montant invalide.');
    if (mode === 'deposit') {
      if (next.money < val) throw new Error('Fonds insuffisants.');
      next.money -= val;
      next.bankSavings = clamp(next.bankSavings + val, 0, 1_000_000_000);
      txAmount = -val;
      txDesc = `Dépôt Mobile Money / Épargne (+${formatFcfa(val)})`;
      feedback = `${formatFcfa(val)} déposés sur votre compte épargne.`;
    } else if (mode === 'withdraw') {
      if (next.bankSavings < val) throw new Error('Épargne insuffisante.');
      next.bankSavings -= val;
      next.money = clamp(next.money + val, 0, 1_000_000_000);
      txAmount = val;
      txDesc = 'Retrait épargne / Mobile Money';
      feedback = `${formatFcfa(val)} retirés vers votre portefeuille.`;
    } else if (mode === 'invest') {
      if (next.money < val) throw new Error('Fonds insuffisants.');
      next.money -= val;
      next.investments = clamp(next.investments + val, 0, 1_000_000_000);
      txAmount = -val;
      txDesc = 'Cotisation Tontine & Microfinance';
      feedback = `${formatFcfa(val)} placés dans la tontine !`;
    } else {
      throw new Error('Opération bancaire invalide.');
    }
  }

  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: next.money,
      bankSavings: next.bankSavings,
      investments: next.investments,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'investment', txAmount, txDesc);

  return { character: next, feedback };
}

export async function businessActionInFirestore(
  char: CharacterData,
  mode: 'create' | 'collect' | 'upgrade',
  businessName?: string,
): Promise<{ character: CharacterData; feedback: string }> {
  if (char.ageYears < 18) {
    throw new Error('Vous devez être majeur (18+ ans) pour gérer un commerce.');
  }

  const next: CharacterData = { ...char, needs: { ...char.needs } };
  let feedback = '';
  let txAmount = 0;
  let txDesc = '';

  if (mode === 'create') {
    if (next.businessName) throw new Error('Vous dirigez déjà un commerce.');
    const cleanName = (businessName || '').trim().slice(0, 32);
    if (cleanName.length < 3) {
      throw new Error('Nom de commerce invalide (3 à 32 caractères).');
    }
    const cost = 100000;
    if (next.money < cost) throw new Error(`Capital de départ requis : ${formatFcfa(cost)}.`);
    next.money -= cost;
    next.businessName = cleanName;
    next.businessLevel = 1;
    txAmount = -cost;
    txDesc = `Ouverture commerce : ${cleanName}`;
    feedback = `Commerce "${cleanName}" ouvert avec succès !`;
  } else if (mode === 'collect') {
    if (!next.businessName) throw new Error('Ouvrez d’abord un commerce ou atelier.');
    if (next.needs.energy < 15) {
      throw new Error('Énergie trop basse pour gérer votre commerce.');
    }
    const revenue = 22000 * next.businessLevel + next.educationLevel * 3000;
    next.money = clamp(next.money + revenue, 0, 1_000_000_000);
    next.needs.energy = Math.max(0, next.needs.energy - 15);
    txAmount = revenue;
    txDesc = `Recettes de ${next.businessName}`;
    feedback = `${next.businessName} a rapporté +${formatFcfa(revenue)} !`;
  } else if (mode === 'upgrade') {
    if (!next.businessName) throw new Error('Ouvrez d’abord un commerce.');
    const upgradeCost = 85000 * next.businessLevel;
    if (next.money < upgradeCost) throw new Error(`Coût d’agrandissement : ${formatFcfa(upgradeCost)}.`);
    next.money -= upgradeCost;
    next.businessLevel = clamp(Math.round(next.businessLevel + 1), 1, 100);
    txAmount = -upgradeCost;
    txDesc = `Extension ${next.businessName} (Niv.${next.businessLevel})`;
    feedback = `${next.businessName} passe au niveau ${next.businessLevel} !`;
  } else {
    throw new Error('Action commerce invalide.');
  }

  next.needs = sanitizeNeeds(next.needs, next.lifeMode);
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      money: next.money,
      businessName: next.businessName,
      businessLevel: next.businessLevel,
      needs: next.needs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'business', txAmount, txDesc);

  return { character: next, feedback };
}

export async function haveChildInFirestore(
  char: CharacterData,
  childName: string,
): Promise<{ character: CharacterData; feedback: string }> {
  if (char.ageYears < 18) {
    throw new Error('Vous devez avoir au moins 18 ans pour fonder une famille.');
  }
  const cleanName = childName.trim().slice(0, 24);
  if (cleanName.length < 2) {
    throw new Error('Prénom de l’enfant invalide (2 à 24 caractères).');
  }

  const childId = `child_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const childPath = `characters/${char.userId}/children/${childId}`;
  try {
    await setDoc(doc(db, 'characters', char.userId, 'children', childId), {
      uid: char.userId,
      partnerUid: char.spouseUserId || null,
      name: cleanName,
      ageYears: 0.1,
      skinColor: clampHex(char.skinColor, '#7c4627'),
      hairColor: clampHex(char.hairColor, '#12100e'),
      outfitColor: '#f59e0b',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, childPath);
  }

  const nextNeeds = sanitizeNeeds(
    {
      ...char.needs,
      happiness: char.needs.happiness + 25,
    },
    char.lifeMode,
  );
  const charPath = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      needs: nextNeeds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, charPath);
  }

  return {
    character: { ...char, needs: nextNeeds },
    feedback: `Baptême heureux de ${cleanName} ! Votre enfant grandira avec votre lignée.`,
  };
}

export async function nurtureChildInFirestore(
  char: CharacterData,
): Promise<{ character: CharacterData; feedback: string }> {
  await growChildrenInFirestore(char.userId, 0.5);
  const nextNeeds = sanitizeNeeds(
    {
      ...char.needs,
      happiness: char.needs.happiness + 12,
      energy: char.needs.energy - 8,
    },
    char.lifeMode,
  );

  const charPath = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      needs: nextNeeds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, charPath);
  }

  return {
    character: { ...char, needs: nextNeeds },
    feedback: 'Moment précieux passé avec vos enfants : ils grandissent et s’épanouissent !',
  };
}

export async function inheritCharacterInFirestore(params: {
  char: CharacterData;
  heirChild: ChildRecord | null;
  newNameIfNoChild?: string;
}): Promise<{ character: CharacterData; feedback: string }> {
  const { char, heirChild, newNameIfNoChild } = params;
  const inheritedRatio = heirChild ? 1.0 : 0.6;
  const nextMoney = Math.round((char.money + char.bankSavings + char.investments) * inheritedRatio);
  const heirName = heirChild
    ? heirChild.name
    : (newNameIfNoChild?.trim().slice(0, 28) || `Jeune ${char.familyName}`);
  const heirAge = heirChild ? Math.max(4, Math.min(28, heirChild.ageYears)) : 16;
  const nextGen = char.generation + 1;
  const freshNeeds = sanitizeNeeds(undefined, char.lifeMode);

  const charPath = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      name: heirName,
      ageYears: heirAge,
      generation: nextGen,
      isDeceased: false,
      deathReason: null,
      illness: null,
      money: nextMoney,
      bankSavings: 0,
      investments: 0,
      educationLevel: heirAge >= 18 ? 2 : 1,
      jobId: null,
      spouseUid: null,
      spouseName: null,
      needs: freshNeeds,
      poseAction: 'auto',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, charPath);
  }

  if (heirChild) {
    try {
      await deleteDoc(doc(db, 'characters', char.userId, 'children', heirChild.id));
    } catch {
      // Optional cleanup
    }
  }

  await addTransaction(
    char.userId,
    'gift',
    nextMoney,
    `Héritage Génération ${nextGen} (${heirName})`,
  );

  const nextChar: CharacterData = {
    ...char,
    name: heirName,
    ageYears: heirAge,
    generation: nextGen,
    isDeceased: false,
    deathReason: null,
    illness: null,
    money: nextMoney,
    bankSavings: 0,
    investments: 0,
    educationLevel: heirAge >= 18 ? 2 : 1,
    jobId: null,
    spouseUserId: null,
    spouseName: null,
    needs: freshNeeds,
    poseAction: 'auto',
  };

  return {
    character: nextChar,
    feedback: `Génération ${nextGen} : ${heirName} reprend le flambeau avec ${formatFcfa(nextMoney)} et les biens familiaux !`,
  };
}

// --- MULTIPLAYER PRESENCE, CHAT, DMs, LOCATION SHARES & WEBRTC ---

const presenceInitializedUids = new Set<string>();
const presenceInitPromises = new Map<string, Promise<void>>();

export async function setOnlinePresence(char: CharacterData): Promise<void> {
  const uid = char.userId;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const inflight = presenceInitPromises.get(uid);
  if (inflight) {
    return inflight;
  }

  const path = `presence/${uid}`;
  const presenceRef = doc(db, 'presence', uid);
  const run = (async () => {
    try {
      const existing = await getDoc(presenceRef);
      if (existing.exists()) {
        await updateDoc(presenceRef, {
          name: char.name.slice(0, 28),
          photoUrl: sanitizePhotoUrl(char.photoUrl),
          x: encodeFirestoreCoord(char.x),
          y: clamp(char.y, 0, 80),
          z: encodeFirestoreCoord(char.z),
          yaw: normalizeYaw(char.yaw),
          speed: 0,
          isJumping: false,
          poseAction: sanitizePoseAction(char.poseAction),
          ageYears: clamp(char.ageYears, 0, 10000),
          outfitColor: clampHex(char.outfitColor, '#1d4ed8'),
          outfitStyle: char.outfitStyle,
          shoeColor: clampHex(char.shoeColor, '#f8fafc'),
          shoeStyle: sanitizeShoeStyle(char.shoeStyle),
          drivingVehicleId: char.drivingVehicleId ? char.drivingVehicleId.slice(0, 40) : null,
          isOnline: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(presenceRef, {
          uid,
          username: char.username.slice(0, 32),
          name: char.name.slice(0, 28),
          photoUrl: sanitizePhotoUrl(char.photoUrl),
          shoeColor: clampHex(char.shoeColor, '#f8fafc'),
          shoeStyle: sanitizeShoeStyle(char.shoeStyle),
          gender: char.gender,
          faceStyle: clamp(Math.round(char.faceStyle), 0, 4),
          hairStyle: char.hairStyle,
          outfitStyle: char.outfitStyle,
          skinColor: clampHex(char.skinColor, '#7c4627'),
          hairColor: clampHex(char.hairColor, '#12100e'),
          outfitColor: clampHex(char.outfitColor, '#1d4ed8'),
          eyeColor: clampHex(char.eyeColor, '#1c1917'),
          ageYears: clamp(char.ageYears, 0, 10000),
          x: encodeFirestoreCoord(char.x),
          y: clamp(char.y, 0, 80),
          z: encodeFirestoreCoord(char.z),
          yaw: normalizeYaw(char.yaw),
          speed: 0,
          isJumping: false,
          poseAction: sanitizePoseAction(char.poseAction),
          drivingVehicleId: char.drivingVehicleId ? char.drivingVehicleId.slice(0, 40) : null,
          isOnline: true,
          lastMessage: null,
          lastMessageAt: null,
          updatedAt: serverTimestamp(),
        });
      }
      presenceInitializedUids.add(uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      presenceInitPromises.delete(uid);
    }
  })();

  presenceInitPromises.set(uid, run);
  return run;
}

export async function updatePresenceMovement(
  uid: string,
  state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    speed: number;
    isJumping: boolean;
    poseAction?: PoseAction;
    ageYears?: number;
    outfitColor?: string;
    outfitStyle?: OutfitStyle;
    shoeColor?: string;
    shoeStyle?: ShoeStyle;
    drivingVehicleId?: string | null;
  },
  fallbackChar?: CharacterData,
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const inflight = presenceInitPromises.get(uid);
  if (inflight) {
    await inflight;
  } else if (!presenceInitializedUids.has(uid)) {
    if (fallbackChar) {
      await setOnlinePresence(fallbackChar);
    } else {
      return;
    }
  }

  const path = `presence/${uid}`;
  const patch: Record<string, unknown> = {
    x: encodeFirestoreCoord(state.x),
    y: clamp(state.y, 0, 80),
    z: encodeFirestoreCoord(state.z),
    yaw: normalizeYaw(state.yaw),
    speed: clamp(state.speed, 0, 85),
    isJumping: Boolean(state.isJumping),
    isOnline: true,
    updatedAt: serverTimestamp(),
  };
  if (state.poseAction) {
    patch.poseAction = sanitizePoseAction(state.poseAction);
  }
  if (typeof state.ageYears === 'number') {
    patch.ageYears = clamp(state.ageYears, 0, 10000);
  }
  if (typeof state.outfitColor === 'string') {
    patch.outfitColor = clampHex(state.outfitColor, '#1d4ed8');
  }
  if (state.outfitStyle) {
    patch.outfitStyle = state.outfitStyle;
  }
  if (typeof state.shoeColor === 'string') {
    patch.shoeColor = clampHex(state.shoeColor, '#f8fafc');
  }
  if (state.shoeStyle) {
    patch.shoeStyle = sanitizeShoeStyle(state.shoeStyle);
  }
  if (state.drivingVehicleId !== undefined) {
    patch.drivingVehicleId = state.drivingVehicleId ? state.drivingVehicleId.slice(0, 40) : null;
  }
  try {
    await updateDoc(doc(db, 'presence', uid), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function setOfflinePresence(uid: string): Promise<void> {
  const inflight = presenceInitPromises.get(uid);
  if (inflight) {
    try {
      await inflight;
    } catch {
      // Ignore
    }
  }
  presenceInitializedUids.delete(uid);
  try {
    const snap = await getDoc(doc(db, 'presence', uid));
    if (!snap.exists()) return;
    await updateDoc(doc(db, 'presence', uid), {
      isOnline: false,
      speed: 0,
      isJumping: false,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best-effort offline marker
  }
}

export async function sendGlobalChatMessage(
  char: CharacterData,
  message: string,
): Promise<void> {
  const trimmed = message.trim().slice(0, 240);
  if (!trimmed) return;
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const msgPath = `chatMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'chatMessages', messageId), {
      uid: char.userId,
      senderName: char.name.slice(0, 28),
      channel: 'global',
      message: trimmed,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, msgPath);
  }

  if (!presenceInitializedUids.has(char.userId)) {
    await setOnlinePresence(char);
  }
  const presencePath = `presence/${char.userId}`;
  try {
    await updateDoc(doc(db, 'presence', char.userId), {
      lastMessage: trimmed,
      lastMessageAt: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, presencePath);
  }
}

export async function sendPrivateMessage(params: {
  fromChar: CharacterData;
  toUid: string;
  message: string;
}): Promise<void> {
  const trimmed = params.message.trim().slice(0, 240);
  if (!trimmed) return;
  if (params.toUid === params.fromChar.userId) return;
  const msgId = `pm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `privateMessages/${msgId}`;
  try {
    await setDoc(doc(db, 'privateMessages', msgId), {
      fromUid: params.fromChar.userId,
      toUid: params.toUid,
      fromName: params.fromChar.name.slice(0, 28),
      message: trimmed,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function shareLocationPin(params: {
  fromChar: CharacterData;
  toUid: string; // 'all' or friend uid
  label: string;
}): Promise<void> {
  const shareId = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `locationShares/${shareId}`;
  try {
    await setDoc(doc(db, 'locationShares', shareId), {
      fromUid: params.fromChar.userId,
      fromName: params.fromChar.name.slice(0, 28),
      toUid: params.toUid || 'all',
      label: params.label.trim().slice(0, 64) || 'Position partagée',
      x: encodeFirestoreCoord(params.fromChar.x),
      z: encodeFirestoreCoord(params.fromChar.z),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteLocationShare(shareId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'locationShares', shareId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `locationShares/${shareId}`);
  }
}

export async function sendSocialInviteInFirestore(params: {
  fromChar: CharacterData;
  targetPlayer: RemotePlayerState;
  kind: 'friend' | 'romance' | 'marry' | 'restaurant';
}): Promise<string> {
  const { fromChar, targetPlayer, kind } = params;
  if (targetPlayer.userId === fromChar.userId) {
    throw new Error('Action invalide sur vous-même.');
  }
  if (kind === 'marry') {
    if (fromChar.ageYears < 18 || targetPlayer.ageYears < 18) {
      throw new Error('Le mariage est autorisé uniquement à partir de 18 ans.');
    }
    if (fromChar.gender === 'masculine' && targetPlayer.gender === 'masculine') {
      throw new Error('Le mariage entre deux hommes n’est pas autorisé.');
    }
  } else if (kind === 'romance' && (fromChar.ageYears < 18 || targetPlayer.ageYears < 18)) {
    throw new Error(
      'Les deux joueurs doivent avoir au moins 18 ans pour une relation amoureuse.',
    );
  }

  const inviteId = `inv_${fromChar.userId.slice(0, 12)}_${targetPlayer.userId.slice(0, 12)}_${Date.now()}`;
  const path = `socialInvites/${inviteId}`;
  try {
    await setDoc(doc(db, 'socialInvites', inviteId), {
      fromUid: fromChar.userId,
      toUid: targetPlayer.userId,
      fromName: fromChar.name.slice(0, 28),
      toName: targetPlayer.name.slice(0, 28),
      kind,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  if (kind === 'restaurant') {
    return `Invitation à dîner au Restaurant Le Prestige envoyée à ${targetPlayer.name}.`;
  }
  return `Invitation envoyée à ${targetPlayer.name}.`;
}

async function applyRelationshipSide(params: {
  ownerUid: string;
  targetUid: string;
  targetName: string;
  kind: 'friend' | 'romance' | 'marry' | 'restaurant';
}): Promise<void> {
  const relPath = `characters/${params.ownerUid}/relationships/${params.targetUid}`;
  const relRef = doc(db, 'characters', params.ownerUid, 'relationships', params.targetUid);
  let finalStatus: RelationshipRecord['status'] =
    params.kind === 'marry' ? 'married' : params.kind === 'romance' ? 'romance' : 'friend';
  const delta =
    params.kind === 'marry'
      ? 40
      : params.kind === 'romance'
      ? 25
      : params.kind === 'restaurant'
      ? 18
      : 20;

  try {
    const existing = await getDoc(relRef);
    const prevAffection = existing.exists() ? Number(existing.data().affection ?? 0) : 0;
    const prevStatus = existing.exists()
      ? (existing.data().status as RelationshipRecord['status'])
      : null;
    if (params.kind === 'restaurant' && (prevStatus === 'romance' || prevStatus === 'married')) {
      finalStatus = prevStatus;
    }
    const nextAffection = clamp(Math.round(prevAffection + delta), 0, 100);

    if (existing.exists()) {
      await updateDoc(relRef, {
        targetName: params.targetName.slice(0, 28),
        status: finalStatus,
        affection: nextAffection,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(relRef, {
        uid: params.ownerUid,
        targetUid: params.targetUid,
        targetName: params.targetName.slice(0, 28),
        status: finalStatus,
        affection: nextAffection,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, relPath);
  }

  if (finalStatus === 'married') {
    const charPath = `characters/${params.ownerUid}`;
    try {
      await updateDoc(doc(db, 'characters', params.ownerUid), {
        spouseUid: params.targetUid,
        spouseName: params.targetName.slice(0, 28),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, charPath);
    }
  }
}

export async function respondSocialInviteInFirestore(params: {
  myUid: string;
  inviteId: string;
  fromUid: string;
  fromName: string;
  kind: 'friend' | 'romance' | 'marry' | 'restaurant';
  accept: boolean;
  myAgeYears?: number;
  myGender?: Gender;
  fromGender?: Gender;
}): Promise<string | null> {
  let effectiveAccept = params.accept;
  let refusalReason = '';
  if (effectiveAccept && params.kind === 'marry') {
    if (typeof params.myAgeYears === 'number' && params.myAgeYears < 18) {
      effectiveAccept = false;
      refusalReason = 'Mariage impossible avant 18 ans.';
    } else if (params.myGender === 'masculine' && params.fromGender === 'masculine') {
      effectiveAccept = false;
      refusalReason = 'Le mariage entre deux hommes n’est pas autorisé.';
    }
  }

  const invitePath = `socialInvites/${params.inviteId}`;
  try {
    await updateDoc(doc(db, 'socialInvites', params.inviteId), {
      status: effectiveAccept ? 'accepted' : 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, invitePath);
  }

  if (!effectiveAccept) return refusalReason || 'Invitation refusée.';

  await applyRelationshipSide({
    ownerUid: params.myUid,
    targetUid: params.fromUid,
    targetName: params.fromName,
    kind: params.kind,
  });

  if (params.kind === 'marry') return `Mariage célébré avec ${params.fromName} !`;
  if (params.kind === 'romance') return `Vous êtes maintenant en couple avec ${params.fromName}.`;
  if (params.kind === 'restaurant') {
    return `Dîner au Restaurant Le Prestige avec ${params.fromName} !`;
  }
  return `Vous êtes désormais ami(e) avec ${params.fromName} !`;
}

export async function completeAcceptedSocialInviteInFirestore(params: {
  myUid: string;
  inviteId: string;
  toUid: string;
  toName: string;
  kind: 'friend' | 'romance' | 'marry' | 'restaurant';
}): Promise<string> {
  await applyRelationshipSide({
    ownerUid: params.myUid,
    targetUid: params.toUid,
    targetName: params.toName,
    kind: params.kind,
  });

  const invitePath = `socialInvites/${params.inviteId}`;
  try {
    await updateDoc(doc(db, 'socialInvites', params.inviteId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, invitePath);
  }

  if (params.kind === 'marry') return `Mariage célébré avec ${params.toName} !`;
  if (params.kind === 'romance') return `Vous êtes maintenant en couple avec ${params.toName}.`;
  if (params.kind === 'restaurant') return `${params.toName} a accepté votre dîner au Restaurant Le Prestige !`;
  return `Vous êtes désormais ami(e) avec ${params.toName} !`;
}

// --- WEBRTC CALL SIGNALING ---

export async function createCallSignal(params: {
  callerUid: string;
  calleeUid: string;
  callerName: string;
  calleeName: string;
  callType: 'audio' | 'video';
  offerSdp: string;
}): Promise<string> {
  const callId = `call_${params.callerUid.slice(0, 10)}_${params.calleeUid.slice(0, 10)}_${Date.now()}`;
  const path = `callSignals/${callId}`;
  try {
    await setDoc(doc(db, 'callSignals', callId), {
      callerUid: params.callerUid,
      calleeUid: params.calleeUid,
      callerName: params.callerName.slice(0, 28),
      calleeName: params.calleeName.slice(0, 28),
      callType: params.callType,
      status: 'ringing',
      offerSdp: params.offerSdp.slice(0, 16000),
      answerSdp: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return callId;
}

export async function answerCallSignal(callId: string, answerSdp: string): Promise<void> {
  const path = `callSignals/${callId}`;
  try {
    await updateDoc(doc(db, 'callSignals', callId), {
      status: 'accepted',
      answerSdp: answerSdp.slice(0, 16000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateCallStatus(
  callId: string,
  status: 'declined' | 'ended',
): Promise<void> {
  const path = `callSignals/${callId}`;
  try {
    await updateDoc(doc(db, 'callSignals', callId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Call may already be ended/terminal
  }
}

export async function addCallIceCandidate(
  callId: string,
  senderUid: string,
  candidateJson: string,
): Promise<void> {
  const candId = `cand_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `callSignals/${callId}/candidates/${candId}`;
  try {
    await setDoc(doc(db, 'callSignals', callId, 'candidates', candId), {
      senderUid,
      candidateJson: candidateJson.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Ignore ICE candidate write if call already closed
  }
}

// --- REAL-TIME FIRESTORE SUBSCRIPTIONS ---

export function subscribeCharacter(
  uid: string,
  onData: (char: CharacterData | null) => void,
): Unsubscribe {
  const path = `characters/${uid}`;
  return onSnapshot(
    doc(db, 'characters', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(docToCharacter(snap.data() as Record<string, unknown>, uid));
    },
    (err) => handleFirestoreError(err, OperationType.GET, path),
  );
}

export function subscribeTransactions(
  uid: string,
  onData: (items: TransactionRecord[]) => void,
): Unsubscribe {
  const path = `characters/${uid}/transactions`;
  const q = query(collection(db, 'characters', uid, 'transactions'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            type: (data.type as TransactionRecord['type']) || 'gift',
            amount: Number(data.amount ?? 0),
            description: String(data.description || ''),
            createdAt: timestampToIso(data.createdAt),
            _ms: timestampToMillis(data.createdAt),
          };
        })
        .sort((a, b) => b._ms - a._ms)
        .slice(0, 30)
        .map(({ _ms: _, ...rest }) => rest);
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeRelationships(
  uid: string,
  onData: (items: RelationshipRecord[]) => void,
): Unsubscribe {
  const path = `characters/${uid}/relationships`;
  const q = query(collection(db, 'characters', uid, 'relationships'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: RelationshipRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          targetUserId: String(data.targetUid || d.id),
          targetName: String(data.targetName || 'Citoyen'),
          status: (data.status as RelationshipRecord['status']) || 'friend',
          affection: clamp(Math.round(Number(data.affection ?? 0)), 0, 100),
        };
      });
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeChildren(
  uid: string,
  onData: (items: ChildRecord[]) => void,
): Unsubscribe {
  const path = `characters/${uid}/children`;
  const q = query(collection(db, 'characters', uid, 'children'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: ChildRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          parentUserId: String(data.uid || uid),
          partnerUserId: typeof data.partnerUid === 'string' ? data.partnerUid : null,
          name: String(data.name || 'Enfant'),
          ageYears: clamp(Number(data.ageYears ?? 0), 0, 10000),
          skinColor: clampHex(data.skinColor, '#7c4627'),
          hairColor: clampHex(data.hairColor, '#12100e'),
          outfitColor: clampHex(data.outfitColor, '#f59e0b'),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeOnlinePresence(
  myUid: string,
  onData: (players: RemotePlayerState[]) => void,
): Unsubscribe {
  const path = 'presence';
  const q = query(collection(db, 'presence'), where('isOnline', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const staleCutoffMs = 120_000;
      const list: RemotePlayerState[] = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const uid = String(data.uid || d.id);
        if (uid === myUid) return;
        const updatedMs = timestampToMillis(data.updatedAt);
        if (updatedMs > 0 && now - updatedMs > staleCutoffMs) return;
        list.push({
          userId: uid,
          username: String(data.username || 'citoyen'),
          name: String(data.name || 'Citoyen'),
          photoUrl: sanitizePhotoUrl(data.photoUrl),
          shoeColor: clampHex(data.shoeColor, '#f8fafc'),
          shoeStyle: sanitizeShoeStyle(data.shoeStyle),
          gender: (data.gender as Gender) || 'neutral',
          faceStyle: clamp(Math.round(Number(data.faceStyle ?? 0)), 0, 4),
          hairStyle: (data.hairStyle as HairStyle) || 'fade',
          outfitStyle: (data.outfitStyle as OutfitStyle) || 'boubou',
          skinColor: clampHex(data.skinColor, '#7c4627'),
          hairColor: clampHex(data.hairColor, '#12100e'),
          outfitColor: clampHex(data.outfitColor, '#1d4ed8'),
          eyeColor: clampHex(data.eyeColor, '#1c1917'),
          ageYears: clamp(Number(data.ageYears ?? 0.25), 0, 10000),
          x: decodeFirestoreCoord(data.x, 0),
          y: clamp(Number(data.y ?? 0), 0, 80),
          z: decodeFirestoreCoord(data.z, 12),
          yaw: normalizeYaw(Number(data.yaw ?? 0)),
          speed: clamp(Number(data.speed ?? 0), 0, 85),
          isJumping: Boolean(data.isJumping),
          poseAction: sanitizePoseAction(data.poseAction),
          drivingVehicleId: typeof data.drivingVehicleId === 'string' ? data.drivingVehicleId : null,
          lastMessage: typeof data.lastMessage === 'string' ? data.lastMessage : undefined,
          lastMessageAt: typeof data.lastMessageAt === 'number' ? data.lastMessageAt : undefined,
        });
      });
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeGlobalChat(
  onData: (messages: ChatMessage[]) => void,
): Unsubscribe {
  const path = 'chatMessages';
  const q = query(collection(db, 'chatMessages'), where('channel', '==', 'global'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.uid || ''),
            senderName: String(data.senderName || 'Citoyen'),
            channel: 'global',
            message: String(data.message || ''),
            createdAt: timestampToIso(data.createdAt),
            _ms: timestampToMillis(data.createdAt),
          };
        })
        .sort((a, b) => a._ms - b._ms)
        .slice(-50)
        .map(({ _ms: _, ...rest }) => rest);
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribePrivateMessages(
  myUid: string,
  onData: (messages: PrivateMessage[]) => void,
): Unsubscribe {
  const path = 'privateMessages';
  const sentMap = new Map<string, PrivateMessage>();
  const recvMap = new Map<string, PrivateMessage>();

  const emitMerged = () => {
    const merged = new Map<string, PrivateMessage>([...sentMap, ...recvMap]);
    const list = Array.from(merged.values())
      .sort((a, b) => a.createdMs - b.createdMs)
      .slice(-120);
    onData(list);
  };

  const toRecord = (id: string, data: Record<string, unknown>): PrivateMessage => ({
    id,
    fromUid: String(data.fromUid || ''),
    toUid: String(data.toUid || ''),
    fromName: String(data.fromName || 'Citoyen'),
    message: String(data.message || ''),
    createdAt: timestampToIso(data.createdAt),
    createdMs: timestampToMillis(data.createdAt) || Date.now(),
  });

  const unsubSent = onSnapshot(
    query(collection(db, 'privateMessages'), where('fromUid', '==', myUid)),
    (snap) => {
      sentMap.clear();
      snap.docs.forEach((d) => sentMap.set(d.id, toRecord(d.id, d.data() as Record<string, unknown>)));
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  const unsubRecv = onSnapshot(
    query(collection(db, 'privateMessages'), where('toUid', '==', myUid)),
    (snap) => {
      recvMap.clear();
      snap.docs.forEach((d) => recvMap.set(d.id, toRecord(d.id, d.data() as Record<string, unknown>)));
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  return () => {
    unsubSent();
    unsubRecv();
  };
}

export function subscribeLocationShares(
  myUid: string,
  onData: (shares: LocationShare[]) => void,
): Unsubscribe {
  const path = 'locationShares';
  const globalMap = new Map<string, LocationShare>();
  const directMap = new Map<string, LocationShare>();
  const mineMap = new Map<string, LocationShare>();

  const emitMerged = () => {
    const now = Date.now();
    const merged = new Map<string, LocationShare>([...globalMap, ...directMap, ...mineMap]);
    const list = Array.from(merged.values())
      .filter((s) => now - s.createdMs < 15 * 60 * 1000)
      .sort((a, b) => b.createdMs - a.createdMs)
      .slice(0, 20);
    onData(list);
  };

  const toShare = (id: string, data: Record<string, unknown>): LocationShare => ({
    id,
    fromUid: String(data.fromUid || ''),
    fromName: String(data.fromName || 'Citoyen'),
    toUid: String(data.toUid || 'all'),
    label: String(data.label || 'Position'),
    x: decodeFirestoreCoord(data.x, 0),
    z: decodeFirestoreCoord(data.z, 0),
    createdAt: timestampToIso(data.createdAt),
    createdMs: timestampToMillis(data.createdAt) || Date.now(),
  });

  const u1 = onSnapshot(
    query(collection(db, 'locationShares'), where('toUid', '==', 'all')),
    (snap) => {
      globalMap.clear();
      snap.docs.forEach((d) => globalMap.set(d.id, toShare(d.id, d.data() as Record<string, unknown>)));
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
  const u2 = onSnapshot(
    query(collection(db, 'locationShares'), where('toUid', '==', myUid)),
    (snap) => {
      directMap.clear();
      snap.docs.forEach((d) => directMap.set(d.id, toShare(d.id, d.data() as Record<string, unknown>)));
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
  const u3 = onSnapshot(
    query(collection(db, 'locationShares'), where('fromUid', '==', myUid)),
    (snap) => {
      mineMap.clear();
      snap.docs.forEach((d) => mineMap.set(d.id, toShare(d.id, d.data() as Record<string, unknown>)));
      emitMerged();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  return () => {
    u1();
    u2();
    u3();
  };
}

export function subscribeIncomingAndActiveCalls(
  myUid: string,
  onData: (calls: CallSignalRecord[]) => void,
): Unsubscribe {
  const path = 'callSignals';
  const asCaller = new Map<string, CallSignalRecord>();
  const asCallee = new Map<string, CallSignalRecord>();

  const emit = () => {
    const now = Date.now();
    const merged = new Map<string, CallSignalRecord>([...asCaller, ...asCallee]);
    const list = Array.from(merged.values())
      .filter((c) => now - c.createdAtMs < 10 * 60 * 1000)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    onData(list);
  };

  const toCall = (id: string, data: Record<string, unknown>): CallSignalRecord => ({
    id,
    callerUid: String(data.callerUid || ''),
    calleeUid: String(data.calleeUid || ''),
    callerName: String(data.callerName || 'Citoyen'),
    calleeName: String(data.calleeName || 'Citoyen'),
    callType: data.callType === 'video' ? 'video' : 'audio',
    status: (data.status as CallSignalRecord['status']) || 'ended',
    offerSdp: String(data.offerSdp || ''),
    answerSdp: typeof data.answerSdp === 'string' ? data.answerSdp : null,
    createdAtMs: timestampToMillis(data.createdAt) || Date.now(),
  });

  const u1 = onSnapshot(
    query(collection(db, 'callSignals'), where('callerUid', '==', myUid)),
    (snap) => {
      asCaller.clear();
      snap.docs.forEach((d) => asCaller.set(d.id, toCall(d.id, d.data() as Record<string, unknown>)));
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  const u2 = onSnapshot(
    query(collection(db, 'callSignals'), where('calleeUid', '==', myUid)),
    (snap) => {
      asCallee.clear();
      snap.docs.forEach((d) => asCallee.set(d.id, toCall(d.id, d.data() as Record<string, unknown>)));
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  return () => {
    u1();
    u2();
  };
}

export function subscribeCallCandidates(
  callId: string,
  myUid: string,
  onCandidate: (candidateInit: RTCIceCandidateInit) => void,
): Unsubscribe {
  const seen = new Set<string>();
  return onSnapshot(
    collection(db, 'callSignals', callId, 'candidates'),
    (snap) => {
      snap.docChanges().forEach((change) => {
        if (change.type !== 'added' || seen.has(change.doc.id)) return;
        seen.add(change.doc.id);
        const data = change.doc.data();
        if (data.senderUid === myUid) return;
        try {
          const parsed = JSON.parse(String(data.candidateJson)) as RTCIceCandidateInit;
          onCandidate(parsed);
        } catch {
          // Ignore malformed candidate
        }
      });
    },
    () => {
      // Ignore candidate listener teardown
    },
  );
}

export function subscribeSocialInvites(
  myUid: string,
  callbacks: {
    onPendingIncoming: (notifs: SocialNotification[]) => void;
    onAcceptedOutgoing: (
      invites: Array<{
        id: string;
        toUid: string;
        toName: string;
        kind: 'friend' | 'romance' | 'marry' | 'restaurant';
      }>,
    ) => void;
    onDeclinedOutgoing?: (
      invites: Array<{
        id: string;
        toName: string;
      }>,
    ) => void;
  },
): Unsubscribe {
  const path = 'socialInvites';
  const qIncoming = query(collection(db, 'socialInvites'), where('toUid', '==', myUid));
  const qOutgoing = query(collection(db, 'socialInvites'), where('fromUid', '==', myUid));

  const unsubIn = onSnapshot(
    qIncoming,
    (snap) => {
      const list: SocialNotification[] = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.status !== 'pending') return;
        const kind = data.kind as SocialNotification['kind'];
        if (kind !== 'friend' && kind !== 'romance' && kind !== 'marry' && kind !== 'restaurant') {
          return;
        }
        list.push({
          id: d.id,
          fromUserId: String(data.fromUid || ''),
          fromName: String(data.fromName || 'Citoyen'),
          kind,
          createdAt: timestampToMillis(data.createdAt) || Date.now(),
        });
      });
      callbacks.onPendingIncoming(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  const unsubOut = onSnapshot(
    qOutgoing,
    (snap) => {
      const accepted: Array<{
        id: string;
        toUid: string;
        toName: string;
        kind: 'friend' | 'romance' | 'marry' | 'restaurant';
      }> = [];
      const declined: Array<{ id: string; toName: string }> = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const kind = data.kind as 'friend' | 'romance' | 'marry' | 'restaurant';
        if (
          data.status === 'accepted' &&
          (kind === 'friend' || kind === 'romance' || kind === 'marry' || kind === 'restaurant')
        ) {
          accepted.push({
            id: d.id,
            toUid: String(data.toUid || ''),
            toName: String(data.toName || 'Citoyen'),
            kind,
          });
        } else if (data.status === 'declined') {
          declined.push({
            id: d.id,
            toName: String(data.toName || 'Citoyen'),
          });
        }
      });
      callbacks.onAcceptedOutgoing(accepted);
      callbacks.onDeclinedOutgoing?.(declined);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}
