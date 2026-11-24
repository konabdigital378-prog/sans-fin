import React, { useState } from 'react';
import {
  EYE_PALETTE,
  HAIR_PALETTE,
  HAIR_STYLES,
  OUTFIT_PALETTE,
  OUTFIT_STYLES,
  SKIN_PALETTE,
} from '../shared/gameData.ts';
import type { CharacterData, Gender, HairStyle, OutfitStyle } from '../shared/types.ts';
import { CharacterPreview3D } from './CharacterPreview3D.tsx';
import {
  CHARACTER_STAGE_IMAGES,
  GAME_LOGO_URL,
  GENDER_HERO_IMAGES,
  getCharacterPortraitUrl,
  SHOWCASE_VENUES,
} from './locationMedia.ts';

interface TitleAuthScreenProps {
  authReady: boolean;
  existingUser: { uid: string; label: string; email?: string | null } | null;
  hasCharacter: boolean;
  onGoogleSignIn: () => Promise<void>;
  onCreateCharacter: (payload: {
    name: string;
    gender: Gender;
    faceStyle: number;
    hairStyle: HairStyle;
    outfitStyle: OutfitStyle;
    skinColor: string;
    hairColor: string;
    outfitColor: string;
    eyeColor: string;
  }) => Promise<CharacterData>;
  onStartPlaying: () => void;
  onLogout: () => void;
}

const PREVIEW_AGES: Array<{ label: string; age: number }> = [
  { label: 'Bébé (0-3)', age: 0.5 },
  { label: 'Enfant (4-12)', age: 8 },
  { label: 'Ado (13-17)', age: 15 },
  { label: 'Jeune Adulte (18-35)', age: 22 },
  { label: 'Adulte (36-59)', age: 44 },
  { label: 'Senior (60+)', age: 72 },
];

export const TitleAuthScreen: React.FC<TitleAuthScreenProps> = ({
  authReady,
  existingUser,
  hasCharacter,
  onGoogleSignIn,
  onCreateCharacter,
  onStartPlaying,
  onLogout,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Character customization state
  const [babyName, setBabyName] = useState('');
  const [gender, setGender] = useState<Gender>('masculine');
  const [faceStyle, setFaceStyle] = useState(0);
  const [hairStyle, setHairStyle] = useState<HairStyle>('fade');
  const [outfitStyle, setOutfitStyle] = useState<OutfitStyle>('varsity');
  const [skinColor, setSkinColor] = useState(SKIN_PALETTE[3]);
  const [hairColor, setHairColor] = useState(HAIR_PALETTE[0]);
  const [outfitColor, setOutfitColor] = useState(OUTFIT_PALETTE[0]);
  const [eyeColor, setEyeColor] = useState(EYE_PALETTE[1]);
  const [previewAge, setPreviewAge] = useState(22);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setError('Fenêtre de connexion fermée avant validation.');
      } else if (msg.includes('popup-blocked')) {
        setError('Autorisez les fenêtres pop-up pour vous connecter avec Google.');
      } else if (msg.includes('unauthorized-domain')) {
        setError(
          `Domaine non autorisé (${window.location.hostname}) : ajoutez-le dans Firebase Console → Authentication → Domaines autorisés.`,
        );
      } else if (msg.includes('network-request-failed')) {
        setError('Erreur réseau lors de la connexion Google. Vérifiez votre connexion Internet.');
      } else {
        setError('Connexion Google impossible pour le moment. Réessayez.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-8 pointer-events-none overflow-y-auto">
      {/* Top Title Lockup with Official Logo */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3.5 max-w-2xl">
          <div className="shrink-0 rounded-xl overflow-hidden border border-sky-400/60 bg-slate-950/90 p-1 shadow-[0_0_24px_rgba(14,165,233,0.45)]">
            <img
              src={GAME_LOGO_URL}
              alt="Logo UNE VIE SANS FIN"
              referrerPolicy="no-referrer"
              className="h-12 md:h-14 w-auto object-contain rounded-lg"
            />
          </div>
          <div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-wide text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)]">
              UNE VIE SANS FIN
            </h1>
            <p className="text-xs sm:text-sm font-bold italic text-sky-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              Grandir, vivre, réussir... pour toujours !
            </p>
          </div>
        </div>

        {existingUser && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-slate-950/90 border border-slate-700/80 px-4 py-2 text-sm shrink-0">
            <span className="text-slate-300">
              Compte : <strong className="text-white">{existingUser.label}</strong>
            </span>
            <button
              onClick={onLogout}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1 text-xs text-slate-200 transition cursor-pointer"
            >
              Déconnexion
            </button>
          </div>
        )}
      </div>

      {/* Center Content */}
      <div className="pointer-events-auto my-auto w-full flex justify-start">
        {!existingUser ? (
          <div className="max-w-md w-full rounded-2xl bg-slate-950/90 border border-sky-500/40 p-6 shadow-2xl space-y-4">
            <p className="text-sm text-slate-200 leading-relaxed">
              Naissez bébé dans une ville 3D moderne, personnalisez votre style, grandissez à travers
              tous les âges jusqu’à 500 ans et jouez en ligne en direct.{' '}
              <span className="text-emerald-400 font-semibold">La mort n’existe pas.</span>
            </p>

            {/* Photorealistic Destinations Strip */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                Lieux réalistes à explorer
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SHOWCASE_VENUES.map((v) => (
                  <div
                    key={v.id}
                    className="group relative rounded-lg overflow-hidden border border-slate-700/80 bg-slate-900"
                  >
                    <img
                      src={v.imageUrl}
                      alt={v.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-11 object-cover"
                    />
                    <div className="bg-slate-950/90 px-1 py-0.5 text-[9px] font-semibold text-slate-200 text-center truncate">
                      {v.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Photorealistic Character Evolution Strip */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-pink-300">
                Personnages évolutifs (0 → 500+ ans)
              </div>
              <div className="grid grid-cols-6 gap-1">
                {Object.entries(CHARACTER_STAGE_IMAGES).map(([key, st]) => (
                  <div
                    key={key}
                    className="rounded-lg overflow-hidden border border-slate-700/80 bg-slate-900"
                  >
                    <img
                      src={st.imageUrl}
                      alt={st.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-14 object-cover object-top"
                    />
                    <div className="bg-slate-950/90 px-0.5 py-0.5 text-[8px] font-semibold text-slate-200 text-center truncate">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-rose-950/80 border border-rose-500/60 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={!authReady || loading}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold py-3.5 text-base transition cursor-pointer shadow-lg"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#0f172a"
                  d="M21.35 11.1h-9.17v2.98h5.33c-.45 2.38-2.46 3.92-5.33 3.92a5.98 5.98 0 1 1 3.99-10.44l2.24-2.24A9.15 9.15 0 0 0 12.18 3a9.18 9.18 0 1 0 0 18.36c5.3 0 8.82-3.72 8.82-8.96 0-.6-.07-1.15-.15-1.3Z"
                />
              </svg>
              <span>
                {!authReady
                  ? 'Initialisation du serveur...'
                  : loading
                  ? 'Connexion en cours...'
                  : 'Jouer avec Google'}
              </span>
            </button>

            <p className="text-[11px] text-slate-400 text-center">
              Sauvegarde cloud & multijoueur temps réel propulsés par Cloud Firestore.
            </p>
          </div>
        ) : !hasCharacter ? (
          <CharacterStudioCard
            babyName={babyName}
            setBabyName={setBabyName}
            gender={gender}
            setGender={setGender}
            faceStyle={faceStyle}
            setFaceStyle={setFaceStyle}
            hairStyle={hairStyle}
            setHairStyle={setHairStyle}
            outfitStyle={outfitStyle}
            setOutfitStyle={setOutfitStyle}
            skinColor={skinColor}
            setSkinColor={setSkinColor}
            hairColor={hairColor}
            setHairColor={setHairColor}
            outfitColor={outfitColor}
            setOutfitColor={setOutfitColor}
            eyeColor={eyeColor}
            setEyeColor={setEyeColor}
            previewAge={previewAge}
            setPreviewAge={setPreviewAge}
            onCreateCharacter={onCreateCharacter}
          />
        ) : (
          <div className="max-w-md w-full rounded-2xl bg-slate-950/90 border border-sky-500/40 p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-bold text-white">Votre vie éternelle vous attend</h2>
            <p className="text-sm text-slate-300">
              Votre progression, votre âge, vos biens et vos relations sont synchronisés en ligne sur Firestore.
            </p>
            <button
              onClick={onStartPlaying}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-3.5 text-base transition cursor-pointer"
            >
              Jouer maintenant
            </button>
          </div>
        )}
      </div>

      {/* Bottom Control Hint */}
      <div className="flex items-center justify-center pt-3">
        <div className="rounded-xl bg-slate-950/88 border border-slate-800 px-4 py-2 text-xs text-slate-300 tracking-wide">
          ZQSD / WASD Déplacer · Souris Caméra · Espace Sauter · E Interagir · Shift Courir
        </div>
      </div>
    </div>
  );
};

interface CharacterStudioCardProps {
  babyName: string;
  setBabyName: (v: string) => void;
  gender: Gender;
  setGender: (g: Gender) => void;
  faceStyle: number;
  setFaceStyle: (f: number) => void;
  hairStyle: HairStyle;
  setHairStyle: (h: HairStyle) => void;
  outfitStyle: OutfitStyle;
  setOutfitStyle: (o: OutfitStyle) => void;
  skinColor: string;
  setSkinColor: (v: string) => void;
  hairColor: string;
  setHairColor: (v: string) => void;
  outfitColor: string;
  setOutfitColor: (v: string) => void;
  eyeColor: string;
  setEyeColor: (v: string) => void;
  previewAge: number;
  setPreviewAge: (a: number) => void;
  onCreateCharacter: TitleAuthScreenProps['onCreateCharacter'];
}

const CharacterStudioCard: React.FC<CharacterStudioCardProps> = ({
  babyName,
  setBabyName,
  gender,
  setGender,
  faceStyle,
  setFaceStyle,
  hairStyle,
  setHairStyle,
  outfitStyle,
  setOutfitStyle,
  skinColor,
  setSkinColor,
  hairColor,
  setHairColor,
  outfitColor,
  setOutfitColor,
  eyeColor,
  setEyeColor,
  previewAge,
  setPreviewAge,
  onCreateCharacter,
}) => {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewView, setPreviewView] = useState<'hd' | '3d'>('hd');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (babyName.trim().length < 2) {
      setError('Entrez un prénom d’au moins 2 lettres.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onCreateCharacter({
        name: babyName.trim(),
        gender,
        faceStyle,
        hairStyle,
        outfitStyle,
        skinColor,
        hairColor,
        outfitColor,
        eyeColor,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de créer le personnage.');
    } finally {
      setSubmitting(false);
    }
  };

  const stageImgUrl = getCharacterPortraitUrl(previewAge, gender);

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-4xl rounded-2xl bg-slate-950/92 border border-sky-400/50 p-5 shadow-2xl grid grid-cols-1 md:grid-cols-[260px_1fr] gap-5"
    >
      {/* Left: Live 3D / Photorealistic Character Preview & Age Stage Switcher */}
      <div className="flex flex-col justify-between rounded-xl bg-gradient-to-b from-sky-600/35 via-sky-900/40 to-slate-900 border border-sky-400/30 p-3">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
            {previewView === 'hd' ? 'Rendu HD' : 'Aperçu 3D'}
          </span>
          <div className="flex rounded-lg bg-slate-900/90 border border-slate-700 p-0.5 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => setPreviewView('hd')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                previewView === 'hd' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              Image HD
            </button>
            <button
              type="button"
              onClick={() => setPreviewView('3d')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                previewView === '3d' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              3D Live
            </button>
          </div>
        </div>

        <div className="h-[250px] w-full my-2 rounded-xl overflow-hidden bg-sky-950/50 border border-sky-400/20">
          {previewView === 'hd' ? (
            <img
              src={stageImgUrl}
              alt="Personnage HD"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <CharacterPreview3D
              name={babyName || 'Citoyen'}
              ageYears={previewAge}
              gender={gender}
              faceStyle={faceStyle}
              hairStyle={hairStyle}
              outfitStyle={outfitStyle}
              skinColor={skinColor}
              hairColor={hairColor}
              outfitColor={outfitColor}
              eyeColor={eyeColor}
            />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-slate-300 text-center">
            Tester par tranche d’âge :
          </div>
          <div className="grid grid-cols-2 gap-1">
            {PREVIEW_AGES.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setPreviewAge(item.age)}
                className={`rounded-md py-1 px-1.5 text-[10px] font-bold border transition cursor-pointer ${
                  previewAge === item.age
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-center text-pink-300 pt-0.5">
            Votre vie commence toujours à 0 an (Bébé) !
          </p>
        </div>
      </div>

      {/* Right: Customization Studio Controls */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div>
            <h2 className="text-lg font-extrabold text-white">Personnalisez votre personnage</h2>
            <p className="text-xs text-slate-400">
              Choisissez votre style avant de naître dans la ville éternelle.
            </p>
          </div>
          <div className="flex gap-1.5">
            {([
              ['masculine', 'Garçon', 'bg-sky-500 border-sky-300'],
              ['feminine', 'Fille', 'bg-pink-500 border-pink-300'],
              ['neutral', 'Neutre', 'bg-violet-500 border-violet-300'],
            ] as const).map(([val, label, activeCls]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setGender(val);
                  if (val === 'feminine') setHairStyle('long');
                  else if (val === 'masculine') setHairStyle('fade');
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border transition cursor-pointer ${
                  gender === val
                    ? `${activeCls} text-white`
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                <img
                  src={GENDER_HERO_IMAGES[val]}
                  alt={label}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover object-top border border-white/40"
                />
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-950/80 border border-rose-500/60 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Prénom</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={28}
            value={babyName}
            onChange={(e) => setBabyName(e.target.value)}
            placeholder="ex: Lucas, Emma, Camille..."
            className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-400"
          />
        </div>

        {/* Visage & Coiffure */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">Visage</span>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFaceStyle(f)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold border cursor-pointer ${
                    faceStyle === f
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  V{f + 1}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">Coiffure</span>
            <div className="grid grid-cols-3 gap-1">
              {HAIR_STYLES.map((hs) => (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => setHairStyle(hs.id)}
                  className={`rounded-lg py-1 px-1.5 text-[11px] font-semibold border cursor-pointer ${
                    hairStyle === hs.id
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {hs.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Couleur de peau, cheveux & yeux */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ColorRow label="Couleur de peau" colors={SKIN_PALETTE} value={skinColor} onChange={setSkinColor} />
          <ColorRow label="Cheveux" colors={HAIR_PALETTE} value={hairColor} onChange={setHairColor} />
          <ColorRow label="Yeux" colors={EYE_PALETTE} value={eyeColor} onChange={setEyeColor} />
        </div>

        {/* Vêtements */}
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-slate-300">Vêtements (style & couleur)</span>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {OUTFIT_STYLES.map((os) => (
              <button
                key={os.id}
                type="button"
                onClick={() => {
                  setOutfitStyle(os.id);
                  setOutfitColor(os.defaultColor);
                }}
                className={`rounded-lg py-1.5 px-2 text-[11px] font-semibold border cursor-pointer ${
                  outfitStyle === os.id
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                {os.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {OUTFIT_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setOutfitColor(c)}
                aria-label={`Couleur tenue ${c}`}
                className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                  outfitColor === c ? 'border-white scale-110' : 'border-slate-700'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-extrabold py-3 text-sm shadow-lg transition cursor-pointer"
        >
          {submitting ? 'Naissance en cours...' : '✓ Valider & Naître dans la ville'}
        </button>
      </div>
    </form>
  );
};

const ColorRow: React.FC<{
  label: string;
  colors: string[];
  value: string;
  onChange: (c: string) => void;
}> = ({ label, colors, value, onChange }) => (
  <div>
    <span className="block text-[11px] font-semibold text-slate-300 mb-1">{label}</span>
    <div className="flex flex-wrap gap-1.5">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={`${label} ${c}`}
          className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
            value === c ? 'border-white scale-110' : 'border-slate-700'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  </div>
);
