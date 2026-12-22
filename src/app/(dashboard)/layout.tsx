import Topbar from '@/components/layout/Topbar';
import Sidebar from '@/components/layout/Sidebar';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { SidebarProvider } from '@/components/layout/SidebarContext';
import MustChangePasswordModal from '@/components/auth/MustChangePasswordModal';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="flex h-[100dvh] overflow-hidden bg-slate-50">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Topbar />
          <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 sm:p-5 md:p-8 pb-24 md:pb-8 custom-scrollbar">
            <div className="max-w-[1700px] mx-auto w-full min-w-0 transition-all duration-300">
              {children}
            </div>
          </main>
          <MobileBottomNav />
        </div>
      </div>
      <MustChangePasswordModal />
    </SidebarProvider>
  );
}