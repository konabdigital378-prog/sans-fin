import React, { useState } from 'react';
import { formatAge, formatFcfa, getLifeStage, LIFE_STAGES } from '../shared/gameData.ts';
import type { CharacterData, ChildRecord } from '../shared/types.ts';
import { getCharacterPortraitUrl } from './locationMedia.ts';

interface HeritageModalProps {
  character: CharacterData;
  childrenList: ChildRecord[];
  onInherit: (heirChild: ChildRecord | null, customHeirName?: string) => Promise<void>;
}

export const HeritageModal: React.FC<HeritageModalProps> = ({
  character,
  childrenList,
  onInherit,
}) => {
  const [selectedChildId, setSelectedChildId] = useState<string>(childrenList[0]?.id ?? '');
  const [customName, setCustomName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalPatrimoine = character.money + character.bankSavings + character.investments;
  const selectedChild = childrenList.find((c) => c.id === selectedChildId) ?? null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onInherit(selectedChild, customName.trim() || undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
      <form
        onSubmit={handleConfirm}
        className="w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-500/50 p-6 shadow-2xl space-y-5"
      >
        <div className="space-y-1 border-b border-slate-800 pb-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Fin d’une vie · Génération {character.generation}
          </div>
          <h2 className="text-xl font-black text-white">
            {character.name} {character.familyName} s’est éteint(e)
          </h2>
          <p className="text-xs text-slate-300">
            Cause : <span className="text-rose-300 font-semibold">{character.deathReason || 'Grand âge'}</span> ·
            Âge atteint : <strong className="text-white">{formatAge(character.ageYears)}</strong>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-800 border border-slate-700 p-3">
            <div className="text-slate-400">Patrimoine transmis</div>
            <div className="text-base font-extrabold text-emerald-400 tabular-nums mt-0.5">
              {formatFcfa(selectedChild ? totalPatrimoine : Math.round(totalPatrimoine * 0.6))}
            </div>
            {!selectedChild && (
              <div className="text-[11px] text-amber-300 mt-0.5">
                60% transmis (sans héritier direct)
              </div>
            )}
          </div>
          <div className="rounded-xl bg-slate-800 border border-slate-700 p-3">
            <div className="text-slate-400">Biens conservés</div>
            <div className="text-sm font-bold text-white mt-0.5">
              {character.properties.length} logement(s) · {character.vehicles.length} moto(s)
            </div>
            {character.businessName && (
              <div className="text-[11px] text-sky-300 mt-0.5 truncate">
                Commerce : {character.businessName}
              </div>
            )}
          </div>
        </div>

        {childrenList.length > 0 ? (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-200">
              Choisissez l’enfant qui reprend la lignée (100% d’héritage) :
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {childrenList.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChildId(ch.id)}
                  className={`w-full rounded-xl p-2.5 border flex items-center justify-between text-left cursor-pointer transition ${
                    selectedChildId === ch.id
                      ? 'bg-amber-500/20 border-amber-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={getCharacterPortraitUrl(ch.ageYears, 'neutral')}
                      alt={ch.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover object-top border border-amber-400/60"
                    />
                    <div>
                      <div className="font-bold text-sm">
                        {ch.name} {character.familyName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatAge(ch.ageYears)} · {LIFE_STAGES[getLifeStage(ch.ageYears)].label}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-300">
                    {selectedChildId === ch.id ? 'Sélectionné' : 'Choisir'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs text-slate-300">
              Aucun enfant enregistré. Un neveu ou cousin de la famille{' '}
              <strong>{character.familyName}</strong> reprend le flambeau :
            </div>
            <input
              type="text"
              maxLength={28}
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={`Prénom de l'héritier(ère) (ex: Aminata, Moussa)...`}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold py-3 text-sm cursor-pointer transition"
        >
          {submitting
            ? 'Transmission de l’héritage...'
            : `Continuer la lignée · Génération ${character.generation + 1}`}
        </button>
      </form>
    </div>
  );
};
