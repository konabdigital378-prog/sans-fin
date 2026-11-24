export type LifeStage =
  | 'baby'
  | 'child'
  | 'teen'
  | 'young_adult'
  | 'adult'
  | 'senior';

export type AgingSpeed = 'paused' | 'slow' | 'normal' | 'fast' | 'ultra';

export type WeatherType = 'clear' | 'rain' | 'snow' | 'fog';

export type Gender = 'feminine' | 'masculine' | 'neutral';

export type HairStyle = 'fade' | 'curly' | 'short' | 'wavy' | 'dreads' | 'long';

export type OutfitStyle = 'varsity' | 'tshirt' | 'hoodie' | 'suit' | 'jersey';

export interface NeedsState {
  hunger: number;    // 0-100 (100 = full)
  thirst: number;    // 0-100 (100 = hydrated)
  sleep: number;     // 0-100 (100 = rested)
  hygiene: number;   // 0-100 (100 = clean)
  happiness: number; // 0-100 (100 = joyful)
  health: number;    // 5-100 (NEVER 0, death disabled)
  energy: number;    // 0-100 (100 = energetic)
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'food' | 'drink' | 'clothing' | 'item';
  quantity: number;
  outfitColor?: string;
}

export interface TransactionRecord {
  id: string;
  type: 'salary' | 'purchase' | 'investment' | 'business' | 'gift';
  amount: number;
  description: string;
  createdAt: string;
}

export interface RelationshipRecord {
  targetUserId: string;
  targetName: string;
  status: 'acquaintance' | 'friend' | 'romance' | 'married';
  affection: number;
}

export interface ChildRecord {
  id: string;
  parentUserId: string;
  partnerUserId: string | null;
  name: string;
  ageYears: number;
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  createdAt: string;
}

export interface CharacterData {
  userId: string;
  username: string;
  name: string;
  gender: Gender;
  faceStyle: number;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  eyeColor: string;
  ageYears: number;
  agingSpeed: AgingSpeed;
  x: number;
  y: number;
  z: number;
  yaw: number;
  money: number;
  bankSavings: number;
  educationLevel: number;
  jobId: string | null;
  businessName: string | null;
  businessLevel: number;
  investments: number;
  needs: NeedsState;
  inventory: InventoryItem[];
  properties: string[];
  vehicles: string[];
  drivingVehicleId: string | null;
  spouseUserId: string | null;
  spouseName?: string | null;
}

export interface RemotePlayerState {
  userId: string;
  username: string;
  name: string;
  gender: Gender;
  faceStyle: number;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  eyeColor: string;
  ageYears: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  isJumping: boolean;
  drivingVehicleId: string | null;
  lastMessage?: string;
  lastMessageAt?: number;
}

export interface WorldTimeState {
  year: number;
  dayOfYear: number;
  hourOfDay: number; // 0-24
  weather: WeatherType;
}

export interface ChatMessage {
  id: string;
  userId: string;
  senderName: string;
  channel: string;
  message: string;
  createdAt: string;
}

export interface SocialNotification {
  id: string;
  fromUserId: string;
  fromName: string;
  kind: 'friend' | 'romance' | 'marry';
  createdAt: number;
}

export interface BuildingZone {
  id: string;
  name: string;
  subtitle: string;
  category: 'home' | 'city_hall' | 'school' | 'office' | 'market' | 'boutique' | 'park' | 'clinic';
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  interactX: number;
  interactZ: number;
  color: string;
  accentColor: string;
}
