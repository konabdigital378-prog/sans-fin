import {
  AgingSpeed,
  BuildingCategory,
  BuildingZone,
  BusStopDefinition,
  CharacterData,
  CityDefinition,
  CityId,
  CulturalEventId,
  IllnessId,
  IllnessState,
  LifeMode,
  LifeStage,
  OutfitStyle,
  SchoolQuizQuestion,
  ShoeStyle,
  WeatherType,
  WorkTaskCheckpoint,
} from './types.ts';

export const WORLD_BOUNDARY = 300;

export const CITIES: CityDefinition[] = [
  {
    id: 'ouaga',
    name: 'Ouaga-Centre',
    subtitle: 'Capitale Administrative & Cœur Historique',
    centerX: 0,
    centerZ: 0,
    radius: 112,
    accentColor: '#f59e0b',
  },
  {
    id: 'bobo',
    name: 'Bobo-Sya',
    subtitle: 'Métropole de l’Ouest & Pôle Commercial',
    centerX: -195,
    centerZ: -175,
    radius: 78,
    accentColor: '#10b981',
  },
  {
    id: 'koudougou',
    name: 'Koudougou-Cité',
    subtitle: 'Ville Universitaire & Textile',
    centerX: 195,
    centerZ: -175,
    radius: 78,
    accentColor: '#38bdf8',
  },
  {
    id: 'banfora',
    name: 'Banfora-Cascades',
    subtitle: 'Cité Lacustre, Cascades & Aérodrome Sud',
    centerX: 0,
    centerZ: 210,
    radius: 84,
    accentColor: '#22d3ee',
  },
];

export function getCityAt(x: number, z: number): CityDefinition {
  let closest = CITIES[0];
  let bestDist = Infinity;
  for (const c of CITIES) {
    const d = Math.hypot(x - c.centerX, z - c.centerZ);
    if (d <= c.radius) return c;
    if (d < bestDist) {
      bestDist = d;
      closest = c;
    }
  }
  return closest;
}

export function getZoneCityId(zone: BuildingZone): CityId {
  if (zone.cityId) return zone.cityId;
  return getCityAt(zone.x, zone.z).id;
}

export function formatFcfa(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${rounded < 0 ? '-' : ''}${abs} FCFA`;
}

export const LIFE_STAGES: Record<
  LifeStage,
  {
    label: string;
    minAge: number;
    maxAge: number | null;
    canJump: boolean;
    canRun: boolean;
    canWork: boolean;
    canStudy: boolean;
    canRomance: boolean;
    canDrive: boolean;
    walkSpeed: number;
    runSpeed: number;
    badgeColor: string;
  }
> = {
  baby: {
    label: 'Bébé',
    minAge: 0,
    maxAge: 3,
    canJump: false,
    canRun: false,
    canWork: false,
    canStudy: false,
    canRomance: false,
    canDrive: false,
    walkSpeed: 2.2,
    runSpeed: 2.2,
    badgeColor: '#f472b6',
  },
  child: {
    label: 'Enfant',
    minAge: 4,
    maxAge: 12,
    canJump: true,
    canRun: true,
    canWork: false,
    canStudy: true,
    canRomance: false,
    canDrive: false,
    walkSpeed: 4.3,
    runSpeed: 6.5,
    badgeColor: '#38bdf8',
  },
  teen: {
    label: 'Adolescent',
    minAge: 13,
    maxAge: 17,
    canJump: true,
    canRun: true,
    canWork: true,
    canStudy: true,
    canRomance: false,
    canDrive: false,
    walkSpeed: 4.9,
    runSpeed: 7.9,
    badgeColor: '#a78bfa',
  },
  young_adult: {
    label: 'Jeune Adulte',
    minAge: 18,
    maxAge: 35,
    canJump: true,
    canRun: true,
    canWork: true,
    canStudy: true,
    canRomance: true,
    canDrive: true,
    walkSpeed: 5.3,
    runSpeed: 8.7,
    badgeColor: '#34d399',
  },
  adult: {
    label: 'Adulte',
    minAge: 36,
    maxAge: 59,
    canJump: true,
    canRun: true,
    canWork: true,
    canStudy: true,
    canRomance: true,
    canDrive: true,
    walkSpeed: 5.0,
    runSpeed: 8.0,
    badgeColor: '#fbbf24',
  },
  senior: {
    label: 'Ancien / Sage',
    minAge: 60,
    maxAge: null,
    canJump: true,
    canRun: false,
    canWork: true,
    canStudy: true,
    canRomance: true,
    canDrive: true,
    walkSpeed: 4.0,
    runSpeed: 4.0,
    badgeColor: '#e2e8f0',
  },
};

export function getLifeStage(ageYears: number, lifeMode: LifeMode = 'eternal'): LifeStage {
  if (ageYears < 4) return 'baby';
  if (ageYears < 13) return 'child';
  if (ageYears < 18) return 'teen';
  if (ageYears < 36) return 'young_adult';
  if (ageYears < 60) return 'adult';
  void lifeMode;
  return 'senior';
}

export function formatAge(ageYears: number): string {
  const years = Math.floor(ageYears);
  const months = Math.floor((ageYears - years) * 12);
  if (years === 0) {
    return `${months} mois`;
  }
  if (years < 5 && months > 0) {
    return `${years} an${years > 1 ? 's' : ''} ${months} m`;
  }
  return `${years} an${years > 1 ? 's' : ''}`;
}

export const AGING_SPEED_MULTIPLIERS: Record<AgingSpeed, { label: string; yearsPerMinute: number }> = {
  paused: { label: 'Suspendu', yearsPerMinute: 0 },
  slow: { label: 'Lent (0.3x)', yearsPerMinute: 0.25 },
  normal: { label: 'Normal (1x)', yearsPerMinute: 0.9 },
  fast: { label: 'Rapide (4x)', yearsPerMinute: 3.6 },
  ultra: { label: 'Éternel (15x)', yearsPerMinute: 14.0 },
};

export interface CharacterAgeMorph {
  height: number;
  headScale: number;
  torsoWidth: number;
  limbThickness: number;
  silverHairFactor: number;
  postureTilt: number;
  voicePitch: number;
}

export function getCharacterMorph(ageYears: number): CharacterAgeMorph {
  if (ageYears < 4) {
    const t = ageYears / 4;
    return {
      height: 0.52 + t * 0.36,
      headScale: 1.48 - t * 0.18,
      torsoWidth: 0.88,
      limbThickness: 1.12,
      silverHairFactor: 0,
      postureTilt: 0,
      voicePitch: 1.65 - t * 0.15,
    };
  }
  if (ageYears < 13) {
    const t = (ageYears - 4) / 9;
    return {
      height: 0.88 + t * 0.56,
      headScale: 1.28 - t * 0.18,
      torsoWidth: 0.86 + t * 0.08,
      limbThickness: 0.95,
      silverHairFactor: 0,
      postureTilt: 0,
      voicePitch: 1.45 - t * 0.22,
    };
  }
  if (ageYears < 18) {
    const t = (ageYears - 13) / 5;
    return {
      height: 1.44 + t * 0.28,
      headScale: 1.1 - t * 0.08,
      torsoWidth: 0.94 + t * 0.06,
      limbThickness: 0.96,
      silverHairFactor: 0,
      postureTilt: 0,
      voicePitch: 1.2 - t * 0.18,
    };
  }
  if (ageYears < 36) {
    const t = (ageYears - 18) / 18;
    return {
      height: 1.72 + t * 0.06,
      headScale: 1.0,
      torsoWidth: 1.0 + t * 0.06,
      limbThickness: 1.0,
      silverHairFactor: 0,
      postureTilt: 0,
      voicePitch: 1.0,
    };
  }
  if (ageYears < 60) {
    const t = (ageYears - 36) / 24;
    return {
      height: 1.78,
      headScale: 1.0,
      torsoWidth: 1.06 + t * 0.08,
      limbThickness: 1.04,
      silverHairFactor: Math.max(0, (ageYears - 48) / 30),
      postureTilt: 0,
      voicePitch: 0.94,
    };
  }
  const seniorT = Math.min(1, (ageYears - 60) / 60);
  return {
    height: 1.78 - seniorT * 0.07,
    headScale: 1.0,
    torsoWidth: 1.08 - seniorT * 0.04,
    limbThickness: 0.96,
    silverHairFactor: Math.min(1, 0.4 + seniorT * 0.6),
    postureTilt: 0.06 + seniorT * 0.08,
    voicePitch: 0.86,
  };
}

export const WEATHER_LABELS: Record<WeatherType, { label: string; description: string }> = {
  dry: {
    label: 'Saison sèche',
    description: 'Soleil éclatant et chaleur sahélienne',
  },
  harmattan: {
    label: 'Harmattan',
    description: 'Vent sec chargé de poussière dorée',
  },
  rain: {
    label: 'Saison des pluies',
    description: 'Averses tropicales rafraîchissantes (attention au paludisme)',
  },
  snow: {
    label: 'Chute de neige',
    description: 'Flocons légers et air frais hivernal',
  },
  fog: {
    label: 'Brouillard dense',
    description: 'Brume épaisse enveloppant la ville',
  },
};

export const CULTURAL_EVENTS: Record<
  CulturalEventId,
  {
    id: CulturalEventId;
    title: string;
    subtitle: string;
    costFcfa: number;
    happinessBoost: number;
    description: string;
  }
> = {
  tabaski: {
    id: 'tabaski',
    title: 'Fête de la Tabaski',
    subtitle: 'Partage du mouton, prière & solidarité',
    costFcfa: 15000,
    happinessBoost: 35,
    description: 'Offrez un repas de fête aux proches et célébrez la Tabaski en communauté.',
  },
  new_year: {
    id: 'new_year',
    title: 'Fêtes de Fin d’Année',
    subtitle: 'Musique, danse au maquis & feux de joie',
    costFcfa: 8000,
    happinessBoost: 30,
    description: 'Dansez au Maquis Le Baobab et partagez un grand riz gras festif.',
  },
  wedding: {
    id: 'wedding',
    title: 'Grand Mariage Traditionnel',
    subtitle: 'Cortège en pagne wax, bénédictions & tam-tam',
    costFcfa: 25000,
    happinessBoost: 42,
    description: 'Célébrez une union devant la famille, la mairie et les lieux de culte.',
  },
  funeral: {
    id: 'funeral',
    title: 'Veillée & Solidarité (Funérailles)',
    subtitle: 'Hommage aux anciens & soutien à la famille',
    costFcfa: 5000,
    happinessBoost: 15,
    description: 'Participez aux funérailles communautaires et recevez les bénédictions des sages.',
  },
};

export interface IllnessProfile {
  key: string;
  id: IllnessId; // Firestore-safe category
  name: string;
  cureCostFcfa: number;
  healthDrainPerSec: number;
  description: string;
}

export const ILLNESS_DEFINITIONS: Record<
  IllnessId,
  {
    id: IllnessId;
    name: string;
    cureCostFcfa: number;
    healthDrainPerSec: number;
    description: string;
  }
> = {
  malaria: {
    id: 'malaria',
    name: 'Paludisme',
    cureCostFcfa: 3500,
    healthDrainPerSec: 0.32,
    description: 'Forte fièvre et frissons. Rendez-vous vite au CSPS ou prenez un antipaludéen.',
  },
  typhoid: {
    id: 'typhoid',
    name: 'Fièvre typhoïde',
    cureCostFcfa: 5000,
    healthDrainPerSec: 0.38,
    description: 'Fatigue intense liée à l’hygiène ou l’alimentation. Traitement au CSPS requis.',
  },
  harmattan_flu: {
    id: 'harmattan_flu',
    name: 'Toux d’Harmattan',
    cureCostFcfa: 2000,
    healthDrainPerSec: 0.22,
    description: 'Voies respiratoires irritées par la poussière de l’Harmattan.',
  },
};

export const ALL_ILLNESS_PROFILES: IllnessProfile[] = [
  { key: 'malaria', ...ILLNESS_DEFINITIONS.malaria },
  { key: 'typhoid', ...ILLNESS_DEFINITIONS.typhoid },
  { key: 'harmattan_flu', ...ILLNESS_DEFINITIONS.harmattan_flu },
  {
    key: 'food_poisoning',
    id: 'typhoid',
    name: 'Intoxication alimentaire',
    cureCostFcfa: 3000,
    healthDrainPerSec: 0.34,
    description: 'Douleurs digestives après un repas sans hygiène des mains. Soins CSPS recommandés.',
  },
  {
    key: 'skin_infection',
    id: 'malaria',
    name: 'Infection cutanée',
    cureCostFcfa: 2500,
    healthDrainPerSec: 0.26,
    description: 'Causée par un manque prolongé de douche et d’hygiène. Lavez-vous et consultez.',
  },
  {
    key: 'exhaustion_fever',
    id: 'harmattan_flu',
    name: 'Surmenage fébrile',
    cureCostFcfa: 2800,
    healthDrainPerSec: 0.28,
    description: 'Épuisement sévère dû au travail sans repos ni hydratation suffisante.',
  },
  {
    key: 'accident_trauma',
    id: 'typhoid',
    name: 'Traumatisme routier',
    cureCostFcfa: 4500,
    healthDrainPerSec: 0.35,
    description: 'Contusions et choc suite à un accident de la circulation. Passez au CSPS.',
  },
];

export function getIllnessDetails(illness: IllnessState | null): IllnessProfile | null {
  if (!illness) return null;
  const byName = ALL_ILLNESS_PROFILES.find(
    (p) => p.name.toLowerCase() === illness.name.toLowerCase(),
  );
  if (byName) return byName;
  const def = ILLNESS_DEFINITIONS[illness.id] || ILLNESS_DEFINITIONS.malaria;
  return { key: illness.id, ...def };
}

export const FAMILY_ORIGINS: Array<{
  familyName: string;
  neighborhood: string;
  housing: 'banco' | 'dur';
  starterMoney: number;
  tagline: string;
}> = [
  {
    familyName: 'Kaboré',
    neighborhood: 'Quartier Banco',
    housing: 'banco',
    starterMoney: 25000,
    tagline: 'Famille d’artisans chaleureuse en maison en banco.',
  },
  {
    familyName: 'Diallo',
    neighborhood: 'Avenue du Grand Marché',
    housing: 'banco',
    starterMoney: 35000,
    tagline: 'Lignée de commerçants réputés et solidaires.',
  },
  {
    familyName: 'Traoré',
    neighborhood: 'Résidence En Dur',
    housing: 'dur',
    starterMoney: 65000,
    tagline: 'Famille d’enseignants et fonctionnaires installés en maison en dur.',
  },
  {
    familyName: 'N’Diaye',
    neighborhood: 'Rond-Point Gare Routière',
    housing: 'dur',
    starterMoney: 50000,
    tagline: 'Famille dynamique liée aux transports et mototaxis.',
  },
];

export const BUILDING_ZONES: BuildingZone[] = [
  {
    id: 'plaza',
    name: 'Place & Mairie',
    subtitle: 'État civil, mariages, funérailles & célébrations',
    category: 'city_hall',
    x: 0,
    z: 0,
    width: 22,
    depth: 22,
    height: 11,
    interactX: 0,
    interactZ: 9,
    color: '#fef3c7',
    accentColor: '#eab308',
  },
  {
    id: 'home_banco',
    name: 'Maisons en Banco',
    subtitle: 'Quartier traditionnel : repos, douche & foyer',
    category: 'home',
    x: -32,
    z: -30,
    width: 12,
    depth: 10,
    height: 6.5,
    interactX: -32,
    interactZ: -21,
    color: '#c27a48',
    accentColor: '#f59e0b',
  },
  {
    id: 'home_dur',
    name: 'Maisons en Dur',
    subtitle: 'Résidences en béton : confort moderne & héritage',
    category: 'home_dur',
    x: -56,
    z: -30,
    width: 13,
    depth: 11,
    height: 8.5,
    interactX: -56,
    interactZ: -21,
    color: '#f1f5f9',
    accentColor: '#0ea5e9',
  },
  {
    id: 'mosque',
    name: 'Grande Mosquée',
    subtitle: 'Prière, Tabaski, dons & apaisement spirituel',
    category: 'mosque',
    x: -44,
    z: 0,
    width: 15,
    depth: 14,
    height: 12,
    interactX: -34,
    interactZ: 0,
    color: '#f8fafc',
    accentColor: '#10b981',
  },
  {
    id: 'church',
    name: 'Église Saint-Michel',
    subtitle: 'Chorale, mariages, solidarité & fêtes',
    category: 'church',
    x: 44,
    z: -30,
    width: 14,
    depth: 14,
    height: 13,
    interactX: 34,
    interactZ: -21,
    color: '#fde68a',
    accentColor: '#f97316',
  },
  {
    id: 'school_public',
    name: 'École Publique',
    subtitle: 'Éducation gratuite (+1 Niv.) & avenir citoyen',
    category: 'school',
    x: 28,
    z: -48,
    width: 16,
    depth: 11,
    height: 7.5,
    interactX: 28,
    interactZ: -39,
    color: '#e2e8f0',
    accentColor: '#3b82f6',
  },
  {
    id: 'school_private',
    name: 'Institut Privé Excellence',
    subtitle: 'Scolarité 15 000 FCFA · +2 Niv. & bonus salaire +25%',
    category: 'school_private',
    x: 54,
    z: -48,
    width: 16,
    depth: 11,
    height: 9.5,
    interactX: 54,
    interactZ: -39,
    color: '#fef9c3',
    accentColor: '#6366f1',
  },
  {
    id: 'clinic',
    name: 'CSPS (Centre de Santé)',
    subtitle: 'Soins paludisme, maternité & mode Mortel/Éternel',
    category: 'clinic',
    x: 44,
    z: 0,
    width: 14,
    depth: 12,
    height: 7.5,
    interactX: 34,
    interactZ: 0,
    color: '#ffffff',
    accentColor: '#14b8a6',
  },
  {
    id: 'market',
    name: 'Grand Marché Central',
    subtitle: 'Tô, riz gras, bissap, pagne & wax',
    category: 'market',
    x: -32,
    z: 30,
    width: 15,
    depth: 12,
    height: 6.5,
    interactX: -32,
    interactZ: 21,
    color: '#fed7aa',
    accentColor: '#ef4444',
  },
  {
    id: 'maquis',
    name: 'Maquis Le Baobab',
    subtitle: 'Poulet braisé, alloco, bissap, musique & danse',
    category: 'maquis',
    x: -56,
    z: 30,
    width: 13,
    depth: 11,
    height: 5.5,
    interactX: -56,
    interactZ: 21,
    color: '#9a3412',
    accentColor: '#fbbf24',
  },
  {
    id: 'kiosk',
    name: 'Kiosque du Quartier',
    subtitle: 'Café Touba, pain-omelette & Mobile Money',
    category: 'kiosk',
    x: 0,
    z: -36,
    width: 8,
    depth: 7,
    height: 4.5,
    interactX: 0,
    interactZ: -29,
    color: '#bae6fd',
    accentColor: '#0284c7',
  },
  {
    id: 'bus_station',
    name: 'Gare Routière',
    subtitle: 'Taxi-brousse, mototaxis & voyages rapides',
    category: 'bus_station',
    x: 0,
    z: 42,
    width: 18,
    depth: 12,
    height: 6.5,
    interactX: 0,
    interactZ: 33,
    color: '#cbd5e1',
    accentColor: '#f59e0b',
  },
  {
    id: 'mechanic',
    name: 'Atelier Mécanicien',
    subtitle: 'Achat motos Jakarta, mototaxis & réparations',
    category: 'mechanic',
    x: 32,
    z: 30,
    width: 14,
    depth: 11,
    height: 6.5,
    interactX: 32,
    interactZ: 21,
    color: '#475569',
    accentColor: '#f97316',
  },
  {
    id: 'office',
    name: 'Caisse & Tontine',
    subtitle: 'Métiers, commerce, tontine & épargne FCFA',
    category: 'office',
    x: 56,
    z: 30,
    width: 14,
    depth: 13,
    height: 16,
    interactX: 56,
    interactZ: 21,
    color: '#1e293b',
    accentColor: '#10b981',
  },
  {
    id: 'restaurant',
    name: 'Restaurant Le Prestige',
    subtitle: 'Dîners gastronomiques, invitations à deux & rencontres',
    category: 'restaurant',
    x: -38,
    z: 88,
    width: 16,
    depth: 12,
    height: 7.2,
    interactX: -38,
    interactZ: 74,
    color: '#7f1d1d',
    accentColor: '#f59e0b',
  },
  {
    id: 'fashion_shop',
    name: 'Boutique Mode & Chaussures',
    subtitle: 'Chaussures, baskets, costumes, robes & prêt-à-porter',
    category: 'fashion_shop',
    x: 38,
    z: 88,
    width: 16,
    depth: 12,
    height: 7.5,
    interactX: 38,
    interactZ: 74,
    color: '#f8fafc',
    accentColor: '#ec4899',
  },
  {
    id: 'airport',
    name: 'Aéroport International',
    subtitle: 'Avions, piste d’envol, tour de contrôle & vols',
    category: 'airport',
    x: 94,
    z: -94,
    width: 26,
    depth: 18,
    height: 11,
    interactX: 78,
    interactZ: -74,
    color: '#e2e8f0',
    accentColor: '#0284c7',
  },
  {
    id: 'stadium',
    name: 'Stade Municipal',
    subtitle: 'Sport, athlétisme, énergie & matchs citoyens',
    category: 'stadium',
    x: -94,
    z: -94,
    width: 26,
    depth: 20,
    height: 9,
    interactX: -74,
    interactZ: -74,
    color: '#166534',
    accentColor: '#facc15',
  },
  {
    id: 'bank',
    name: 'Banque & Microfinance',
    subtitle: 'Dépôts sécurisés, épargne +5% & crédits citoyens',
    category: 'bank',
    x: 92,
    z: 32,
    width: 16,
    depth: 13,
    height: 12,
    interactX: 74,
    interactZ: 32,
    color: '#0f172a',
    accentColor: '#22c55e',
  },
  {
    id: 'police_station',
    name: 'Commissariat Central',
    subtitle: 'Code de la route, casques moto & règlement des amendes',
    category: 'police_station',
    x: -92,
    z: 32,
    width: 16,
    depth: 13,
    height: 9.5,
    interactX: -74,
    interactZ: 32,
    color: '#1e3a8a',
    accentColor: '#38bdf8',
  },
  // === VILLE 2 : BOBO-SYA (-195, -175) ===
  {
    id: 'bobo_mairie',
    cityId: 'bobo',
    name: 'Mairie de Bobo-Sya',
    subtitle: 'Hôtel de ville & état civil de l’Ouest',
    category: 'city_hall',
    x: -195,
    z: -175,
    width: 18,
    depth: 14,
    height: 11.5,
    interactX: -195,
    interactZ: -163,
    color: '#d97706',
    accentColor: '#fde047',
  },
  {
    id: 'bobo_marche',
    cityId: 'bobo',
    name: 'Grand Marché de Bobo',
    subtitle: 'Épices, fruits frais, tissus & artisanat de Bobo-Sya',
    category: 'market',
    x: -228,
    z: -196,
    width: 18,
    depth: 14,
    height: 8.5,
    interactX: -214,
    interactZ: -196,
    color: '#047857',
    accentColor: '#34d399',
  },
  {
    id: 'bobo_concession',
    cityId: 'bobo',
    name: 'Concession Prestige & Garage Bobo',
    subtitle: 'Supercars, Cabriolets, Pick-ups, Motos & Réparations',
    category: 'mechanic',
    x: -162,
    z: -196,
    width: 18,
    depth: 14,
    height: 8.8,
    interactX: -176,
    interactZ: -196,
    color: '#334155',
    accentColor: '#f97316',
  },
  {
    id: 'bobo_mosquee',
    cityId: 'bobo',
    name: 'Mosquée de Dioulassoba',
    subtitle: 'Architecture soudano-sahélienne emblématique',
    category: 'mosque',
    x: -228,
    z: -152,
    width: 17,
    depth: 15,
    height: 13.5,
    interactX: -214,
    interactZ: -152,
    color: '#e7d7b9',
    accentColor: '#059669',
  },
  {
    id: 'bobo_maquis',
    cityId: 'bobo',
    name: 'Maquis La Guinguette Bobo',
    subtitle: 'Poulet braisé, boissons fraîches & ambiance festive',
    category: 'maquis',
    x: -162,
    z: -152,
    width: 15,
    depth: 13,
    height: 7.5,
    interactX: -176,
    interactZ: -152,
    color: '#9a3412',
    accentColor: '#fbbf24',
  },
  {
    id: 'bobo_villa',
    cityId: 'bobo',
    name: 'Résidence Bobo-Sya',
    subtitle: 'Villas familiales modernes de la métropole de l’Ouest',
    category: 'home_dur',
    x: -242,
    z: -175,
    width: 15,
    depth: 13,
    height: 8.5,
    interactX: -230,
    interactZ: -175,
    color: '#f1f5f9',
    accentColor: '#10b981',
  },
  // === VILLE 3 : KOUDOUGOU-CITÉ (+195, -175) ===
  {
    id: 'kdg_universite',
    cityId: 'koudougou',
    name: 'Université de Koudougou',
    subtitle: 'Campus supérieur, examens & diplômes nationaux',
    category: 'school_private',
    x: 195,
    z: -175,
    width: 20,
    depth: 15,
    height: 11.5,
    interactX: 195,
    interactZ: -162,
    color: '#1e40af',
    accentColor: '#38bdf8',
  },
  {
    id: 'kdg_csps',
    cityId: 'koudougou',
    name: 'CHR Hôpital de Koudougou',
    subtitle: 'Soins médicaux régionaux & pharmacie complète',
    category: 'clinic',
    x: 228,
    z: -196,
    width: 17,
    depth: 13,
    height: 9.5,
    interactX: 214,
    interactZ: -196,
    color: '#f8fafc',
    accentColor: '#ef4444',
  },
  {
    id: 'kdg_banque',
    cityId: 'koudougou',
    name: 'Banque Régionale Koudougou',
    subtitle: 'Épargne, tontines & financements immobiliers',
    category: 'bank',
    x: 162,
    z: -196,
    width: 16,
    depth: 13,
    height: 11,
    interactX: 176,
    interactZ: -196,
    color: '#0f172a',
    accentColor: '#22c55e',
  },
  {
    id: 'kdg_fashion',
    cityId: 'koudougou',
    name: 'Maison Textile & Chaussures Faso',
    subtitle: 'Faso Dan Fani, baskets, derbies & bottes artisanales',
    category: 'fashion_shop',
    x: 228,
    z: -152,
    width: 16,
    depth: 13,
    height: 8.5,
    interactX: 214,
    interactZ: -152,
    color: '#7c2d12',
    accentColor: '#fb7185',
  },
  {
    id: 'kdg_bureau',
    cityId: 'koudougou',
    name: 'Pôle Économique Koudougou',
    subtitle: 'Emplois, commerce & gestion d’entreprise',
    category: 'office',
    x: 162,
    z: -152,
    width: 16,
    depth: 13,
    height: 12,
    interactX: 176,
    interactZ: -152,
    color: '#334155',
    accentColor: '#60a5fa',
  },
  // === VILLE 4 : BANFORA-CASCADES (0, +210) ===
  {
    id: 'banfora_resto',
    cityId: 'banfora',
    name: 'Restaurant Panorama des Cascades',
    subtitle: 'Dîner romantique face au lac & aux cascades',
    category: 'restaurant',
    x: -30,
    z: 190,
    width: 17,
    depth: 14,
    height: 9.0,
    interactX: -16,
    interactZ: 190,
    color: '#78350f',
    accentColor: '#f59e0b',
  },
  {
    id: 'banfora_aerodrome',
    cityId: 'banfora',
    name: 'Aérodrome de Banfora-Sud',
    subtitle: 'Vols régionaux, avions à hélice & jets privés',
    category: 'airport',
    x: 42,
    z: 220,
    width: 22,
    depth: 16,
    height: 10.5,
    interactX: 26,
    interactZ: 220,
    color: '#0369a1',
    accentColor: '#38bdf8',
  },
  {
    id: 'banfora_stade',
    cityId: 'banfora',
    name: 'Stade des Cascades',
    subtitle: 'Tournois sportifs & entraînement physique',
    category: 'stadium',
    x: -36,
    z: 230,
    width: 20,
    depth: 15,
    height: 8.5,
    interactX: -20,
    interactZ: 230,
    color: '#065f46',
    accentColor: '#34d399',
  },
  {
    id: 'banfora_villa',
    cityId: 'banfora',
    name: 'Villas Lacustres de Banfora',
    subtitle: 'Quartier résidentiel au bord de la rivière',
    category: 'home_dur',
    x: 32,
    z: 186,
    width: 15,
    depth: 13,
    height: 8.5,
    interactX: 18,
    interactZ: 186,
    color: '#f8fafc',
    accentColor: '#06b6d4',
  },
  {
    id: 'banfora_police',
    cityId: 'banfora',
    name: 'Poste Sécurité Routière Sud',
    subtitle: 'Contrôle routier de l’autoroute & casques moto',
    category: 'police_station',
    x: 0,
    z: 244,
    width: 16,
    depth: 12,
    height: 9.0,
    interactX: 0,
    interactZ: 232,
    color: '#1e3a8a',
    accentColor: '#38bdf8',
  },
];

export const SOTRACO_BUS_STOPS: BusStopDefinition[] = [
  {
    id: 'stop_mairie',
    cityId: 'ouaga',
    name: 'Arrêt Mairie Centrale',
    subtitle: 'Place de la Mairie & Grande Mosquée (Ouaga)',
    x: -12,
    z: 10,
    yaw: Math.PI,
  },
  {
    id: 'stop_resto',
    cityId: 'ouaga',
    name: 'Arrêt Restaurant Le Prestige',
    subtitle: 'Restaurant, Maquis & Grand Marché (Ouaga)',
    x: -25,
    z: 62,
    yaw: -Math.PI / 2,
  },
  {
    id: 'stop_boutique',
    cityId: 'ouaga',
    name: 'Arrêt Boutique & Gare',
    subtitle: 'Boutique Mode, Chaussures & Gare Routière',
    x: 30,
    z: 76,
    yaw: Math.PI / 2,
  },
  {
    id: 'stop_banque',
    cityId: 'ouaga',
    name: 'Arrêt Banque & Atelier',
    subtitle: 'Banque, Caisse & Atelier Mécanicien',
    x: 76,
    z: 26,
    yaw: Math.PI,
  },
  {
    id: 'stop_csps',
    cityId: 'ouaga',
    name: 'Arrêt CSPS & Église',
    subtitle: 'Centre de Santé & Église Saint-Michel',
    x: 76,
    z: -24,
    yaw: Math.PI,
  },
  {
    id: 'stop_airport',
    cityId: 'ouaga',
    name: 'Arrêt Aéroport & Écoles',
    subtitle: 'Aéroport International & Écoles',
    x: 56,
    z: -76,
    yaw: -Math.PI / 2,
  },
  {
    id: 'stop_bobo',
    cityId: 'bobo',
    name: 'Gare Interurbaine Bobo-Sya',
    subtitle: 'Mairie de Bobo, Concession & Dioulassoba',
    x: -178,
    z: -175,
    yaw: Math.PI / 2,
  },
  {
    id: 'stop_koudougou',
    cityId: 'koudougou',
    name: 'Arrêt Campus Koudougou',
    subtitle: 'Université, CHR & Maison Textile',
    x: 178,
    z: -175,
    yaw: -Math.PI / 2,
  },
  {
    id: 'stop_banfora',
    cityId: 'banfora',
    name: 'Arrêt Banfora-Cascades',
    subtitle: 'Restaurant Panorama, Lac & Aérodrome Sud',
    x: 0,
    z: 196,
    yaw: 0,
  },
];

export interface JobDefinition {
  id: string;
  title: string;
  minAge: number;
  minEducation: number;
  payPerShift: number;
  energyCost: number;
  description: string;
}

export const JOBS: JobDefinition[] = [
  {
    id: 'agriculteur',
    title: 'Agriculteur / Maraîcher',
    minAge: 13,
    minEducation: 0,
    payPerShift: 3500,
    energyCost: 22,
    description: 'Cultivez mil, maïs et légumes frais pour nourrir le quartier.',
  },
  {
    id: 'commercant',
    title: 'Commerçant au Marché',
    minAge: 15,
    minEducation: 0,
    payPerShift: 5500,
    energyCost: 18,
    description: 'Vendez tissus wax, épices et denrées sur les étals animés.',
  },
  {
    id: 'couturier',
    title: 'Couturier (Boubou & Pagne)',
    minAge: 16,
    minEducation: 1,
    payPerShift: 7500,
    energyCost: 18,
    description: 'Confectionnez boubous brodés et ensembles en pagne sur mesure.',
  },
  {
    id: 'taximan_moto',
    title: 'Taximan Moto (Zémidjan)',
    minAge: 18,
    minEducation: 1,
    payPerShift: 10500,
    energyCost: 24,
    description: 'Transportez les passagers entre la gare routière et le marché.',
  },
  {
    id: 'mecanicien',
    title: 'Mécanicien Deux-Roues',
    minAge: 18,
    minEducation: 2,
    payPerShift: 14000,
    energyCost: 25,
    description: 'Entretenez motos Jakarta et tricycles à l’atelier.',
  },
  {
    id: 'enseignant',
    title: 'Enseignant',
    minAge: 20,
    minEducation: 4,
    payPerShift: 22000,
    energyCost: 22,
    description: 'Formez les enfants et jeunes à l’école publique ou privée.',
  },
  {
    id: 'infirmier',
    title: 'Infirmier au CSPS',
    minAge: 21,
    minEducation: 6,
    payPerShift: 30000,
    energyCost: 26,
    description: 'Soignez le paludisme et veillez sur la santé des habitants.',
  },
  {
    id: 'fonctionnaire',
    title: 'Fonctionnaire d’État',
    minAge: 22,
    minEducation: 8,
    payPerShift: 45000,
    energyCost: 24,
    description: 'Administrez les projets publics à la Mairie et aux finances.',
  },
  {
    id: 'chauffeur_sotraco',
    title: 'Chauffeur de Bus SOTRACO',
    minAge: 18,
    minEducation: 2,
    payPerShift: 18500,
    energyCost: 24,
    description: 'Conduisez la ligne municipale SOTRACO et desservez les arrêts de la ville.',
  },
  {
    id: 'pilote_avion',
    title: 'Pilote d’Avion',
    minAge: 22,
    minEducation: 7,
    payPerShift: 65000,
    energyCost: 28,
    description: 'Assurez les liaisons aériennes depuis l’Aéroport International.',
  },
];

export const JOB_PHYSICAL_MISSIONS: Record<
  string,
  {
    requiredVehicleKind?: 'bus' | 'plane' | 'moto';
    checkpoints: WorkTaskCheckpoint[];
  }
> = {
  agriculteur: {
    checkpoints: [
      { x: -34, z: -42, label: 'Parcelle Sud (Semis)', actionVerb: 'Planter et arroser les cultures' },
      { x: -46, z: -48, label: 'Champ de Mil (Récolte)', actionVerb: 'Récolter les paniers de mil' },
      { x: -32, z: 21, label: 'Étal du Grand Marché', actionVerb: 'Livrer les cagettes fraîches' },
    ],
  },
  commercant: {
    checkpoints: [
      { x: -32, z: 21, label: 'Grand Marché (Stock)', actionVerb: 'Charger les tissus et denrées' },
      { x: 0, z: -29, label: 'Kiosque Central', actionVerb: 'Livrer et encaisser les commandes' },
      { x: 38, z: 74, label: 'Boutique Mode', actionVerb: 'Réapprovisionner les rayons' },
    ],
  },
  couturier: {
    checkpoints: [
      { x: -32, z: 21, label: 'Marché aux Tissus', actionVerb: 'Choisir les pagnes wax' },
      { x: 38, z: 74, label: 'Atelier Couture Boutique', actionVerb: 'Coudre et broder le boubou' },
      { x: 0, z: 9, label: 'Livraison Mairie', actionVerb: 'Remettre la tenue de cérémonie' },
    ],
  },
  taximan_moto: {
    requiredVehicleKind: 'moto',
    checkpoints: [
      { x: 0, z: 33, label: 'Gare Routière (Client 1)', actionVerb: 'Prendre un passager' },
      { x: -32, z: 21, label: 'Grand Marché (Dépose)', actionVerb: 'Déposer le passager & encaisser' },
      { x: 34, z: 0, label: 'CSPS Santé (Course 2)', actionVerb: 'Terminer la course rapide' },
    ],
  },
  mecanicien: {
    checkpoints: [
      { x: 32, z: 21, label: 'Atelier Mécanicien', actionVerb: 'Préparer la caisse à outils' },
      { x: 0, z: 33, label: 'Dépannage Gare Routière', actionVerb: 'Réparer un moteur en panne' },
      { x: 32, z: 21, label: 'Contrôle Final Atelier', actionVerb: 'Tester les freins et bougies' },
    ],
  },
  enseignant: {
    checkpoints: [
      { x: 28, z: -39, label: 'École Publique (Salle A)', actionVerb: 'Dispenser la leçon du matin' },
      { x: 54, z: -39, label: 'Institut Privé (Devoirs)', actionVerb: 'Corriger les cahiers d’examen' },
      { x: 28, z: -39, label: 'Réunion Pédagogique', actionVerb: 'Valider les bulletins scolaires' },
    ],
  },
  infirmier: {
    checkpoints: [
      { x: 34, z: 0, label: 'Accueil CSPS Santé', actionVerb: 'Trier les patients et fièvres' },
      { x: 40, z: -6, label: 'Salle de Soins CSPS', actionVerb: 'Préparer les vaccins et soins' },
      { x: -32, z: -21, label: 'Visite à Domicile Quartier', actionVerb: 'Effectuer la ronde de prévention' },
    ],
  },
  fonctionnaire: {
    checkpoints: [
      { x: 0, z: 9, label: 'Guichet Place & Mairie', actionVerb: 'Signer les actes d’état civil' },
      { x: 74, z: 32, label: 'Banque & Finances', actionVerb: 'Valider le budget municipal' },
      { x: 0, z: 9, label: 'Bureau du Maire', actionVerb: 'Clôturer les dossiers du jour' },
    ],
  },
  chauffeur_sotraco: {
    requiredVehicleKind: 'bus',
    checkpoints: [
      { x: -12, z: 10, label: 'Arrêt Mairie Centrale', actionVerb: 'Embarquer les voyageurs SOTRACO' },
      { x: 30, z: 76, label: 'Arrêt Boutique & Gare', actionVerb: 'Desservir l’arrêt Boutique & Gare' },
      { x: 56, z: -76, label: 'Arrêt Aéroport & Écoles', actionVerb: 'Terminer la boucle SOTRACO' },
    ],
  },
  pilote_avion: {
    requiredVehicleKind: 'plane',
    checkpoints: [
      { x: 78, z: -74, label: 'Aéroport (Embarquement)', actionVerb: 'Inspecter l’avion avant décollage' },
      { x: 0, z: 0, label: 'Survol Place & Mairie', actionVerb: 'Effectuer le survol aérien de la ville' },
      { x: 90, z: -84, label: 'Piste Aéroport (Atterrissage)', actionVerb: 'Poser l’appareil en sécurité' },
    ],
  },
};

export const SCHOOL_QUIZZES_BY_LEVEL: Record<number, SchoolQuizQuestion[]> = {
  1: [
    {
      id: 'q1_1',
      question: 'Combien font 7 + 5 ?',
      options: ['11', '12', '13', '14'],
      correctIndex: 1,
      explanation: '7 + 5 = 12.',
    },
    {
      id: 'q1_2',
      question: 'Quelle couleur indique qu’il faut obligatoirement s’arrêter au feu tricolore ?',
      options: ['Vert', 'Bleu', 'Rouge', 'Blanc'],
      correctIndex: 2,
      explanation: 'Le feu rouge impose l’arrêt immédiat avant la ligne.',
    },
    {
      id: 'q1_3',
      question: 'Quel équipement est obligatoire pour conduire une moto ?',
      options: ['Un parapluie', 'Un casque intégral', 'Des lunettes de soleil', 'Une valise'],
      correctIndex: 1,
      explanation: 'Le casque protège la tête et est exigé par la police.',
    },
    {
      id: 'q1_4',
      question: 'Combien de jours compte une semaine complète ?',
      options: ['5 jours', '6 jours', '7 jours', '10 jours'],
      correctIndex: 2,
      explanation: 'Une semaine compte 7 jours.',
    },
  ],
  2: [
    {
      id: 'q2_1',
      question: 'Combien font 8 × 4 ?',
      options: ['24', '28', '32', '36'],
      correctIndex: 2,
      explanation: '8 multiplié par 4 égale 32.',
    },
    {
      id: 'q2_2',
      question: 'Où doit-on se rendre en priorité en cas de paludisme ou fièvre ?',
      options: ['Au maquis', 'Au CSPS (Centre de Santé)', 'À l’aéroport', 'À la boutique'],
      correctIndex: 1,
      explanation: 'Le CSPS assure les diagnostics et soins médicaux.',
    },
    {
      id: 'q2_3',
      question: 'Quelle monnaie est utilisée dans la ville ?',
      options: ['Le Dollar', 'Le Yen', 'Le Franc CFA (FCFA)', 'La Livre'],
      correctIndex: 2,
      explanation: 'L’économie locale fonctionne en Francs CFA.',
    },
    {
      id: 'q2_4',
      question: 'Quel vent sec apporte de la poussière dorée durant la saison sèche ?',
      options: ['Le mistral', 'L’Harmattan', 'La mousson', 'Le blizzard'],
      correctIndex: 1,
      explanation: 'L’Harmattan est le vent sec caractéristique d’Afrique de l’Ouest.',
    },
  ],
  3: [
    {
      id: 'q3_1',
      question: 'Si un jus de bissap coûte 350 FCFA, combien coûtent 3 jus ?',
      options: ['950 FCFA', '1 000 FCFA', '1 050 FCFA', '1 150 FCFA'],
      correctIndex: 2,
      explanation: '3 × 350 = 1 050 FCFA.',
    },
    {
      id: 'q3_2',
      question: 'Quel document officiel est délivré à la Mairie ?',
      options: ['Un billet d’avion', 'Un acte de mariage / état civil', 'Un menu du jour', 'Une ordonnance'],
      correctIndex: 1,
      explanation: 'La Mairie gère l’état civil et les mariages.',
    },
    {
      id: 'q3_3',
      question: 'Que permet de transporter le réseau de bus SOTRACO ?',
      options: ['Uniquement des marchandises', 'Les citoyens entre les quartiers', 'Seulement les avions', 'Le sable du désert'],
      correctIndex: 1,
      explanation: 'La SOTRACO est le transport urbain collectif de la ville.',
    },
    {
      id: 'q3_4',
      question: 'Quelle est la bonne formule pour calculer le périmètre d’un carré de côté 6 m ?',
      options: ['12 m', '18 m', '24 m', '36 m'],
      correctIndex: 2,
      explanation: '4 × 6 = 24 m.',
    },
  ],
  4: [
    {
      id: 'q4_1',
      question: 'À partir de quel âge légal peut-on se marier dans la ville ?',
      options: ['15 ans', '16 ans', '18 ans', '25 ans'],
      correctIndex: 2,
      explanation: 'Le mariage est autorisé à partir de 18 ans révolus.',
    },
    {
      id: 'q4_2',
      question: 'Combien font 144 ÷ 12 ?',
      options: ['10', '11', '12', '14'],
      correctIndex: 2,
      explanation: '12 × 12 = 144.',
    },
    {
      id: 'q4_3',
      question: 'Quel geste réduit directement le risque de maladies infectieuses ou cutanées ?',
      options: ['Rouler vite', 'Maintenir une bonne hygiène et se laver', 'Ignorer la soif', 'Sauter les repas'],
      correctIndex: 1,
      explanation: 'L’hygiène régulière protège durablement la santé.',
    },
    {
      id: 'q4_4',
      question: 'Quel bâtiment transforme l’épargne citoyenne avec intérêts ?',
      options: ['La Banque & Microfinance', 'Le Stade', 'La Gare Routière', 'Le Kiosque'],
      correctIndex: 0,
      explanation: 'La Banque gère les dépôts et les intérêts.',
    },
  ],
  5: [
    {
      id: 'q5_1',
      question: 'Un trajet en bus dure 20 minutes à 36 km/h. Quelle distance est parcourue ?',
      options: ['10 km', '12 km', '15 km', '18 km'],
      correctIndex: 1,
      explanation: '20 min = 1/3 d’heure, et 36 ÷ 3 = 12 km.',
    },
    {
      id: 'q5_2',
      question: 'Dans une phrase : « Les élèves préparent leur examen. », quel est le sujet ?',
      options: ['préparent', 'examen', 'Les élèves', 'leur'],
      correctIndex: 2,
      explanation: '« Les élèves » est le groupe nominal sujet.',
    },
    {
      id: 'q5_3',
      question: 'Quel gaz respirons-nous principalement pour vivre ?',
      options: ['Le dioxygène (O₂)', 'Le gaz carbonique', 'L’hélium', 'L’argon'],
      correctIndex: 0,
      explanation: 'Le dioxygène est indispensable à la respiration humaine.',
    },
    {
      id: 'q5_4',
      question: 'Quel métier exige un diplôme avancé pour soigner les citoyens au CSPS ?',
      options: ['Infirmier', 'Mécanicien', 'Commerçant', 'Taximan'],
      correctIndex: 0,
      explanation: 'L’infirmier assure les soins de santé au CSPS.',
    },
  ],
  6: [
    {
      id: 'q6_1',
      question: 'Quel pourcentage représente 25 000 FCFA sur 100 000 FCFA ?',
      options: ['15 %', '20 %', '25 %', '30 %'],
      correctIndex: 2,
      explanation: '25 000 / 100 000 = 25 %.',
    },
    {
      id: 'q6_2',
      question: 'En cas d’accident de la circulation, où doit être conduit le véhicule endommagé ?',
      options: ['À l’atelier du Mécanicien', 'À l’école', 'Au restaurant', 'À la mosquée'],
      correctIndex: 0,
      explanation: 'Le mécanicien répare le véhicule avant sa remise en circulation.',
    },
    {
      id: 'q6_3',
      question: 'Quelle planète est la troisième en partant du Soleil ?',
      options: ['Mars', 'Vénus', 'La Terre', 'Jupiter'],
      correctIndex: 2,
      explanation: 'Mercure, Vénus, puis la Terre.',
    },
    {
      id: 'q6_4',
      question: 'Quelle forme d’énergie alimente principalement les lampadaires et bâtiments modernes ?',
      options: ['L’électricité', 'La vapeur de sable', 'Le magnétisme pur', 'Le son'],
      correctIndex: 0,
      explanation: 'L’électricité alimente l’éclairage urbain.',
    },
  ],
  7: [
    {
      id: 'q7_1',
      question: 'Résoudre l’équation : 3x + 6 = 27. Que vaut x ?',
      options: ['5', '6', '7', '9'],
      correctIndex: 2,
      explanation: '3x = 21 donc x = 7.',
    },
    {
      id: 'q7_2',
      question: 'En aéronautique, quelle force permet à un avion de s’élever dans les airs ?',
      options: ['La portance', 'La gravité', 'Le frottement des roues', 'Le freinage'],
      correctIndex: 0,
      explanation: 'La portance générée par les ailes soulève l’avion.',
    },
    {
      id: 'q7_3',
      question: 'Quel instrument mesure la pression atmosphérique en météorologie ?',
      options: ['Le thermomètre', 'Le baromètre', 'Le voltmètre', 'Le chronomètre'],
      correctIndex: 1,
      explanation: 'Le baromètre mesure la pression atmosphérique.',
    },
    {
      id: 'q7_4',
      question: 'Quelle institution assure la sécurité routière et sanctionne les infractions ?',
      options: ['Le Commissariat de Police', 'La Boutique Mode', 'Le Maquis', 'Le Kiosque'],
      correctIndex: 0,
      explanation: 'La police veille au respect du code de la route.',
    },
  ],
  8: [
    {
      id: 'q8_1',
      question: 'Un salaire de 40 000 FCFA reçoit une prime de +25 %. Quel est le total ?',
      options: ['45 000 FCFA', '48 000 FCFA', '50 000 FCFA', '52 000 FCFA'],
      correctIndex: 2,
      explanation: '25 % de 40 000 = 10 000 ; 40 000 + 10 000 = 50 000 FCFA.',
    },
    {
      id: 'q8_2',
      question: 'Quel principe garantit qu’un contrat ou mariage respecte la loi civile ?',
      options: ['L’état de droit', 'Le hasard', 'La rumeur', 'La vitesse'],
      correctIndex: 0,
      explanation: 'L’état de droit encadre les actes civils officiels.',
    },
    {
      id: 'q8_3',
      question: 'Quel organe pompe le sang dans tout le corps humain ?',
      options: ['Le foie', 'Le cœur', 'L’estomac', 'Le rein'],
      correctIndex: 1,
      explanation: 'Le cœur propulse le sang dans le système circulatoire.',
    },
    {
      id: 'q8_4',
      question: 'Si une entreprise investit à +8 % par cycle sur 100 000 FCFA, quel gain obtient-elle ?',
      options: ['4 000 FCFA', '8 000 FCFA', '12 000 FCFA', '16 000 FCFA'],
      correctIndex: 1,
      explanation: '8 % de 100 000 = 8 000 FCFA.',
    },
  ],
};

export function getQuizQuestionsForLevel(targetLevel: number): SchoolQuizQuestion[] {
  const clamped = Math.max(1, Math.min(8, targetLevel));
  return SCHOOL_QUIZZES_BY_LEVEL[clamped] || SCHOOL_QUIZZES_BY_LEVEL[1];
}

export interface ShopCatalogItem {
  id: string;
  name: string;
  category: 'food' | 'drink' | 'clothing' | 'shoes' | 'property' | 'vehicle' | 'item';
  price: number;
  description: string;
  imageUrl: string;
  soldAt: BuildingCategory[];
  hungerRestore?: number;
  thirstRestore?: number;
  happinessRestore?: number;
  energyRestore?: number;
  hygieneRestore?: number;
  healthRestore?: number;
  curesIllness?: boolean;
  outfitColor?: string;
  outfitStyle?: OutfitStyle;
  shoeColor?: string;
  shoeStyle?: ShoeStyle;
  vehicleColor?: string;
  vehicleKind?: 'bicycle' | 'moto' | 'tricycle' | 'car' | 'bus' | 'plane';
  housingUpgrade?: 'banco' | 'dur';
}

const IMG_MEALS = '/src/assets/images/prod_african_meals_1795552701526.jpg';
const IMG_DRINKS = '/src/assets/images/prod_african_drinks_1795552701998.jpg';
const IMG_CLOTHING = '/src/assets/images/prod_wax_clothing_1795552702167.jpg';
const IMG_VEHICLES = '/src/assets/images/prod_moto_helmet_1795552703220.jpg';
const IMG_HEALTH = '/src/assets/images/prod_health_clinic_1795552703056.jpg';
const IMG_HOUSES = '/src/assets/images/city_boulevard_1795524398224.jpg';
const IMG_PLANES = '/src/assets/images/prod_airport_plane_1795553840940.jpg';
const IMG_BUSES = '/src/assets/images/prod_sotraco_bus_1795553840613.jpg';
const IMG_SHOES = '/src/assets/images/prod_shoes_fashion_1795553841715.jpg';
const IMG_BICYCLES = '/src/assets/images/prod_bicycle_sport_1795553841203.jpg';
const IMG_RESTAURANT = '/src/assets/images/grand_restaurant_1795524401915.jpg';

export const SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: 'pain_omelette',
    name: 'Pain-Omelette du Kiosque',
    category: 'food',
    price: 400,
    description: 'Restaure +28 Faim et +8 Bonheur.',
    imageUrl: IMG_MEALS,
    soldAt: ['kiosk', 'market'],
    hungerRestore: 28,
    happinessRestore: 8,
  },
  {
    id: 'to_sauce',
    name: 'Plat de Tô Sauce Gombo',
    category: 'food',
    price: 500,
    description: 'Plat traditionnel consistant (+42 Faim, +10 Bonheur).',
    imageUrl: IMG_MEALS,
    soldAt: ['market', 'maquis'],
    hungerRestore: 42,
    happinessRestore: 10,
  },
  {
    id: 'riz_gras',
    name: 'Riz Gras au Poulet',
    category: 'food',
    price: 1200,
    description: 'Grand classique festif (+60 Faim, +18 Bonheur).',
    imageUrl: IMG_MEALS,
    soldAt: ['market', 'maquis'],
    hungerRestore: 60,
    happinessRestore: 18,
  },
  {
    id: 'alloco',
    name: 'Alloco & Poisson Braisé',
    category: 'food',
    price: 1500,
    description: 'Spécialité du Maquis Le Baobab (+68 Faim, +24 Bonheur).',
    imageUrl: IMG_MEALS,
    soldAt: ['maquis'],
    hungerRestore: 68,
    happinessRestore: 24,
  },
  {
    id: 'eau_sachet',
    name: 'Eau Fraîche Purifiée',
    category: 'drink',
    price: 100,
    description: 'Restaure +45 Soif.',
    imageUrl: IMG_DRINKS,
    soldAt: ['kiosk', 'market', 'bus_station'],
    thirstRestore: 45,
  },
  {
    id: 'cafe_touba',
    name: 'Café Touba Épicé',
    category: 'drink',
    price: 250,
    description: 'Restaure +30 Soif et +18 Énergie.',
    imageUrl: IMG_DRINKS,
    soldAt: ['kiosk', 'bus_station'],
    thirstRestore: 30,
    energyRestore: 18,
    happinessRestore: 8,
  },
  {
    id: 'bissap',
    name: 'Jus de Bissap Glacé',
    category: 'drink',
    price: 350,
    description: 'Fleur d’hibiscus fraîche (+50 Soif, +15 Bonheur).',
    imageUrl: IMG_DRINKS,
    soldAt: ['market', 'maquis', 'kiosk'],
    thirstRestore: 50,
    happinessRestore: 15,
  },
  {
    id: 'gingembre',
    name: 'Jus de Gingembre (Gnamakoudji)',
    category: 'drink',
    price: 400,
    description: 'Boisson tonifiante (+45 Soif, +15 Énergie).',
    imageUrl: IMG_DRINKS,
    soldAt: ['market', 'maquis'],
    thirstRestore: 45,
    energyRestore: 15,
    happinessRestore: 12,
  },
  {
    id: 'antipaludeen',
    name: 'Kit Antipalu & Soins',
    category: 'item',
    price: 2500,
    description: 'Soigne toute maladie active et restaure +35 Santé.',
    imageUrl: IMG_HEALTH,
    soldAt: ['clinic', 'market'],
    curesIllness: true,
    healthRestore: 35,
  },
  {
    id: 'trousse_secours',
    name: 'Trousse Premiers Soins',
    category: 'item',
    price: 4000,
    description: 'Traitement complet après accident ou infection (+45 Santé).',
    imageUrl: IMG_HEALTH,
    soldAt: ['clinic'],
    curesIllness: true,
    healthRestore: 45,
  },
  {
    id: 'savon_douche',
    name: 'Savon Karité & Hygiène',
    category: 'item',
    price: 800,
    description: 'Nettoie immédiatement (+55 Hygiène, réduit le risque de maladie).',
    imageUrl: IMG_HEALTH,
    soldAt: ['market', 'kiosk', 'clinic'],
    hygieneRestore: 55,
    happinessRestore: 6,
  },
  {
    id: 'yassa_royal',
    name: 'Poulet Yassa Gastronomique',
    category: 'food',
    price: 4500,
    description: 'Spécialité du Restaurant Le Prestige (+75 Faim, +28 Bonheur).',
    imageUrl: IMG_RESTAURANT,
    soldAt: ['restaurant'],
    hungerRestore: 75,
    happinessRestore: 28,
  },
  {
    id: 'capitaine_braise',
    name: 'Capitaine Braisé & Légumes',
    category: 'food',
    price: 6500,
    description: 'Poisson noble grillé au feu de bois (+82 Faim, +32 Bonheur).',
    imageUrl: IMG_RESTAURANT,
    soldAt: ['restaurant'],
    hungerRestore: 82,
    happinessRestore: 32,
  },
  {
    id: 'menu_prestige_duo',
    name: 'Menu Dîner aux Chandelles',
    category: 'food',
    price: 12000,
    description: 'Menu complet 3 services pour dîners mémorables (+95 Faim, +40 Bonheur).',
    imageUrl: IMG_RESTAURANT,
    soldAt: ['restaurant'],
    hungerRestore: 95,
    happinessRestore: 40,
  },
  {
    id: 'casque_moto',
    name: 'Casque Intégral Moto',
    category: 'item',
    price: 8500,
    description: 'Obligatoire à moto et mototaxi : évite les poursuites et amendes de police.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'market', 'bus_station', 'police_station'],
  },
  {
    id: 'pagne_traditionnel',
    name: 'Pagne Traditionnel Tissé',
    category: 'clothing',
    price: 15000,
    description: 'Tissage artisanal aux motifs géométriques.',
    imageUrl: IMG_CLOTHING,
    soldAt: ['market', 'fashion_shop'],
    outfitColor: '#d97706',
    outfitStyle: 'pagne',
  },
  {
    id: 'boubou_royal',
    name: 'Grand Boubou Brodé',
    category: 'clothing',
    price: 25000,
    description: 'Boubou ample élégant bleu indigo et or.',
    imageUrl: IMG_CLOTHING,
    soldAt: ['market', 'fashion_shop'],
    outfitColor: '#1d4ed8',
    outfitStyle: 'boubou',
  },
  {
    id: 'boubou_blanc_prestige',
    name: 'Boubou Blanc Cérémonie',
    category: 'clothing',
    price: 38000,
    description: 'Grand boubou blanc éclatant pour mariages et fêtes.',
    imageUrl: IMG_CLOTHING,
    soldAt: ['fashion_shop', 'market', 'city_hall'],
    outfitColor: '#f8fafc',
    outfitStyle: 'boubou',
  },
  {
    id: 'wax_royal',
    name: 'Ensemble Wax Royal',
    category: 'clothing',
    price: 32000,
    description: 'Tissu Wax éclatant aux couleurs vibrantes.',
    imageUrl: IMG_CLOTHING,
    soldAt: ['market', 'fashion_shop'],
    outfitColor: '#059669',
    outfitStyle: 'wax',
  },
  {
    id: 'costume_presidentiel',
    name: 'Costume Trois-Pièces Prestige',
    category: 'clothing',
    price: 55000,
    description: 'Costume anthracite taillé sur mesure pour affaires et dîners.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'city_hall', 'bank'],
    outfitColor: '#1e293b',
    outfitStyle: 'suit',
  },
  {
    id: 'robe_emeraude',
    name: 'Robe de Soirée Émeraude',
    category: 'clothing',
    price: 42000,
    description: 'Tenue élégante vert émeraude idéale pour le restaurant.',
    imageUrl: IMG_CLOTHING,
    soldAt: ['fashion_shop', 'restaurant'],
    outfitColor: '#047857',
    outfitStyle: 'pagne',
  },
  {
    id: 'survetement_stade',
    name: 'Survêtement Athlétique',
    category: 'clothing',
    price: 18000,
    description: 'Tenue sportive respirante rouge et blanc.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'stadium'],
    outfitColor: '#dc2626',
    outfitStyle: 'jersey',
  },
  {
    id: 'uniforme_sotraco',
    name: 'Uniforme Chauffeur SOTRACO',
    category: 'clothing',
    price: 22000,
    description: 'Veste verte officielle des conducteurs de bus SOTRACO.',
    imageUrl: IMG_BUSES,
    soldAt: ['fashion_shop', 'bus_station', 'city_hall'],
    outfitColor: '#15803d',
    outfitStyle: 'varsity',
  },
  {
    id: 'uniforme_pilote',
    name: 'Uniforme Pilote de Ligne',
    category: 'clothing',
    price: 68000,
    description: 'Costume bleu nuit de commandant de bord.',
    imageUrl: IMG_PLANES,
    soldAt: ['fashion_shop', 'airport'],
    outfitColor: '#0f172a',
    outfitStyle: 'suit',
  },
  {
    id: 'chaussures_baskets',
    name: 'Baskets Urbaines Blanches',
    category: 'shoes',
    price: 14000,
    description: 'Baskets confortables à semelle épaisse pour marcher partout.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'market', 'stadium'],
    shoeColor: '#f8fafc',
    shoeStyle: 'sneakers',
  },
  {
    id: 'chaussures_mocassins',
    name: 'Mocassins Cuir Prestige',
    category: 'shoes',
    price: 24000,
    description: 'Chaussures de ville cirées idéales pour bureau, mairie et resto.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'city_hall'],
    shoeColor: '#451a03',
    shoeStyle: 'loafers',
  },
  {
    id: 'chaussures_sandales',
    name: 'Sandales Artisanales Cuir',
    category: 'shoes',
    price: 7500,
    description: 'Sandales légères et aérées adaptées à la chaleur.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'market'],
    shoeColor: '#b45309',
    shoeStyle: 'sandals',
  },
  {
    id: 'chaussures_bottes',
    name: 'Bottes Robustes Tout-Terrain',
    category: 'shoes',
    price: 29000,
    description: 'Bottes montantes idéales pour la saison des pluies et chantiers.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'mechanic'],
    shoeColor: '#1e293b',
    shoeStyle: 'boots',
  },
  {
    id: 'baskets_runner_pro',
    name: 'Baskets Runner Pro Air',
    category: 'shoes',
    price: 19500,
    description: 'Baskets sport sculptées à semelle amortissante bicolore et lacets.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'market', 'stadium'],
    shoeColor: '#dc2626',
    shoeStyle: 'sneakers',
  },
  {
    id: 'derbies_cuir_italien',
    name: 'Derbies Cuir Verni Camel',
    category: 'shoes',
    price: 28000,
    description: 'Chaussures de gala en cuir poli avec talon empilé et couture fine.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'city_hall'],
    shoeColor: '#78350f',
    shoeStyle: 'loafers',
  },
  {
    id: 'bottes_cuir_moto',
    name: 'Bottes Cuir Racing & Chantier',
    category: 'shoes',
    price: 34000,
    description: 'Bottes renforcées à semelle crantée et œillets métalliques.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'mechanic'],
    shoeColor: '#111827',
    shoeStyle: 'boots',
  },
  {
    id: 'sandales_dorees',
    name: 'Sandales Artisanales Dorées',
    category: 'shoes',
    price: 11500,
    description: 'Sandales en cuir tressé avec boucle dorée et semelle anatomique.',
    imageUrl: IMG_SHOES,
    soldAt: ['fashion_shop', 'market'],
    shoeColor: '#d97706',
    shoeStyle: 'sandals',
  },
  {
    id: 'tenue_couturier',
    name: 'Tenue de Cérémonie Sur-Mesure',
    category: 'clothing',
    price: 45000,
    description: 'Coupe prestige rouge bordeaux brodée.',
    imageUrl: IMG_CLOTHING,
    soldAt: ['market', 'city_hall', 'fashion_shop'],
    outfitColor: '#b91c1c',
    outfitStyle: 'boubou',
  },
  {
    id: 'maison_banco',
    name: 'Maison Familiale en Banco',
    category: 'property',
    price: 180000,
    description: 'Maison en terre crue fraîche et conviviale avec cour.',
    imageUrl: IMG_HOUSES,
    soldAt: ['city_hall', 'office', 'bank'],
    housingUpgrade: 'banco',
  },
  {
    id: 'maison_dur',
    name: 'Villa Moderne en Dur',
    category: 'property',
    price: 950000,
    description: 'Maison en béton, véranda et toiture durable pour la lignée.',
    imageUrl: IMG_HOUSES,
    soldAt: ['city_hall', 'office', 'bank'],
    housingUpgrade: 'dur',
  },
  {
    id: 'velo_urbain',
    name: 'Vélo Urbain Classique',
    category: 'vehicle',
    price: 45000,
    description: 'Vélo écologique sans permis dès 8 ans (aucun carburant requis).',
    imageUrl: IMG_BICYCLES,
    soldAt: ['mechanic', 'market', 'stadium', 'bus_station'],
    vehicleColor: '#10b981',
    vehicleKind: 'bicycle',
  },
  {
    id: 'velo_course',
    name: 'Vélo Sport VTT Pro',
    category: 'vehicle',
    price: 95000,
    description: 'Vélo tout-terrain rapide avec cadre en aluminium.',
    imageUrl: IMG_BICYCLES,
    soldAt: ['mechanic', 'stadium', 'fashion_shop'],
    vehicleColor: '#2563eb',
    vehicleKind: 'bicycle',
  },
  {
    id: 'moto_jakarta',
    name: 'Moto Jakarta 110cc',
    category: 'vehicle',
    price: 350000,
    description: 'Moto agile (casque obligatoire !).',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic'],
    vehicleColor: '#dc2626',
    vehicleKind: 'moto',
  },
  {
    id: 'moto_taxi',
    name: 'Mototaxi Zémidjan Jaune',
    category: 'vehicle',
    price: 520000,
    description: 'Moto-taxi urbaine professionnelle (casque obligatoire !).',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'bus_station'],
    vehicleColor: '#eab308',
    vehicleKind: 'moto',
  },
  {
    id: 'tricycle_cargo',
    name: 'Tricycle Mototaxi Cargo',
    category: 'vehicle',
    price: 850000,
    description: 'Tricycle robuste avec auvent (casque obligatoire !).',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic'],
    vehicleColor: '#0ea5e9',
    vehicleKind: 'tricycle',
  },
  {
    id: 'taxi_urbain',
    name: 'Taxi-Ville Compteur',
    category: 'vehicle',
    price: 1800000,
    description: 'Voiture taxi urbaine confortable et rapide.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'bus_station'],
    vehicleColor: '#f59e0b',
    vehicleKind: 'car',
  },
  {
    id: 'voiture_berline',
    name: 'Berline Urbaine 5 Places',
    category: 'vehicle',
    price: 2200000,
    description: 'Voiture familiale élégante pour rouler sur les avenues.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic'],
    vehicleColor: '#2563eb',
    vehicleKind: 'car',
  },
  {
    id: 'pickup_4x4',
    name: '4x4 Tout-Terrain SUV',
    category: 'vehicle',
    price: 3800000,
    description: 'SUV 4x4 robuste adapté aux pistes et aux routes nationales.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic'],
    vehicleColor: '#1e293b',
    vehicleKind: 'car',
  },
  {
    id: 'pickup_ranger',
    name: 'Pick-up Ranger Double Cabine',
    category: 'vehicle',
    price: 4200000,
    description: 'Vrai pick-up 4x4 à benne ouverte, arceau chromé et pare-buffle.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'office'],
    vehicleColor: '#1d4ed8',
    vehicleKind: 'car',
  },
  {
    id: 'suv_prestige',
    name: 'SUV Prestige V6 Émeraude',
    category: 'vehicle',
    price: 5600000,
    description: 'Grand SUV de luxe avec jantes alliage et calandre chromée.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'bank'],
    vehicleColor: '#15803d',
    vehicleKind: 'car',
  },
  {
    id: 'cabriolet_luxe',
    name: 'Cabriolet Sport Décapotable',
    category: 'vehicle',
    price: 7800000,
    description: 'Roadster décapotable à sellerie cuir beige et arceaux alu.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'fashion_shop'],
    vehicleColor: '#eab308',
    vehicleKind: 'car',
  },
  {
    id: 'supercar_gt',
    name: 'Supercar Coupé V8 GT',
    category: 'vehicle',
    price: 14500000,
    description: 'Coupé sportif aérodynamique à aileron carbone, moteur V8 et quadruple sortie.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['mechanic', 'city_hall'],
    vehicleColor: '#dc2626',
    vehicleKind: 'car',
  },
  {
    id: 'berline_presidentielle',
    name: 'Limousine Présidentielle',
    category: 'vehicle',
    price: 16500000,
    description: 'Grande berline de cérémonie rallongée avec fanions officiels.',
    imageUrl: IMG_VEHICLES,
    soldAt: ['city_hall', 'mechanic'],
    vehicleColor: '#0f172a',
    vehicleKind: 'car',
  },
  {
    id: 'bus_sotraco',
    name: 'Bus Municipal SOTRACO',
    category: 'vehicle',
    price: 5500000,
    description: 'Autobus urbain SOTRACO vert et or pour transporter les citoyens.',
    imageUrl: IMG_BUSES,
    soldAt: ['city_hall', 'bus_station', 'mechanic'],
    vehicleColor: '#15803d',
    vehicleKind: 'bus',
  },
  {
    id: 'avion_brousse',
    name: 'Avion Régional à Hélice',
    category: 'vehicle',
    price: 18000000,
    description: 'Avion léger pilotable dans le ciel de la ville (Espace pour décoller).',
    imageUrl: IMG_PLANES,
    soldAt: ['airport'],
    vehicleColor: '#f8fafc',
    vehicleKind: 'plane',
  },
  {
    id: 'jet_prive',
    name: 'Jet Privé Horizon',
    category: 'vehicle',
    price: 45000000,
    description: 'Avion biréacteur grande vitesse stationné à l’Aéroport International.',
    imageUrl: IMG_PLANES,
    soldAt: ['airport'],
    vehicleColor: '#0284c7',
    vehicleKind: 'plane',
  },
];

export function isBicycleVehicle(vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return false;
  const item = SHOP_CATALOG.find((c) => c.id === vehicleId);
  if (item?.vehicleKind) return item.vehicleKind === 'bicycle';
  return vehicleId.includes('velo');
}

export function isMotorcycleVehicle(vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return false;
  const item = SHOP_CATALOG.find((c) => c.id === vehicleId);
  if (item?.vehicleKind) {
    return item.vehicleKind === 'moto' || item.vehicleKind === 'tricycle';
  }
  return vehicleId.includes('moto') || vehicleId.includes('tricycle');
}

export function isBusVehicle(vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return false;
  const item = SHOP_CATALOG.find((c) => c.id === vehicleId);
  if (item?.vehicleKind) return item.vehicleKind === 'bus';
  return vehicleId.includes('bus_sotraco');
}

export function isPlaneVehicle(vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return false;
  const item = SHOP_CATALOG.find((c) => c.id === vehicleId);
  if (item?.vehicleKind) return item.vehicleKind === 'plane';
  return vehicleId.includes('avion') || vehicleId.includes('jet');
}

export function isCarVehicle(vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return false;
  const item = SHOP_CATALOG.find((c) => c.id === vehicleId);
  if (item?.vehicleKind) {
    return item.vehicleKind === 'car';
  }
  return vehicleId.includes('voiture') || vehicleId.includes('taxi') || vehicleId.includes('pickup');
}

export function canOperateVehicle(ageYears: number, vehicleId: string | null | undefined): boolean {
  if (!vehicleId) return true;
  if (isBicycleVehicle(vehicleId)) {
    return ageYears >= 8;
  }
  return ageYears >= 18;
}

export function getPlayerHomeZone(char: CharacterData): BuildingZone {
  const targetId = char.housingType === 'dur' ? 'home_dur' : 'home_banco';
  return BUILDING_ZONES.find((z) => z.id === targetId) ?? BUILDING_ZONES[1];
}

export const SKIN_PALETTE = [
  '#4b2a17',
  '#63371e',
  '#7c4627',
  '#995d32',
  '#b87444',
  '#d29463',
  '#e8b990',
];

export const HAIR_PALETTE = [
  '#12100e',
  '#291c14',
  '#4a3222',
  '#6b4423',
  '#8b5a2b',
  '#64748b',
];

export const OUTFIT_PALETTE = [
  '#1d4ed8',
  '#d97706',
  '#059669',
  '#b91c1c',
  '#7c3aed',
  '#f8fafc',
];

export const EYE_PALETTE = [
  '#1c1917',
  '#451a03',
  '#3f2314',
  '#047857',
  '#1d4ed8',
];

export const SHOE_PALETTE = [
  '#1e293b',
  '#f8fafc',
  '#78350f',
  '#b91c1c',
  '#0369a1',
  '#d97706',
];

export const SHOE_STYLES: Array<{ id: ShoeStyle; label: string; defaultColor: string }> = [
  { id: 'sneakers', label: 'Baskets', defaultColor: '#f8fafc' },
  { id: 'loafers', label: 'Mocassins', defaultColor: '#451a03' },
  { id: 'sandals', label: 'Sandales', defaultColor: '#b45309' },
  { id: 'boots', label: 'Bottes', defaultColor: '#1e293b' },
];

export const HAIR_STYLES: Array<{ id: 'fade' | 'curly' | 'short' | 'wavy' | 'dreads' | 'long'; label: string }> = [
  { id: 'fade', label: 'Dégradé' },
  { id: 'curly', label: 'Afro / Bouclé' },
  { id: 'short', label: 'Court' },
  { id: 'wavy', label: 'Ondulé' },
  { id: 'dreads', label: 'Tresses / Locks' },
  { id: 'long', label: 'Long' },
];

export const OUTFIT_STYLES: Array<{ id: OutfitStyle; label: string; defaultColor: string }> = [
  { id: 'boubou', label: 'Boubou', defaultColor: '#1d4ed8' },
  { id: 'pagne', label: 'Pagne', defaultColor: '#d97706' },
  { id: 'wax', label: 'Tissu Wax', defaultColor: '#059669' },
  { id: 'tshirt', label: 'T-Shirt', defaultColor: '#f8fafc' },
  { id: 'suit', label: 'Costume', defaultColor: '#334155' },
  { id: 'varsity', label: 'Veste', defaultColor: '#1e293b' },
  { id: 'hoodie', label: 'Sweat', defaultColor: '#7c3aed' },
  { id: 'jersey', label: 'Maillot Sport', defaultColor: '#dc2626' },
];
