import {Check} from 'lucide-react';
import {formatRupiah} from '../../lib/utils';
import {ProductCover} from '../ProductCover';
import type {PublicProduct} from '../../types';

interface ProductCardProps {
  product: PublicProduct;
  isBestSeller?: boolean;
  inCart: boolean;
  onSelect: (productId: string) => void;
  onQuickAdd: (productId: string) => void;
}

export function ProductCard({
  product,
  isBestSeller = false,
  inCart,
  onSelect,
  onQuickAdd,
}: ProductCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-navy/6">
      <button
        type="button"
        onClick={() => onSelect(product.productId)}
        className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-electric"
      >
        <ProductCover
          src={product.thumbnailUrl}
          alt={product.productName}
          title={product.productName}
          category={product.category}
          format={product.productFormat}
        />
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-slate-grey">
          <span>{product.category}</span>
          {(product.isFeatured || isBestSeller) && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-electric">
                {isBestSeller ? 'Terlaris' : 'Unggulan'}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product.productId)}
          className="mt-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric rounded"
        >
          <h3 className="font-display text-base font-semibold leading-snug text-navy group-hover:text-electric transition-colors">
            {product.productName}
          </h3>
        </button>

        <div className="mt-auto pt-5 flex items-center justify-between gap-3">
          <p className="font-mono text-sm font-semibold text-navy tabular-nums">
            {formatRupiah(product.price)}
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onQuickAdd(product.productId)}
              disabled={inCart}
              aria-label={inCart ? 'Sudah di keranjang' : `Tambah ${product.productName} ke keranjang`}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                inCart
                  ? 'bg-soft-grey text-slate-grey cursor-default'
                  : 'border border-line bg-white text-navy hover:border-navy hover:bg-soft-grey'
              }`}
            >
              {inCart ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Di Keranjang</span>
                </>
              ) : (
                <span>+ Keranjang</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelect(product.productId)}
              className="text-xs font-semibold text-navy transition-colors hover:text-electric whitespace-nowrap"
            >
              Detail
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
