// Lightweight status check — no firebase-admin import, safe to use in Server Components

export type ConnectionStatus = 'connected' | 'needs_credentials' | 'error';

export function getConnectionStatus(): ConnectionStatus {
  if (
    process.env.RESTI_FIREBASE_PROJECT_ID &&
    process.env.RESTI_FIREBASE_CLIENT_EMAIL &&
    process.env.RESTI_FIREBASE_PRIVATE_KEY
  ) {
    return 'connected';
  }
  return 'needs_credentials';
}
