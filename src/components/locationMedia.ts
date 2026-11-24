import type { BuildingZone, Gender, LifeStage } from '../shared/types.ts';
import { getLifeStage } from '../shared/gameData.ts';

export const GAME_LOGO_URL = '/assets/aistudio/image_35b00910.png';

export interface VenueMediaInfo {
  imageUrl: string;
  badge: string;
  tagline: string;
}

export const VENUE_MEDIA: Record<BuildingZone['category'], VenueMediaInfo> = {
  park: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Lieu Public',
    tagline: 'Grand esplanade, fontaine monumentale et rencontres citoyennes.',
  },
  city_hall: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Place & Mairie',
    tagline: 'Registre éternel, mariages et vie civique au cœur de la place.',
  },
  market: {
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
    badge: 'Grand Restaurant',
    tagline: 'Gastronomie, terrasse ensoleillée et boissons artisanales.',
  },
  school: {
    imageUrl: '/src/assets/images/modern_university_1795524400846.jpg',
    badge: 'École & Université',
    tagline: 'Campus moderne de verre, savoir et diplômes pour évoluer.',
  },
  clinic: {
    imageUrl: '/src/assets/images/vitality_hospital_1795524400157.jpg',
    badge: 'Hôpital Vitalité',
    tagline: 'Atrium médical ultra-moderne et soins de longévité infinie.',
  },
  office: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Métropole & Tour',
    tagline: 'Boulevard financier, emplois, entreprises et investissements.',
  },
  boutique: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Galerie & Autos',
    tagline: 'Avenue commerçante, tenues de créateurs, villas et voitures.',
  },
  home: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Quartier Résidentiel',
    tagline: 'Résidences modernes, repos réparateur et vie de famille.',
  },
};

export const SHOWCASE_VENUES: Array<{
  id: string;
  label: string;
  imageUrl: string;
}> = [
  {
    id: 'city',
    label: 'Métropole',
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
  },
  {
    id: 'restaurant',
    label: 'Grand Resto',
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
  },
  {
    id: 'university',
    label: 'École & Fac',
    imageUrl: '/src/assets/images/modern_university_1795524400846.jpg',
  },
  {
    id: 'hospital',
    label: 'Hôpital',
    imageUrl: '/src/assets/images/vitality_hospital_1795524400157.jpg',
  },
  {
    id: 'plaza',
    label: 'Lieux Publics',
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
  },
];

export const CHARACTER_STAGE_IMAGES: Record<
  LifeStage,
  { imageUrl: string; label: string; ageRange: string }
> = {
  baby: {
    imageUrl: '/src/assets/images/char_stage_baby_1795524929214.jpg',
    label: 'Bébé',
    ageRange: '0 - 3 ans',
  },
  child: {
    imageUrl: '/src/assets/images/char_stage_child_1795524929522.jpg',
    label: 'Enfant',
    ageRange: '4 - 12 ans',
  },
  teen: {
    imageUrl: '/src/assets/images/char_stage_teen_1795524929166.jpg',
    label: 'Adolescent',
    ageRange: '13 - 17 ans',
  },
  young_adult: {
    imageUrl: '/src/assets/images/char_stage_young_adult_1795524930157.jpg',
    label: 'Jeune Adulte',
    ageRange: '18 - 35 ans',
  },
  adult: {
    imageUrl: '/src/assets/images/char_stage_adult_1795524931023.jpg',
    label: 'Adulte',
    ageRange: '36 - 59 ans',
  },
  senior: {
    imageUrl: '/src/assets/images/char_stage_senior_1795524930643.jpg',
    label: 'Senior Éternel',
    ageRange: '60 - 500+ ans',
  },
};

export const GENDER_HERO_IMAGES: Record<Gender, string> = {
  masculine: '/src/assets/images/char_stage_young_adult_1795524930157.jpg',
  feminine: '/src/assets/images/char_hero_fille_1795524933058.jpg',
  neutral: '/src/assets/images/char_stage_teen_1795524929166.jpg',
};

export function getCharacterPortraitUrl(ageYears: number, gender: Gender = 'masculine'): string {
  const stage = getLifeStage(ageYears);
  if (stage === 'young_adult' && gender === 'feminine') {
    return GENDER_HERO_IMAGES.feminine;
  }
  return CHARACTER_STAGE_IMAGES[stage].imageUrl;
}
