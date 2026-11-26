export type LifeStage =
  | 'baby'
  | 'child'
  | 'teen'
  | 'young_adult'
  | 'adult'
  | 'senior';

export type AgingSpeed = 'paused' | 'slow' | 'normal' | 'fast' | 'ultra';

export type WeatherType = 'dry' | 'harmattan' | 'rain' | 'snow' | 'fog';

export type LifeMode = 'mortal' | 'eternal';

export type SchoolTrack = 'none' | 'public' | 'private';

export type HousingType = 'banco' | 'dur';

export type PoseAction = 'auto' | 'sit' | 'dance' | 'work' | 'dine';

export type ShoeStyle = 'sneakers' | 'loafers' | 'sandals' | 'boots';

export type IllnessId = 'malaria' | 'typhoid' | 'harmattan_flu';

export type CulturalEventId = 'tabaski' | 'new_year' | 'wedding' | 'funeral';

export interface IllnessState {
  id: IllnessId;
  name: string;
  severity: number; // 1-3
  diagnosedAt: number;
}

export type Gender = 'feminine' | 'masculine' | 'neutral';

export type HairStyle = 'fade' | 'curly' | 'short' | 'wavy' | 'dreads' | 'long';

export type OutfitStyle =
  | 'boubou'
  | 'pagne'
  | 'wax'
  | 'tshirt'
  | 'suit'
  | 'varsity'
  | 'hoodie'
  | 'jersey';

export interface NeedsState {
  hunger: number;    // 0-100 (100 = full)
  thirst: number;    // 0-100 (100 = hydrated)
  sleep: number;     // 0-100 (100 = rested)
  hygiene: number;   // 0-100 (100 = clean)
  happiness: number; // 0-100 (100 = joyful)
  health: number;    // 0-100 in mortal mode, 5-100 in eternal mode
  energy: number;    // 0-100 (100 = energetic)
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'food' | 'drink' | 'clothing' | 'shoes' | 'item';
  quantity: number;
  outfitColor?: string;
  outfitStyle?: OutfitStyle;
  shoeColor?: string;
  shoeStyle?: ShoeStyle;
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
  familyName: string;
  originNeighborhood: string;
  lifeMode: LifeMode;
  schoolType: SchoolTrack;
  housingType: HousingType;
  illness: IllnessState | null;
  generation: number;
  isDeceased: boolean;
  deathReason: string | null;
  poseAction: PoseAction;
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
  ageYears: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  isJumping: boolean;
  poseAction?: PoseAction;
  drivingVehicleId: string | null;
  lastMessage?: string;
  lastMessageAt?: number;
}

export interface WorldTimeState {
  year: number;
  dayOfYear: number;
  hourOfDay: number; // 0-24
  weather: WeatherType;
  activeEvent: CulturalEventId | null;
}

export interface ChatMessage {
  id: string;
  userId: string;
  senderName: string;
  channel: string;
  message: string;
  createdAt: string;
}

export interface PrivateMessage {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  message: string;
  createdAt: string;
  createdMs: number;
}

export interface LocationShare {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string; // 'all' or specific uid
  label: string;
  x: number;
  z: number;
  createdAt: string;
  createdMs: number;
}

export interface CallSignalRecord {
  id: string;
  callerUid: string;
  calleeUid: string;
  callerName: string;
  calleeName: string;
  callType: 'audio' | 'video';
  status: 'ringing' | 'accepted' | 'declined' | 'ended';
  offerSdp: string;
  answerSdp: string | null;
  createdAtMs: number;
}

export interface SocialNotification {
  id: string;
  fromUserId: string;
  fromName: string;
  kind: 'friend' | 'romance' | 'marry' | 'restaurant';
  createdAt: number;
}

export type BuildingCategory =
  | 'park'
  | 'city_hall'
  | 'market'
  | 'maquis'
  | 'restaurant'
  | 'fashion_shop'
  | 'home'
  | 'home_dur'
  | 'mosque'
  | 'church'
  | 'school'
  | 'school_private'
  | 'clinic'
  | 'bus_station'
  | 'kiosk'
  | 'mechanic'
  | 'office'
  | 'airport'
  | 'stadium'
  | 'bank'
  | 'police_station';

export type CityId = 'ouaga' | 'bobo' | 'koudougou' | 'banfora';

export interface CityDefinition {
  id: CityId;
  name: string;
  subtitle: string;
  centerX: number;
  centerZ: number;
  radius: number;
  accentColor: string;
}

export interface BuildingZone {
  id: string;
  cityId?: CityId;
  name: string;
  subtitle: string;
  category: BuildingCategory;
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

export type TrafficLightPhase = 'ns_green' | 'ns_yellow' | 'ew_green' | 'ew_yellow';

export type PoliceViolationReason = 'red_light' | 'no_helmet';

export interface PolicePursuitState {
  reason: PoliceViolationReason;
  title: string;
  fineFcfa: number;
  startedAt: number;
}

export interface PoliceFineState {
  reason: PoliceViolationReason;
  title: string;
  description: string;
  amountFcfa: number;
}

export interface RepairBillState {
  vehicleId: string;
  vehicleName: string;
  reason: string;
  amountFcfa: number;
  repaired: boolean;
}

export interface InteriorStation {
  id: string;
  kind: 'product' | 'service' | 'repair' | 'child' | 'exit';
  label: string;
  subtitle: string;
  x: number;
  z: number;
  radius: number;
  itemId?: string;
  actionId?: string;
  childId?: string;
}

export interface BusStopDefinition {
  id: string;
  cityId?: CityId;
  name: string;
  subtitle: string;
  x: number;
  z: number;
  yaw: number;
}

export interface SchoolQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface WorkTaskCheckpoint {
  x: number;
  z: number;
  label: string;
  actionVerb: string;
}

export interface ActiveWorkMission {
  jobId: string;
  jobTitle: string;
  payPerShift: number;
  stepIndex: number;
  checkpoints: WorkTaskCheckpoint[];
  isAnimatingWork: boolean;
}

export interface BusBoardingState {
  busIndex: number;
  busX: number;
  busZ: number;
  busYaw: number;
  stopName: string | null;
}

export type NpcInteractionAction = 'greet' | 'ask_time';

export interface NpcCitizenInfo {
  id: string;
  name: string;
  role: string;
  x: number;
  z: number;
  distance: number;
}

export interface NpcDialogueResult {
  npcId: string;
  npcName: string;
  npcRole: string;
  action: NpcInteractionAction;
  reply: string;
}

