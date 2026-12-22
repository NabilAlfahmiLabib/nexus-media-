import {useState} from 'react';
import {
  Check,
  Clock,
  Copy,
  MessageCircle,
  ArrowLeft,
} from 'lucide-react';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppOrderUrl,
  formatDateID,
  formatRupiah,
} from '../../lib/utils';
import {OrderStatusLabel} from '../StatusBadge';
import type {OrderWithDetails, StoreSettings} from '../../types';

interface OrderConfirmationPageProps {
  orderDetails: OrderWithDetails;
  settings: StoreSettings;
  onBackHome: () => void;
  onBrowseCatalog: () => void;
  onNotify: (title: string) => void;
}

export function OrderConfirmationPage({
  orderDetails,
  settings,
  onBackHome,
  onBrowseCatalog,
  onNotify,
}: OrderConfirmationPageProps) {
  const {order, items} = orderDetails;
  const [copiedId, setCopiedId] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const waUrl = buildWhatsAppOrderUrl(order, items, settings);
  const waMessage = buildOrderWhatsAppMessage(order, items, settings);

  const handleCopy = async (text: string, type: 'id' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'id') {
        setCopiedId(true);
        setTimeout(() => setCopiedId(false), 1800);
        onNotify('Order ID disalin');
      } else {
        setCopiedMsg(true);
        setTimeout(() => setCopiedMsg(false), 1800);
        onNotify('Ringkasan pesan WhatsApp disalin');
      }
    } catch {
      onNotify('Tidak dapat menyalin otomatis');
    }
  };

  return (
    <div className="animate-panel-in mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="rounded-xl border border-line bg-white overflow-hidden">
        {/* Header block */}
        <div className="border-b border-line bg-soft-grey/60 px-6 py-7 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <OrderStatusLabel status={order.orderStatus} />
            <span className="font-mono text-xs text-slate-grey tabular-nums">
              {formatDateID(order.createdAt, true)}
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Pesanan Dicatat
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-grey">
            Terima kasih, <strong className="text-navy">{order.customerName}</strong>. Kirim pesanan via WhatsApp untuk konfirmasi dan instruksi pembayaran.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-electric px-6 text-sm font-semibold text-white transition-colors hover:bg-electric-hover whitespace-nowrap"
              >
                <MessageCircle className="h-4.5 w-4.5" />
                <span>Kirim via WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => handleCopy(waMessage, 'msg')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-line bg-white px-5 text-sm font-medium text-navy transition-colors hover:bg-soft-grey whitespace-nowrap"
            >
              {copiedMsg ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span>Pesan Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Salin Pesan</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Order Details Body */}
        <div className="px-6 py-7 sm:px-8 space-y-7">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-grey">Order ID</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-base font-semibold text-navy tabular-nums">
                  {order.orderId}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(order.orderId, 'id')}
                  aria-label="Salin Order ID"
                  className="rounded p-1 text-slate-grey hover:bg-soft-grey hover:text-navy"
                >
                  {copiedId ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-grey">Status Pembayaran</p>
              <p className="mt-1 text-sm font-semibold text-amber-700">
                Belum Dibayar (Menunggu Verifikasi Manual)
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-grey">Pemesan</p>
              <p className="mt-1 text-sm font-medium text-navy">
                {order.customerName}
              </p>
              <p className="font-mono text-xs text-slate-grey tabular-nums">
                {order.customerPhone}
              </p>
              {order.customerEmail && (
                <p className="text-xs text-slate-grey">{order.customerEmail}</p>
              )}
            </div>

            <div>
              <p className="text-xs text-slate-grey">Catatan</p>
              <p className="mt-1 text-sm text-navy">
                {order.notes || '—'}
              </p>
            </div>
          </div>

          <div className="border-t border-line pt-6">
            <h2 className="font-display text-sm font-semibold text-navy">
              Produk yang Dipesan
            </h2>
            <div className="mt-3 divide-y divide-line">
              {items.map((item) => (
                <div
                  key={item.itemId}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-navy">
                      {item.productNameSnapshot}
                    </p>
                    <p className="text-xs text-slate-grey">1 lisensi digital</p>
                  </div>
                  <p className="font-mono font-medium text-navy tabular-nums">
                    {formatRupiah(item.priceSnapshot)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-4">
              <span className="text-sm font-semibold text-navy">
                Total Pembayaran
              </span>
              <span className="font-mono text-lg font-bold text-navy tabular-nums">
                {formatRupiah(order.total)}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-soft-grey/70 p-5 text-sm text-slate-grey">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
              <div className="space-y-1.5">
                <p className="font-semibold text-navy">Langkah Selanjutnya</p>
                <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed">
                  <li>Klik tombol <strong>Kirim Pesanan via WhatsApp</strong> di atas untuk menghubungi admin ({settings.adminWhatsapp}).</li>
                  <li>Admin akan mengonfirmasi ketersediaan dan mengirimkan detail metode pembayaran.</li>
                  <li>Setelah pembayaran manual Anda diverifikasi, file produk digital dikirimkan langsung oleh admin.</li>
                </ol>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-grey hover:text-navy transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Beranda</span>
            </button>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-navy hover:bg-soft-grey transition-colors"
            >
              Jelajahi Produk Lain
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
