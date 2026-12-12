import Link from 'next/link';
import { getConnectionStatus } from '@/lib/resti-connector';

// Known from resti-closers source code (DEFAULT_SETTINGS in core.js)
const KNOWN_CLOSERS = ['Аян', 'Тельжан'];

const PAYMENT_TYPES = [
  'Оплата действующего клиента',
  'Аванс (оплата вперёд)',
  'Первенец',
  'Допродажа (допник подписан)',
  'Новое подключение',
  'Возврат клиента',
  'Вычет (возврат денег клиенту)',
];

export default function IntelligencePage() {
  const connectionStatus = getConnectionStatus();
  const isConnected = connectionStatus === 'connected';

  return (
    <div className="flex flex-col min-h-full">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 h-14 border-b border-zinc-800/60 bg-[#09090B]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-zinc-100">Resti Intelligence Center</span>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
              isConnected
                ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20'
                : 'text-orange-400 bg-orange-400/10 border-orange-400/20'
            }`}
          >
            {isConnected ? '● Подключено' : '○ Не подключено'}
          </span>
        </div>
      </div>

      <div className="flex-1 p-6">
        {/* Connection Banner */}
        {!isConnected && (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-orange-400/20 bg-orange-400/5 px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="text-orange-400 text-xl shrink-0">🔌</span>
              <div>
                <div className="text-sm font-semibold text-orange-300">Resti City не подключён</div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Добавьте Firebase credentials в настройках для получения реальных данных клиентской базы.
                </div>
              </div>
            </div>
            <Link
              href="/settings"
              className="shrink-0 text-xs font-semibold text-orange-400 border border-orange-400/30 rounded-lg px-3 py-1.5 hover:bg-orange-400/10 transition-colors"
            >
              Настроить →
            </Link>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
          {[
            { label: 'Всего клиентов', value: isConnected ? '—' : '—', hint: 'Нет данных' },
            { label: 'Активных клиентов', value: isConnected ? '—' : '—', hint: 'Нет данных' },
            { label: 'Общий MRR', value: isConnected ? '—' : '—', hint: 'Нет данных', suffix: '₸' },
            { label: 'Клоузеров', value: String(KNOWN_CLOSERS.length), hint: 'Из настроек системы' },
          ].map(stat => (
            <div key={stat.label} className="rounded-xl border border-zinc-800 bg-[#111113] p-4">
              <div className="text-xs text-zinc-600 mb-2">{stat.label}</div>
              <div className="text-2xl font-bold text-zinc-100">
                {stat.value}
                {stat.suffix && stat.value !== '—' && (
                  <span className="text-sm font-normal text-zinc-500 ml-1">{stat.suffix}</span>
                )}
              </div>
              <div className="text-[10px] text-zinc-700 mt-1">{stat.hint}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Client table */}
          <div className="lg:col-span-2 rounded-xl border border-zinc-800 bg-[#111113] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800/60">
              <span className="text-sm font-semibold text-zinc-200">Клиентская база</span>
              <span className="text-xs text-zinc-600">
                {isConnected ? 'Загружается...' : 'Нет данных'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-800/60">
                    {['Клиент', 'Клоузер', 'MRR', 'Статус', 'Активность', 'Действие'].map(h => (
                      <th key={h} className="text-left text-[10px] font-semibold text-zinc-600 uppercase tracking-wider px-4 py-2.5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!isConnected ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="border-b border-zinc-800/40">
                        {Array.from({ length: 6 }).map((_, j) => (
                          <td key={j} className="px-4 py-3 text-zinc-700">
                            {j === 0 ? '— Загрузка данных недоступна' : '—'}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-zinc-600 text-xs">
                        Загрузка данных из Firebase...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {!isConnected && (
              <div className="px-5 py-3 border-t border-zinc-800/60 text-xs text-zinc-700">
                Данные появятся после подключения Firebase Admin SDK. Ожидаемые поля: name, mrr, closer, status, firstDate.
              </div>
            )}
          </div>

          {/* Closers sidebar */}
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-800 bg-[#111113] overflow-hidden">
              <div className="px-5 py-3 border-b border-zinc-800/60">
                <span className="text-sm font-semibold text-zinc-200">Команда клоузеров</span>
              </div>
              <div className="p-4 space-y-3">
                {KNOWN_CLOSERS.map(name => (
                  <div
                    key={name}
                    className="rounded-lg border border-zinc-800/60 bg-zinc-900/40 p-3"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xl">👤</span>
                      <div>
                        <div className="text-sm font-semibold text-zinc-200">{name}</div>
                        <div className="text-[10px] text-zinc-600">Клоузер</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {['MRR', 'Клиентов', 'Звонков', 'Встреч'].map(metric => (
                        <div key={metric} className="text-center">
                          <div className="text-sm font-bold text-zinc-500">—</div>
                          <div className="text-[9px] text-zinc-700">{metric}</div>
                        </div>
                      ))}
                    </div>
                    {!isConnected && (
                      <div className="mt-2 text-[9px] text-zinc-700 text-center">
                        Данные после подключения Firebase
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Payment types reference */}
            <div className="rounded-xl border border-zinc-800 bg-[#111113] overflow-hidden">
              <div className="px-5 py-3 border-b border-zinc-800/60">
                <span className="text-sm font-semibold text-zinc-200">Типы платежей</span>
              </div>
              <div className="p-3 space-y-1">
                {PAYMENT_TYPES.map(type => (
                  <div key={type} className="text-[11px] text-zinc-500 px-2 py-1 rounded hover:text-zinc-400 transition-colors">
                    {type.startsWith('Вычет') ? '↩' : '→'} {type}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Daily Analysis section */}
        <div className="mt-6 rounded-xl border border-zinc-800/60 bg-[#0E0E12] p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">📅</span>
            <span className="text-sm font-semibold text-zinc-300">Ежедневный AI-анализ</span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-500 border border-zinc-700/50">
              Не активен
            </span>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed mb-3">
            Ежедневно в 09:00 AI-аналитик (CAO) анализирует клиентскую базу: выявляет компании с низкой активностью,
            риском оттока, возможностями роста. Результаты — CEO в Morning Briefing.
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { icon: '⚠️', label: 'Риск оттока', desc: 'Просрочки, снижение активности' },
              { icon: '📈', label: 'Возможности роста', desc: 'Допродажи, апгрейд тарифа' },
              { icon: '🎯', label: 'Задачи клоузерам', desc: 'Конкретные действия на день' },
            ].map(item => (
              <div key={item.label} className="rounded-lg bg-zinc-900/40 border border-zinc-800/60 px-3 py-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <span>{item.icon}</span>
                  <span className="text-xs font-semibold text-zinc-400">{item.label}</span>
                </div>
                <div className="text-[11px] text-zinc-600">{item.desc}</div>
              </div>
            ))}
          </div>
          {!isConnected && (
            <div className="mt-3 text-[11px] text-zinc-700">
              Активируется после подключения Resti Firebase и настройки ANTHROPIC_API_KEY.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
