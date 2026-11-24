import React, { useState } from 'react';
import {
  AGING_SPEED_MULTIPLIERS,
  formatAge,
  getLifeStage,
  JOBS,
  LIFE_STAGES,
  SHOP_CATALOG,
} from '../shared/gameData.ts';
import type {
  AgingSpeed,
  BuildingZone,
  CharacterData,
  ChatMessage,
  ChildRecord,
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
  transactions: TransactionRecord[];
  relationships: RelationshipRecord[];
  childrenList: ChildRecord[];
  remotePlayers: RemotePlayerState[];
  chatMessages: ChatMessage[];
  touchEnabled: boolean;
  muted: boolean;
  onToggleTouch: () => void;
  onToggleMute: () => void;
  onClose: () => void;
  onActivity: (action: string, itemId?: string) => Promise<void>;
  onApplyJob: (jobId: string) => Promise<void>;
  onWorkShift: () => Promise<void>;
  onBuyItem: (itemId: string) => Promise<void>;
  onBankAction: (mode: 'deposit' | 'withdraw' | 'invest' | 'harvest_investments', amount?: number) => Promise<void>;
  onBusinessAction: (mode: 'create' | 'collect' | 'upgrade', businessName?: string) => Promise<void>;
  onToggleDrive: (vehicleId: string | null) => Promise<void>;
  onChangeAgingSpeed: (speed: AgingSpeed) => Promise<void>;
  onSocialInteract: (targetUserId: string, kind: 'friend' | 'romance' | 'marry') => void;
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
  transactions,
  relationships,
  childrenList,
  remotePlayers,
  chatMessages,
  touchEnabled,
  muted,
  onToggleTouch,
  onToggleMute,
  onClose,
  onActivity,
  onApplyJob,
  onWorkShift,
  onBuyItem,
  onBankAction,
  onBusinessAction,
  onToggleDrive,
  onChangeAgingSpeed,
  onSocialInteract,
  onHaveChild,
  onNurtureChild,
  onSendChat,
  onManualSave,
  onLogout,
}) => {
  const [bankAmount, setBankAmount] = useState('100');
  const [bizName, setBizName] = useState('');
  const [childName, setChildName] = useState('');
  const [chatDraft, setChatDraft] = useState('');

  const stageKey = getLifeStage(character.ageYears);
  const stage = LIFE_STAGES[stageKey];
  const currentJob = JOBS.find((j) => j.id === character.jobId);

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
                ? 'Inventaire, Tenues & Véhicules'
                : tab === 'wallet'
                ? 'Portefeuille, Banque & Économie'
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
                  className="w-full h-40 sm:h-48 object-cover"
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
              {activeBuilding.category === 'home' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => onActivity('sleep')}
                      className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold p-4 text-left cursor-pointer"
                    >
                      <div>Dormir dans votre lit</div>
                      <div className="text-xs font-normal text-indigo-100 mt-1">
                        Restaure 100% Sommeil, Énergie & +12 Santé
                      </div>
                    </button>
                    <button
                      onClick={() => onActivity('shower')}
                      className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold p-4 text-left cursor-pointer"
                    >
                      <div>Prendre une douche</div>
                      <div className="text-xs font-normal text-sky-100 mt-1">
                        Restaure 100% Hygiène & +10 Bonheur
                      </div>
                    </button>
                  </div>
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4">
                    <div className="font-semibold text-white mb-1">Vos propriétés</div>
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
                    <div>Se détendre au bord de la fontaine</div>
                    <div className="text-xs font-normal text-emerald-100 mt-1">
                      +24 Bonheur & +10 Énergie
                    </div>
                  </button>
                  <p className="text-xs text-slate-400">
                    Astuce : Le Parc Éternel est le lieu central de rencontre entre joueurs connectés.
                  </p>
                </div>
              )}

              {activeBuilding.category === 'clinic' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-950/60 border border-teal-600/50 p-4 text-teal-100 text-xs leading-relaxed">
                    <strong>Protocole de Vie Éternelle :</strong> La mort est totalement désactivée dans ce monde.
                    Votre personnage peut vivre 100, 200, 500 ans et plus sans jamais mourir.
                  </div>
                  <button
                    onClick={() => onActivity('clinic_heal')}
                    className="w-full rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold p-4 text-left cursor-pointer"
                  >
                    <div>Soin Vitalité Complète (Gratuit)</div>
                    <div className="text-xs font-normal text-teal-100 mt-1">
                      Restaure votre Santé à 100% et +20 Énergie
                    </div>
                  </button>
                </div>
              )}

              {activeBuilding.category === 'school' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-800 p-4 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-slate-400">Niveau d’éducation actuel</div>
                      <div className="text-xl font-extrabold text-sky-400 tabular-nums">
                        {character.educationLevel} / 10
                      </div>
                    </div>
                    <button
                      onClick={() => onActivity('study')}
                      disabled={!stage.canStudy}
                      className="rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold px-4 py-2.5 cursor-pointer"
                    >
                      Suivre un cours (+1 Niv.)
                    </button>
                  </div>
                  {!stage.canStudy && (
                    <p className="text-xs text-amber-300">
                      Vous devez atteindre l’âge Enfant (4+ ans) pour étudier.
                    </p>
                  )}
                </div>
              )}

              {activeBuilding.category === 'market' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SHOP_CATALOG.filter((i) => i.category === 'food' || i.category === 'drink').map(
                      (item) => (
                        <div
                          key={item.id}
                          className="rounded-xl bg-slate-800/90 border border-slate-700 p-3.5 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-white">{item.name}</div>
                            <div className="text-xs text-slate-400 mt-0.5">{item.description}</div>
                          </div>
                          <button
                            onClick={() => onBuyItem(item.id)}
                            className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2 text-xs cursor-pointer tabular-nums"
                          >
                            Acheter · {item.price} €
                          </button>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}

              {activeBuilding.category === 'boutique' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SHOP_CATALOG.filter(
                      (i) =>
                        i.category === 'clothing' ||
                        i.category === 'property' ||
                        i.category === 'vehicle',
                    ).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-slate-800/90 border border-slate-700 p-3.5 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{item.name}</span>
                            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                              {item.category === 'clothing'
                                ? 'Tenue'
                                : item.category === 'property'
                                ? 'Logement'
                                : 'Voiture'}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-1">{item.description}</div>
                        </div>
                        <button
                          onClick={() => onBuyItem(item.id)}
                          className="rounded-lg bg-pink-500 hover:bg-pink-400 text-white font-bold py-2 text-xs cursor-pointer tabular-nums"
                        >
                          Acheter · {item.price} €
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeBuilding.category === 'office' && (
                <div className="space-y-5">
                  {/* Active job shift */}
                  <div className="rounded-xl bg-slate-800 border border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400">Emploi actuel</div>
                      <div className="font-bold text-white text-base">
                        {currentJob ? currentJob.title : 'Aucun emploi'}
                      </div>
                      {currentJob && (
                        <div className="text-xs text-emerald-400 tabular-nums">
                          Salaire : {currentJob.payPerShift + character.educationLevel * 12} € / service
                        </div>
                      )}
                    </div>
                    <button
                      onClick={onWorkShift}
                      disabled={!currentJob || !stage.canWork}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold px-5 py-2.5 cursor-pointer"
                    >
                      Travailler maintenant
                    </button>
                  </div>

                  {/* Available Jobs */}
                  <div>
                    <h3 className="font-bold text-white mb-2">Offres d’emploi</h3>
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
                                : `Postuler (${job.payPerShift} €)`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Business Creation */}
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                    <h3 className="font-bold text-white">Entreprise personnelle</h3>
                    {character.businessName ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-amber-300">
                            {character.businessName} (Niv. {character.businessLevel})
                          </div>
                          <div className="text-xs text-slate-400 tabular-nums">
                            Revenu par gestion : {160 * character.businessLevel + character.educationLevel * 20} €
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
                            Agrandir ({500 * character.businessLevel} €)
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={bizName}
                          onChange={(e) => setBizName(e.target.value)}
                          placeholder="Nom de votre entreprise..."
                          className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
                        />
                        <button
                          onClick={() => onBusinessAction('create', bizName)}
                          className="rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 text-xs cursor-pointer shrink-0"
                        >
                          Créer (600 €)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeBuilding.category === 'city_hall' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-indigo-950/60 border border-indigo-600/50 p-4 space-y-1">
                    <div className="font-bold text-white">État Civil & Registre Éternel</div>
                    <div className="text-xs text-indigo-200">
                      Citoyen : <strong>{character.name}</strong> · Âge :{' '}
                      <strong className="tabular-nums">{formatAge(character.ageYears)}</strong> · Statut :{' '}
                      <strong>{stage.label}</strong>
                    </div>
                    <div className="text-xs text-indigo-200">
                      Conjoint(e) : <strong>{character.spouseName || 'Célibataire'}</strong> · Enfants :{' '}
                      <strong className="tabular-nums">{childrenList.length}</strong>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">
                    Utilisez l’onglet <strong>Social & Famille</strong> pour demander un joueur en mariage ou
                    accueillir un enfant.
                  </p>
                </div>
              )}
            </>
          )}

          {/* INVENTORY TAB */}
          {tab === 'inventory' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-white mb-2">Nourriture, Boissons & Tenues</h3>
                {character.inventory.length === 0 ? (
                  <p className="text-xs text-slate-400">Votre sac est vide. Visitez le Bistro & Marché !</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {character.inventory.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-slate-800 border border-slate-700 p-3 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-white">{item.name}</div>
                          <div className="text-xs text-slate-400 tabular-nums">
                            Quantité : {item.quantity}
                          </div>
                        </div>
                        <button
                          onClick={() => onActivity('consume', item.id)}
                          className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-3 py-1.5 text-xs cursor-pointer"
                        >
                          {item.category === 'clothing' ? 'Porter' : 'Utiliser'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-white mb-2">Vos Véhicules</h3>
                {character.vehicles.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aucun véhicule. Achetez une voiture à la Galerie & Concessions.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {character.vehicles.map((vid) => {
                      const info = SHOP_CATALOG.find((c) => c.id === vid);
                      const isDrivingThis = character.drivingVehicleId === vid;
                      return (
                        <div
                          key={vid}
                          className="rounded-xl bg-slate-800 border border-slate-700 p-3 flex items-center justify-between"
                        >
                          <div className="font-semibold text-white">{info?.name || vid}</div>
                          <button
                            disabled={!stage.canDrive}
                            onClick={() => onToggleDrive(isDrivingThis ? null : vid)}
                            className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold px-3 py-1.5 text-xs cursor-pointer"
                          >
                            {isDrivingThis ? 'Sortir du véhicule' : 'Conduire'}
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
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-800 p-3.5 border border-slate-700">
                  <div className="text-xs text-slate-400">Portefeuille</div>
                  <div className="text-lg font-extrabold text-emerald-400 tabular-nums">
                    {Math.round(character.money)} €
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800 p-3.5 border border-slate-700">
                  <div className="text-xs text-slate-400">Épargne Banque</div>
                  <div className="text-lg font-extrabold text-sky-400 tabular-nums">
                    {Math.round(character.bankSavings)} €
                  </div>
                </div>
                <div className="rounded-xl bg-slate-800 p-3.5 border border-slate-700">
                  <div className="text-xs text-slate-400">Investissements</div>
                  <div className="text-lg font-extrabold text-amber-400 tabular-nums">
                    {Math.round(character.investments)} €
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                <div className="font-bold text-white">Opérations Bancaires & Bourse</div>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    type="number"
                    min={1}
                    value={bankAmount}
                    onChange={(e) => setBankAmount(e.target.value)}
                    className="w-28 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white tabular-nums"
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
                    Investir
                  </button>
                  {character.investments > 0 && (
                    <button
                      onClick={() => onBankAction('harvest_investments')}
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-2 text-xs cursor-pointer"
                    >
                      Encaisser Dividendes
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
                      className="flex items-center justify-between rounded-lg bg-slate-800/60 px-3 py-2 text-xs"
                    >
                      <span className="text-slate-300">{tx.description}</span>
                      <span
                        className={`font-bold tabular-nums ${
                          tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} €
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
              {/* Online players */}
              <div>
                <h3 className="font-bold text-white mb-2">
                  Joueurs connectés dans la ville ({remotePlayers.length})
                </h3>
                {remotePlayers.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Aucun autre joueur en ligne pour l’instant. Ouvrez un second onglet avec un autre compte
                    pour tester le multijoueur en direct !
                  </p>
                ) : (
                  <div className="space-y-2">
                    {remotePlayers.map((rp) => (
                      <div
                        key={rp.userId}
                        className="rounded-xl bg-slate-800 border border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getCharacterPortraitUrl(rp.ageYears, rp.gender)}
                            alt={rp.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover object-top border border-sky-400/60 shrink-0"
                          />
                          <div>
                            <div className="font-bold text-white">
                              {rp.name}{' '}
                              <span className="text-xs font-normal text-slate-400">
                                (@{rp.username} · {formatAge(rp.ageYears)})
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => onSocialInteract(rp.userId, 'friend')}
                            className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-2.5 py-1 text-xs cursor-pointer"
                          >
                            Ami
                          </button>
                          <button
                            onClick={() => onSocialInteract(rp.userId, 'romance')}
                            className="rounded-lg bg-pink-500 hover:bg-pink-400 text-white font-bold px-2.5 py-1 text-xs cursor-pointer"
                          >
                            Amour
                          </button>
                          <button
                            onClick={() => onSocialInteract(rp.userId, 'marry')}
                            className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold px-2.5 py-1 text-xs cursor-pointer"
                          >
                            Mariage
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved Relationships */}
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

              {/* Family & Children */}
              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white">Famille & Enfants</h3>
                  {childrenList.length > 0 && (
                    <button
                      onClick={onNurtureChild}
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1.5 text-xs cursor-pointer"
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
            <div className="space-y-3">
              <div className="h-64 overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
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
                  placeholder="Écrire un message aux joueurs en ligne..."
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
          )}

          {/* PROFILE & SETTINGS TAB */}
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-800 border border-slate-700 p-4 space-y-3">
                <div className="flex items-center gap-4">
                  <img
                    src={getCharacterPortraitUrl(character.ageYears, character.gender)}
                    alt={character.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-24 rounded-xl object-cover object-top border-2 border-sky-400/60 shrink-0 shadow-lg"
                  />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-base font-bold text-white">{character.name}</span>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        Immortalité Active
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 tabular-nums">
                      Âge : <strong>{formatAge(character.ageYears)}</strong> · Stade :{' '}
                      <strong>{stage.label}</strong>
                    </div>
                    <div className="text-xs text-slate-400 tabular-nums">
                      Éducation : <strong>{character.educationLevel}/10</strong>
                    </div>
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
