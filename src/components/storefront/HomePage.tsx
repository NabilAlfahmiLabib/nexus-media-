import {ArrowRight, Briefcase, Compass, Layers} from 'lucide-react';
import {PRODUCT_CATEGORIES} from '../../lib/seedData';
import {ProductCard} from './ProductCard';
import type {ProductCategory, PublicProduct, StoreSettings} from '../../types';

const HERO_IMAGE = '/src/assets/images/hero_nexus_workspace_1797927189838.jpg';

interface HomePageProps {
  settings: StoreSettings;
  products: PublicProduct[];
  bestSellerIds: string[];
  cartIds: string[];
  onBrowseCatalog: (category?: ProductCategory) => void;
  onSelectProduct: (productId: string) => void;
  onQuickAdd: (productId: string) => void;
}

export function HomePage({
  settings,
  products,
  bestSellerIds,
  cartIds,
  onBrowseCatalog,
  onSelectProduct,
  onQuickAdd,
}: HomePageProps) {
  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 3);
  const displayedFeatured =
    featuredProducts.length > 0 ? featuredProducts : products.slice(0, 3);

  const bestSellingProducts = bestSellerIds
    .map((id) => products.find((p) => p.productId === id))
    .filter((p): p is PublicProduct => Boolean(p))
    .slice(0, 3);

  const categoryIcon = (name: ProductCategory) => {
    if (name === 'Nexus Business') return Briefcase;
    if (name === 'Nexus Productivity') return Layers;
    return Compass;
  };

  return (
    <div className="animate-panel-in">
      {/* Hero Section */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-navy text-balance">
                Kerja Lebih Cerdas. Hasil Lebih Rapi.
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-grey">
                Template dan sistem kerja digital siap pakai untuk bisnis, studi, dan karier.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onBrowseCatalog()}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-electric px-6 text-sm font-semibold text-white transition-colors hover:bg-electric-hover whitespace-nowrap"
                >
                  <span>Lihat Katalog</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#cara-pesan"
                  className="text-sm font-medium text-navy underline-offset-4 hover:text-electric hover:underline whitespace-nowrap"
                >
                  Cara Pesan
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl border border-line bg-soft-grey lg:min-h-[360px]">
                <img
                  src={HERO_IMAGE}
                  alt="Meja kerja digital Nexus Media"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 3 Categories */}
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PRODUCT_CATEGORIES.map((category) => {
              const Icon = categoryIcon(category.name);
              const count = products.filter((p) => p.category === category.name).length;
              return (
                <button
                  key={category.name}
                  type="button"
                  onClick={() => onBrowseCatalog(category.name)}
                  className="group flex flex-col justify-between rounded-xl border border-line bg-soft-grey/50 p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-navy/25 hover:bg-white hover:shadow-md hover:shadow-navy/5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Icon className="h-5 w-5 text-electric" />
                      <span className="font-mono text-xs text-slate-grey tabular-nums">
                        {count} produk
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-lg font-semibold text-navy group-hover:text-electric transition-colors">
                      {category.name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-grey">
                      {category.audience}
                    </p>
                  </div>
                  <span className="mt-5 text-xs font-medium text-navy group-hover:text-electric transition-colors">
                    Lihat →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Produk Unggulan
          </h2>
          <button
            type="button"
            onClick={() => onBrowseCatalog()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy transition-colors hover:text-electric whitespace-nowrap"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {displayedFeatured.map((product) => (
            <ProductCard
              key={product.productId}
              product={product}
              isBestSeller={bestSellerIds.includes(product.productId)}
              inCart={cartIds.includes(product.productId)}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* Best-selling products */}
      {bestSellingProducts.length > 0 && (
        <section className="border-y border-line bg-soft-grey/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              Terlaris
            </h2>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {bestSellingProducts.map((product) => (
                <ProductCard
                  key={product.productId}
                  product={product}
                  isBestSeller
                  inCart={cartIds.includes(product.productId)}
                  onSelect={onSelectProduct}
                  onQuickAdd={onQuickAdd}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Order Steps */}
      <section
        id="cara-pesan"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Cara Pesan
          </h2>
          <p className="text-sm text-slate-grey">
            Sekali beli, tanpa langganan.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {step: '01', title: 'Pilih Produk', desc: 'Tambahkan produk pilihan ke keranjang.'},
            {step: '02', title: 'Isi Data', desc: 'Masukkan nama dan nomor WhatsApp aktif.'},
            {step: '03', title: 'Konfirmasi WA', desc: 'Admin kirim detail pembayaran manual.'},
            {step: '04', title: 'Terima File', desc: 'File dikirim setelah pembayaran dicek.'},
          ].map((row) => (
            <div key={row.step}>
              <span className="font-mono text-xs font-medium text-electric tabular-nums">
                {row.step}
              </span>
              <h3 className="mt-1.5 font-display text-base font-semibold text-navy">
                {row.title}
              </h3>
              <p className="mt-1 text-sm text-slate-grey">{row.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section
        id="tentang-nexus"
        className="border-t border-line bg-soft-grey/60"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
                Tentang {settings.storeName}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-grey">
                {settings.storeDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onBrowseCatalog()}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-navy px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-soft whitespace-nowrap self-start md:self-auto"
            >
              <span>Jelajahi Katalog</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
