import {useState, type ReactNode} from 'react';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';

export type AdminTab = 'overview' | 'products' | 'orders' | 'settings';

interface AdminLayoutProps {
  storeName: string;
  adminUsername: string;
  activeTab: AdminTab;
  pendingOrdersCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onBackToStore: () => void;
  onExitAdmin: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {id: AdminTab; label: string; icon: typeof LayoutDashboard}[] = [
  {id: 'overview', label: 'Ringkasan', icon: LayoutDashboard},
  {id: 'products', label: 'Produk', icon: Package},
  {id: 'orders', label: 'Pesanan', icon: ShoppingBag},
  {id: 'settings', label: 'Pengaturan', icon: Settings},
];

export function AdminLayout({
  storeName,
  adminUsername,
  activeTab,
  pendingOrdersCount,
  onSelectTab,
  onBackToStore,
  onExitAdmin,
  children,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Ringkasan';

  const SidebarContent = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
        <button
          type="button"
          onClick={onBackToStore}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap"
        >
          {storeName}
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup navigasi"
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Menu admin" className="flex-1 space-y-1 px-3 py-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setSidebarOpen(false);
              }}
              className={`flex h-10 w-full items-center justify-between rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-electric text-white'
                  : 'text-white/70 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'orders' && pendingOrdersCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-white/90">
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        <div className="px-3.5 py-2 text-xs text-white/55 truncate">
          Masuk sebagai <span className="font-mono text-white/85">{adminUsername}</span>
        </div>
        <button
          type="button"
          onClick={onBackToStore}
          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white whitespace-nowrap"
        >
          <Store className="h-4 w-4 shrink-0" />
          <span>Lihat Toko</span>
        </button>
        <button
          type="button"
          onClick={onExitAdmin}
          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3.5 text-sm font-medium text-white/60 transition-colors hover:bg-white/8 hover:text-white whitespace-nowrap"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-soft-grey/60 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-navy/45 backdrop-blur-[2px]"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-64 max-w-[82vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu admin"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-navy hover:bg-soft-grey lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-grey">Admin</span>
              <span aria-hidden="true" className="text-line">/</span>
              <span className="font-semibold text-navy truncate">{activeLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 text-xs font-medium text-navy transition-colors hover:bg-soft-grey whitespace-nowrap shrink-0"
          >
            <Store className="h-3.5 w-3.5" />
            <span>Kembali ke Toko</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
