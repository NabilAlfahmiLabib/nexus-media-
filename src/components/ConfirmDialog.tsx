import {AlertTriangle, X} from 'lucide-react';
import type {ConfirmDialogState} from '../types';

interface ConfirmDialogProps {
  state: ConfirmDialogState | null;
  onClose: () => void;
}

export function ConfirmDialog({state, onClose}: ConfirmDialogProps) {
  if (!state || !state.open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onClose}
    >
      <div
        className="animate-panel-in w-full max-w-md rounded-xl border border-line bg-white p-6 shadow-2xl shadow-navy/15"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {state.destructive && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <AlertTriangle className="h-4.5 w-4.5" />
              </div>
            )}
            <div>
              <h3
                id="confirm-dialog-title"
                className="font-display text-base font-semibold text-navy"
              >
                {state.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-grey">
                {state.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-slate-grey transition-colors hover:bg-soft-grey hover:text-navy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-navy transition-colors hover:bg-soft-grey whitespace-nowrap"
          >
            {state.cancelLabel ?? 'Batal'}
          </button>
          <button
            type="button"
            onClick={() => {
              state.onConfirm();
              onClose();
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap ${
              state.destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-electric hover:bg-electric-hover'
            }`}
          >
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
