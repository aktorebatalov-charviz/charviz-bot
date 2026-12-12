// Firebase Admin SDK connector для Resti City
// Требует: RESTI_FIREBASE_PROJECT_ID, RESTI_FIREBASE_CLIENT_EMAIL, RESTI_FIREBASE_PRIVATE_KEY
// ВАЖНО: Импортировать только из API routes, НЕ из Server Components / pages
// (firebase-admin — необязательная зависимость, Turbopack разрешает статически)

export type { ConnectionStatus } from './resti-status';
export { getConnectionStatus } from './resti-status';
import type { ConnectionStatus } from './resti-status';

export interface RestiClient {
  id: string;
  name: string;
  mrr: number;
  closer: string | null;
  firstDate: string | null;
  terminated: string | null;
  bin?: string;
  firstAmount?: number;
  bypass?: boolean;
  forceMajeure?: boolean;
}

export interface RestiPayment {
  id: string;
  client: string;
  date: string;
  amount: number;
  type: string;
  closer: string;
  monthsAhead?: number;
  ref?: string;
}

export interface RestiActivity {
  id: string;
  closer: string;
  date: string;
  calls: number;
  meetings: number;
  service: number;
}

export interface RestiSettings {
  closers: Array<{ name: string; salary: number }>;
  rate5: number;
  rateAdv: number;
  cutoffDay: number;
  startMonth: string;
  defaultPlan?: number;
}

export interface RestiData {
  clients: RestiClient[];
  payments: RestiPayment[];
  activity: RestiActivity[];
  settings: RestiSettings | null;
  fetchedAt: string;
}

export interface MRRSummary {
  total: number;
  activeCount: number;
  byCloser: Record<string, number>;
}

function isConfigured(): boolean {
  return !!(
    process.env.RESTI_FIREBASE_PROJECT_ID &&
    process.env.RESTI_FIREBASE_CLIENT_EMAIL &&
    process.env.RESTI_FIREBASE_PRIVATE_KEY
  );
}

export async function fetchRestiData(): Promise<RestiData> {
  if (!isConfigured()) {
    throw new Error(
      'NEEDS_CONNECTION: Resti Firebase credentials not configured. ' +
      'Add RESTI_FIREBASE_PROJECT_ID, RESTI_FIREBASE_CLIENT_EMAIL, RESTI_FIREBASE_PRIVATE_KEY to .env'
    );
  }

  // Dynamic import — firebase-admin is an optional peer dep, not installed by default
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminModule: any = await import('firebase-admin' as string).catch(() => null);
  if (!adminModule) {
    throw new Error(
      'firebase-admin package not installed. Run: npm install firebase-admin'
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin: any = adminModule.default ?? adminModule;

  // Initialize only once
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.RESTI_FIREBASE_PROJECT_ID,
        clientEmail: process.env.RESTI_FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.RESTI_FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  }

  const db = admin.firestore();

  const [clientsSnap, paymentsSnap, activitySnap, settingsSnap] = await Promise.all([
    db.collection('clients').get(),
    db.collection('payments').get(),
    db.collection('activity').get(),
    db.doc('settings/main').get(),
  ]) as [any, any, any, any];

  return {
    clients: clientsSnap.docs.map((d: any) => ({ id: d.id, ...d.data() } as RestiClient)),
    payments: paymentsSnap.docs.map((d: any) => ({ id: d.id, ...d.data() } as RestiPayment)),
    activity: activitySnap.docs.map((d: any) => ({ id: d.id, ...d.data() } as RestiActivity)),
    settings: settingsSnap.exists ? (settingsSnap.data() as RestiSettings) : null,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchRestiClients(): Promise<RestiClient[]> {
  const data = await fetchRestiData();
  return data.clients;
}

export function calcMRRSummary(clients: RestiClient[]): MRRSummary {
  const active = clients.filter(c => !c.terminated && (c.mrr ?? 0) > 0);
  const total = active.reduce((sum, c) => sum + (c.mrr ?? 0), 0);
  const byCloser: Record<string, number> = {};
  for (const c of active) {
    if (c.closer) {
      byCloser[c.closer] = (byCloser[c.closer] ?? 0) + (c.mrr ?? 0);
    }
  }
  return { total, activeCount: active.length, byCloser };
}
