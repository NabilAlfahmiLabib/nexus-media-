import {useMemo, useState, type FormEvent} from 'react';
import {ArrowLeft, Lock, ShieldCheck, ShoppingBag} from 'lucide-react';
import {formatRupiah, generateId, isValidEmail, isValidIndonesianPhone} from '../../lib/utils';
import {ProductCover} from '../ProductCover';
import type {PublicProduct, StoreSettings} from '../../types';

interface CheckoutPageProps {
  items: PublicProduct[];
  settings: StoreSettings;
  onBackToCatalog: () => void;
  onSubmitOrder: (payload: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    notes: string;
    productIds: string[];
    idempotencyKey: string;
    honeypot: string;
  }) => {ok: boolean; error?: string};
}

export function CheckoutPage({
  items,
  settings,
  onBackToCatalog,
  onSubmitOrder,
}: CheckoutPageProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Generated once per checkout visit to prevent duplicate orders on double click
  const idempotencyKey = useMemo(() => generateId('IDEM'), []);
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage('');

    if (customerName.trim().length < 2) {
      setErrorMessage('Nama pelanggan wajib diisi minimal 2 karakter.');
      return;
    }
    if (!isValidIndonesianPhone(customerPhone)) {
      setErrorMessage('Nomor WhatsApp tidak valid. Gunakan format 08... atau 628...');
      return;
    }
    if (!isValidEmail(customerEmail)) {
      setErrorMessage('Format alamat email tidak valid.');
      return;
    }

    setIsSubmitting(true);
    const result = onSubmitOrder({
      customerName,
      customerPhone,
      customerEmail,
      notes,
      productIds: items.map((i) => i.productId),
      idempotencyKey,
      honeypot,
    });

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Gagal menyimpan pesanan. Silakan periksa data Anda.');
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-soft-grey text-slate-grey">
          <ShoppingBag className="h-5 w-5" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-navy">
          Tidak ada produk untuk di-checkout
        </h1>
        <p className="mt-2 text-sm text-slate-grey">
          Tambahkan produk digital ke keranjang terlebih dahulu sebelum mengisi formulir pemesanan.
        </p>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-electric px-5 text-sm font-medium text-white hover:bg-electric-hover transition-colors"
        >
          Kembali ke Katalog
        </button>
      </div>
    );
  }

  return (
    <div className="animate-panel-in mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={onBackToCatalog}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-grey transition-colors hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Katalog</span>
      </button>

      <div className="mt-5 max-w-xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-navy">
          Checkout
        </h1>
        <p className="mt-2 text-sm text-slate-grey">
          Isi data pemesan untuk membuat Order ID dan lanjut konfirmasi via WhatsApp.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-xl border border-line bg-white p-6 sm:p-8 lg:col-span-7"
        >
          <h2 className="font-display text-lg font-semibold text-navy">
            Data Pemesan
          </h2>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          {/* Hidden honeypot against automated spam */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="company-website">Jangan diisi</label>
            <input
              id="company-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="checkout-name"
                className="block text-sm font-medium text-navy"
              >
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                id="checkout-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-navy placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block text-sm font-medium text-navy"
              >
                Nomor WhatsApp Aktif <span className="text-red-600">*</span>
              </label>
              <input
                id="checkout-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3.5 font-mono text-sm text-navy placeholder:font-sans placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
              />
              <p className="mt-1 text-xs text-slate-grey">
                Digunakan admin untuk konfirmasi pembayaran dan pengiriman produk.
              </p>
            </div>

            <div>
              <label
                htmlFor="checkout-email"
                className="block text-sm font-medium text-navy"
              >
                Email <span className="text-xs font-normal text-slate-grey">(Opsional)</span>
              </label>
              <input
                id="checkout-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-navy placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
              />
              <p className="mt-1 text-xs text-slate-grey">
                Diperlukan jika Anda ingin menerima akses file melalui Google Drive.
              </p>
            </div>

            <div>
              <label
                htmlFor="checkout-notes"
                className="block text-sm font-medium text-navy"
              >
                Catatan Pesanan <span className="text-xs font-normal text-slate-grey">(Opsional)</span>
              </label>
              <textarea
                id="checkout-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tambahkan pertanyaan kompatibilitas atau catatan pengiriman bila ada..."
                className="mt-1.5 w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-electric px-6 text-sm font-semibold text-white transition-colors hover:bg-electric-hover disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>{isSubmitting ? 'Menyimpan Pesanan...' : 'Buat Pesanan Sekarang'}</span>
            </button>
            <p className="text-center text-xs text-slate-grey">
              Status awal pesanan adalah <strong>Menunggu Konfirmasi Admin</strong>. Anda tidak akan ditagih otomatis.
            </p>
          </div>
        </form>

        {/* Order Summary */}
        <aside className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-xl border border-line bg-soft-grey/50 p-6">
            <h2 className="font-display text-base font-semibold text-navy">
              Ringkasan Pesanan
            </h2>
            <div className="mt-4 divide-y divide-line">
              {items.map((item) => (
                <div key={item.productId} className="flex gap-3 py-3.5 first:pt-0">
                  <div className="w-16 shrink-0">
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
                    <p className="text-sm font-medium leading-snug text-navy">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-grey">
                      1 lisensi · {item.productFormat}
                    </p>
                  </div>
                  <p className="shrink-0 font-mono text-sm font-medium text-navy tabular-nums">
                    {formatRupiah(item.price)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between text-slate-grey">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-navy">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-2.5 text-base font-semibold text-navy">
                <span>Total Pembayaran</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white p-5 text-xs leading-relaxed text-slate-grey">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
              <div>
                <p className="font-semibold text-navy">Informasi Pembayaran Manual</p>
                <p className="mt-1">{settings.paymentInfo}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
