import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, GraduationCap, RotateCcw, X, XCircle } from 'lucide-react';
import { formatFcfa, getQuizQuestionsForLevel } from '../shared/gameData.ts';

interface SchoolQuizModalProps {
  track: 'public' | 'private';
  currentLevel: number;
  busy: boolean;
  onComplete: (score: number, total: number) => Promise<void>;
  onClose: () => void;
}

export const SchoolQuizModal: React.FC<SchoolQuizModalProps> = ({
  track,
  currentLevel,
  busy,
  onComplete,
  onClose,
}) => {
  const targetLevel = Math.min(10, currentLevel + (track === 'private' ? 2 : 1));
  const questions = useMemo(() => getQuizQuestionsForLevel(currentLevel + 1), [currentLevel]);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = questions.every((q) => typeof answers[q.id] === 'number');
  const score = questions.reduce(
    (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
    0,
  );
  const minPass = Math.ceil(questions.length * 0.75); // 3/4
  const passed = score >= minPass;

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4">
      <div className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-slate-900 border border-sky-500/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-500 text-slate-950 p-2">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                Examen de Passage · Niveau {currentLevel} → {targetLevel}
              </h2>
              <p className="text-xs text-slate-400">
                {track === 'private'
                  ? `Institut Privé Excellence (${formatFcfa(15000)}) · +2 niveaux si validé`
                  : 'École Publique (Gratuit) · +1 niveau si validé'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le quiz"
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="rounded-xl bg-sky-950/40 border border-sky-500/40 px-3.5 py-2.5 text-xs text-sky-200">
            Répondez aux {questions.length} questions ci-dessous. Obtenez au moins{' '}
            <strong>
              {minPass} / {questions.length}
            </strong>{' '}
            bonnes réponses pour valider votre année scolaire !
          </div>

          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className="rounded-xl bg-slate-800/75 border border-slate-700 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold text-white leading-snug">
                    {idx + 1}. {q.question}
                  </div>
                  {submitted &&
                    (isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = chosen === optIdx;
                    let cls = 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500';
                    if (submitted) {
                      if (optIdx === q.correctIndex) {
                        cls = 'bg-emerald-500/20 text-emerald-200 border-emerald-500';
                      } else if (selected && optIdx !== q.correctIndex) {
                        cls = 'bg-rose-500/20 text-rose-200 border-rose-500';
                      }
                    } else if (selected) {
                      cls = 'bg-sky-500 text-slate-950 border-sky-300 font-bold';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="text-[11px] text-slate-300 bg-slate-950/70 rounded-lg px-2.5 py-1.5">
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {submitted && (
            <div
              className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                passed
                  ? 'bg-emerald-950/50 border-emerald-500/70 text-emerald-100'
                  : 'bg-rose-950/50 border-rose-500/70 text-rose-100'
              }`}
            >
              <div>
                <div className="text-sm font-extrabold flex items-center gap-2">
                  <Award className="w-4 h-4" />
                  Résultat : {score} / {questions.length}
                </div>
                <div className="text-xs mt-0.5">
                  {passed
                    ? 'Félicitations ! Vous avez réussi l’examen de passage.'
                    : `Score insuffisant (${minPass}/${questions.length} requis). Révisez les explications et réessayez !`}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-950/85 border-t border-slate-800 flex items-center justify-end gap-2">
          {!submitted ? (
            <button
              type="button"
              disabled={!allAnswered || busy}
              onClick={() => setSubmitted(true)}
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-slate-950 font-extrabold py-2.5 px-4 text-xs cursor-pointer"
            >
              {allAnswered ? 'Corriger mes réponses' : 'Répondez à toutes les questions'}
            </button>
          ) : passed ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onComplete(score, questions.length)}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold py-2.5 px-4 text-xs cursor-pointer"
            >
              {busy ? 'Validation en cours...' : `✓ Valider mon diplôme (Niveau ${targetLevel})`}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReset}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 px-4 text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réessayer l’examen</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
