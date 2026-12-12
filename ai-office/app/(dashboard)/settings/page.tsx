import Link from 'next/link';

interface Integration {
  id: string;
  icon: string;
  name: string;
  description: string;
  status: 'connected' | 'needs_connection' | 'coming_soon';
  envVars?: { name: string; hint: string }[];
  setupHint?: string;
}

const INTEGRATIONS: Integration[] = [
  {
    id: 'resti-firebase',
    icon: '🔥',
    name: 'Resti City — Firebase',
    description: 'Клиентская база, платежи, MRR, активность клоузеров. Основной источник данных для CAO и CCO.',
    status: 'needs_connection',
    envVars: [
      { name: 'RESTI_FIREBASE_PROJECT_ID', hint: 'Firebase Console → Project Settings → General' },
      { name: 'RESTI_FIREBASE_CLIENT_EMAIL', hint: 'Project Settings → Service Accounts → Generate key' },
      { name: 'RESTI_FIREBASE_PRIVATE_KEY', hint: 'Из JSON-файла service account (-----BEGIN PRIVATE KEY-----)' },
    ],
    setupHint: 'Firebase Console → Project Settings → Service Accounts → Generate new private key',
  },
  {
    id: 'google-calendar',
    icon: '📅',
    name: 'Google Calendar — Claude Duet',
    description: 'Агент создаёт события встреч → Claude Duet видит их в "Как выглядит моя неделя?" → пуш на iPhone CEO.',
    status: 'needs_connection',
    envVars: [
      { name: 'GOOGLE_CALENDAR_CLIENT_ID', hint: 'Google Cloud Console → APIs → Credentials → OAuth 2.0' },
      { name: 'GOOGLE_CALENDAR_CLIENT_SECRET', hint: 'Google Cloud Console → Credentials → OAuth 2.0 → Client secret' },
      { name: 'GOOGLE_CALENDAR_REFRESH_TOKEN', hint: 'Запусти: npx ts-node scripts/get-google-token.ts' },
      { name: 'GOOGLE_CALENDAR_ID', hint: 'primary — для основного календаря' },
    ],
    setupHint: 'Google Cloud Console → APIs & Services → Google Calendar API → Enable → Credentials → Create OAuth 2.0',
  },
  {
    id: 'anthropic',
    icon: '🤖',
    name: 'Anthropic API',
    description: 'Claude — основной AI-движок всех агентов. Требуется для любой работы AI OFFICE.',
    status: 'needs_connection',
    envVars: [
      { name: 'ANTHROPIC_API_KEY', hint: 'console.anthropic.com → API Keys' },
    ],
  },
  {
    id: 'neon',
    icon: '🐘',
    name: 'Neon PostgreSQL',
    description: 'База данных для задач, сообщений, памяти агентов, логов одобрений.',
    status: 'needs_connection',
    envVars: [
      { name: 'DATABASE_URL', hint: 'console.neon.tech → Connection string (serverless mode)' },
    ],
  },
  {
    id: 'redis',
    icon: '⚡',
    name: 'Redis (Upstash)',
    description: 'Очередь задач BullMQ. Morning Briefing, фоновые задачи агентов.',
    status: 'needs_connection',
    envVars: [
      { name: 'UPSTASH_REDIS_URL', hint: 'console.upstash.com → Database → REST URL' },
      { name: 'UPSTASH_REDIS_TOKEN', hint: 'console.upstash.com → Database → REST Token' },
    ],
  },
  {
    id: 'langfuse',
    icon: '📡',
    name: 'Langfuse',
    description: 'Observability: трейсинг вызовов агентов, стоимость, latency, качество.',
    status: 'needs_connection',
    envVars: [
      { name: 'LANGFUSE_SECRET_KEY', hint: 'cloud.langfuse.com → Settings → API Keys' },
      { name: 'LANGFUSE_PUBLIC_KEY', hint: 'cloud.langfuse.com → Settings → API Keys' },
    ],
  },
  {
    id: 'runway',
    icon: '🎬',
    name: 'Runway / Video AI',
    description: 'AI-видеопроизводство для Mobileography Studio. Runway ML, Pika Labs, Higgsfield.',
    status: 'coming_soon',
    envVars: [
      { name: 'RUNWAY_API_KEY', hint: 'app.runwayml.com → API Keys' },
      { name: 'PIKA_API_KEY', hint: 'pika.art → API Access' },
    ],
  },
];

const STATUS_CONFIG = {
  connected: {
    label: 'Подключено',
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
    border: 'border-emerald-400/20',
    dot: 'bg-emerald-400',
  },
  needs_connection: {
    label: 'Не подключено',
    color: 'text-orange-400',
    bg: 'bg-orange-400/10',
    border: 'border-orange-400/20',
    dot: 'bg-orange-400',
  },
  coming_soon: {
    label: 'Скоро',
    color: 'text-zinc-500',
    bg: 'bg-zinc-800',
    border: 'border-zinc-700/50',
    dot: 'bg-zinc-600',
  },
};

export default function SettingsPage() {
  const needsConnection = INTEGRATIONS.filter(i => i.status === 'needs_connection').length;

  return (
    <div className="flex flex-col min-h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 h-14 border-b border-zinc-800/60 bg-[#09090B]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-zinc-100">Integration Center</span>
          {needsConnection > 0 && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-400/10 text-orange-400 border border-orange-400/20">
              {needsConnection} не подключено
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 p-6 max-w-4xl">
        {/* Warning banner */}
        {needsConnection > 0 && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-orange-400/20 bg-orange-400/5 px-4 py-3">
            <span className="text-orange-400 text-lg shrink-0 mt-0.5">⚠️</span>
            <div>
              <div className="text-sm font-medium text-orange-300">AI OFFICE работает в демо-режиме</div>
              <div className="text-xs text-zinc-500 mt-0.5">
                Агенты активны, но не имеют доступа к реальным данным Resti и внешним сервисам.
                Добавьте credentials в файл <code className="text-zinc-400 bg-zinc-800 px-1 rounded">.env.local</code> и перезапустите сервер.
              </div>
            </div>
          </div>
        )}

        {/* Integrations grid */}
        <div className="grid gap-3">
          {INTEGRATIONS.map(integration => {
            const cfg = STATUS_CONFIG[integration.status];
            return (
              <div
                key={integration.id}
                className="rounded-xl border border-zinc-800 bg-[#111113] p-5 transition-colors hover:border-zinc-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-800/60 text-xl shrink-0">
                      {integration.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-zinc-100">{integration.name}</span>
                        <span className={`flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 leading-relaxed">{integration.description}</p>
                    </div>
                  </div>
                </div>

                {/* Env vars */}
                {integration.envVars && integration.envVars.length > 0 && (
                  <div className="mt-4 space-y-1.5">
                    <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mb-2">
                      Переменные окружения
                    </div>
                    {integration.envVars.map(v => (
                      <div key={v.name} className="flex items-center gap-3 rounded-lg bg-zinc-900/50 border border-zinc-800/60 px-3 py-2">
                        <code className="text-xs font-mono text-zinc-300 shrink-0">{v.name}</code>
                        <span className="text-xs text-zinc-600 truncate">{v.hint}</span>
                        <span className={`ml-auto text-[10px] shrink-0 ${integration.status === 'needs_connection' ? 'text-orange-500' : 'text-zinc-600'}`}>
                          {integration.status === 'needs_connection' ? 'Не задана' : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Setup hint */}
                {integration.setupHint && integration.status === 'needs_connection' && (
                  <div className="mt-3 text-xs text-zinc-600 pl-1">
                    💡 {integration.setupHint}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Help section */}
        <div className="mt-8 rounded-xl border border-zinc-800/60 bg-[#0E0E12] p-5">
          <div className="text-sm font-semibold text-zinc-300 mb-2">Как подключить</div>
          <ol className="space-y-1.5 text-xs text-zinc-500 list-decimal list-inside">
            <li>Создайте файл <code className="text-zinc-400 bg-zinc-800 px-1 rounded">ai-office/.env.local</code></li>
            <li>Скопируйте нужные переменные из <code className="text-zinc-400 bg-zinc-800 px-1 rounded">.env.example</code></li>
            <li>Заполните реальными значениями</li>
            <li>Перезапустите сервер: <code className="text-zinc-400 bg-zinc-800 px-1 rounded">npm run dev</code></li>
          </ol>
          <div className="mt-3 text-xs text-zinc-600">
            После добавления Firebase credentials CAO-агент сможет анализировать реальные данные Resti.
          </div>
        </div>
      </div>
    </div>
  );
}
