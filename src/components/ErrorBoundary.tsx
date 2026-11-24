import React from 'react';
import { GAME_LOGO_URL } from './locationMedia.ts';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Une erreur inattendue est survenue.';
    let isQuota = readable.toLowerCase().includes('quota exceeded');

    try {
      const parsed = JSON.parse(readable) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        isQuota = parsed.error.toLowerCase().includes('quota exceeded');
        if (isQuota) {
          readable =
            'Limite quotidienne de lecture Firestore atteinte. Le quota sera réinitialisé demain.';
        } else if (parsed.error.toLowerCase().includes('missing or insufficient permissions')) {
          readable =
            "Autorisation Firestore refusée pour cette opération. Reconnectez-vous ou vérifiez votre session.";
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // Not JSON-formatted FirestoreErrorInfo
    }

    return {
      hasError: true,
      message: readable,
      isQuotaError: isQuota,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 p-6 text-white">
          <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-rose-500/50 p-6 shadow-2xl space-y-4 text-center">
            <img
              src={GAME_LOGO_URL}
              alt="UNE VIE SANS FIN"
              referrerPolicy="no-referrer"
              className="h-12 w-auto mx-auto object-contain rounded-lg"
            />
            <h1 className="text-xl font-extrabold text-white">
              {this.state.isQuotaError ? 'Quota Firestore atteint' : 'Interruption détectée'}
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold py-3 text-sm transition cursor-pointer"
            >
              Recharger le jeu
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
