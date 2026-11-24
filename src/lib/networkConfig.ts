const RAW_MULTIPLAYER_URL = (import.meta.env.VITE_MULTIPLAYER_URL || '').trim();

function sanitizeOrigin(raw: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

export const MULTIPLAYER_BASE_URL = sanitizeOrigin(RAW_MULTIPLAYER_URL);

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return MULTIPLAYER_BASE_URL ? `${MULTIPLAYER_BASE_URL}${normalizedPath}` : normalizedPath;
}

export function getSocketUrl(): string | undefined {
  return MULTIPLAYER_BASE_URL || undefined;
}

export function hasExplicitMultiplayerUrl(): boolean {
  return Boolean(MULTIPLAYER_BASE_URL);
}
