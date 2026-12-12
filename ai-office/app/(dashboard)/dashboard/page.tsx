import { ListTodo, Users, Bell, TrendingUp, Clock } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { AgentCard } from '@/components/dashboard/AgentCard';
import { QuickTask } from '@/components/dashboard/QuickTask';
import { AGENT_REGISTRY, DEPARTMENTS } from '@/agents/registry';

const MOCK_TASKS = [
  { text: 'Исследование конкурентов по рынку CRM', agent: 'CMI', time: '5 мин назад', color: '#C5F23A' },
  { text: 'Подготовить КП для агентства Estaty', agent: 'CMO', time: '23 мин назад', color: '#FF6B7F' },
  { text: 'Анализ MRR за ноябрь 2026', agent: 'CAO', time: '1 час назад', color: '#B49CFF' },
  { text: 'Обновить Kanban-доску в Resti City', agent: 'CTO', time: '2 часа назад', color: '#5BC6F2' },
  { text: 'Стратегия продаж для нового клиента', agent: 'CCO', time: '3 часа назад', color: '#F4C55A' },
];

const DIRECTORS = AGENT_REGISTRY.filter(a =>
  ['chief-of-staff', 'cto', 'coo', 'cmo', 'cco', 'cao', 'cmi', 'cpo', 'cqa', 'rnd'].includes(a.slug),
);

export default function DashboardPage() {
  return (
    <div className="flex flex-col min-h-full">
      <DashboardHeader />

      <div className="flex-1 p-6 space-y-6">

        {/* Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Активных задач"
            value="12"
            sub="3 требуют одобрения"
            icon={ListTodo}
            color="#5BC6F2"
            trend={{ value: 20, label: 'vs вчера' }}
          />
          <MetricCard
            label="Агентов онлайн"
            value="10 / 10"
            sub="Все отделы активны"
            icon={Users}
            color="#3FD99A"
          />
          <MetricCard
            label="Ожидают одобрения"
            value="3"
            sub="2 срочных"
            icon={Bell}
            color="#F4C55A"
          />
          <MetricCard
            label="MRR"
            value="—"
            sub="Подключи Resti для данных"
            icon={TrendingUp}
            color="#B49CFF"
          />
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Agents (2/3) */}
          <div className="xl:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-100">Директора отделов</h2>
              <span className="text-xs text-zinc-600">10 активных</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DIRECTORS.map((agent, i) => (
                <AgentCard
                  key={agent.slug}
                  slug={agent.slug}
                  name={agent.name}
                  role={agent.role}
                  emoji={agent.emoji}
                  color={agent.color}
                  status={i === 1 ? 'working' : i === 3 ? 'working' : 'active'}
                  currentTask={
                    i === 1 ? 'Анализ архитектуры Resti...' :
                    i === 3 ? 'Подготовка КП для клиента...' :
                    undefined
                  }
                  taskCount={[2, 5, 1, 4, 3, 2, 1, 0, 1, 2][i] ?? 0}
                />
              ))}
            </div>
          </div>

          {/* Right column (1/3) */}
          <div className="flex flex-col gap-4">
            <QuickTask />

            {/* Recent activity */}
            <div className="rounded-xl border border-zinc-800/60 bg-[#111113] p-4 flex flex-col gap-3 flex-1">
              <div className="flex items-center gap-2">
                <Clock size={13} className="text-zinc-500" />
                <span className="text-sm font-medium text-zinc-100">Последние задачи</span>
              </div>
              <div className="flex flex-col gap-0.5">
                {MOCK_TASKS.map((task, i) => (
                  <div key={i} className="flex flex-col gap-0.5 py-2.5 border-b border-zinc-800/40 last:border-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                        style={{ background: `${task.color}18`, color: task.color }}
                      >
                        {task.agent}
                      </span>
                      <span className="text-[11px] text-zinc-600">{task.time}</span>
                    </div>
                    <div className="text-xs text-zinc-400 leading-relaxed">{task.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Departments overview */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-100">Отделы</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
            {DEPARTMENTS.map(dept => (
              <div
                key={dept.id}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-zinc-800/60 bg-[#111113] p-3 hover:bg-zinc-900/60 cursor-pointer transition-colors"
              >
                <div className="text-xl">{dept.emoji}</div>
                <div
                  className="text-[10px] font-semibold uppercase tracking-wide"
                  style={{ color: dept.color }}
                >
                  {dept.id.toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
