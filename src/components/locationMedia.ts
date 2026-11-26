import type { BuildingZone, Gender, LifeStage } from '../shared/types.ts';
import { getLifeStage } from '../shared/gameData.ts';

export const GAME_LOGO_URL = '/assets/aistudio/image_35b00910.png';

export const PRODUCT_SHOWCASE_IMAGES = {
  meals: '/src/assets/images/prod_african_meals_1795552701526.jpg',
  drinks: '/src/assets/images/prod_african_drinks_1795552701998.jpg',
  clothing: '/src/assets/images/prod_wax_clothing_1795552702167.jpg',
  vehicles: '/src/assets/images/prod_moto_helmet_1795552703220.jpg',
  health: '/src/assets/images/prod_health_clinic_1795552703056.jpg',
  houses: '/src/assets/images/city_boulevard_1795524398224.jpg',
  planes: '/src/assets/images/prod_airport_plane_1795553840940.jpg',
  buses: '/src/assets/images/prod_sotraco_bus_1795553840613.jpg',
  shoes: '/src/assets/images/prod_shoes_fashion_1795553841715.jpg',
  bicycles: '/src/assets/images/prod_bicycle_sport_1795553841203.jpg',
  restaurant: '/src/assets/images/grand_restaurant_1795524401915.jpg',
} as const;

export interface VenueMediaInfo {
  imageUrl: string;
  badge: string;
  tagline: string;
}

export const VENUE_MEDIA: Record<BuildingZone['category'], VenueMediaInfo> = {
  park: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Place Publique',
    tagline: 'Esplanade vivante, rencontres de quartier et détente à l’ombre des baobabs.',
  },
  city_hall: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Place & Mairie',
    tagline: 'État civil, réseau Bus SOTRACO, mariages et vie citoyenne.',
  },
  home: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Maisons en Banco',
    tagline: 'Architecture traditionnelle en terre fraîche avec cour familiale et repos.',
  },
  home_dur: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Maisons en Dur',
    tagline: 'Résidences modernes en béton et véranda pour bâtir votre héritage.',
  },
  mosque: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Grande Mosquée',
    tagline: 'Prière, sérénité spirituelle, solidarité et célébration de la Tabaski.',
  },
  church: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Église Saint-Michel',
    tagline: 'Chorale communautaire, mariages, entraide et fêtes de fin d’année.',
  },
  school: {
    imageUrl: '/src/assets/images/modern_university_1795524400846.jpg',
    badge: 'École Publique',
    tagline: 'Instruction gratuite et quiz de validation annuel (+1 Niv.).',
  },
  school_private: {
    imageUrl: '/src/assets/images/modern_university_1795524400846.jpg',
    badge: 'Institut Privé',
    tagline: 'Formation d’élite sur quiz (+2 Niv.) ouvrant +25% de bonus sur vos salaires.',
  },
  clinic: {
    imageUrl: '/src/assets/images/vitality_hospital_1795524400157.jpg',
    badge: 'CSPS Santé',
    tagline: 'Soins du paludisme, de la typhoïde, maternité et choix Mortel / Éternel.',
  },
  market: {
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
    badge: 'Grand Marché',
    tagline: 'Tô, riz gras, bissap glacé, pagnes tissés, boubous et tissus wax.',
  },
  maquis: {
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
    badge: 'Maquis Le Baobab',
    tagline: 'Alloco, poisson braisé, musique festive, danse et ambiance chaleureuse.',
  },
  restaurant: {
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
    badge: 'Restaurant Le Prestige',
    tagline: 'Gastronomie, dîners à deux entre amis ou en couple et rencontres réelles.',
  },
  fashion_shop: {
    imageUrl: '/src/assets/images/prod_shoes_fashion_1795553841715.jpg',
    badge: 'Boutique Mode & Chaussures',
    tagline: 'Costumes présidentiels, robes, survêtements, baskets, mocassins et bottes.',
  },
  kiosk: {
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
    badge: 'Kiosque',
    tagline: 'Café Touba, pain-omelette rapide et dépôts Mobile Money du quartier.',
  },
  bus_station: {
    imageUrl: '/src/assets/images/prod_sotraco_bus_1795553840613.jpg',
    badge: 'Gare & Bus SOTRACO',
    tagline: 'Bus municipaux SOTRACO, taxis-brousse, vélos et mototaxis.',
  },
  mechanic: {
    imageUrl: '/src/assets/images/prod_bicycle_sport_1795553841203.jpg',
    badge: 'Atelier & Garage',
    tagline: 'Motos, vélos, bus SOTRACO, voitures 4x4 et réparations après accident.',
  },
  office: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Caisse & Tontine',
    tagline: 'Métiers urbains, gestion de commerce, tontine et épargne en FCFA.',
  },
  airport: {
    imageUrl: '/src/assets/images/prod_airport_plane_1795553840940.jpg',
    badge: 'Aéroport International',
    tagline: 'Piste d’envol, tour de contrôle, avions privés et métier de Pilote.',
  },
  stadium: {
    imageUrl: '/src/assets/images/public_plaza_hall_1795524400280.jpg',
    badge: 'Stade Municipal',
    tagline: 'Entraînement sportif, remise en forme et grands matchs citoyens.',
  },
  bank: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Banque Centrale',
    tagline: 'Épargne sécurisée (+5% d’intérêts), dépôts et investissements FCFA.',
  },
  police_station: {
    imageUrl: '/src/assets/images/city_boulevard_1795524398224.jpg',
    badge: 'Commissariat Central',
    tagline: 'Sécurité routière, paiement des amendes et casques obligatoires.',
  },
};

export const SHOWCASE_VENUES: Array<{
  id: string;
  label: string;
  imageUrl: string;
}> = [
  {
    id: 'city',
    label: 'Bus SOTRACO',
    imageUrl: '/src/assets/images/prod_sotraco_bus_1795553840613.jpg',
  },
  {
    id: 'airport',
    label: 'Aéroport',
    imageUrl: '/src/assets/images/prod_airport_plane_1795553840940.jpg',
  },
  {
    id: 'resto',
    label: 'Restaurant',
    imageUrl: '/src/assets/images/grand_restaurant_1795524401915.jpg',
  },
  {
    id: 'fashion',
    label: 'Mode & Chaussures',
    imageUrl: '/src/assets/images/prod_shoes_fashion_1795553841715.jpg',
  },
  {
    id: 'school',
    label: 'Écoles & Quiz',
    imageUrl: '/src/assets/images/modern_university_1795524400846.jpg',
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
    label: 'Ancien / Sage',
    ageRange: '60+ ans',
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
