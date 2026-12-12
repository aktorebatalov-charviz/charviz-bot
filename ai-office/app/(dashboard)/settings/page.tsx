// Server Component — renders with real env-var status at request time

interface EnvVar {
  name: string;
  hint: string;
  vercelHint?: string;
}

interface Integration {
  id: string;
  icon: string;
  name: string;
  description: string;
  envVars: EnvVar[];
  setupUrl?: string;
  setupLabel?: string;
  comingSoon?: boolean;
}

const INTEGRATIONS: Integration[] = [
  {
    id: 'anthropic',
    icon: '🤖',
    name: 'Anthropic API',
    description: 'Claude — движок всех AI-агентов. Без него агенты работают только в демо-режиме.',
    envVars: [
      { name: 'ANTHROPIC_API_KEY', hint: 'sk-ant-api03-...', vercelHint: 'console.anthropic.com → API Keys' },
    ],
    setupUrl: 'https://console.anthropic.com',
    setupLabel: 'console.anthropic.com → API Keys',
  },
  {
    id: 'resti-firebase',
    icon: '🔥',
    name: 'Resti City — Firebase',
    description: 'Клиентская база, платежи, MRR, активность клоузеров. Основной источник данных для CAO и CCO.',
    envVars: [
      { name: 'RESTI_FIREBASE_PROJECT_ID',   hint: 'resti-city (ID проекта)',         vercelHint: 'Firebase Console → Project Settings → General' },
      { name: 'RESTI_FIREBASE_CLIENT_EMAIL', hint: 'firebase-adminsdk-...@project.iam.gserviceaccount.com', vercelHint: 'Project Settings → Service Accounts → Generate key' },
      { name: 'RESTI_FIREBASE_PRIVATE_KEY',  hint: '-----BEGIN PRIVATE KEY-----\\n...',  vercelHint: 'JSON-файл service account → поле private_key' },
    ],
    setupUrl: 'https://console.firebase.google.com',
    setupLabel: 'Firebase Console → Service Accounts → Generate new private key',
  },
  {
    id: 'google-calendar',
    icon: '📅',
    name: 'Google Calendar — Claude Duet',
    description: 'Агент создаёт события встреч → Claude Duet видит их → пуш на iPhone CEO.',
    envVars: [
      { name: 'GOOGLE_CALENDAR_CLIENT_ID',      hint: '123456789-abc.apps.googleusercontent.com', vercelHint: 'Google Cloud Console → APIs → Credentials → OAuth 2.0' },
      { name: 'GOOGLE_CALENDAR_CLIENT_SECRET',  hint: 'GOCSPX-...',                                vercelHint: 'Credentials → OAuth 2.0 → Client secret' },
      { name: 'GOOGLE_CALENDAR_REFRESH_TOKEN',  hint: '1//...',                                    vercelHint: 'npx ts-node ai-office/scripts/get-google-token.ts' },
      { name: 'GOOGLE_CALENDAR_ID',             hint: 'primary',                                   vercelHint: 'primary — для основного календаря' },
    ],
    setupUrl: 'https://console.cloud.google.com',
    setupLabel: 'Google Cloud → APIs → Google Calendar API → Enable → Credentials',
  },
  {
    id: 'neon',
    icon: '🐘',
    name: 'Neon PostgreSQL',
    description: 'База задач, памяти агентов, логов одобрений.',
    envVars: [
      { name: 'DATABASE_URL', hint: 'postgresql://user:pass@ep-...neon.tech/neondb?sslmode=require', vercelHint: 'console.neon.tech → Connection string (serverless mode)' },
    ],
    setupUrl: 'https://console.neon.tech',
    setupLabel: 'neon.tech → New project → Connection string',
  },
  {
    id: 'redis',
    icon: '⚡',
    name: 'Redis (Upstash)',
    description: 'Очередь задач BullMQ. Morning Briefing, фоновые задачи агентов.',
    envVars: [
      { name: 'UPSTASH_REDIS_URL',   hint: 'https://...upstash.io', vercelHint: 'console.upstash.com → Database → REST URL' },
      { name: 'UPSTASH_REDIS_TOKEN', hint: 'AXxx...',               vercelHint: 'console.upstash.com → Database → REST Token' },
    ],
    setupUrl: 'https://console.upstash.com',
    setupLabel: 'upstash.com → New database → REST API',
  },
  {
    id: 'langfuse',
    icon: '📡',
    name: 'Langfuse',
    description: 'Observability: трейсинг вызовов агентов, стоимость, latency.',
    envVars: [
      { name: 'LANGFUSE_SECRET_KEY', hint: 'sk-lf-...', vercelHint: 'cloud.langfuse.com → Settings → API Keys' },
      { name: 'LANGFUSE_PUBLIC_KEY', hint: 'pk-lf-...', vercelHint: 'cloud.langfuse.com → Settings → API Keys' },
    ],
    setupUrl: 'https://cloud.langfuse.com',
    setupLabel: 'langfuse.com → Settings → API Keys',
  },
  {
    id: 'runway',
    icon: '🎬',
    name: 'Runway / Video AI',
    description: 'AI-видеопроизводство для Mobileography Studio.',
    envVars: [
      { name: 'RUNWAY_API_KEY', hint: 'key_...', vercelHint: 'app.runwayml.com → API Keys' },
    ],
    comingSoon: true,
  },
];

// ─── Actual status check (server-side) ───────────────────────────────────────

function checkStatus(integration: Integration): 'connected' | 'partial' | 'missing' {
  if (integration.comingSoon) return 'missing';
  const statuses = integration.envVars.map(v => !!process.env[v.name]);
  if (statuses.every(Boolean)) return 'connected';
  if (statuses.some(Boolean)) return 'partial';
  return 'missing';
}

export default function SettingsPage() {
  const statuses = INTEGRATIONS.map(i => ({ ...i, status: checkStatus(i) }));
  const connectedCount = statuses.filter(i => i.status === 'connected').length;
  const totalActive   = statuses.filter(i => !i.comingSoon).length;

  return (
    <div className="flex flex-col min-h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 h-14 border-b border-zinc-800/60 bg-[#09090B]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-zinc-100">Integration Center</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50">
            {connectedCount} / {totalActive} подключено
          </span>
        </div>
        <a
          href="https://vercel.com/dashboard"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          Vercel Dashboard →
        </a>
      </div>

      <div className="flex-1 p-6 max-w-4xl space-y-3">

        {/* How to connect banner */}
        <div className="mb-2 rounded-xl border border-zinc-800 bg-[#0E0E12] px-5 py-4">
          <div className="text-xs font-semibold text-zinc-400 mb-2 uppercase tracking-widest">Как добавить ключи</div>
          <ol className="space-y-1 text-xs text-zinc-500 list-decimal list-inside">
            <li>Открой <span className="text-zinc-300">Vercel Project → Settings → Environment Variables</span></li>
            <li>Добавь переменную: имя из таблицы ниже + значение</li>
            <li>Нажми <span className="text-zinc-300">Save</span> → <span className="text-zinc-300">Redeploy</span></li>
            <li>Страница обновится и покажет зелёный статус</li>
          </ol>
        </div>

        {/* Integrations */}
        {statuses.map(integration => {
          const isConnected = integration.status === 'connected';
          const isPartial   = integration.status === 'partial';
          const isMissing   = integration.status === 'missing';

          const statusLabel  = isConnected ? 'Подключено' : isPartial ? 'Частично' : integration.comingSoon ? 'Скоро' : 'Не подключено';
          const statusColor  = isConnected ? '#4ADE80' : isPartial ? '#FBBF24' : '#71717A';
          const borderColor  = isConnected ? '#4ADE8030' : isPartial ? '#FBBF2430' : '#27272A';
          const bgColor      = isConnected ? '#4ADE8008' : '#0B0B0F';

          return (
            <div
              key={integration.id}
              className="rounded-xl border p-5 transition-colors"
              style={{ borderColor, background: bgColor }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-800/60 text-xl shrink-0">
                    {integration.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-sm font-semibold text-zinc-100">{integration.name}</span>
                      <span
                        className="flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border"
                        style={{
                          color: statusColor,
                          borderColor: statusColor + '40',
                          background: statusColor + '15',
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor }} />
                        {statusLabel}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed">{integration.description}</p>
                  </div>
                </div>
              </div>

              {/* Env var rows */}
              {integration.envVars.length > 0 && (
                <div className="mt-4 space-y-1.5">
                  <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mb-2">
                    Переменные окружения
                  </div>
                  {integration.envVars.map(v => {
                    const hasValue = !!process.env[v.name];
                    return (
                      <div
                        key={v.name}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 border"
                        style={{
                          background: hasValue ? '#4ADE8008' : '#111115',
                          borderColor: hasValue ? '#4ADE8030' : '#27272A',
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: hasValue ? '#4ADE80' : '#52525B' }}
                        />
                        <code className="text-xs font-mono text-zinc-300 shrink-0">{v.name}</code>
                        <span className="text-xs text-zinc-600 truncate flex-1">{v.vercelHint}</span>
                        <span
                          className="text-[10px] shrink-0 font-medium"
                          style={{ color: hasValue ? '#4ADE80' : '#71717A' }}
                        >
                          {hasValue ? '✓ задана' : 'не задана'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Setup link */}
              {integration.setupUrl && !isConnected && !integration.comingSoon && (
                <div className="mt-3 pl-1">
                  <a
                    href={integration.setupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
                  >
                    💡 {integration.setupLabel} →
                  </a>
                </div>
              )}
            </div>
          );
        })}

        {/* Team structure info box */}
        <div className="mt-4 rounded-xl border border-zinc-800 bg-[#0E0E12] p-5">
          <div className="text-sm font-semibold text-zinc-300 mb-3">Структура AI Office</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
            {[
              { dept: 'exec', name: 'Chief of Staff', emoji: '🎯', role: 'Координатор' },
              { dept: 'cto',  name: 'CTO',            emoji: '💻', role: 'Технический директор' },
              { dept: 'coo',  name: 'COO',            emoji: '⚙️', role: 'Операционный директор' },
              { dept: 'cmo',  name: 'CMO',            emoji: '🎨', role: 'Маркетинг' },
              { dept: 'cco',  name: 'CCO',            emoji: '💼', role: 'Продажи' },
              { dept: 'cao',  name: 'CAO',            emoji: '📊', role: 'Аналитика' },
              { dept: 'cmi',  name: 'CMI',            emoji: '🔍', role: 'Разведка / Competitive' },
              { dept: 'cpo',  name: 'CPO',            emoji: '🚀', role: 'Продукт' },
              { dept: 'cqa',  name: 'CQA',            emoji: '✅', role: 'Качество' },
              { dept: 'rnd',  name: 'R&D',            emoji: '🔬', role: 'Исследования' },
              { dept: 'mob',  name: 'Mobileography',  emoji: '🎬', role: 'Студия видео' },
            ].map(a => (
              <div key={a.dept} className="flex items-center gap-2 text-zinc-500">
                <span>{a.emoji}</span>
                <span className="text-zinc-400 font-medium">{a.name}</span>
                <span className="text-zinc-600">— {a.role}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-zinc-700">11 отделов · 1 AI-агент на отдел · 11 агентов всего</div>
        </div>

      </div>
    </div>
  );
}
