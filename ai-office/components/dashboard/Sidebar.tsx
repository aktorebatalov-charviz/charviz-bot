'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import {
  LayoutDashboard,
  Users,
  ListTodo,
  CheckCircle,
  BarChart3,
  Search,
  Paintbrush,
  Settings,
  Zap,
  Building2,
} from 'lucide-react';

const NAV = [
  { href: '/dashboard',    label: 'Dashboard',   icon: LayoutDashboard },
  { href: '/organization', label: 'Офис',         icon: Building2 },
  { href: '/agents',       label: 'Агенты',       icon: Users },
  { href: '/tasks',        label: 'Задачи',       icon: ListTodo },
  { href: '/approvals',    label: 'Одобрения',    icon: CheckCircle },
  { href: '/analytics',    label: 'Аналитика',    icon: BarChart3 },
  { href: '/intelligence', label: 'Разведка',     icon: Search },
  { href: '/studio',       label: 'Студия',       icon: Paintbrush },
  { href: '/settings',     label: 'Настройки',    icon: Settings },
];

export function Sidebar() {
  const path = usePathname();

  return (
    <aside className="flex flex-col w-56 shrink-0 h-full border-r border-zinc-800/60 bg-[#0C0C0F]">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 h-14 border-b border-zinc-800/60">
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-lime-400/10">
          <Zap size={14} className="text-lime-400" strokeWidth={2.5} />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-zinc-50 tracking-wide">AI OFFICE</div>
          <div className="text-[10px] text-zinc-500">Aktore · CEO</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = path === href || (href !== '/dashboard' && path.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                active
                  ? 'bg-lime-400/10 text-lime-400'
                  : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50',
              )}
            >
              <Icon size={15} strokeWidth={active ? 2.5 : 2} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Status */}
      <div className="px-5 py-4 border-t border-zinc-800/60">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-xs text-zinc-500">10 агентов онлайн</span>
        </div>
      </div>
    </aside>
  );
}
