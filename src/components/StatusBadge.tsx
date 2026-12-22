import {
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  XCircle,
  FileText,
} from 'lucide-react';
import {ORDER_STATUS_META} from '../lib/storage';
import type {OrderStatus, ProductStatus} from '../types';

interface OrderStatusLabelProps {
  status: OrderStatus;
  compact?: boolean;
}

export function OrderStatusLabel({status, compact = false}: OrderStatusLabelProps) {
  const meta = ORDER_STATUS_META[status];

  const toneClass =
    meta.tone === 'green'
      ? 'text-emerald-700'
      : meta.tone === 'blue'
        ? 'text-electric'
        : meta.tone === 'amber'
          ? 'text-amber-700'
          : meta.tone === 'red'
            ? 'text-red-700'
            : 'text-slate-grey';

  const Icon =
    status === 'COMPLETED'
      ? CheckCircle2
      : status === 'PAID'
        ? CreditCard
        : status === 'PROCESSING'
          ? Loader2
          : status === 'CANCELLED'
            ? XCircle
            : Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${toneClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

interface ProductStatusLabelProps {
  status: ProductStatus;
}

export function ProductStatusLabel({status}: ProductStatusLabelProps) {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Aktif</span>
      </span>
    );
  }
  if (status === 'DRAFT') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <FileText className="h-3.5 w-3.5 shrink-0" />
        <span>Draft</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-grey whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5 shrink-0" />
      <span>Nonaktif</span>
    </span>
  );
}
