import { AgingSpeed, BuildingZone, LifeStage } from './types.ts';

export const WORLD_BOUNDARY = 88;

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
    walkSpeed: 4.2,
    runSpeed: 6.4,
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
    walkSpeed: 4.8,
    runSpeed: 7.8,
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
    walkSpeed: 5.2,
    runSpeed: 8.6,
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
    label: 'Senior Éternel',
    minAge: 60,
    maxAge: null,
    canJump: true,
    canRun: false,
    canWork: true,
    canStudy: true,
    canRomance: true,
    canDrive: true,
    walkSpeed: 4.1,
    runSpeed: 4.1,
    badgeColor: '#e2e8f0',
  },
};

export function getLifeStage(ageYears: number): LifeStage {
  if (ageYears < 4) return 'baby';
  if (ageYears < 13) return 'child';
  if (ageYears < 18) return 'teen';
  if (ageYears < 36) return 'young_adult';
  if (ageYears < 60) return 'adult';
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
  height: number;       // total meters
  headScale: number;    // relative head emphasis
  torsoWidth: number;
  limbThickness: number;
  silverHairFactor: number; // 0..1
  postureTilt: number;  // slight forward lean when very old
  voicePitch: number;   // Web Audio multiplier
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
  // Senior (60 to 500+ years, eternal)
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

export const BUILDING_ZONES: BuildingZone[] = [
  {
    id: 'park',
    name: 'Parc Éternel',
    subtitle: 'Fontaine, détente & rencontres',
    category: 'park',
    x: 0,
    z: 0,
    width: 22,
    depth: 22,
    height: 1,
    interactX: 0,
    interactZ: 9,
    color: '#22c55e',
    accentColor: '#38bdf8',
  },
  {
    id: 'home',
    name: 'Résidence Lumière',
    subtitle: 'Maison, sommeil, douche & famille',
    category: 'home',
    x: -32,
    z: -28,
    width: 12,
    depth: 10,
    height: 9,
    interactX: -32,
    interactZ: -20,
    color: '#e2e8f0',
    accentColor: '#f59e0b',
  },
  {
    id: 'school',
    name: 'Campus Horizon',
    subtitle: 'École & Université',
    category: 'school',
    x: 34,
    z: -30,
    width: 16,
    depth: 12,
    height: 12,
    interactX: 34,
    interactZ: -21,
    color: '#cbd5e1',
    accentColor: '#3b82f6',
  },
  {
    id: 'office',
    name: 'Tour Économie',
    subtitle: 'Emploi, entreprise & bourse',
    category: 'office',
    x: 34,
    z: 30,
    width: 14,
    depth: 14,
    height: 24,
    interactX: 34,
    interactZ: 20,
    color: '#334155',
    accentColor: '#10b981',
  },
  {
    id: 'market',
    name: 'Bistro & Marché',
    subtitle: 'Nourriture, boissons & café',
    category: 'market',
    x: -32,
    z: 30,
    width: 13,
    depth: 11,
    height: 8,
    interactX: -32,
    interactZ: 21,
    color: '#fef3c7',
    accentColor: '#ef4444',
  },
  {
    id: 'boutique',
    name: 'Galerie & Concessions',
    subtitle: 'Vêtements, appartements & voitures',
    category: 'boutique',
    x: 0,
    z: -42,
    width: 16,
    depth: 10,
    height: 10,
    interactX: 0,
    interactZ: -34,
    color: '#f1f5f9',
    accentColor: '#ec4899',
  },
  {
    id: 'city_hall',
    name: 'Mairie & État Civil',
    subtitle: 'Mariage, famille & registre éternel',
    category: 'city_hall',
    x: -44,
    z: 0,
    width: 14,
    depth: 14,
    height: 13,
    interactX: -34,
    interactZ: 0,
    color: '#f8fafc',
    accentColor: '#6366f1',
  },
  {
    id: 'clinic',
    name: 'Clinique Vitalité',
    subtitle: 'Soins & bien-être (Immortalité active)',
    category: 'clinic',
    x: 44,
    z: 0,
    width: 13,
    depth: 12,
    height: 10,
    interactX: 34,
    interactZ: 0,
    color: '#ffffff',
    accentColor: '#14b8a6',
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
    id: 'paper_route',
    title: 'Livreur de Quartier',
    minAge: 13,
    minEducation: 0,
    payPerShift: 45,
    energyCost: 18,
    description: 'Petit boulot flexible pour adolescents et étudiants.',
  },
  {
    id: 'barista',
    title: 'Barista au Bistro',
    minAge: 16,
    minEducation: 0,
    payPerShift: 85,
    energyCost: 22,
    description: 'Préparez cafés et pâtisseries pour les habitants.',
  },
  {
    id: 'developer',
    title: 'Ingénieur Logiciel',
    minAge: 18,
    minEducation: 2,
    payPerShift: 210,
    energyCost: 25,
    description: 'Concevez les systèmes numériques de la métropole.',
  },
  {
    id: 'architect',
    title: 'Architecte Urbain',
    minAge: 21,
    minEducation: 4,
    payPerShift: 340,
    energyCost: 28,
    description: 'Façonnez les bâtiments durables et parcs de la ville.',
  },
  {
    id: 'director',
    title: 'Directeur d’Innovation',
    minAge: 25,
    minEducation: 6,
    payPerShift: 520,
    energyCost: 30,
    description: 'Dirigez les grands projets stratégiques de la Tour.',
  },
];

export interface ShopCatalogItem {
  id: string;
  name: string;
  category: 'food' | 'drink' | 'clothing' | 'property' | 'vehicle';
  price: number;
  description: string;
  hungerRestore?: number;
  thirstRestore?: number;
  happinessRestore?: number;
  outfitColor?: string;
  vehicleColor?: string;
}

export const SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: 'croissant',
    name: 'Croissant Artisanal',
    category: 'food',
    price: 8,
    description: 'Restaure +28 Faim et +8 Bonheur.',
    hungerRestore: 28,
    happinessRestore: 8,
  },
  {
    id: 'bistro_meal',
    name: 'Repas Complet du Bistro',
    category: 'food',
    price: 24,
    description: 'Restaure +65 Faim et +18 Bonheur.',
    hungerRestore: 65,
    happinessRestore: 18,
  },
  {
    id: 'spring_water',
    name: 'Eau Minérale Pure',
    category: 'drink',
    price: 5,
    description: 'Restaure +45 Soif.',
    thirstRestore: 45,
  },
  {
    id: 'espresso',
    name: 'Grand Café Glacé',
    category: 'drink',
    price: 11,
    description: 'Restaure +35 Soif et +12 Bonheur.',
    thirstRestore: 35,
    happinessRestore: 12,
  },
  {
    id: 'outfit_azure',
    name: 'Tenue Azur Moderne',
    category: 'clothing',
    price: 60,
    description: 'Style urbain bleu azur.',
    outfitColor: '#2563eb',
  },
  {
    id: 'outfit_emerald',
    name: 'Veste Émeraude Chic',
    category: 'clothing',
    price: 85,
    description: 'Élégance émeraude intemporelle.',
    outfitColor: '#059669',
  },
  {
    id: 'outfit_crimson',
    name: 'Manteau Carmin Royal',
    category: 'clothing',
    price: 120,
    description: 'Coupe raffinée rouge carmin.',
    outfitColor: '#dc2626',
  },
  {
    id: 'outfit_gold',
    name: 'Tenue Prestige Or',
    category: 'clothing',
    price: 250,
    description: 'Édition dorée des citoyens centenaires.',
    outfitColor: '#d97706',
  },
  {
    id: 'apt_studio',
    name: 'Appartement Centre-Ville',
    category: 'property',
    price: 1200,
    description: 'Un appartement moderne avec vue sur le Parc Éternel.',
  },
  {
    id: 'villa_horizon',
    name: 'Villa Horizon Jardin',
    category: 'property',
    price: 4500,
    description: 'Grande résidence familiale pour élever vos enfants.',
  },
  {
    id: 'car_compact',
    name: 'Citadine Électrique',
    category: 'vehicle',
    price: 950,
    description: 'Voiture agile pour explorer la ville rapidement.',
    vehicleColor: '#38bdf8',
  },
  {
    id: 'car_gt',
    name: 'Coupé Sport Éternel',
    category: 'vehicle',
    price: 3200,
    description: 'Grand tourisme rapide avec finition métallisée.',
    vehicleColor: '#ef4444',
  },
];

export const SKIN_PALETTE = [
  '#fde2c8',
  '#f5c6a5',
  '#e2a475',
  '#c6834e',
  '#995d32',
  '#714021',
  '#4b2a17',
];

export const HAIR_PALETTE = [
  '#1a1817',
  '#4a3222',
  '#8b5a2b',
  '#d4a76a',
  '#a13d2d',
  '#64748b',
];

export const OUTFIT_PALETTE = [
  '#1e293b',
  '#ffffff',
  '#dc2626',
  '#2563eb',
  '#eab308',
  '#ec4899',
];

export const EYE_PALETTE = [
  '#1e293b',
  '#451a03',
  '#1d4ed8',
  '#047857',
  '#475569',
];

export const HAIR_STYLES: Array<{ id: 'fade' | 'curly' | 'short' | 'wavy' | 'dreads' | 'long'; label: string }> = [
  { id: 'fade', label: 'Dégradé' },
  { id: 'curly', label: 'Bouclé' },
  { id: 'short', label: 'Court' },
  { id: 'wavy', label: 'Ondulé' },
  { id: 'dreads', label: 'Tresses' },
  { id: 'long', label: 'Long' },
];

export const OUTFIT_STYLES: Array<{ id: 'varsity' | 'tshirt' | 'hoodie' | 'suit' | 'jersey'; label: string; defaultColor: string }> = [
  { id: 'varsity', label: 'Veste Campus', defaultColor: '#1e293b' },
  { id: 'tshirt', label: 'T-Shirt', defaultColor: '#f8fafc' },
  { id: 'hoodie', label: 'Sweat Capuche', defaultColor: '#dc2626' },
  { id: 'suit', label: 'Costume', defaultColor: '#334155' },
  { id: 'jersey', label: 'Maillot Sport', defaultColor: '#7c3aed' },
];

