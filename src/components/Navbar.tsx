import {useState} from 'react';
import {Menu, ShoppingBag, X} from 'lucide-react';

export type StorefrontNavTarget = 'home' | 'catalog' | 'about' | 'admin';

interface NavbarProps {
  storeName: string;
  activePage: 'home' | 'catalog' | 'product' | 'checkout' | 'confirmation' | 'admin';
  cartCount: number;
  onNavigate: (target: StorefrontNavTarget) => void;
  onOpenCart: () => void;
}

/**
 * Top Bar Contract: single row, 3 clean zones separated by gap-8.
 * Zone 1: single-element wordmark | Zone 2: 4 concise nav links | Zone 3: 1 primary Cart button.
 */
export function Navbar({
  storeName,
  activePage,
  cartCount,
  onNavigate,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: {id: StorefrontNavTarget; label: string}[] = [
    {id: 'home', label: 'Beranda'},
    {id: 'catalog', label: 'Katalog'},
    {id: 'about', label: 'Tentang'},
    {id: 'admin', label: 'Admin'},
  ];

  const isNavActive = (id: StorefrontNavTarget) => {
    if (id === 'home') return activePage === 'home';
    if (id === 'catalog') return activePage === 'catalog' || activePage === 'product';
    if (id === 'admin') return activePage === 'admin';
    return false;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigate('home');
          }}
          className="font-display text-lg font-bold tracking-tight text-navy whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded"
        >
          {storeName}
        </button>

        {/* Zone 2: 4 single-line text links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded-sm ${
                isNavActive(item.id)
                  ? 'border-electric text-navy'
                  : 'border-transparent text-slate-grey hover:text-navy hover:border-line'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action (Cart) + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy-soft whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric focus-visible:ring-offset-2"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>Keranjang</span>
            {cartCount > 0 && (
              <span className="font-mono text-xs tabular-nums text-white/90">
                ({cartCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-navy md:hidden hover:bg-soft-grey transition-colors"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileMenuOpen && (
        <div className="border-t border-line bg-white md:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col px-4 py-3 sm:px-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(item.id);
                }}
                className={`flex h-11 items-center justify-between border-b border-line/60 last:border-b-0 text-left text-sm font-medium ${
                  isNavActive(item.id) ? 'text-electric' : 'text-navy'
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
