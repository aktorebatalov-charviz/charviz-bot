import { type LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  color?: string;
  trend?: { value: number; label: string };
}

export function MetricCard({ label, value, sub, icon: Icon, color = '#C5F23A', trend }: MetricCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-800/60 bg-[#111113] p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">{label}</span>
        <div
          className="flex items-center justify-center w-7 h-7 rounded-lg"
          style={{ background: `${color}18` }}
        >
          <Icon size={14} style={{ color }} strokeWidth={2.5} />
        </div>
      </div>

      <div>
        <div className="text-2xl font-bold text-zinc-50 tracking-tight">{value}</div>
        {sub && <div className="text-xs text-zinc-500 mt-0.5">{sub}</div>}
      </div>

      {trend && (
        <div className={`text-xs ${trend.value >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
        </div>
      )}
    </div>
  );
}
