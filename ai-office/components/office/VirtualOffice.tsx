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
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const AGENTS: AgentState[] = [
  { slug: 'cos',  name: 'Chief of Staff', role: 'Координатор',      emoji: '🎯', color: '#C5F23A', dept: 'exec', status: 'working',  currentTask: 'Маршрутизация задачи CEO...', taskCount: 3 },
  { slug: 'cto',  name: 'CTO',            role: 'Тех. директор',    emoji: '💻', color: '#5BC6F2', dept: 'cto',  status: 'working',  currentTask: 'Ревью архитектуры Resti...', taskCount: 5 },
  { slug: 'coo',  name: 'COO',            role: 'Опер. директор',   emoji: '⚙️', color: '#3FD99A', dept: 'coo',  status: 'active',   currentTask: 'Контроль дедлайнов...',      taskCount: 1 },
  { slug: 'cmo',  name: 'CMO',            role: 'Маркетинг',        emoji: '🎨', color: '#FF6B7F', dept: 'cmo',  status: 'working',  currentTask: 'Готовит КП для Estaty...',   taskCount: 4 },
  { slug: 'cco',  name: 'CCO',            role: 'Продажи',          emoji: '💼', color: '#F4C55A', dept: 'cco',  status: 'active',   currentTask: 'Анализ pipeline...',         taskCount: 3 },
  { slug: 'cao',  name: 'CAO',            role: 'Аналитика',        emoji: '📊', color: '#B49CFF', dept: 'cao',  status: 'thinking', currentTask: 'Анализ MRR за ноябрь...',    taskCount: 2 },
  { slug: 'cmi',  name: 'CMI',            role: 'Разведка',         emoji: '🔍', color: '#C5F23A', dept: 'cmi',  status: 'working',  currentTask: 'Исследует конкурентов...',   taskCount: 2 },
  { slug: 'cpo',  name: 'CPO',            role: 'Продукт',          emoji: '🚀', color: '#FF9E5E', dept: 'cpo',  status: 'active',   currentTask: 'Roadmap Q1 2027...',         taskCount: 1 },
  { slug: 'cqa',  name: 'CQA',            role: 'Качество',         emoji: '✅', color: '#FF6B6B', dept: 'cqa',  status: 'active',   currentTask: 'Верификация отчётов...',     taskCount: 1 },
  { slug: 'rnd',  name: 'R&D',            role: 'Исследования',     emoji: '🔬', color: '#9B59B6', dept: 'rnd',  status: 'thinking', currentTask: 'Тест Claude Opus 5.5...',    taskCount: 2 },
  { slug: 'mob',  name: 'Mobileography', role: 'Head of Studio',   emoji: '🎬', color: '#FF6FD8', dept: 'mob',  status: 'idle',     currentTask: 'Ожидает данных...',          taskCount: 0 },
];

const ROOMS = [
  { id: 'exec', label: 'Chief of Staff', color: '#C5F23A' },
  { id: 'cto',  label: 'CTO',           color: '#5BC6F2' },
  { id: 'coo',  label: 'COO',           color: '#3FD99A' },
  { id: 'cmo',  label: 'CMO',           color: '#FF6B7F' },
  { id: 'cco',  label: 'CCO',           color: '#F4C55A' },
  { id: 'cao',  label: 'CAO',           color: '#B49CFF' },
  { id: 'cmi',  label: 'CMI',           color: '#C5F23A' },
  { id: 'cpo',  label: 'CPO',           color: '#FF9E5E' },
  { id: 'cqa',  label: 'CQA',           color: '#FF6B6B' },
  { id: 'rnd',  label: 'R&D',           color: '#9B59B6' },
  { id: 'mob',  label: 'Mobileography', color: '#FF6FD8' },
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

// ─── Workstation (Desk Scene) ─────────────────────────────────────────────────

function Workstation({ agent, onClick, selected }: {
  agent: AgentState;
  onClick: () => void;
  selected: boolean;
}) {
  const isWorking  = agent.status === 'working';
  const isThinking = agent.status === 'thinking';

  // Per-agent animation delay so they don't all move in sync
  const delay = `${(agent.slug.charCodeAt(0) % 11) * 0.18}s`;

  return (
    <button
      onClick={onClick}
      className="group relative flex flex-col items-center cursor-pointer transition-transform duration-200 hover:scale-105 focus:outline-none"
    >
      {/* Hover tooltip — current task */}
      <div
        className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20"
        style={{ background: `${agent.color}20`, color: agent.color, border: `1px solid ${agent.color}40` }}
      >
        {agent.currentTask.length > 26 ? agent.currentTask.slice(0, 26) + '…' : agent.currentTask}
      </div>

      {/* ── Monitor ── */}
      <div className="relative flex flex-col items-center" style={{ marginBottom: -1 }}>
        {/* Screen */}
        <div
          className="relative overflow-hidden"
          style={{
            width: 60,
            height: 40,
            borderRadius: 3,
            background: '#060609',
            border: `1.5px solid ${(isWorking || isThinking) ? agent.color + '70' : '#252530'}`,
            boxShadow: isWorking
              ? `0 0 14px ${agent.color}45, inset 0 0 10px ${agent.color}18`
              : isThinking
              ? `0 0 8px ${agent.color}28`
              : 'none',
            transition: 'box-shadow 0.5s ease, border-color 0.5s ease',
          }}
        >
          {/* Screen ambient glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isWorking
                ? `radial-gradient(ellipse at 50% 60%, ${agent.color}14 0%, transparent 70%)`
                : 'transparent',
              animation: isWorking ? `screenGlow ${1.8}s ease-in-out infinite` : 'none',
              animationDelay: delay,
            }}
          />

          {/* Code / data lines */}
          <div className="relative p-[5px] space-y-[3px]">
            {[0.85, 0.65, 0.45, 0.28].map((w, i) => (
              <div
                key={i}
                className="rounded-full"
                style={{
                  height: 2.5,
                  width: `${w * 100}%`,
                  background: isWorking
                    ? `${agent.color}${['DD', 'AA', '77', '44'][i]}`
                    : isThinking
                    ? `${agent.color}${['55', '33', '22', '11'][i]}`
                    : '#202028',
                  animation: isWorking ? `codeLine ${1.2 + i * 0.3}s ease-in-out infinite` : 'none',
                  animationDelay: `${i * 0.15 + parseFloat(delay)}s`,
                  transition: 'background 0.5s ease',
                }}
              />
            ))}
            {/* Blinking cursor */}
            <div
              style={{
                width: 5,
                height: 4,
                borderRadius: 1,
                background: agent.color,
                opacity: (isWorking || isThinking) ? 1 : 0,
                animation: (isWorking || isThinking) ? 'cursorBlink 1.1s step-end infinite' : 'none',
                animationDelay: delay,
                marginTop: 1,
                transition: 'opacity 0.3s',
              }}
            />
          </div>

          {/* Progress bar across bottom of screen (working only) */}
          {isWorking && (
            <div className="absolute bottom-0 left-0 right-0" style={{ height: 2, background: `${agent.color}20` }}>
              <div
                style={{
                  height: '100%',
                  background: agent.color,
                  animation: 'progressScan 2.4s linear infinite',
                  animationDelay: delay,
                }}
              />
            </div>
          )}
        </div>

        {/* Monitor stand — neck */}
        <div
          style={{
            width: 8,
            height: 5,
            background: `${agent.color}20`,
            borderRadius: '0 0 2px 2px',
          }}
        />
      </div>

      {/* ── Agent Head (above desk) ── */}
      <div
        className="relative flex items-center justify-center rounded-full text-sm"
        style={{
          width: 26,
          height: 26,
          background: selected ? `${agent.color}30` : `${agent.color}18`,
          border: `1.5px solid ${selected ? agent.color : agent.color + '40'}`,
          zIndex: 2,
          marginBottom: -4,
          boxShadow: selected ? `0 0 10px ${agent.color}60` : 'none',
          animation: isWorking
            ? `headWork 1.7s ease-in-out infinite`
            : isThinking
            ? `headThink 2.9s ease-in-out infinite`
            : agent.status === 'active'
            ? `headActive 3.5s ease-in-out infinite`
            : `headIdle 5s ease-in-out infinite`,
          animationDelay: delay,
        }}
      >
        {agent.emoji}
        {/* Pulse ring when actively working */}
        {isWorking && (
          <span
            className="absolute inset-0 rounded-full animate-ping opacity-20"
            style={{ background: agent.color }}
          />
        )}
      </div>

      {/* ── Desk Surface ── */}
      <div
        className="relative flex items-center justify-center"
        style={{
          width: 72,
          height: 12,
          background: `linear-gradient(180deg, ${agent.color}22 0%, ${agent.color}0A 100%)`,
          border: `1px solid ${agent.color}30`,
          borderRadius: 3,
          zIndex: 1,
        }}
      >
        {/* Keyboard */}
        <div
          style={{
            width: 38,
            height: 6,
            background: isWorking ? `${agent.color}35` : '#181820',
            border: `1px solid ${isWorking ? agent.color + '55' : '#252530'}`,
            borderRadius: 1.5,
            transition: 'background 0.4s, border-color 0.4s',
            animation: isWorking ? `keyboardType 0.35s ease-in-out infinite alternate` : 'none',
            animationDelay: delay,
          }}
        />
        {/* Coffee cup */}
        <div
          style={{
            width: 7,
            height: 8,
            marginLeft: 4,
            background: '#181820',
            border: `1px solid #252530`,
            borderRadius: '1px 1px 2px 2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 5,
          }}
        >
          ☕
        </div>
      </div>

      {/* ── Name ── */}
      <div
        className="mt-1.5 text-[9px] font-semibold tracking-wide"
        style={{ color: `${agent.color}90` }}
      >
        {agent.name}
      </div>

      {/* Task count badge */}
      {agent.taskCount > 0 && (
        <div
          className="absolute -top-1 -right-1 flex items-center justify-center rounded-full text-[8px] font-bold leading-none"
          style={{ width: 14, height: 14, background: agent.color, color: '#000' }}
        >
          {agent.taskCount}
        </div>
      )}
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
      className="relative rounded-xl border overflow-hidden transition-all duration-500"
      style={{
        borderColor: hasWorking ? `${room.color}45` : '#1C1C24',
        background: hasWorking ? `${room.color}05` : '#0B0B0F',
        boxShadow: hasWorking ? `inset 0 0 50px ${room.color}07` : 'none',
      }}
    >
      {/* Subtle floor grid */}
      <div
        className="absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(${room.color} 1px, transparent 1px), linear-gradient(90deg, ${room.color} 1px, transparent 1px)`,
          backgroundSize: '18px 18px',
        }}
      />

      {/* Room label */}
      <div className="absolute top-2 left-3 flex items-center gap-1.5 z-10">
        <span className="text-[9px] font-semibold uppercase tracking-widest" style={{ color: `${room.color}70` }}>
          {room.label}
        </span>
        {hasWorking && (
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: room.color }} />
        )}
      </div>

      {/* Workstations centered in room */}
      <div className="flex items-end justify-center gap-6 pb-3 pt-10 px-3">
        {agents.map(agent => (
          <Workstation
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

// ─── Detail Panel ─────────────────────────────────────────────────────────────

function AgentDetailPanel({ agent, onClose }: { agent: AgentState; onClose: () => void }) {
  const statusColors = { active: 'text-emerald-400', working: 'text-blue-400', thinking: 'text-yellow-400', idle: 'text-zinc-500' };
  const statusLabels = { active: 'Активен', working: 'Работает', thinking: 'Думает', idle: 'Ожидает' };

  return (
    <div className="absolute bottom-14 right-4 w-72 rounded-xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-sm p-4 z-30 shadow-2xl">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl text-xl" style={{ background: `${agent.color}20` }}>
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
          <span className={clsx('text-xs font-medium', statusColors[agent.status])}>{statusLabels[agent.status]}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-600">Задач</span>
          <span className="text-xs text-zinc-300">{agent.taskCount}</span>
        </div>
        <div>
          <div className="text-xs text-zinc-600 mb-1">Текущая задача</div>
          <div className="rounded-lg px-2.5 py-2 text-xs leading-relaxed" style={{ background: `${agent.color}12`, color: `${agent.color}CC` }}>
            {agent.currentTask}
          </div>
        </div>
        <div className="pt-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-zinc-600">Нагрузка</span>
            <span className="text-xs text-zinc-500">{Math.min(agent.taskCount * 20, 100)}%</span>
          </div>
          <div className="h-1 rounded-full bg-zinc-800">
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(agent.taskCount * 20, 100)}%`, background: agent.color }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function VirtualOffice() {
  const [agents, setAgents]           = useState<AgentState[]>(AGENTS);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [ticker, setTicker]           = useState<string[]>([]);
  const tickerRef                     = useRef<string[]>([]);

  // Simulate status changes
  useEffect(() => {
    const id = setInterval(() => {
      setAgents(prev => prev.map(a => {
        const r = Math.random();
        if (r < 0.12) return { ...a, status: 'working',  taskCount: Math.min(a.taskCount + 1, 8) };
        if (r < 0.20) return { ...a, status: 'thinking' };
        if (r < 0.28) return { ...a, status: 'active' };
        if (r < 0.33) return { ...a, status: 'idle' };
        return a;
      }));
    }, 4500);
    return () => clearInterval(id);
  }, []);

  // Task ticker
  useEffect(() => {
    const id = setInterval(() => {
      const msg   = TASK_MSGS[Math.floor(Math.random() * TASK_MSGS.length)];
      const agent = AGENTS[Math.floor(Math.random() * AGENTS.length)];
      const entry = `${agent.emoji} ${agent.name}: ${msg}`;
      tickerRef.current = [entry, ...tickerRef.current.slice(0, 4)];
      setTicker([...tickerRef.current]);
    }, 3500);
    return () => clearInterval(id);
  }, []);

  const selectedAgentData = selectedAgent ? agents.find(a => a.slug === selectedAgent) : null;
  const agentsByDept      = (deptId: string) => agents.filter(a => a.dept === deptId);

  return (
    <div className="relative flex flex-col h-full bg-[#09090B] select-none">

      {/* Office floor */}
      <div className="flex-1 p-4 overflow-auto">
        <div className="flex items-center gap-2 mb-4 px-1">
          <div className="text-xs text-zinc-700 uppercase tracking-widest">Этаж 1 — AI Office HQ</div>
          <div className="flex-1 h-px bg-zinc-800/50" />
          <div className="text-xs text-zinc-700">Алматы · Башня Нур-Алем</div>
        </div>

        <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {/* Row 0: Chief of Staff — full width */}
          <div className="col-span-3">
            <Room room={ROOMS[0]} agents={agentsByDept('exec')} selectedAgent={selectedAgent} onAgentClick={setSelectedAgent} />
          </div>

          {/* Row 1: CTO, COO, CMO */}
          {ROOMS.slice(1, 4).map(room => (
            <Room key={room.id} room={room} agents={agentsByDept(room.id)} selectedAgent={selectedAgent} onAgentClick={setSelectedAgent} />
          ))}

          {/* Row 2: CCO, CAO, CMI */}
          {ROOMS.slice(4, 7).map(room => (
            <Room key={room.id} room={room} agents={agentsByDept(room.id)} selectedAgent={selectedAgent} onAgentClick={setSelectedAgent} />
          ))}

          {/* Row 3: CPO, CQA, R&D */}
          {ROOMS.slice(7, 10).map(room => (
            <Room key={room.id} room={room} agents={agentsByDept(room.id)} selectedAgent={selectedAgent} onAgentClick={setSelectedAgent} />
          ))}

          {/* Row 4: Mobileography Studio (center) */}
          <div className="col-start-2">
            <Room room={ROOMS[10]} agents={agentsByDept('mob')} selectedAgent={selectedAgent} onAgentClick={setSelectedAgent} />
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
            { label: 'Работают', value: agents.filter(a => a.status === 'working').length,  color: '#5BC6F2' },
            { label: 'Думают',   value: agents.filter(a => a.status === 'thinking').length, color: '#F4C55A' },
            { label: 'Активны',  value: agents.filter(a => a.status === 'active').length,   color: '#3FD99A' },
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
        <AgentDetailPanel agent={selectedAgentData} onClose={() => setSelectedAgent(null)} />
      )}

      {/* ─── CSS Animations ─── */}
      <style>{`
        /* Agent head movements per status */
        @keyframes headWork {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          25%       { transform: translateY(-2px) rotate(-2deg); }
          75%       { transform: translateY(-1px) rotate(1deg); }
        }
        @keyframes headThink {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          30%       { transform: translateY(-1px) rotate(-4deg); }
          70%       { transform: translateY(-1px) rotate(4deg); }
        }
        @keyframes headActive {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-2px); }
        }
        @keyframes headIdle {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-1px); }
        }

        /* Keyboard pressing */
        @keyframes keyboardType {
          from { transform: scaleY(1);    opacity: 0.8; }
          to   { transform: scaleY(0.88); opacity: 1;   }
        }

        /* Monitor screen ambient glow */
        @keyframes screenGlow {
          0%, 100% { opacity: 0.5; }
          50%       { opacity: 1;   }
        }

        /* Code line pulse */
        @keyframes codeLine {
          0%, 100% { opacity: 1;   }
          50%       { opacity: 0.4; }
        }

        /* Text cursor blink */
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }

        /* Scan bar running across bottom of screen */
        @keyframes progressScan {
          0%   { width: 0%;   margin-left: 0%;   }
          40%  { width: 55%;  margin-left: 20%;  }
          100% { width: 0%;   margin-left: 100%; }
        }
      `}</style>
    </div>
  );
}
