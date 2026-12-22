import {ArrowRight, ShoppingBag, Trash2, X} from 'lucide-react';
import {formatRupiah} from '../lib/utils';
import {ProductCover} from './ProductCover';
import type {PublicProduct} from '../types';

interface CartDrawerProps {
  open: boolean;
  items: PublicProduct[];
  onClose: () => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onBrowseCatalog: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onRemoveItem,
  onClearCart,
  onBrowseCatalog,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang belanja"
      onClick={onClose}
    >
      <aside
        className="animate-drawer-in flex h-full w-full max-w-md flex-col bg-white shadow-2xl shadow-navy/20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-lg font-semibold text-navy">
              Keranjang
            </h2>
            <span className="font-mono text-xs text-slate-grey tabular-nums">
              {items.length} produk
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="rounded-lg p-2 text-slate-grey transition-colors hover:bg-soft-grey hover:text-navy"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-soft-grey text-slate-grey">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-navy">
                Keranjang masih kosong
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-slate-grey">
                Pilih template atau perangkat digital yang sesuai kebutuhan kerja Anda.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseCatalog();
                }}
                className="mt-6 rounded-lg bg-electric px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-electric-hover"
              >
                Jelajahi Katalog
              </button>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {items.map((item) => (
                <div key={item.productId} className="flex gap-4 py-4 first:pt-0">
                  <div className="w-20 shrink-0">
                    <ProductCover
                      src={item.thumbnailUrl}
                      alt={item.productName}
                      title={item.productName}
                      category={item.category}
                      compact
                      className="rounded-md border border-line/60"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-grey">
                      {item.category}
                    </p>
                    <h3 className="mt-0.5 text-sm font-semibold leading-snug text-navy">
                      {item.productName}
                    </h3>
                    <p className="mt-1 text-xs text-slate-grey">
                      1 lisensi digital
                    </p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="font-mono text-sm font-medium text-navy tabular-nums">
                        {formatRupiah(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-grey transition-colors hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-line bg-soft-grey/50 px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-slate-grey">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-navy">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5">
                <span className="font-semibold text-navy">Total Pesanan</span>
                <span className="font-mono text-base font-semibold text-navy tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-grey">
              Pembayaran manual setelah konfirmasi WhatsApp.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onCheckout}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-electric-hover"
              >
                <span>Lanjut ke Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClearCart}
                className="h-9 w-full rounded-lg text-xs font-medium text-slate-grey transition-colors hover:text-red-600"
              >
                Kosongkan keranjang
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
