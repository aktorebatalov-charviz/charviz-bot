'use client';

import { clsx } from 'clsx';

interface AgentCardProps {
  slug: string;
  name: string;
  role: string;
  emoji: string;
  color: string;
  status?: 'active' | 'working' | 'idle';
  currentTask?: string;
  taskCount?: number;
}

const statusLabel: Record<string, string> = {
  active:  'Активен',
  working: 'Работает',
  idle:    'Ожидает',
};

const statusDot: Record<string, string> = {
  active:  'bg-emerald-500',
  working: 'bg-blue-500 animate-pulse',
  idle:    'bg-zinc-600',
};

export function AgentCard({
  name,
  role,
  emoji,
  color,
  status = 'active',
  currentTask,
  taskCount = 0,
}: AgentCardProps) {
  return (
    <div
      className="card-glow relative flex flex-col gap-3 rounded-xl border border-zinc-800/60 bg-[#111113] p-4 cursor-pointer hover:bg-zinc-900/60 transition-colors"
      style={{ '--glow-color': color } as React.CSSProperties}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center w-9 h-9 rounded-xl text-lg shrink-0"
            style={{ background: `${color}18` }}
          >
            {emoji}
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100">{name}</div>
            <div className="text-xs text-zinc-500">{role}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className={clsx('w-1.5 h-1.5 rounded-full', statusDot[status])} />
          <span className="text-[11px] text-zinc-500">{statusLabel[status]}</span>
        </div>
      </div>

      {/* Current task */}
      <div className="text-xs text-zinc-500 leading-relaxed min-h-[2.5rem] line-clamp-2">
        {currentTask ?? 'Ожидает задачи...'}
      </div>

      {/* Bottom */}
      <div className="flex items-center justify-between">
        <div
          className="text-[11px] font-medium px-2 py-0.5 rounded-full"
          style={{ background: `${color}15`, color }}
        >
          {taskCount} задач
        </div>
        <div className="w-16 h-1 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${Math.min(taskCount * 20, 100)}%`,
              background: color,
            }}
          />
        </div>
      </div>
    </div>
  );
}
