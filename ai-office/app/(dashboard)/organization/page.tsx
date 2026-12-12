import { VirtualOffice } from '@/components/office/VirtualOffice';
import { DEPARTMENTS } from '@/agents/registry';

export default function OrganizationPage() {
  const directorCount = DEPARTMENTS.length + 1; // +1 chief-of-staff
  const workerCount = DEPARTMENTS.reduce((n, d) => n + Math.min(d.employees.length, 2), 0);
  const totalAgents = directorCount + workerCount;

  return (
    <div className="flex flex-col h-full">
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 h-14 border-b border-zinc-800/60 bg-[#09090B]/90 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-zinc-100">AI OFFICE HQ</span>
          <span className="text-zinc-700">·</span>
          <span className="text-xs text-zinc-500">{DEPARTMENTS.length} отделов</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-xs text-zinc-500">{totalAgents} агентов онлайн</span>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <VirtualOffice />
      </div>
    </div>
  );
}
