import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileType2,
  Laptop,
  MessageCircle,
  ShoppingBag,
} from 'lucide-react';
import {formatRupiah} from '../../lib/utils';
import {ProductCover} from '../ProductCover';
import type {PublicProduct} from '../../types';

interface ProductDetailPageProps {
  product: PublicProduct;
  relatedProducts: PublicProduct[];
  inCart: boolean;
  onBack: () => void;
  onAddToCart: (productId: string) => void;
  onBuyNow: (productId: string) => void;
  onOpenCart: () => void;
  onSelectRelated: (productId: string) => void;
}

export function ProductDetailPage({
  product,
  relatedProducts,
  inCart,
  onBack,
  onAddToCart,
  onBuyNow,
  onOpenCart,
  onSelectRelated,
}: ProductDetailPageProps) {
  return (
    <div className="animate-panel-in mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-grey transition-colors hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Katalog</span>
      </button>

      {/* Main contiguous 2-column PDP */}
      <div className="mt-6 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-line bg-soft-grey">
            <ProductCover
              src={product.thumbnailUrl}
              alt={product.productName}
              title={product.productName}
              category={product.category}
              format={product.productFormat}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <FileType2 className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
              <div>
                <p className="text-xs text-slate-grey">Format File</p>
                <p className="mt-0.5 text-sm font-medium text-navy">
                  {product.productFormat || 'File digital'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
              <div>
                <p className="text-xs text-slate-grey">Kompatibilitas</p>
                <p className="mt-0.5 text-sm font-medium text-navy">
                  {product.compatibility || 'Desktop & Mobile'}
                </p>
              </div>
            </div>
          </div>

          {/* Full Description, Features & Benefits */}
          <div className="mt-10 space-y-10 border-t border-line pt-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-navy">
                Deskripsi Produk
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-grey max-w-prose">
                {product.fullDescription}
              </p>
            </div>

            {product.features.length > 0 && (
              <div>
                <h2 className="font-display text-lg font-semibold text-navy">
                  Fitur Utama
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {product.features.map((feat, idx) => (
                    <li
                      key={`${feat}-${idx}`}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-navy"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.benefits.length > 0 && (
              <div>
                <h2 className="font-display text-lg font-semibold text-navy">
                  Manfaat untuk Pekerjaan Anda
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {product.benefits.map((benefit, idx) => (
                    <li
                      key={`${benefit}-${idx}`}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-grey"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-navy" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Purchase Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-xl border border-line bg-white p-6 sm:p-7">
            <div className="flex items-center gap-2 text-xs text-slate-grey">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{product.productId}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold leading-snug tracking-tight text-navy text-balance">
              {product.productName}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-grey">
              {product.shortDescription}
            </p>

            <div className="mt-6 border-y border-line py-5">
              <p className="text-xs text-slate-grey">Harga sekali beli</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-navy tabular-nums">
                {formatRupiah(product.price)}
              </p>
              <p className="mt-1 text-xs text-slate-grey">
                1 lisensi digital · Tanpa biaya berlangganan
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              {inCart ? (
                <>
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-soft"
                  >
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>Lihat di Keranjang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyNow(product.productId)}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-electric-hover"
                  >
                    <span>Lanjut ke Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onAddToCart(product.productId)}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-electric-hover"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Tambah ke Keranjang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyNow(product.productId)}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-white px-5 text-sm font-semibold text-navy transition-colors hover:bg-soft-grey"
                  >
                    <span>Pesan Sekarang</span>
                  </button>
                </>
              )}
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-lg bg-soft-grey/70 p-4 text-xs leading-relaxed text-slate-grey">
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
              <p>
                Pesanan diproses manual oleh admin melalui WhatsApp. Pembayaran diverifikasi terlebih dahulu sebelum tautan file digital dikirimkan.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-line pt-12">
          <h2 className="font-display text-xl font-bold text-navy">
            Produk Terkait
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {relatedProducts.map((item) => (
              <button
                key={item.productId}
                type="button"
                onClick={() => onSelectRelated(item.productId)}
                className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white text-left transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-navy/6"
              >
                <ProductCover
                  src={item.thumbnailUrl}
                  alt={item.productName}
                  title={item.productName}
                  category={item.category}
                  format={item.productFormat}
                />
                <div className="p-4">
                  <p className="text-xs text-slate-grey">{item.category}</p>
                  <h3 className="mt-1 font-display text-sm font-semibold text-navy group-hover:text-electric transition-colors">
                    {item.productName}
                  </h3>
                  <p className="mt-2 font-mono text-sm font-semibold text-navy tabular-nums">
                    {formatRupiah(item.price)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
