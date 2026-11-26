import React, { useState } from 'react';
import {
  AGING_SPEED_MULTIPLIERS,
  BUILDING_ZONES,
  canOperateVehicle,
  CULTURAL_EVENTS,
  formatAge,
  formatFcfa,
  getIllnessDetails,
  getLifeStage,
  isBicycleVehicle,
  isBusVehicle,
  isCarVehicle,
  isMotorcycleVehicle,
  isPlaneVehicle,
  JOBS,
  LIFE_STAGES,
  SHOP_CATALOG,
  SOTRACO_BUS_STOPS,
  type ShopCatalogItem,
} from '../shared/gameData.ts';
import type {
  AgingSpeed,
  BuildingZone,
  CharacterData,
  ChatMessage,
  ChildRecord,
  CulturalEventId,
  LifeMode,
  PrivateMessage,
  RelationshipRecord,
  RemotePlayerState,
  TransactionRecord,
} from '../shared/types.ts';
import {
  CHARACTER_STAGE_IMAGES,
  getCharacterPortraitUrl,
  VENUE_MEDIA,
} from './locationMedia.ts';

export type DrawerTab =
  | 'building'
  | 'inventory'
  | 'wallet'
  | 'social'
  | 'chat'
  | 'profile';

interface ActionDrawerProps {
  tab: DrawerTab;
  activeBuilding: BuildingZone | null;
  character: CharacterData;
  wearingHelmet: boolean;
  transactions: TransactionRecord[];
  relationships: RelationshipRecord[];
  childrenList: ChildRecord[];
  remotePlayers: RemotePlayerState[];
  chatMessages: ChatMessage[];
  privateMessages: PrivateMessage[];
  touchEnabled: boolean;
  muted: boolean;
  onToggleTouch: () => void;
  onToggleMute: () => void;
  onToggleHelmet: () => void;
  onClose: () => void;
  onActivity: (action: string, itemId?: string) => Promise<void>;
  onApplyJob: (jobId: string) => Promise<void>;
  onWorkShift: () => Promise<void>;
  onBuyItem: (itemId: string) => Promise<void>;
  onInspectProduct?: (item: ShopCatalogItem) => void;
  onFastTravel?: (zone: BuildingZone) => Promise<void>;
  onBankAction: (mode: 'deposit' | 'withdraw' | 'invest' | 'harvest_investments', amount?: number) => Promise<void>;
  onBusinessAction: (mode: 'create' | 'collect' | 'upgrade', businessName?: string) => Promise<void>;
  onToggleDrive: (vehicleId: string | null) => Promise<void>;
  onChangeAgingSpeed: (speed: AgingSpeed) => Promise<void>;
  onToggleLifeMode: (mode: LifeMode) => Promise<void>;
  onCelebrateEvent: (eventId: CulturalEventId) => Promise<void>;
  onSocialInteract: (targetUserId: string, kind: 'friend' | 'romance' | 'marry' | 'restaurant') => void;
  onSendPrivateMessage: (toUid: string, message: string) => Promise<void>;
  onHaveChild: (childName: string) => Promise<void>;
  onNurtureChild: () => Promise<void>;
  onSendChat: (msg: string) => void;
  onManualSave: () => Promise<void>;
  onLogout: () => void;
}

export const ActionDrawer: React.FC<ActionDrawerProps> = ({
  tab,
  activeBuilding,
  character,
  wearingHelmet,
  transactions,
  relationships,
  childrenList,
  remotePlayers,
  chatMessages,
  privateMessages,
  touchEnabled,
  muted,
  onToggleTouch,
  onToggleMute,
  onToggleHelmet,
  onClose,
  onActivity,
  onApplyJob,
  onWorkShift,
  onBuyItem,
  onInspectProduct,
  onFastTravel,
  onBankAction,
  onBusinessAction,
  onToggleDrive,
  onChangeAgingSpeed,
  onToggleLifeMode,
  onCelebrateEvent,
  onSocialInteract,
  onSendPrivateMessage,
  onHaveChild,
  onNurtureChild,
  onSendChat,
  onManualSave,
  onLogout,
}) => {
  const [bankAmount, setBankAmount] = useState('5000');
  const [bizName, setBizName] = useState('');
  const [childName, setChildName] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [pmTargetUid, setPmTargetUid] = useState('');
  const [pmDraft, setPmDraft] = useState('');

  const stageKey = getLifeStage(character.ageYears, character.lifeMode);
  const stage = LIFE_STAGES[stageKey];
  const currentJob = JOBS.find((j) => j.id === character.jobId);
  const activeIllness = getIllnessDetails(character.illness);

  const effectivePmUid =
    pmTargetUid && (remotePlayers.some((r) => r.userId === pmTargetUid) || relationships.some((r) => r.targetUserId === pmTargetUid))
      ? pmTargetUid
      : remotePlayers[0]?.userId ?? relationships[0]?.targetUserId ?? '';

  const renderProductGrid = (items: ShopCatalogItem[], ctaColor = 'bg-amber-500 hover:bg-amber-400 text-slate-950') => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="rounded-xl bg-slate-800/90 border border-slate-700 overflow-hidden flex flex-col justify-between"
        >
          <div>
            <button
              type="button"
              onClick={() => onInspectProduct?.(item)}
              className="w-full h-28 overflow-hidden relative block cursor-pointer group"
            >
              <img
                src={item.imageUrl}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute bottom-1.5 right-1.5 rounded-md bg-slate-950/85 border border-slate-700 px-2 py-0.5 text-[10px] font-bold text-white">
                Voir fiche
              </span>
            </button>
            <div className="p-3">
              <div className="flex items-start justify-between gap-2">
                <span className="font-bold text-white text-xs leading-snug">{item.name}</span>
                <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 shrink-0">
                  {item.category === 'food'
                    ? 'Repas'
                    : item.category === 'drink'
                    ? 'Boisson'
                    : item.category === 'clothing'
                    ? 'Tenue'
                    : item.category === 'shoes'
                    ? 'Chaussures'
                    : item.category === 'property'
                    ? 'Maison'
                    : item.category === 'vehicle'
                    ? item.vehicleKind === 'car'
                      ? 'Voiture'
                      : item.vehicleKind === 'bicycle'
                      ? 'Vélo'
                      : item.vehicleKind === 'bus'
                      ? 'Bus SOTRACO'
                      : item.vehicleKind === 'plane'
                      ? 'Avion'
                      : 'Moto'
                    : 'Soin / Équip.'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{item.description}</div>
            </div>
          </div>
          <div className="px-3 pb-3">
            <button
              onClick={() => onBuyItem(item.id)}
              className={`w-full rounded-lg font-bold py-2 text-xs cursor-pointer tabular-nums ${ctaColor}`}
            >
              Acheter · {formatFcfa(item.price)}
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-2xl max-h-[84vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div>
            <h2 className="text-lg font-bold text-white">
              {tab === 'building' && activeBuilding
                ? activeBuilding.name
                : tab === 'inventory'
                ? 'Inventaire, Casque & Véhicules'
                : tab === 'wallet'
                ? 'Portefeuille, Tontine & Économie (FCFA)'
                : tab === 'social'
                ? 'Amis, Relations & Famille'
                : tab === 'chat'
                ? 'Messagerie Multijoueur'
                : 'Profil & Paramètres'}
            </h2>
            {tab === 'building' && activeBuilding && (
              <p className="text-xs text-slate-400">{activeBuilding.subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Fermer
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* BUILDING CONTEXT */}
          {tab === 'building' && activeBuilding && (
            <>
              <div className="relative rounded-xl overflow-hidden border border-slate-700/90 shadow-lg">
                <img
                  src={VENUE_MEDIA[activeBuilding.category].imageUrl}
                  alt={activeBuilding.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-36 sm:h-44 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                  <div>
                    <span
                      className="inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 mb-1"
                      style={{ backgroundColor: activeBuilding.accentColor }}
                    >
                      {VENUE_MEDIA[activeBuilding.category].badge}
                    </span>
                    <div className="text-sm font-bold text-white leading-snug">
                      {VENUE_MEDIA[activeBuilding.category].tagline}
                    </div>
                  </div>
                </div>
              </div>

              {(activeBuilding.category === 'home' || activeBuilding.category === 'home_dur') && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => onActivity('sleep')}
                      className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold p-4 text-left cursor-pointer"
                    >
                      <div>Dormir dans votre lit</div>
                      <div className="text-xs font-normal text-indigo-100 mt-1">
                        Restaure 100% Sommeil, Énergie & +10/+16 Santé
                      </div>
                    </button>
                    <button
                      onClick={() => onActivity('shower')}
                      className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold p-4 text-left cursor-pointer"
                    >
                      <div>Prendre une douche</div>
                      <div className="text-xs font-normal text-sky-100 mt-1">
                        Restaure 100% Hygiène (prévient les maladies) & +10 Bonheur
                      </div>
                    </button>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-2">
                    <div className="font-semibold text-white">Votre foyer & propriétés</div>
                    <div className="text-xs text-slate-300">
                      Famille : <strong>{character.familyName}</strong> · Conjoint(e) :{' '}
                      <strong>{character.spouseName || 'Aucun(e)'}</strong> · Enfants visibles :{' '}
                      <strong className="tabular-nums">{childrenList.length}</strong>
                    </div>
                    <ul className="text-xs text-slate-300 list-disc list-inside space-y-1">
                      {character.properties.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeBuilding.category === 'park' && (
                <div className="space-y-3">
                  <button
                    onClick={() => onActivity('relax')}
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold p-4 text-left cursor-pointer"
                  >
                    <div>Se détendre sur l’esplanade</div>
                    <div className="text-xs font-normal text-emerald-100 mt-1">
                      +24 Bonheur & +12 Énergie
                    </div>
                  </button>
                </div>
              )}

              {activeBuilding.category === 'clinic' && (
                <div className="space-y-4">
                  {activeIllness ? (
                    <div className="rounded-xl bg-rose-950/60 border border-rose-500/60 p-4 space-y-1">
                      <div className="text-xs font-extrabold uppercase text-rose-300">
                        Maladie diagnostiquée : {activeIllness.name}
                      </div>
                      <p className="text-xs text-rose-100">{activeIllness.description}</p>
                      <div className="text-xs font-bold text-amber-300 tabular-nums pt-1">
                        Coût de la consultation & traitement : {formatFcfa(activeIllness.cureCostFcfa)}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-teal-950/50 border border-teal-600/40 p-4 text-xs text-teal-100">
                      Aucune maladie active détectée. Maintenez une bonne hygiène (douche, savon) pour éviter
                      paludisme, typhoïde, infections cutanées ou intoxications.
                    </div>
                  )}

                  <button
                    onClick={() => onActivity('clinic_heal')}
                    className="w-full rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold p-4 text-left cursor-pointer"
                  >
                    <div>
                      {activeIllness
                        ? `Soigner : ${activeIllness.name} (${formatFcfa(activeIllness.cureCostFcfa)})`
                        : `Bilan médical complet & Vitalité 100% (${formatFcfa(1500)})`}
                    </div>
                    <div className="text-xs font-normal text-teal-100 mt-1">
                      Guérit la maladie active, restaure Santé à 100% et +25 Énergie
                    </div>
                  </button>

                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('clinic')),
                    'bg-teal-500 hover:bg-teal-400 text-slate-950',
                  )}

                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-2">
                    <div className="font-bold text-white text-xs">Choix du cycle de vie</div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => onToggleLifeMode('eternal')}
                        className={`rounded-lg p-2.5 text-xs font-bold border cursor-pointer ${
                          character.lifeMode === 'eternal'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        Vie Éternelle (Sans fin)
                      </button>
                      <button
                        onClick={() => onToggleLifeMode('mortal')}
                        className={`rounded-lg p-2.5 text-xs font-bold border cursor-pointer ${
                          character.lifeMode === 'mortal'
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}
                      >
                        Mode Mortel (Héritage)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {(activeBuilding.category === 'school' || activeBuilding.category === 'school_private') && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400">Niveau d’éducation actuel</div>
                      <div className="text-xl font-extrabold text-sky-400 tabular-nums">
                        {character.educationLevel} / 10
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        onActivity(
                          activeBuilding.category === 'school_private' ? 'study_private' : 'study_public',
                        )
                      }
                      disabled={!stage.canStudy}
                      className="rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold px-4 py-2.5 cursor-pointer text-xs"
                    >
                      {activeBuilding.category === 'school_private'
                        ? `Passer Quiz Privé (${formatFcfa(15000)}) · +2 Niv.`
                        : 'Passer Quiz Public (Gratuit) · +1 Niv.'}
                    </button>
                  </div>
                  {!stage.canStudy && (
                    <p className="text-xs text-amber-300">
                      Vous devez atteindre l’âge Enfant (4+ ans) pour étudier.
                    </p>
                  )}
                </div>
              )}

              {(activeBuilding.category === 'market' ||
                activeBuilding.category === 'maquis' ||
                activeBuilding.category === 'kiosk' ||
                activeBuilding.category === 'restaurant' ||
                activeBuilding.category === 'fashion_shop') && (
                <div className="space-y-4">
                  {activeBuilding.category === 'maquis' && (
                    <button
                      onClick={() => onActivity('relax')}
                      className="w-full rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-extrabold p-3.5 text-left cursor-pointer"
                    >
                      <div>Danser au rythme du Maquis Le Baobab</div>
                      <div className="text-xs font-normal text-amber-950 mt-0.5">
                        +24 Bonheur & +12 Énergie
                      </div>
                    </button>
                  )}
                  {activeBuilding.category === 'restaurant' && (
                    <button
                      onClick={() => onActivity('dine_restaurant')}
                      className="w-full rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-extrabold p-3.5 text-left cursor-pointer"
                    >
                      <div>Dîner gastronomique au Restaurant Le Prestige</div>
                      <div className="text-xs font-normal text-rose-100 mt-0.5">
                        Installez-vous à table (+45 Faim, +30 Bonheur) ou invitez un ami via Social !
                      </div>
                    </button>
                  )}
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes(activeBuilding.category)),
                  )}
                </div>
              )}

              {activeBuilding.category === 'airport' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-sky-950/60 border border-sky-500/50 p-3.5 text-xs text-sky-100">
                    Aéroport International · Achetez votre avion et appuyez sur <strong>Espace</strong> en roulant pour décoller dans le ciel de la ville (<strong>C / Ctrl</strong> pour descendre).
                  </div>
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('airport')),
                    'bg-sky-500 hover:bg-sky-400 text-slate-950',
                  )}
                </div>
              )}

              {activeBuilding.category === 'stadium' && (
                <div className="space-y-4">
                  <button
                    onClick={() => onActivity('train_stadium')}
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold p-4 text-left cursor-pointer"
                  >
                    <div>Entraînement sportif sur la pelouse</div>
                    <div className="text-xs font-normal text-emerald-100 mt-0.5">
                      +22 Bonheur & +18 Santé (consomme 15 Énergie)
                    </div>
                  </button>
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('stadium')),
                  )}
                </div>
              )}

              {activeBuilding.category === 'bank' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/50 p-4 space-y-3">
                    <div className="font-bold text-white text-xs">
                      Guichet Banque & Microfinance · Épargne actuelle : {formatFcfa(character.bankSavings)}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => onBankAction('deposit', 10000)}
                        className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                      >
                        Déposer 10 000 FCFA
                      </button>
                      <button
                        onClick={() => onBankAction('withdraw', 10000)}
                        className="rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold px-3 py-2 text-xs cursor-pointer"
                      >
                        Retirer 10 000 FCFA
                      </button>
                      <button
                        onClick={() => onBankAction('invest', 15000)}
                        className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                      >
                        Placer Tontine 15 000 FCFA
                      </button>
                    </div>
                  </div>
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('bank')),
                  )}
                </div>
              )}

              {activeBuilding.category === 'police_station' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-blue-950/60 border border-blue-500/50 p-3.5 text-xs text-blue-100 space-y-1">
                    <div className="font-bold text-white">Commissariat Central & Sécurité Routière</div>
                    <div>• Arrêtez-vous obligatoirement aux feux rouges en voiture, moto ou bus.</div>
                    <div>• Portez votre casque intégral à moto pour éviter toute amende.</div>
                  </div>
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('police_station')),
                  )}
                </div>
              )}

              {activeBuilding.category === 'bus_station' && (
                <div className="space-y-4">
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('bus_station')),
                  )}
                  {onFastTravel && (
                    <div className="space-y-2">
                      <div className="font-bold text-white text-xs">
                        Lignes rapides Taxi-Brousse vers les quartiers :
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {BUILDING_ZONES.filter((z) => z.id !== 'bus_station').map((z) => (
                          <button
                            key={z.id}
                            onClick={() => onFastTravel(z)}
                            className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-2 text-left text-xs text-slate-200 cursor-pointer truncate"
                          >
                            → {z.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeBuilding.category === 'mechanic' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-orange-950/40 border border-orange-500/40 p-3.5 text-xs text-orange-100">
                    Achetez votre casque obligatoire, motos Jakarta, tricycles ou voitures. En cas d’accident sur
                    la route, votre véhicule est automatiquement remorqué ici pour réparation.
                  </div>
                  {renderProductGrid(
                    SHOP_CATALOG.filter((i) => i.soldAt.includes('mechanic')),
                    'bg-orange-500 hover:bg-orange-400 text-slate-950',
                  )}
                </div>
              )}

              {(activeBuilding.category === 'mosque' || activeBuilding.category === 'church') && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => onActivity('pray')}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold p-4 text-left cursor-pointer"
                    >
                      <div>Prier & se recueillir</div>
                      <div className="text-xs font-normal text-emerald-100 mt-1">
                        +26 Bonheur & +15 Énergie
                      </div>
                    </button>
                    <button
                      onClick={() => onActivity('charity')}
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold p-4 text-left cursor-pointer"
                    >
                      <div>Don solidaire ({formatFcfa(2000)})</div>
                      <div className="text-xs font-normal text-amber-950 mt-1">
                        +30 Bonheur communautaire
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {activeBuilding.category === 'office' && (
                <div className="space-y-5">
                  <div className="rounded-xl bg-slate-800 border border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400">Emploi actuel</div>
                      <div className="font-bold text-white text-base">
                        {currentJob ? currentJob.title : 'Aucun emploi'}
                      </div>
                      {currentJob && (
                        <div className="text-xs text-emerald-400 tabular-nums">
                          Salaire :{' '}
                          {formatFcfa(currentJob.payPerShift + character.educationLevel * 1500)} / service
                        </div>
                      )}
                    </div>
                    <button
                      onClick={onWorkShift}
                      disabled={!currentJob || !stage.canWork}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold px-5 py-2.5 cursor-pointer"
                    >
                      Lancer mission physique
                    </button>
                  </div>

                  <div>
                    <h3 className="font-bold text-white mb-2">Offres d’emploi (FCFA)</h3>
                    <div className="space-y-2">
                      {JOBS.map((job) => {
                        const eligible =
                          character.ageYears >= job.minAge &&
                          character.educationLevel >= job.minEducation;
                        return (
                          <div
                            key={job.id}
                            className="rounded-xl bg-slate-800/70 border border-slate-700/80 p-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="font-semibold text-white">{job.title}</div>
                              <div className="text-xs text-slate-400">
                                {job.description} · Âge {job.minAge}+ · Éduc. {job.minEducation}+
                              </div>
                            </div>
                            <button
                              onClick={() => onApplyJob(job.id)}
                              disabled={!eligible || character.jobId === job.id}
                              className="rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold px-3 py-1.5 text-xs shrink-0 cursor-pointer tabular-nums"
                            >
                              {character.jobId === job.id
                                ? 'Actuel'
                                : `Postuler (${formatFcfa(job.payPerShift)})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                    <h3 className="font-bold text-white">Entreprise personnelle</h3>
                    {character.businessName ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-amber-300">
                            {character.businessName} (Niv. {character.businessLevel})
                          </div>
                          <div className="text-xs text-slate-400 tabular-nums">
                            Revenu par gestion :{' '}
                            {formatFcfa(22000 * character.businessLevel + character.educationLevel * 3000)}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => onBusinessAction('collect')}
                            className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                          >
                            Gérer & Encaisser
                          </button>
                          <button
                            onClick={() => onBusinessAction('upgrade')}
                            className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer tabular-nums"
                          >
                            Agrandir ({formatFcfa(85000 * character.businessLevel)})
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={bizName}
                          onChange={(e) => setBizName(e.target.value)}
                          placeholder="Nom de votre commerce..."
                          className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                        />
                        <button
                          onClick={() => onBusinessAction('create', bizName)}
                          className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 text-xs cursor-pointer shrink-0 tabular-nums"
                        >
                          Créer ({formatFcfa(100000)})
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-white mb-2">Logements & Immobilier</h3>
                    {renderProductGrid(SHOP_CATALOG.filter((i) => i.category === 'property'))}
                  </div>
                </div>
              )}

              {activeBuilding.category === 'city_hall' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-indigo-950/60 border border-indigo-600/50 p-4 space-y-1">
                    <div className="font-bold text-white">État Civil & Registre de la Ville</div>
                    <div className="text-xs text-indigo-200">
                      Citoyen : <strong>{character.name} {character.familyName}</strong> · Âge :{' '}
                      <strong className="tabular-nums">{formatAge(character.ageYears)}</strong> · Génération{' '}
                      <strong>{character.generation}</strong>
                    </div>
                    <div className="text-xs text-indigo-200">
                      Conjoint(e) : <strong>{character.spouseName || 'Célibataire'}</strong> · Enfants :{' '}
                      <strong className="tabular-nums">{childrenList.length}</strong>
                    </div>
                  </div>

                  <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/50 p-3.5 space-y-1.5">
                    <div className="text-xs font-extrabold text-emerald-300">
                      Réseau Municipal de Bus SOTRACO ({SOTRACO_BUS_STOPS.length} arrêts actifs)
                    </div>
                    <p className="text-[11px] text-emerald-100/90">
                      Attendez à un abribus SOTRACO pour monter gratuitement dans un bus ou achetez un Bus Municipal SOTRACO pour conduire la ligne officielle.
                    </p>
                    <div className="text-[10px] text-slate-300">
                      Arrêts : {SOTRACO_BUS_STOPS.map((s) => s.name.replace('Arrêt ', '')).join(' · ')}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-white mb-2">Célébrations & Événements Culturels</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(Object.keys(CULTURAL_EVENTS) as CulturalEventId[]).map((evId) => {
                        const ev = CULTURAL_EVENTS[evId];
                        return (
                          <button
                            key={ev.id}
                            onClick={() => onCelebrateEvent(ev.id)}
                            className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 text-left cursor-pointer space-y-1"
                          >
                            <div className="font-bold text-amber-300 text-xs">{ev.title}</div>
                            <div className="text-[11px] text-slate-400">{ev.subtitle}</div>
                            <div className="text-xs font-extrabold text-emerald-400 tabular-nums">
                              Organiser · {formatFcfa(ev.costFcfa)} (+{ev.happinessBoost} Bonheur)
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-white mb-2">Titres Fonciers & Tenues de Cérémonie</h3>
                    {renderProductGrid(SHOP_CATALOG.filter((i) => i.soldAt.includes('city_hall')))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* INVENTORY TAB */}
          {tab === 'inventory' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-white mb-2">Nourriture, Boissons, Soins & Casque</h3>
                {character.inventory.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Votre sac est vide. Visitez le Grand Marché, le Kiosque ou l’Atelier !
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {character.inventory.map((item) => {
                      const catItem = SHOP_CATALOG.find((c) => c.id === item.id);
                      const isHelmet = item.id === 'casque_moto';
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl bg-slate-800 border border-slate-700 p-2.5 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {catItem && (
                              <img
                                src={catItem.imageUrl}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-lg object-cover shrink-0 border border-slate-700"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="font-semibold text-white text-xs truncate">{item.name}</div>
                              <div className="text-[11px] text-slate-400 tabular-nums">
                                Quantité : {item.quantity}
                              </div>
                            </div>
                          </div>
                          {isHelmet ? (
                            <button
                              onClick={onToggleHelmet}
                              className={`rounded-lg font-bold px-3 py-1.5 text-xs cursor-pointer shrink-0 ${
                                wearingHelmet
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-amber-400 text-slate-950'
                              }`}
                            >
                              {wearingHelmet ? 'Retirer casque' : 'Mettre casque'}
                            </button>
                          ) : (
                            <button
                              onClick={() => onActivity('consume', item.id)}
                              className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-3 py-1.5 text-xs cursor-pointer shrink-0"
                            >
                              {item.category === 'clothing'
                                ? 'Porter'
                                : item.category === 'shoes'
                                ? 'Chausser'
                                : 'Utiliser'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-white mb-2">Vos Véhicules (Vélos, Motos, Bus & Avions)</h3>
                {character.vehicles.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aucun véhicule. Achetez un vélo, une moto, une voiture, un bus SOTRACO ou un avion à l’Atelier ou l’Aéroport !
                  </p>
                ) : (
                  <div className="space-y-2">
                    {character.vehicles.map((vid) => {
                      const info = SHOP_CATALOG.find((c) => c.id === vid);
                      const isDrivingThis = character.drivingVehicleId === vid;
                      const needsHelmet = isMotorcycleVehicle(vid);
                      const isCar = isCarVehicle(vid);
                      const isBike = isBicycleVehicle(vid);
                      const isBus = isBusVehicle(vid);
                      const isPlane = isPlaneVehicle(vid);
                      const canOperate = canOperateVehicle(character.ageYears, vid);
                      return (
                        <div
                          key={vid}
                          className="rounded-xl bg-slate-800 border border-slate-700 p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-white text-xs">{info?.name || vid}</div>
                            <div className="text-[11px] text-slate-400">
                              {isPlane
                                ? 'Avion · Espace pour décoller (18+ ans)'
                                : isBus
                                ? 'Bus SOTRACO · Transport collectif (18+ ans)'
                                : isBike
                                ? 'Vélo · Accessible dès 8 ans'
                                : isCar
                                ? 'Voiture · Ceinture intégrée (18+ ans)'
                                : needsHelmet
                                ? 'Moto · Casque obligatoire (18+ ans)'
                                : 'Véhicule'}
                            </div>
                          </div>
                          <button
                            disabled={!canOperate}
                            onClick={() => onToggleDrive(isDrivingThis ? null : vid)}
                            className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold px-3 py-1.5 text-xs cursor-pointer"
                          >
                            {isDrivingThis
                              ? 'Descendre'
                              : isPlane
                              ? 'Piloter'
                              : isBike
                              ? 'Pédaler'
                              : 'Conduire'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WALLET TAB */}
          {tab === 'wallet' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-800 p-3.5 border border-slate-700">
                  <div className="text-xs text-slate-400">Portefeuille</div>
                  <div className="text-base font-extrabold text-emerald-400 tabular-nums">
                    {formatFcfa(character.money)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800 p-3.5 border border-slate-700">
                  <div className="text-xs text-slate-400">Épargne Mobile Money</div>
                  <div className="text-base font-extrabold text-sky-400 tabular-nums">
                    {formatFcfa(character.bankSavings)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800 p-3.5 border border-slate-700">
                  <div className="text-xs text-slate-400">Tontine & Microfinance</div>
                  <div className="text-base font-extrabold text-amber-400 tabular-nums">
                    {formatFcfa(character.investments)}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                <div className="font-bold text-white">Opérations Bancaires & Tontine</div>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    type="number"
                    min={100}
                    step={500}
                    value={bankAmount}
                    onChange={(e) => setBankAmount(e.target.value)}
                    className="w-32 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white tabular-nums"
                  />
                  <button
                    onClick={() => onBankAction('deposit', Number(bankAmount))}
                    className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                  >
                    Épargner
                  </button>
                  <button
                    onClick={() => onBankAction('withdraw', Number(bankAmount))}
                    className="rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold px-3 py-2 text-xs cursor-pointer"
                  >
                    Retirer
                  </button>
                  <button
                    onClick={() => onBankAction('invest', Number(bankAmount))}
                    className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                  >
                    Cotiser Tontine
                  </button>
                  {character.investments > 0 && (
                    <button
                      onClick={() => onBankAction('harvest_investments')}
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                    >
                      Encaisser Tontine
                    </button>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-bold text-white mb-2">Historique des transactions</h3>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between rounded-lg bg-slate-800/60 px-3 py-2 text-xs gap-2"
                    >
                      <span className="text-slate-300 truncate">{tx.description}</span>
                      <span
                        className={`font-bold tabular-nums shrink-0 ${
                          tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.amount >= 0 ? `+${formatFcfa(tx.amount)}` : formatFcfa(tx.amount)}
                      </span>
                    </div>
                  ))}
                  {transactions.length === 0 && (
                    <p className="text-xs text-slate-500">Aucune transaction enregistrée.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SOCIAL & FAMILY TAB */}
          {tab === 'social' && (
            <div className="space-y-5">
              <div>
                <h3 className="font-bold text-white mb-2">
                  Joueurs connectés dans la ville ({remotePlayers.length})
                </h3>
                {remotePlayers.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aucun autre joueur en ligne pour l’instant. Ouvrez un second onglet avec un autre compte
                    pour jouer en direct !
                  </p>
                ) : (
                  <div className="space-y-2">
                    {remotePlayers.map((rp) => {
                      const tooYoung = character.ageYears < 18 || rp.ageYears < 18;
                      const sameMaleBlocked =
                        character.gender === 'masculine' && rp.gender === 'masculine';
                      const canMarry = !tooYoung && !sameMaleBlocked;
                      return (
                        <div
                          key={rp.userId}
                          className="rounded-xl bg-slate-800 border border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <img
                              src={rp.photoUrl || getCharacterPortraitUrl(rp.ageYears, rp.gender)}
                              alt={rp.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover object-top border border-sky-400/60 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-white">
                                {rp.name}{' '}
                                <span className="text-xs font-normal text-slate-400">
                                  (@{rp.username} · {formatAge(rp.ageYears)})
                                </span>
                              </div>
                              {sameMaleBlocked && (
                                <div className="text-[10px] text-rose-300">
                                  Mariage entre deux hommes non autorisé
                                </div>
                              )}
                              {tooYoung && !sameMaleBlocked && (
                                <div className="text-[10px] text-amber-300">
                                  Mariage autorisé à partir de 18 ans
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => onSocialInteract(rp.userId, 'friend')}
                              className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-2.5 py-1 text-xs cursor-pointer"
                            >
                              Ami
                            </button>
                            <button
                              onClick={() => onSocialInteract(rp.userId, 'restaurant')}
                              className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold px-2.5 py-1 text-xs cursor-pointer"
                            >
                              Inviter au resto
                            </button>
                            <button
                              onClick={() => onSocialInteract(rp.userId, 'romance')}
                              className="rounded-lg bg-pink-500 hover:bg-pink-400 text-white font-bold px-2.5 py-1 text-xs cursor-pointer"
                            >
                              Amour
                            </button>
                            <button
                              disabled={!canMarry}
                              title={
                                sameMaleBlocked
                                  ? 'Le mariage entre deux hommes n’est pas autorisé'
                                  : tooYoung
                                  ? 'Il faut avoir au moins 18 ans pour se marier'
                                  : 'Demander en mariage'
                              }
                              onClick={() => onSocialInteract(rp.userId, 'marry')}
                              className="rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 font-bold px-2.5 py-1 text-xs cursor-pointer"
                            >
                              Mariage
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-white mb-2">Amis & Relations</h3>
                {relationships.length === 0 ? (
                  <p className="text-xs text-slate-400">Pas encore de relations enregistrées.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {relationships.map((rel) => (
                      <div
                        key={rel.targetUserId}
                        className="rounded-xl bg-slate-800/70 border border-slate-700 p-3 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-white">{rel.targetName}</div>
                          <div className="text-xs text-slate-400">
                            {rel.status === 'married'
                              ? 'Marié(e)'
                              : rel.status === 'romance'
                              ? 'En couple'
                              : 'Ami(e)'}{' '}
                            · Affection {rel.affection}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-white">Famille & Enfants (Visibles en 3D)</h3>
                    <p className="text-[11px] text-slate-400">
                      Vos enfants apparaissent devant votre maison et à l’intérieur de votre foyer !
                    </p>
                  </div>
                  {childrenList.length > 0 && (
                    <button
                      onClick={onNurtureChild}
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1.5 text-xs cursor-pointer shrink-0"
                    >
                      Élever & Jouer (+0.5 an)
                    </button>
                  )}
                </div>

                {character.ageYears >= 18 ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="Prénom du nouvel enfant..."
                      className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                    />
                    <button
                      onClick={async () => {
                        if (childName.trim().length >= 2) {
                          await onHaveChild(childName.trim());
                          setChildName('');
                        }
                      }}
                      className="rounded-lg bg-pink-500 hover:bg-pink-400 text-white font-bold px-4 py-2 text-xs cursor-pointer"
                    >
                      Avoir un enfant
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Disponible à partir de 18 ans (Jeune Adulte).
                  </p>
                )}

                {childrenList.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {childrenList.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={getCharacterPortraitUrl(ch.ageYears, 'neutral')}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover object-top border border-pink-400/60 shrink-0"
                          />
                          <span className="font-semibold text-white">{ch.name}</span>
                        </div>
                        <span className="text-sky-300 tabular-nums">
                          {formatAge(ch.ageYears)} ({LIFE_STAGES[getLifeStage(ch.ageYears)].label})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CHAT TAB */}
          {tab === 'chat' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold text-sky-300">Chat général de la ville</div>
                <div className="h-44 overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
                  {chatMessages.map((m) => (
                    <div key={m.id} className="text-xs leading-relaxed">
                      <span className="font-bold text-sky-400">{m.senderName} : </span>
                      <span className="text-slate-200">{m.message}</span>
                    </div>
                  ))}
                  {chatMessages.length === 0 && (
                    <p className="text-xs text-slate-500">Aucun message pour le moment. Dites bonjour !</p>
                  )}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatDraft.trim()) return;
                    onSendChat(chatDraft.trim());
                    setChatDraft('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={240}
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="Écrire un message à toute la ville..."
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2 text-xs cursor-pointer"
                  >
                    Envoyer
                  </button>
                </form>
              </div>

              {/* Direct 1-to-1 Private Messages */}
              <div className="rounded-xl bg-slate-800/75 border border-slate-700 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-300">
                    Causerie directe (Messages privés 1 à 1)
                  </span>
                  <select
                    value={effectivePmUid}
                    onChange={(e) => setPmTargetUid(e.target.value)}
                    aria-label="Destinataire du message privé"
                    className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1 text-xs text-white"
                  >
                    {remotePlayers.length === 0 && relationships.length === 0 && (
                      <option value="">Aucun joueur disponible</option>
                    )}
                    {remotePlayers.map((rp) => (
                      <option key={rp.userId} value={rp.userId}>
                        {rp.name} (En ligne)
                      </option>
                    ))}
                    {relationships
                      .filter((rel) => !remotePlayers.some((rp) => rp.userId === rel.targetUserId))
                      .map((rel) => (
                        <option key={rel.targetUserId} value={rel.targetUserId}>
                          {rel.targetName} (Relation)
                        </option>
                      ))}
                  </select>
                </div>

                <div className="h-32 overflow-y-auto rounded-lg bg-slate-950 border border-slate-800 p-2.5 space-y-1.5">
                  {privateMessages
                    .filter(
                      (pm) =>
                        effectivePmUid &&
                        ((pm.fromUid === character.userId && pm.toUid === effectivePmUid) ||
                          (pm.toUid === character.userId && pm.fromUid === effectivePmUid)),
                    )
                    .map((pm) => (
                      <div key={pm.id} className="text-xs">
                        <span
                          className={`font-bold ${
                            pm.fromUid === character.userId ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {pm.fromUid === character.userId ? 'Moi' : pm.fromName} :{' '}
                        </span>
                        <span className="text-slate-200">{pm.message}</span>
                      </div>
                    ))}
                  {!effectivePmUid && (
                    <p className="text-xs text-slate-500">
                      Connectez ou approchez un joueur pour discuter en privé.
                    </p>
                  )}
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!effectivePmUid || !pmDraft.trim()) return;
                    const txt = pmDraft.trim();
                    setPmDraft('');
                    await onSendPrivateMessage(effectivePmUid, txt);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    maxLength={240}
                    disabled={!effectivePmUid}
                    value={pmDraft}
                    onChange={(e) => setPmDraft(e.target.value)}
                    placeholder="Message privé direct..."
                    className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!effectivePmUid}
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold px-3.5 py-1.5 text-xs cursor-pointer"
                  >
                    Parler
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* PROFILE & SETTINGS TAB */}
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-800 border border-slate-700 p-4 space-y-3">
                <div className="flex items-center gap-4">
                  <img
                    src={character.photoUrl || getCharacterPortraitUrl(character.ageYears, character.gender)}
                    alt={character.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-full object-cover object-top border-2 border-sky-400/60 shrink-0 shadow-lg"
                  />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-base font-bold text-white">
                        {character.name} {character.familyName}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        {character.lifeMode === 'mortal' ? 'Mode Mortel (Héritage)' : 'Vie Éternelle'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 tabular-nums">
                      Âge : <strong>{formatAge(character.ageYears)}</strong> · Stade :{' '}
                      <strong>{stage.label}</strong> · Gén. <strong>{character.generation}</strong>
                    </div>
                    <div className="text-xs text-slate-400 tabular-nums">
                      Éducation : <strong>{character.educationLevel}/10</strong> · Santé :{' '}
                      <strong>{Math.round(character.needs.health)}%</strong>
                    </div>
                    {activeIllness && (
                      <div className="text-xs font-bold text-rose-400">
                        Maladie active : {activeIllness.name} (consultez au CSPS)
                      </div>
                    )}
                  </div>
                </div>

                {/* All 6 Life-Stage Portraits Timeline */}
                <div className="grid grid-cols-6 gap-1.5 pt-1">
                  {Object.entries(CHARACTER_STAGE_IMAGES).map(([key, st]) => {
                    const active = key === stageKey;
                    return (
                      <div
                        key={key}
                        className={`rounded-lg overflow-hidden border transition ${
                          active
                            ? 'border-sky-400 ring-1 ring-sky-400 bg-slate-900'
                            : 'border-slate-700/70 opacity-65 bg-slate-900/70'
                        }`}
                      >
                        <img
                          src={st.imageUrl}
                          alt={st.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-14 object-cover object-top"
                        />
                        <div className="px-0.5 py-0.5 text-[9px] font-bold text-center text-slate-200 truncate">
                          {st.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-slate-800 border border-slate-700 p-4 space-y-2.5">
                <div className="font-bold text-white">Vitesse du vieillissement</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(Object.keys(AGING_SPEED_MULTIPLIERS) as AgingSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      onClick={() => onChangeAgingSpeed(spd)}
                      className={`rounded-lg py-2 px-2 text-xs font-semibold border cursor-pointer ${
                        character.agingSpeed === spd
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700'
                      }`}
                    >
                      {AGING_SPEED_MULTIPLIERS[spd].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={onToggleTouch}
                  className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 text-left text-xs font-semibold text-white cursor-pointer"
                >
                  Commandes tactiles mobiles : {touchEnabled ? 'Activées' : 'Auto / Désactivées'}
                </button>
                <button
                  onClick={onToggleMute}
                  className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 text-left text-xs font-semibold text-white cursor-pointer"
                >
                  Effets sonores audio : {muted ? 'Muet' : 'Activés'}
                </button>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={onManualSave}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 text-xs cursor-pointer"
                >
                  Sauvegarder ma progression
                </button>
                <button
                  onClick={onLogout}
                  className="rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold px-5 py-2.5 text-xs cursor-pointer"
                >
                  Se déconnecter
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
