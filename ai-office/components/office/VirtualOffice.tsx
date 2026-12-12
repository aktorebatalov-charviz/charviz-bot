'use client';

import { useState, useEffect, useRef } from 'react';
import { clsx } from 'clsx';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AgentState {
  slug: string;
  name: string;
  role: string;
  emoji: string;
  color: string;
  dept: string;
  status: 'active' | 'working' | 'idle' | 'thinking';
  currentTask: string;
  taskCount: number;
  x: number;  // position within room 0-100
  y: number;
}

interface Packet {
  id: string;
  from: string;
  to: string;
  label: string;
  progress: number; // 0–1
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const AGENTS: AgentState[] = [
  { slug: 'cos',  name: 'Chief of Staff', role: 'Координатор',      emoji: '🎯', color: '#C5F23A', dept: 'exec', status: 'working',  currentTask: 'Маршрутизация задачи CEO...', taskCount: 3, x: 50, y: 50 },
  { slug: 'cto',  name: 'CTO',            role: 'Тех. директор',    emoji: '💻', color: '#5BC6F2', dept: 'cto',  status: 'working',  currentTask: 'Ревью архитектуры Resti...', taskCount: 5, x: 40, y: 45 },
  { slug: 'coo',  name: 'COO',            role: 'Опер. директор',   emoji: '⚙️', color: '#3FD99A', dept: 'coo',  status: 'active',   currentTask: 'Контроль дедлайнов...',      taskCount: 1, x: 55, y: 40 },
  { slug: 'cmo',  name: 'CMO',            role: 'Маркетинг',        emoji: '🎨', color: '#FF6B7F', dept: 'cmo',  status: 'working',  currentTask: 'Готовит КП для Estaty...',   taskCount: 4, x: 45, y: 55 },
  { slug: 'cco',  name: 'CCO',            role: 'Продажи',          emoji: '💼', color: '#F4C55A', dept: 'cco',  status: 'active',   currentTask: 'Анализ pipeline...',         taskCount: 3, x: 50, y: 42 },
  { slug: 'cao',  name: 'CAO',            role: 'Аналитика',        emoji: '📊', color: '#B49CFF', dept: 'cao',  status: 'thinking', currentTask: 'Анализ MRR за ноябрь...',    taskCount: 2, x: 48, y: 50 },
  { slug: 'cmi',  name: 'CMI',            role: 'Разведка',         emoji: '🔍', color: '#C5F23A', dept: 'cmi',  status: 'working',  currentTask: 'Исследует конкурентов...',   taskCount: 2, x: 52, y: 45 },
  { slug: 'cpo',  name: 'CPO',            role: 'Продукт',          emoji: '🚀', color: '#FF9E5E', dept: 'cpo',  status: 'active',   currentTask: 'Roadmap Q1 2027...',         taskCount: 1, x: 42, y: 48 },
  { slug: 'cqa',  name: 'CQA',            role: 'Качество',         emoji: '✅', color: '#FF6B6B', dept: 'cqa',  status: 'active',   currentTask: 'Верификация отчётов...',     taskCount: 1, x: 58, y: 52 },
  { slug: 'rnd',  name: 'R&D',            role: 'Исследования',     emoji: '🔬', color: '#9B59B6', dept: 'rnd',  status: 'thinking', currentTask: 'Тест Claude Opus 5.5...',    taskCount: 2, x: 50, y: 55 },
  { slug: 'mob',  name: 'Mobileography', role: 'Head of Studio',   emoji: '🎬', color: '#FF6FD8', dept: 'mob',  status: 'idle',     currentTask: 'Ожидает данных...',          taskCount: 0, x: 50, y: 50 },
];

const ROOMS = [
  { id: 'exec', label: 'Chief of Staff', color: '#C5F23A', col: 1, row: 0, colspan: 1 },
  { id: 'cto',  label: 'CTO',           color: '#5BC6F2', col: 0, row: 1 },
  { id: 'coo',  label: 'COO',           color: '#3FD99A', col: 1, row: 1 },
  { id: 'cmo',  label: 'CMO',           color: '#FF6B7F', col: 2, row: 1 },
  { id: 'cco',  label: 'CCO',           color: '#F4C55A', col: 0, row: 2 },
  { id: 'cao',  label: 'CAO',           color: '#B49CFF', col: 1, row: 2 },
  { id: 'cmi',  label: 'CMI',           color: '#C5F23A', col: 2, row: 2 },
  { id: 'cpo',  label: 'CPO',           color: '#FF9E5E', col: 0, row: 3 },
  { id: 'cqa',  label: 'CQA',           color: '#FF6B6B', col: 1, row: 3 },
  { id: 'rnd',  label: 'R&D',           color: '#9B59B6', col: 2, row: 3 },
  { id: 'mob',  label: 'Mobileography', color: '#FF6FD8', col: 1, row: 4 },
];

const TASK_MSGS = [
  'Анализ конкурентов готов',
  'КП отправлено на ревью',
  'Код прошёл ревью',
  'Отчёт по MRR готов',
  'Новая задача от CEO',
  'Одобрение получено',
  'Данные обновлены',
];

// ─── Agent Avatar ─────────────────────────────────────────────────────────────

function AgentAvatar({ agent, onClick, selected }: {
  agent: AgentState;
  onClick: () => void;
  selected: boolean;
}) {
  const isWorking = agent.status === 'working' || agent.status === 'thinking';

  return (
    <button
      onClick={onClick}
      className="absolute flex flex-col items-center gap-1 group"
      style={{ left: `${agent.x}%`, top: `${agent.y}%`, transform: 'translate(-50%, -50%)' }}
    >
      {/* Task bubble */}
      {isWorking && (
        <div
          className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10"
          style={{ background: `${agent.color}20`, color: agent.color, border: `1px solid ${agent.color}40` }}
        >
          {agent.currentTask.slice(0, 28)}…
        </div>
      )}

      {/* Avatar */}
      <div
        className={clsx(
          'relative flex items-center justify-center rounded-full text-lg transition-all duration-300',
          isWorking ? 'w-10 h-10' : 'w-9 h-9',
          selected && 'ring-2 ring-offset-1 ring-offset-transparent',
        )}
        style={{
          background: `${agent.color}20`,
          boxShadow: isWorking ? `0 0 16px ${agent.color}50` : 'none',
          ringColor: agent.color,
          animation: isWorking
            ? 'agentBob 1.8s ease-in-out infinite'
            : 'agentFloat 3s ease-in-out infinite',
          animationDelay: `${agent.slug.length * 0.3}s`,
        } as React.CSSProperties}
      >
        {agent.emoji}

        {/* Status ring */}
        {isWorking && (
          <span
            className="absolute inset-0 rounded-full animate-ping opacity-30"
            style={{ background: agent.color }}
          />
        )}
      </div>

      {/* Name */}
      <span
        className="text-[9px] font-semibold tracking-wide"
        style={{ color: agent.color }}
      >
        {agent.name}
      </span>
    </button>
  );
}

// ─── Room ─────────────────────────────────────────────────────────────────────

function Room({ room, agents, selectedAgent, onAgentClick }: {
  room: typeof ROOMS[number];
  agents: AgentState[];
  selectedAgent: string | null;
  onAgentClick: (slug: string) => void;
}) {
  const hasWorking = agents.some(a => a.status === 'working' || a.status === 'thinking');

  return (
    <div
      className="relative rounded-xl border overflow-hidden transition-all duration-300"
      style={{
        borderColor: hasWorking ? `${room.color}50` : '#27272A',
        background: hasWorking ? `${room.color}06` : '#0E0E12',
        boxShadow: hasWorking ? `inset 0 0 40px ${room.color}08` : 'none',
      }}
    >
      {/* Room label */}
      <div className="absolute top-2 left-3 flex items-center gap-1.5 z-10">
        <span
          className="text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: `${room.color}80` }}
        >
          {room.label}
        </span>
        {hasWorking && (
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: room.color }}
          />
        )}
      </div>

      {/* Task count */}
      {agents[0] && agents[0].taskCount > 0 && (
        <div
          className="absolute top-2 right-3 text-[10px] font-bold z-10"
          style={{ color: `${room.color}60` }}
        >
          {agents[0].taskCount}
        </div>
      )}

      {/* Grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(${room.color} 1px, transparent 1px), linear-gradient(90deg, ${room.color} 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }}
      />

      {/* Agents */}
      <div className="relative w-full h-full min-h-[120px]">
        {agents.map(agent => (
          <AgentAvatar
            key={agent.slug}
            agent={agent}
            selected={selectedAgent === agent.slug}
            onClick={() => onAgentClick(agent.slug)}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Packet (message between rooms) ──────────────────────────────────────────

function TaskPacket({ packet, fromColor }: { packet: Packet; fromColor: string }) {
  return (
    <div
      className="absolute pointer-events-none z-20 flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium"
      style={{
        background: `${fromColor}25`,
        color: fromColor,
        border: `1px solid ${fromColor}40`,
        opacity: packet.progress > 0.1 && packet.progress < 0.9 ? 1 : 0,
        transition: 'opacity 0.3s',
      }}
    >
      📨 {packet.label}
    </div>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function AgentDetailPanel({ agent, onClose }: { agent: AgentState; onClose: () => void }) {
  const statusColors = {
    active: 'text-emerald-400',
    working: 'text-blue-400',
    thinking: 'text-yellow-400',
    idle: 'text-zinc-500',
  };
  const statusLabels = {
    active: 'Активен',
    working: 'Работает',
    thinking: 'Думает',
    idle: 'Ожидает',
  };

  return (
    <div className="absolute bottom-4 right-4 w-72 rounded-xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-sm p-4 z-30 shadow-2xl">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center w-10 h-10 rounded-xl text-xl"
            style={{ background: `${agent.color}20` }}
          >
            {agent.emoji}
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100">{agent.name}</div>
            <div className="text-xs text-zinc-500">{agent.role}</div>
          </div>
        </div>
        <button onClick={onClose} className="text-zinc-600 hover:text-zinc-400 text-xs">✕</button>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-600">Статус</span>
          <span className={clsx('text-xs font-medium', statusColors[agent.status])}>
            {statusLabels[agent.status]}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-600">Задач</span>
          <span className="text-xs text-zinc-300">{agent.taskCount}</span>
        </div>
        <div>
          <div className="text-xs text-zinc-600 mb-1">Текущая задача</div>
          <div
            className="rounded-lg px-2.5 py-2 text-xs leading-relaxed"
            style={{ background: `${agent.color}12`, color: `${agent.color}CC` }}
          >
            {agent.currentTask}
          </div>
        </div>
        <div className="pt-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-zinc-600">Нагрузка</span>
            <span className="text-xs text-zinc-500">{Math.min(agent.taskCount * 20, 100)}%</span>
          </div>
          <div className="h-1 rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(agent.taskCount * 20, 100)}%`, background: agent.color }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function VirtualOffice() {
  const [agents, setAgents] = useState<AgentState[]>(AGENTS);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [packets, setPackets] = useState<Packet[]>([]);
  const [ticker, setTicker] = useState<string[]>([]);
  const tickerRef = useRef<string[]>([]);

  // Animate agents — random position drift within room
  useEffect(() => {
    const id = setInterval(() => {
      setAgents(prev => prev.map(a => ({
        ...a,
        x: Math.max(25, Math.min(75, a.x + (Math.random() - 0.5) * 8)),
        y: Math.max(25, Math.min(75, a.y + (Math.random() - 0.5) * 8)),
      })));
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // Simulate status changes
  useEffect(() => {
    const id = setInterval(() => {
      setAgents(prev => prev.map(a => {
        const r = Math.random();
        if (r < 0.15) return { ...a, status: 'working', taskCount: Math.min(a.taskCount + 1, 8) };
        if (r < 0.25) return { ...a, status: 'thinking' };
        if (r < 0.35) return { ...a, status: 'active' };
        return a;
      }));
    }, 4000);
    return () => clearInterval(id);
  }, []);

  // Task ticker
  useEffect(() => {
    const id = setInterval(() => {
      const msg = TASK_MSGS[Math.floor(Math.random() * TASK_MSGS.length)];
      const agent = AGENTS[Math.floor(Math.random() * AGENTS.length)];
      const entry = `${agent.emoji} ${agent.name}: ${msg}`;
      tickerRef.current = [entry, ...tickerRef.current.slice(0, 4)];
      setTicker([...tickerRef.current]);
    }, 3500);
    return () => clearInterval(id);
  }, []);

  const selectedAgentData = selectedAgent ? agents.find(a => a.slug === selectedAgent) : null;

  const agentsByDept = (deptId: string) => agents.filter(a => a.dept === deptId);

  return (
    <div className="relative flex flex-col h-full bg-[#09090B] select-none">

      {/* Office floor */}
      <div className="flex-1 p-4 overflow-auto">
        {/* Floor plan title */}
        <div className="flex items-center gap-2 mb-4 px-1">
          <div className="text-xs text-zinc-600 uppercase tracking-widest">Этаж 1 — AI Office HQ</div>
          <div className="flex-1 h-px bg-zinc-800/60" />
          <div className="text-xs text-zinc-700">Алматы · Башня Нур-Алем</div>
        </div>

        {/* Grid layout */}
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'auto auto auto auto' }}>

          {/* Row 0: Chief of Staff (spanning full width) */}
          <div className="col-span-3">
            <Room
              room={ROOMS[0]}
              agents={agentsByDept('exec')}
              selectedAgent={selectedAgent}
              onAgentClick={setSelectedAgent}
            />
          </div>

          {/* Row 1: CTO, COO, CMO */}
          {ROOMS.slice(1, 4).map(room => (
            <Room
              key={room.id}
              room={room}
              agents={agentsByDept(room.id)}
              selectedAgent={selectedAgent}
              onAgentClick={setSelectedAgent}
            />
          ))}

          {/* Row 2: CCO, CAO, CMI */}
          {ROOMS.slice(4, 7).map(room => (
            <Room
              key={room.id}
              room={room}
              agents={agentsByDept(room.id)}
              selectedAgent={selectedAgent}
              onAgentClick={setSelectedAgent}
            />
          ))}

          {/* Row 3: CPO, CQA, R&D */}
          {ROOMS.slice(7, 10).map(room => (
            <Room
              key={room.id}
              room={room}
              agents={agentsByDept(room.id)}
              selectedAgent={selectedAgent}
              onAgentClick={setSelectedAgent}
            />
          ))}

          {/* Row 4: Mobileography Studio (center) */}
          <div className="col-start-2">
            <Room
              room={ROOMS[10]}
              agents={agentsByDept('mob')}
              selectedAgent={selectedAgent}
              onAgentClick={setSelectedAgent}
            />
          </div>
        </div>
      </div>

      {/* Activity ticker */}
      <div className="shrink-0 border-t border-zinc-800/60 bg-[#0C0C0F] px-4 py-2 flex items-center gap-3">
        <span className="text-[10px] font-semibold text-lime-400 uppercase tracking-widest shrink-0">LIVE</span>
        <div className="flex-1 overflow-hidden relative h-4">
          {ticker.map((msg, i) => (
            <div
              key={i}
              className="absolute text-[11px] text-zinc-500 whitespace-nowrap transition-all duration-500"
              style={{ top: `${i * 20}px`, opacity: 1 - i * 0.25 }}
            >
              {msg}
            </div>
          ))}
        </div>
        <div className="flex gap-3 shrink-0">
          {[
            { label: 'Работают', value: agents.filter(a => a.status === 'working').length, color: '#5BC6F2' },
            { label: 'Думают',   value: agents.filter(a => a.status === 'thinking').length, color: '#F4C55A' },
            { label: 'Активны',  value: agents.filter(a => a.status === 'active').length,  color: '#3FD99A' },
          ].map(({ label, value, color }) => (
            <div key={label} className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
              <span className="text-[10px] text-zinc-600">{value} {label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Agent detail panel */}
      {selectedAgentData && (
        <AgentDetailPanel
          agent={selectedAgentData}
          onClose={() => setSelectedAgent(null)}
        />
      )}

      {/* CSS animations */}
      <style>{`
        @keyframes agentBob {
          0%, 100% { transform: translate(-50%, -50%) translateY(0px); }
          50%       { transform: translate(-50%, -50%) translateY(-4px); }
        }
        @keyframes agentFloat {
          0%, 100% { transform: translate(-50%, -50%) translateY(0px); }
          50%       { transform: translate(-50%, -50%) translateY(-2px); }
        }
      `}</style>
    </div>
  );
}
