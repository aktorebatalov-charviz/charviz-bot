import { Sidebar } from '@/components/dashboard/Sidebar';

export default function DashboardLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex h-full">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
