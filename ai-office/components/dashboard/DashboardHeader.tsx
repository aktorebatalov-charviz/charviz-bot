'use client';

import { useState, useEffect } from 'react';
import { Bell, Zap } from 'lucide-react';

function getGreeting(hour: number) {
  if (hour < 12) return 'Доброе утро';
  if (hour < 18) return 'Добрый день';
  return 'Добрый вечер';
}

export function DashboardHeader() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const date = now?.toLocaleDateString('ru-RU', {
    timeZone: 'Asia/Almaty',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }) ?? '';

  const time = now?.toLocaleTimeString('ru-RU', {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
  }) ?? '';

  const hour = now
    ? parseInt(now.toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', hour: 'numeric', hour12: false }))
    : 9;

  return (
    <div className="sticky top-0 z-10 flex items-center justify-between px-6 h-14 border-b border-zinc-800/60 bg-[#09090B]/90 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        <Zap size={14} className="text-lime-400" />
        <span className="text-sm text-zinc-400">
          {now ? getGreeting(hour) : 'Добро пожаловать'},{' '}
          <span className="text-zinc-100 font-medium">Aktore</span>
        </span>
        {now && (
          <>
            <span className="text-zinc-700">·</span>
            <span className="text-xs text-zinc-600">{date} · {time}</span>
          </>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button className="relative flex items-center justify-center w-8 h-8 rounded-lg hover:bg-zinc-800/60 transition-colors">
          <Bell size={15} className="text-zinc-500" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-lime-400" />
        </button>
      </div>
    </div>
  );
}
