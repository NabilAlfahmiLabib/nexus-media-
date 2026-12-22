import {useEffect, useMemo, useState} from 'react';
import {
  Download,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_META,
  PAYMENT_STATUS_LABEL,
  type TransitionOrderOptions,
} from '../../lib/storage';
import {
  buildAdminReplyWhatsAppUrl,
  formatDateID,
  formatRupiah,
} from '../../lib/utils';
import {OrderStatusLabel} from '../StatusBadge';
import type {
  DeliveryMethod,
  OrderStatus,
  OrderWithDetails,
  StoreSettings,
} from '../../types';

interface AdminOrdersProps {
  orders: OrderWithDetails[];
  settings: StoreSettings;
  initialStatusFilter?: OrderStatus | 'ALL';
  selectedOrderId: string | null;
  onSelectOrder: (orderId: string | null) => void;
  onUpdateStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    options: TransitionOrderOptions
  ) => {ok: boolean; error?: string};
  onExportCsv: () => void;
}

const FILTER_TABS: {id: OrderStatus | 'ALL'; label: string}[] = [
  {id: 'ALL', label: 'Semua'},
  {id: 'PENDING', label: 'Baru'},
  {id: 'WAITING_PAYMENT', label: 'Menunggu Bayar'},
  {id: 'PAID', label: 'Lunas'},
  {id: 'PROCESSING', label: 'Diproses'},
  {id: 'COMPLETED', label: 'Selesai'},
  {id: 'CANCELLED', label: 'Dibatalkan'},
];

const DELIVERY_METHODS: DeliveryMethod[] = [
  'WhatsApp',
  'Google Drive',
  'Email',
  'Lainnya',
];

export function AdminOrders({
  orders,
  settings,
  initialStatusFilter = 'ALL',
  selectedOrderId,
  onSelectOrder,
  onUpdateStatus,
  onExportCsv,
}: AdminOrdersProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>(
    initialStatusFilter
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Status transition form state inside detail drawer
  const [targetStatus, setTargetStatus] = useState<OrderStatus | ''>('');
  const [transitionNote, setTransitionNote] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('WhatsApp');
  const [transitionError, setTransitionError] = useState('');

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.order.orderId === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  useEffect(() => {
    if (!selectedOrder) return;
    const allowed = ALLOWED_ORDER_TRANSITIONS[selectedOrder.order.orderStatus];
    setTargetStatus(allowed[0] ?? '');
    setTransitionNote('');
    setDeliveryMethod('WhatsApp');
    setTransitionError('');
  }, [selectedOrder?.order.orderId, selectedOrder?.order.orderStatus]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter(({order, items}) => {
      const matchStatus =
        statusFilter === 'ALL' || order.orderStatus === statusFilter;
      const matchQuery =
        !q ||
        order.orderId.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q) ||
        items.some((i) => i.productNameSnapshot.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [orders, statusFilter, searchQuery]);

  const handleApplyTransition = () => {
    if (!selectedOrder || !targetStatus) return;
    setTransitionError('');

    const options: TransitionOrderOptions = {
      notes: transitionNote,
      paymentNote: targetStatus === 'PAID' ? transitionNote : undefined,
      deliveryMethod: targetStatus === 'COMPLETED' ? deliveryMethod : undefined,
      deliveryNote: targetStatus === 'COMPLETED' ? transitionNote : undefined,
      updatedBy: 'Admin Nexus Media',
    };

    const result = onUpdateStatus(
      selectedOrder.order.orderId,
      targetStatus,
      options
    );
    if (!result.ok) {
      setTransitionError(result.error ?? 'Gagal memperbarui status pesanan.');
    }
  };

  return (
    <div className="animate-panel-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
            Manajemen Pesanan
          </h1>
          <p className="mt-1 text-sm text-slate-grey">
            Verifikasi pembayaran manual, catat pengiriman produk digital, dan tinjau riwayat perubahan status tiap pesanan.
          </p>
        </div>
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-xs font-semibold text-navy transition-colors hover:bg-soft-grey whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="h-4 w-4" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-soft-grey p-1"
        >
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-slate-grey hover:text-navy'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID, nama, WA..."
            className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {filteredOrders.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-navy">
              Tidak ada pesanan pada filter ini
            </p>
            <p className="mt-1 text-sm text-slate-grey">
              Coba pilih status lain atau hapus kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-soft-grey/50 text-xs font-medium text-slate-grey">
                <tr>
                  <th className="px-5 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Pembayaran</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-5 py-3 font-medium text-right">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredOrders.map(({order, items}) => (
                  <tr
                    key={order.orderId}
                    onClick={() => onSelectOrder(order.orderId)}
                    className="cursor-pointer transition-colors hover:bg-soft-grey/45"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-navy whitespace-nowrap tabular-nums">
                      {order.orderId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-navy">{order.customerName}</p>
                      <p className="font-mono text-[11px] text-slate-grey tabular-nums">
                        {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-grey max-w-[200px]">
                      <p className="truncate text-navy">
                        {items[0]?.productNameSnapshot ?? '—'}
                      </p>
                      {items.length > 1 && (
                        <p className="text-[11px] text-slate-grey">
                          +{items.length - 1} produk lainnya
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusLabel status={order.orderStatus} compact />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-grey whitespace-nowrap">
                      {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-navy whitespace-nowrap tabular-nums">
                      {formatRupiah(order.total)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-grey whitespace-nowrap tabular-nums">
                      {formatDateID(order.createdAt, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail & Transition Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail pesanan ${selectedOrder.order.orderId}`}
          onClick={() => onSelectOrder(null)}
        >
          <aside
            className="animate-drawer-in flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-line px-6 py-4">
              <div>
                <p className="font-mono text-sm font-semibold text-navy tabular-nums">
                  {selectedOrder.order.orderId}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-grey">
                  <OrderStatusLabel status={selectedOrder.order.orderStatus} />
                  <span aria-hidden="true">·</span>
                  <span>{PAYMENT_STATUS_LABEL[selectedOrder.order.paymentStatus]}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectOrder(null)}
                aria-label="Tutup detail pesanan"
                className="rounded-lg p-2 text-slate-grey hover:bg-soft-grey hover:text-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Customer info & WA reply */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-line pb-5">
                <div className="space-y-1">
                  <p className="text-xs text-slate-grey">Pelanggan</p>
                  <p className="text-sm font-semibold text-navy">
                    {selectedOrder.order.customerName}
                  </p>
                  <p className="font-mono text-xs text-slate-grey tabular-nums">
                    {selectedOrder.order.customerPhone}
                  </p>
                  {selectedOrder.order.customerEmail && (
                    <p className="text-xs text-slate-grey">
                      {selectedOrder.order.customerEmail}
                    </p>
                  )}
                  {selectedOrder.order.notes && (
                    <p className="mt-2 text-xs leading-relaxed text-navy bg-soft-grey/70 rounded-lg px-3 py-2">
                      Catatan: {selectedOrder.order.notes}
                    </p>
                  )}
                </div>

                <a
                  href={buildAdminReplyWhatsAppUrl(
                    selectedOrder.order.customerPhone,
                    selectedOrder.order.orderId,
                    selectedOrder.order.customerName,
                    settings.storeName,
                    ORDER_STATUS_META[selectedOrder.order.orderStatus].label
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3.5 text-xs font-semibold text-navy hover:bg-soft-grey transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-electric" />
                  <span>Hubungi via WA</span>
                </a>
              </div>

              {/* Items snapshot */}
              <div>
                <h3 className="font-display text-sm font-semibold text-navy">
                  Snapshot Produk
                </h3>
                <div className="mt-2.5 divide-y divide-line border-y border-line">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-navy">
                          {item.productNameSnapshot}
                        </p>
                        <p className="font-mono text-[11px] text-slate-grey">
                          {item.productId} · 1 lisensi
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-navy tabular-nums">
                        {formatRupiah(item.priceSnapshot)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-sm font-semibold text-navy">
                  <span>Total Pesanan</span>
                  <span className="font-mono tabular-nums">
                    {formatRupiah(selectedOrder.order.total)}
                  </span>
                </div>
              </div>

              {/* Recorded Payment & Delivery Info */}
              {(selectedOrder.order.paymentNote || selectedOrder.order.deliveryNote) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg bg-soft-grey/60 p-4 text-xs">
                  {selectedOrder.order.paymentNote && (
                    <div>
                      <p className="font-semibold text-navy">Verifikasi Pembayaran</p>
                      <p className="mt-1 text-slate-grey">{selectedOrder.order.paymentNote}</p>
                      {selectedOrder.order.paidAt && (
                        <p className="mt-1 font-mono text-[11px] text-slate-grey tabular-nums">
                          {formatDateID(selectedOrder.order.paidAt, true)}
                        </p>
                      )}
                    </div>
                  )}
                  {selectedOrder.order.deliveryNote && (
                    <div>
                      <p className="font-semibold text-navy">
                        Pengiriman ({selectedOrder.order.deliveryMethod})
                      </p>
                      <p className="mt-1 text-slate-grey">{selectedOrder.order.deliveryNote}</p>
                      {selectedOrder.order.deliveredAt && (
                        <p className="mt-1 font-mono text-[11px] text-slate-grey tabular-nums">
                          {formatDateID(selectedOrder.order.deliveredAt, true)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Status Transition Matrix Panel */}
              <div className="rounded-xl border border-line p-5">
                <h3 className="font-display text-sm font-semibold text-navy">
                  Perbarui Status Pesanan
                </h3>

                {ALLOWED_ORDER_TRANSITIONS[selectedOrder.order.orderStatus].length === 0 ? (
                  <p className="mt-2 text-xs text-slate-grey">
                    Pesanan ini berada pada status akhir (<strong className="text-navy">{selectedOrder.order.orderStatus}</strong>) dan tidak dapat diubah lagi.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {transitionError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                      >
                        {transitionError}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-navy">
                        Status Tujuan
                      </label>
                      <select
                        value={targetStatus}
                        onChange={(e) => {
                          setTargetStatus(e.target.value as OrderStatus);
                          setTransitionError('');
                        }}
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-electric focus:outline-none"
                      >
                        {ALLOWED_ORDER_TRANSITIONS[
                          selectedOrder.order.orderStatus
                        ].map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_META[st].shortLabel} — {ORDER_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {targetStatus === 'COMPLETED' && (
                      <div>
                        <label className="block text-xs font-medium text-navy">
                          Metode Pengiriman *
                        </label>
                        <select
                          value={deliveryMethod}
                          onChange={(e) =>
                            setDeliveryMethod(e.target.value as DeliveryMethod)
                          }
                          className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-electric focus:outline-none"
                        >
                          {DELIVERY_METHODS.map((method) => (
                            <option key={method} value={method}>
                              {method}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-navy">
                        {targetStatus === 'PAID'
                          ? 'Catatan Verifikasi Pembayaran *'
                          : targetStatus === 'COMPLETED'
                            ? 'Catatan Pengiriman Produk *'
                            : 'Catatan Perubahan Status'}
                      </label>
                      <textarea
                        rows={2}
                        value={transitionNote}
                        onChange={(e) => setTransitionNote(e.target.value)}
                        placeholder={
                          targetStatus === 'PAID'
                            ? 'Contoh: Transfer BCA terverifikasi mutasi a.n. Budi'
                            : targetStatus === 'COMPLETED'
                              ? 'Contoh: Tautan Google Drive dibagikan ke email pelanggan'
                              : targetStatus === 'CANCELLED'
                                ? 'Alasan pembatalan (otomatis REFUNDED jika sudah PAID)'
                                : 'Catatan singkat untuk riwayat log...'
                        }
                        className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyTransition}
                      className={`h-10 w-full rounded-lg px-4 text-sm font-semibold text-white transition-colors ${
                        targetStatus === 'CANCELLED'
                          ? 'bg-red-600 hover:bg-red-700'
                          : 'bg-electric hover:bg-electric-hover'
                      }`}
                    >
                      Simpan Status {targetStatus ? ORDER_STATUS_META[targetStatus].shortLabel : ''}
                    </button>
                  </div>
                )}
              </div>

              {/* Order Audit Log Timeline */}
              <div>
                <h3 className="font-display text-sm font-semibold text-navy">
                  Riwayat Perubahan Status
                </h3>
                <ol className="mt-3 space-y-3 border-l border-line pl-4">
                  {selectedOrder.logs.map((log) => (
                    <li key={log.logId} className="relative text-xs">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-navy/30 ring-4 ring-white"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-navy">
                          {log.previousStatus === 'NEW'
                            ? 'Pesanan Dibuat'
                            : `${log.previousStatus} → ${log.newStatus}`}
                        </span>
                        <span className="font-mono text-[11px] text-slate-grey tabular-nums">
                          {formatDateID(log.updatedAt, true)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-grey">{log.notes}</p>
                      <p className="mt-0.5 text-[11px] text-slate-grey/80">
                        Oleh: {log.updatedBy}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
