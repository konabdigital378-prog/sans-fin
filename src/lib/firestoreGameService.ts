import {
  collection,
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
  getLifeStage,
  JOBS,
  LIFE_STAGES,
  SHOP_CATALOG,
  WORLD_BOUNDARY,
} from '../shared/gameData.ts';
import type {
  AgingSpeed,
  CharacterData,
  ChatMessage,
  ChildRecord,
  Gender,
  HairStyle,
  NeedsState,
  OutfitStyle,
  RelationshipRecord,
  RemotePlayerState,
  SocialNotification,
  TransactionRecord,
  WeatherType,
  WorldTimeState,
} from '../shared/types.ts';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const WEATHER_CYCLE: WeatherType[] = ['clear', 'clear', 'clear', 'rain', 'fog', 'snow'];

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function normalizeYaw(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0;
  return Math.atan2(Math.sin(yaw), Math.cos(yaw));
}

function clampHex(color: unknown, fallback: string): string {
  return typeof color === 'string' && HEX_RE.test(color) ? color : fallback;
}

function sanitizeNeeds(raw: Partial<NeedsState> | undefined, fallback?: NeedsState): NeedsState {
  const base = fallback ?? {
    hunger: 88,
    thirst: 88,
    sleep: 92,
    hygiene: 95,
    happiness: 85,
    health: 100,
    energy: 95,
  };
  return {
    hunger: clamp(Number(raw?.hunger ?? base.hunger), 0, 100),
    thirst: clamp(Number(raw?.thirst ?? base.thirst), 0, 100),
    sleep: clamp(Number(raw?.sleep ?? base.sleep), 0, 100),
    hygiene: clamp(Number(raw?.hygiene ?? base.hygiene), 0, 100),
    happiness: clamp(Number(raw?.happiness ?? base.happiness), 0, 100),
    health: clamp(Number(raw?.health ?? base.health), 5, 100),
    energy: clamp(Number(raw?.energy ?? base.energy), 0, 100),
  };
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
  // Deterministic shared world clock synchronized across all clients via UTC epoch:
  // 1 virtual hour = 10 real seconds -> 240 real seconds per virtual day.
  const totalVirtualHours = nowMs / 10000;
  const totalDays = Math.floor(totalVirtualHours / 24);
  const hourOfDay = totalVirtualHours % 24;
  // Offset epoch so Year 1 begins around current era cleanly
  const epochDayOffset = totalDays % (365 * 50);
  const year = Math.floor(epochDayOffset / 365) + 1;
  const dayOfYear = (epochDayOffset % 365) + 1;
  const weatherSlot = Math.floor(nowMs / 90000) % WEATHER_CYCLE.length;
  return {
    year,
    dayOfYear,
    hourOfDay,
    weather: WEATHER_CYCLE[weatherSlot],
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
  return {
    userId: String(data.uid || uid),
    username: String(data.username || 'citoyen'),
    name: String(data.name || 'Citoyen'),
    gender: (data.gender as Gender) || 'neutral',
    faceStyle: clamp(Math.round(Number(data.faceStyle ?? 0)), 0, 4),
    hairStyle: (data.hairStyle as HairStyle) || 'fade',
    outfitStyle: (data.outfitStyle as OutfitStyle) || 'varsity',
    skinColor: clampHex(data.skinColor, '#f5c6a5'),
    hairColor: clampHex(data.hairColor, '#1a1817'),
    outfitColor: clampHex(data.outfitColor, '#1e293b'),
    eyeColor: clampHex(data.eyeColor, '#1e293b'),
    ageYears: clamp(Number(data.ageYears ?? 0.25), 0, 10000),
    agingSpeed: (data.agingSpeed as AgingSpeed) || 'normal',
    x: clamp(Number(data.x ?? 0), -WORLD_BOUNDARY, WORLD_BOUNDARY),
    y: clamp(Number(data.y ?? 0), 0, 30),
    z: clamp(Number(data.z ?? 12), -WORLD_BOUNDARY, WORLD_BOUNDARY),
    yaw: normalizeYaw(Number(data.yaw ?? 0)),
    money: clamp(Number(data.money ?? 0), 0, 1_000_000_000),
    bankSavings: clamp(Number(data.bankSavings ?? 0), 0, 1_000_000_000),
    educationLevel: clamp(Math.round(Number(data.educationLevel ?? 0)), 0, 10),
    jobId: typeof data.jobId === 'string' ? data.jobId : null,
    businessName: typeof data.businessName === 'string' ? data.businessName : null,
    businessLevel: clamp(Math.round(Number(data.businessLevel ?? 0)), 0, 100),
    investments: clamp(Number(data.investments ?? 0), 0, 1_000_000_000),
    needs: sanitizeNeeds(data.needs as Partial<NeedsState> | undefined),
    inventory: Array.isArray(data.inventory) ? (data.inventory as CharacterData['inventory']).slice(0, 30) : [],
    properties: Array.isArray(data.properties) ? (data.properties as string[]).slice(0, 15) : [],
    vehicles: Array.isArray(data.vehicles) ? (data.vehicles as string[]).slice(0, 10) : [],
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
    throw new Error('Le prénom du personnage doit contenir au moins 2 caractères.');
  }
  const username = deriveUsername(params.user);
  const needs = sanitizeNeeds(undefined);

  const payload = {
    uid,
    username,
    name: cleanName,
    gender: params.gender,
    faceStyle: clamp(Math.round(params.faceStyle), 0, 4),
    hairStyle: params.hairStyle,
    outfitStyle: params.outfitStyle,
    skinColor: clampHex(params.skinColor, '#f5c6a5'),
    hairColor: clampHex(params.hairColor, '#1a1817'),
    outfitColor: clampHex(params.outfitColor, '#1e293b'),
    eyeColor: clampHex(params.eyeColor, '#1e293b'),
    ageYears: 0.25,
    agingSpeed: 'normal' as AgingSpeed,
    x: 0,
    y: 0,
    z: 12,
    yaw: 0,
    money: 150,
    bankSavings: 0,
    educationLevel: 0,
    jobId: null,
    businessName: null,
    businessLevel: 0,
    investments: 0,
    needs,
    inventory: [
      { id: 'food_apple', name: 'Pomme Bio', category: 'food', quantity: 2 },
      { id: 'drink_water', name: 'Eau Cristalline', category: 'drink', quantity: 2 },
    ],
    properties: ['Studio Familial Éternel'],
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
      amount: 150,
      description: 'Cadeau de naissance de la ville éternelle',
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
  const cleanNeeds = sanitizeNeeds(char.needs);
  const clampedAge = clamp(char.ageYears, 0, 10000);
  const clampedX = clamp(char.x, -WORLD_BOUNDARY, WORLD_BOUNDARY);
  const clampedY = clamp(char.y, 0, 30);
  const clampedZ = clamp(char.z, -WORLD_BOUNDARY, WORLD_BOUNDARY);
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
      outfitColor: clampHex(char.outfitColor, '#1e293b'),
      drivingVehicleId: char.drivingVehicleId ? char.drivingVehicleId.slice(0, 40) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  // Grow children proportionally when age advanced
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
  };
  const stage = LIFE_STAGES[getLifeStage(next.ageYears)];
  let feedback = '';

  switch (action) {
    case 'sleep':
      next.needs.sleep = 100;
      next.needs.energy = 100;
      next.needs.health = Math.min(100, next.needs.health + 12);
      feedback = 'Vous avez dormi paisiblement et récupéré toute votre énergie.';
      break;
    case 'shower':
      next.needs.hygiene = 100;
      next.needs.happiness = Math.min(100, next.needs.happiness + 10);
      feedback = 'Douche rafraîchissante terminée !';
      break;
    case 'relax':
      next.needs.happiness = Math.min(100, next.needs.happiness + 24);
      next.needs.energy = Math.min(100, next.needs.energy + 10);
      feedback = 'Promenade détente au Parc Éternel : moral au beau fixe !';
      break;
    case 'clinic_heal':
      next.needs.health = 100;
      next.needs.energy = Math.min(100, next.needs.energy + 20);
      feedback = 'Bilan de vitalité parfait ! Votre immortalité garantit une vie sans fin.';
      break;
    case 'study':
      if (!stage.canStudy) {
        throw new Error('Vous êtes encore un bébé (0-3 ans) pour étudier à l’université.');
      }
      if (next.needs.energy < 15) {
        throw new Error('Énergie trop basse pour étudier. Reposez-vous d’abord.');
      }
      next.educationLevel = Math.min(10, Math.round(next.educationLevel + 1));
      next.needs.energy = Math.max(0, next.needs.energy - 16);
      next.needs.hunger = Math.max(0, next.needs.hunger - 8);
      next.needs.happiness = Math.min(100, next.needs.happiness + 6);
      feedback = `Cours terminé ! Niveau d'éducation : ${next.educationLevel}/10.`;
      break;
    case 'consume': {
      const invIndex = next.inventory.findIndex((i) => i.id === itemId && i.quantity > 0);
      if (invIndex === -1) {
        throw new Error('Objet absent de votre inventaire.');
      }
      const catalogItem = SHOP_CATALOG.find((c) => c.id === itemId);
      const invItem = next.inventory[invIndex];
      if (invItem.category === 'clothing' && invItem.outfitColor) {
        next.outfitColor = clampHex(invItem.outfitColor, next.outfitColor);
        feedback = `Vous portez maintenant : ${invItem.name}.`;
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
        next.needs.health = Math.min(100, next.needs.health + 4);
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) {
          next.inventory.splice(invIndex, 1);
        }
        feedback = `Consommé : ${invItem.name}.`;
      }
      break;
    }
    default:
      throw new Error('Action inconnue.');
  }

  next.needs = sanitizeNeeds(next.needs);
  const path = `characters/${char.userId}`;
  try {
    await updateDoc(doc(db, 'characters', char.userId), {
      educationLevel: next.educationLevel,
      needs: next.needs,
      inventory: next.inventory.slice(0, 30),
      outfitColor: next.outfitColor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return { character: next, feedback };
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
    feedback: `Félicitations ! Vous êtes désormais ${job.title}.`,
  };
}

export async function workShiftInFirestore(
  char: CharacterData,
): Promise<{ character: CharacterData; feedback: string }> {
  const stage = LIFE_STAGES[getLifeStage(char.ageYears)];
  if (!stage.canWork) throw new Error('Vous devez avoir au moins 13 ans pour travailler.');
  const job = JOBS.find((j) => j.id === char.jobId);
  if (!job) throw new Error('Choisissez d’abord un emploi à la Tour Économie.');
  if (char.needs.energy < job.energyCost) {
    throw new Error('Pas assez d’énergie pour travailler. Dormez ou mangez !');
  }

  const salary = job.payPerShift + char.educationLevel * 12;
  const nextNeeds = sanitizeNeeds({
    ...char.needs,
    energy: char.needs.energy - job.energyCost,
    hunger: char.needs.hunger - 12,
    thirst: char.needs.thirst - 14,
    hygiene: char.needs.hygiene - 10,
  });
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
    feedback: `Service accompli ! +${salary} € versés sur votre portefeuille.`,
  };
}

export async function buyItemInFirestore(
  char: CharacterData,
  itemId: string,
): Promise<{ character: CharacterData; feedback: string }> {
  const item = SHOP_CATALOG.find((i) => i.id === itemId);
  if (!item) throw new Error('Article introuvable.');
  if (char.money < item.price) throw new Error('Fonds insuffisants dans votre portefeuille.');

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
  } else if (item.category === 'vehicle') {
    if (next.vehicles.includes(item.id)) {
      throw new Error('Vous possédez déjà ce véhicule.');
    }
    if (next.vehicles.length >= 10) {
      throw new Error('Limite maximale de 10 véhicules atteinte.');
    }
    next.vehicles.push(item.id.slice(0, 40));
    next.drivingVehicleId = item.id.slice(0, 40);
  } else if (item.category === 'clothing') {
    if (!next.inventory.some((i) => i.id === item.id)) {
      if (next.inventory.length >= 30) throw new Error('Inventaire plein (30 max).');
      next.inventory.push({
        id: item.id,
        name: item.name,
        category: 'clothing',
        quantity: 1,
        outfitColor: item.outfitColor,
      });
    }
    if (item.outfitColor) next.outfitColor = clampHex(item.outfitColor, next.outfitColor);
  } else {
    const existing = next.inventory.find((i) => i.id === item.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      if (next.inventory.length >= 30) throw new Error('Inventaire plein (30 max).');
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
      inventory: next.inventory,
      properties: next.properties,
      vehicles: next.vehicles,
      drivingVehicleId: next.drivingVehicleId,
      outfitColor: next.outfitColor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  await addTransaction(char.userId, 'purchase', -item.price, `Achat : ${item.name}`);

  return {
    character: next,
    feedback: `Achat confirmé : ${item.name} (-${item.price} €).`,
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
    if (next.investments <= 0) throw new Error('Aucun capital investi.');
    const yieldPct = 0.08 + Math.random() * 0.14;
    const profit = Math.round(next.investments * yieldPct);
    const total = next.investments + profit;
    next.investments = 0;
    next.money = clamp(next.money + total, 0, 1_000_000_000);
    txAmount = total;
    txDesc = `Dividendes & capital boursier (+${profit} € gain)`;
    feedback = `Investissements liquidés : +${total} € (dont +${profit} € de gain).`;
  } else {
    const val = Math.floor(Number(amount));
    if (!Number.isFinite(val) || val <= 0) throw new Error('Montant invalide.');
    if (mode === 'deposit') {
      if (next.money < val) throw new Error('Fonds insuffisants.');
      next.money -= val;
      next.bankSavings = clamp(next.bankSavings + val, 0, 1_000_000_000);
      txAmount = -val;
      txDesc = `Épargne déposée (+${val} € en banque)`;
      feedback = `${val} € placés sur votre compte épargne.`;
    } else if (mode === 'withdraw') {
      if (next.bankSavings < val) throw new Error('Épargne insuffisante.');
      next.bankSavings -= val;
      next.money = clamp(next.money + val, 0, 1_000_000_000);
      txAmount = val;
      txDesc = 'Retrait épargne';
      feedback = `${val} € retirés vers votre portefeuille.`;
    } else if (mode === 'invest') {
      if (next.money < val) throw new Error('Fonds insuffisants.');
      next.money -= val;
      next.investments = clamp(next.investments + val, 0, 1_000_000_000);
      txAmount = -val;
      txDesc = 'Investissement Bourse Éternelle';
      feedback = `${val} € investis en bourse !`;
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
    throw new Error('Vous devez être majeur (18+ ans) pour gérer une entreprise.');
  }

  const next: CharacterData = { ...char, needs: { ...char.needs } };
  let feedback = '';
  let txAmount = 0;
  let txDesc = '';

  if (mode === 'create') {
    if (next.businessName) throw new Error('Vous dirigez déjà une entreprise.');
    const cleanName = (businessName || '').trim().slice(0, 32);
    if (cleanName.length < 3) {
      throw new Error('Nom d’entreprise invalide (3 à 32 caractères).');
    }
    const cost = 600;
    if (next.money < cost) throw new Error(`Capital de départ requis : ${cost} €.`);
    next.money -= cost;
    next.businessName = cleanName;
    next.businessLevel = 1;
    txAmount = -cost;
    txDesc = `Création entreprise : ${cleanName}`;
    feedback = `Entreprise "${cleanName}" fondée avec succès !`;
  } else if (mode === 'collect') {
    if (!next.businessName) throw new Error('Créez d’abord une entreprise.');
    if (next.needs.energy < 15) {
      throw new Error('Énergie trop basse pour gérer votre entreprise.');
    }
    const revenue = 160 * next.businessLevel + next.educationLevel * 20;
    next.money = clamp(next.money + revenue, 0, 1_000_000_000);
    next.needs.energy = Math.max(0, next.needs.energy - 15);
    txAmount = revenue;
    txDesc = `Revenus de ${next.businessName}`;
    feedback = `${next.businessName} a généré +${revenue} € de bénéfices !`;
  } else if (mode === 'upgrade') {
    if (!next.businessName) throw new Error('Créez d’abord une entreprise.');
    const upgradeCost = 500 * next.businessLevel;
    if (next.money < upgradeCost) throw new Error(`Coût d’agrandissement : ${upgradeCost} €.`);
    next.money -= upgradeCost;
    next.businessLevel = clamp(Math.round(next.businessLevel + 1), 1, 100);
    txAmount = -upgradeCost;
    txDesc = `Expansion ${next.businessName} (Niv.${next.businessLevel})`;
    feedback = `${next.businessName} passe au niveau ${next.businessLevel} !`;
  } else {
    throw new Error('Action entreprise invalide.');
  }

  next.needs = sanitizeNeeds(next.needs);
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
      skinColor: clampHex(char.skinColor, '#f5c6a5'),
      hairColor: clampHex(char.hairColor, '#1a1817'),
      outfitColor: '#f472b6',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, childPath);
  }

  const nextNeeds = sanitizeNeeds({
    ...char.needs,
    happiness: char.needs.happiness + 25,
  });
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
    feedback: `Bienvenue à ${cleanName} ! Votre enfant grandira progressivement avec vous.`,
  };
}

export async function nurtureChildInFirestore(
  char: CharacterData,
): Promise<{ character: CharacterData; feedback: string }> {
  await growChildrenInFirestore(char.userId, 0.5);
  const nextNeeds = sanitizeNeeds({
    ...char.needs,
    happiness: char.needs.happiness + 12,
    energy: char.needs.energy - 8,
  });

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

// --- MULTIPLAYER PRESENCE, CHAT & SOCIAL INVITES ---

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
          x: clamp(char.x, -WORLD_BOUNDARY, WORLD_BOUNDARY),
          y: clamp(char.y, 0, 30),
          z: clamp(char.z, -WORLD_BOUNDARY, WORLD_BOUNDARY),
          yaw: normalizeYaw(char.yaw),
          speed: 0,
          isJumping: false,
          ageYears: clamp(char.ageYears, 0, 10000),
          outfitColor: clampHex(char.outfitColor, '#1e293b'),
          drivingVehicleId: char.drivingVehicleId ? char.drivingVehicleId.slice(0, 40) : null,
          isOnline: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(presenceRef, {
          uid,
          username: char.username.slice(0, 32),
          name: char.name.slice(0, 28),
          gender: char.gender,
          faceStyle: clamp(Math.round(char.faceStyle), 0, 4),
          hairStyle: char.hairStyle,
          outfitStyle: char.outfitStyle,
          skinColor: clampHex(char.skinColor, '#f5c6a5'),
          hairColor: clampHex(char.hairColor, '#1a1817'),
          outfitColor: clampHex(char.outfitColor, '#1e293b'),
          eyeColor: clampHex(char.eyeColor, '#1e293b'),
          ageYears: clamp(char.ageYears, 0, 10000),
          x: clamp(char.x, -WORLD_BOUNDARY, WORLD_BOUNDARY),
          y: clamp(char.y, 0, 30),
          z: clamp(char.z, -WORLD_BOUNDARY, WORLD_BOUNDARY),
          yaw: normalizeYaw(char.yaw),
          speed: 0,
          isJumping: false,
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
    ageYears?: number;
    outfitColor?: string;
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
    x: clamp(state.x, -WORLD_BOUNDARY, WORLD_BOUNDARY),
    y: clamp(state.y, 0, 30),
    z: clamp(state.z, -WORLD_BOUNDARY, WORLD_BOUNDARY),
    yaw: normalizeYaw(state.yaw),
    speed: clamp(state.speed, 0, 35),
    isJumping: Boolean(state.isJumping),
    isOnline: true,
    updatedAt: serverTimestamp(),
  };
  if (typeof state.ageYears === 'number') {
    patch.ageYears = clamp(state.ageYears, 0, 10000);
  }
  if (typeof state.outfitColor === 'string') {
    patch.outfitColor = clampHex(state.outfitColor, '#1e293b');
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
      // Ignore if init failed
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
    // Best-effort offline marker on unload/logout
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

export async function sendSocialInviteInFirestore(params: {
  fromChar: CharacterData;
  targetPlayer: RemotePlayerState;
  kind: 'friend' | 'romance' | 'marry';
}): Promise<string> {
  const { fromChar, targetPlayer, kind } = params;
  if (targetPlayer.userId === fromChar.userId) {
    throw new Error('Action invalide sur vous-même.');
  }
  if ((kind === 'romance' || kind === 'marry') && (fromChar.ageYears < 18 || targetPlayer.ageYears < 18)) {
    throw new Error(
      'Les deux joueurs doivent avoir au moins 18 ans pour une relation amoureuse ou un mariage.',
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
  return `Invitation envoyée à ${targetPlayer.name}.`;
}

async function applyRelationshipSide(params: {
  ownerUid: string;
  targetUid: string;
  targetName: string;
  kind: 'friend' | 'romance' | 'marry';
}): Promise<void> {
  const status: RelationshipRecord['status'] =
    params.kind === 'marry' ? 'married' : params.kind === 'romance' ? 'romance' : 'friend';
  const delta = params.kind === 'marry' ? 40 : params.kind === 'romance' ? 25 : 20;

  const relPath = `characters/${params.ownerUid}/relationships/${params.targetUid}`;
  const relRef = doc(db, 'characters', params.ownerUid, 'relationships', params.targetUid);
  try {
    const existing = await getDoc(relRef);
    const prevAffection = existing.exists() ? Number(existing.data().affection ?? 0) : 0;
    const nextAffection = clamp(Math.round(prevAffection + delta), 0, 100);

    if (existing.exists()) {
      await updateDoc(relRef, {
        targetName: params.targetName.slice(0, 28),
        status,
        affection: nextAffection,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(relRef, {
        uid: params.ownerUid,
        targetUid: params.targetUid,
        targetName: params.targetName.slice(0, 28),
        status,
        affection: nextAffection,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, relPath);
  }

  if (status === 'married') {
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
  kind: 'friend' | 'romance' | 'marry';
  accept: boolean;
}): Promise<string | null> {
  const invitePath = `socialInvites/${params.inviteId}`;
  try {
    await updateDoc(doc(db, 'socialInvites', params.inviteId), {
      status: params.accept ? 'accepted' : 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, invitePath);
  }

  if (!params.accept) return 'Invitation refusée.';

  await applyRelationshipSide({
    ownerUid: params.myUid,
    targetUid: params.fromUid,
    targetName: params.fromName,
    kind: params.kind,
  });

  if (params.kind === 'marry') return `Mariage célébré avec ${params.fromName} !`;
  if (params.kind === 'romance') return `Vous êtes maintenant en couple avec ${params.fromName}.`;
  return `Vous êtes désormais ami(e) avec ${params.fromName} !`;
}

export async function completeAcceptedSocialInviteInFirestore(params: {
  myUid: string;
  inviteId: string;
  toUid: string;
  toName: string;
  kind: 'friend' | 'romance' | 'marry';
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
  return `Vous êtes désormais ami(e) avec ${params.toName} !`;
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
          skinColor: clampHex(data.skinColor, '#f5c6a5'),
          hairColor: clampHex(data.hairColor, '#1a1817'),
          outfitColor: clampHex(data.outfitColor, '#f472b6'),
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
        // Filter stale ghost presence if browser tab crashed over 2 minutes ago
        if (updatedMs > 0 && now - updatedMs > staleCutoffMs) return;
        list.push({
          userId: uid,
          username: String(data.username || 'citoyen'),
          name: String(data.name || 'Citoyen'),
          gender: (data.gender as Gender) || 'neutral',
          faceStyle: clamp(Math.round(Number(data.faceStyle ?? 0)), 0, 4),
          hairStyle: (data.hairStyle as HairStyle) || 'fade',
          outfitStyle: (data.outfitStyle as OutfitStyle) || 'varsity',
          skinColor: clampHex(data.skinColor, '#f5c6a5'),
          hairColor: clampHex(data.hairColor, '#1a1817'),
          outfitColor: clampHex(data.outfitColor, '#1e293b'),
          eyeColor: clampHex(data.eyeColor, '#1e293b'),
          ageYears: clamp(Number(data.ageYears ?? 0.25), 0, 10000),
          x: clamp(Number(data.x ?? 0), -WORLD_BOUNDARY, WORLD_BOUNDARY),
          y: clamp(Number(data.y ?? 0), 0, 30),
          z: clamp(Number(data.z ?? 12), -WORLD_BOUNDARY, WORLD_BOUNDARY),
          yaw: normalizeYaw(Number(data.yaw ?? 0)),
          speed: clamp(Number(data.speed ?? 0), 0, 35),
          isJumping: Boolean(data.isJumping),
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

export function subscribeSocialInvites(
  myUid: string,
  callbacks: {
    onPendingIncoming: (notifs: SocialNotification[]) => void;
    onAcceptedOutgoing: (
      invites: Array<{
        id: string;
        toUid: string;
        toName: string;
        kind: 'friend' | 'romance' | 'marry';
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
        if (kind !== 'friend' && kind !== 'romance' && kind !== 'marry') return;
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
        kind: 'friend' | 'romance' | 'marry';
      }> = [];
      const declined: Array<{ id: string; toName: string }> = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        const kind = data.kind as 'friend' | 'romance' | 'marry';
        if (data.status === 'accepted' && (kind === 'friend' || kind === 'romance' || kind === 'marry')) {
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
