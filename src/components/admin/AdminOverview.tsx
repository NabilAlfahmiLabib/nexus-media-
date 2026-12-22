import {ArrowRight} from 'lucide-react';
import {ORDER_STATUS_META} from '../../lib/storage';
import {formatDateID, formatRupiah} from '../../lib/utils';
import {OrderStatusLabel} from '../StatusBadge';
import type {DashboardMetrics, OrderStatus} from '../../types';

interface AdminOverviewProps {
  metrics: DashboardMetrics;
  onOpenOrders: (statusFilter?: OrderStatus | 'ALL') => void;
  onOpenOrderDetail: (orderId: string) => void;
  onOpenProducts: () => void;
}

const STATUS_SEQUENCE: OrderStatus[] = [
  'PENDING',
  'WAITING_PAYMENT',
  'PAID',
  'PROCESSING',
  'COMPLETED',
  'CANCELLED',
];

export function AdminOverview({
  metrics,
  onOpenOrders,
  onOpenOrderDetail,
  onOpenProducts,
}: AdminOverviewProps) {
  return (
    <div className="animate-panel-in space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
            Ringkasan
          </h1>
          <p className="mt-1 text-sm text-slate-grey">
            Produk aktif, antrean pembayaran, dan penjualan terkonfirmasi.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenProducts}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-electric px-4 text-xs font-semibold text-white hover:bg-electric-hover transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <span>Kelola Produk</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* KPI Summary Strip — Single elevation, clean hairline grid */}
      <div className="grid grid-cols-1 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
        <div className="p-5 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0 border-line">
          <p className="text-xs text-slate-grey">Produk Aktif</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-navy tabular-nums">
            {metrics.activeProductsCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-grey tabular-nums">
            dari {metrics.totalProductsCount} produk
          </p>
        </div>

        <div className="p-5 sm:border-b lg:border-b-0 border-line">
          <p className="text-xs text-slate-grey">Total Pesanan</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-navy tabular-nums">
            {metrics.totalOrdersCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-grey">semua status</p>
        </div>

        <div className="p-5 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0 border-line">
          <p className="text-xs text-slate-grey">Menunggu Bayar</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {metrics.waitingPaymentCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-grey">perlu dicek</p>
        </div>

        <div className="p-5 sm:border-b lg:border-b-0 border-line">
          <p className="text-xs text-slate-grey">Terkonfirmasi</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-electric tabular-nums">
            {metrics.confirmedOrdersCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-grey">sudah dibayar</p>
        </div>

        <div className="p-5 sm:col-span-2 lg:col-span-1 bg-navy text-white">
          <p className="text-xs text-white/70">Total Penjualan</p>
          <p className="mt-2 font-mono text-xl font-semibold text-white tabular-nums">
            {formatRupiah(metrics.totalRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-white/60">
            pesanan lunas & selesai
          </p>
        </div>
      </div>

      {/* Status distribution bar */}
      <section className="rounded-xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-navy">
            Status Pesanan
          </h2>
          <p className="text-xs text-slate-grey">
            Status Baru dan Dibatalkan tidak dihitung sebagai omzet.
          </p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STATUS_SEQUENCE.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => onOpenOrders(status)}
              className="rounded-lg border border-line bg-soft-grey/40 p-3.5 text-left transition-colors hover:border-navy/25 hover:bg-white"
            >
              <p className="text-xs text-slate-grey truncate">
                {ORDER_STATUS_META[status].shortLabel}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-navy tabular-nums">
                {metrics.statusCounts[status]}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Orders Table */}
      <section className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-display text-base font-semibold text-navy">
            Pesanan Terbaru
          </h2>
          <button
            type="button"
            onClick={() => onOpenOrders('ALL')}
            className="text-xs font-semibold text-electric hover:text-electric-hover"
          >
            Lihat semua →
          </button>
        </div>

        {metrics.recentOrders.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-grey">
            Belum ada pesanan yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-soft-grey/50 text-xs font-medium text-slate-grey">
                <tr>
                  <th className="px-6 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-6 py-3 font-medium text-right">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {metrics.recentOrders.map(({order, items}) => (
                  <tr
                    key={order.orderId}
                    onClick={() => onOpenOrderDetail(order.orderId)}
                    className="cursor-pointer transition-colors hover:bg-soft-grey/50"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs font-medium text-navy whitespace-nowrap tabular-nums">
                      {order.orderId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-navy">{order.customerName}</p>
                      <p className="text-xs text-slate-grey tabular-nums">
                        {items.length} produk · {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusLabel status={order.orderStatus} compact />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-navy whitespace-nowrap tabular-nums">
                      {formatRupiah(order.total)}
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-slate-grey whitespace-nowrap tabular-nums">
                      {formatDateID(order.createdAt, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
