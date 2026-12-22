import {useMemo, useState} from 'react';
import {RotateCcw, Search, SlidersHorizontal, X} from 'lucide-react';
import {PRODUCT_CATEGORIES} from '../../lib/seedData';
import {ProductCard} from './ProductCard';
import type {ProductCategory, PublicProduct} from '../../types';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

interface CatalogPageProps {
  products: PublicProduct[];
  bestSellerIds: string[];
  cartIds: string[];
  initialCategory?: ProductCategory | 'ALL';
  onSelectProduct: (productId: string) => void;
  onQuickAdd: (productId: string) => void;
}

export function CatalogPage({
  products,
  bestSellerIds,
  cartIds,
  initialCategory = 'ALL',
  onSelectProduct,
  onQuickAdd,
}: CatalogPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'ALL'>(
    initialCategory
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'ALL' || product.category === selectedCategory;
      const matchesQuery =
        !q ||
        product.productName.toLowerCase().includes(q) ||
        product.shortDescription.toLowerCase().includes(q) ||
        product.productFormat.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });

    const sorted = list.slice();
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'name_asc') {
      sorted.sort((a, b) => a.productName.localeCompare(b.productName, 'id'));
    } else {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const hasFilters = selectedCategory !== 'ALL' || searchQuery.trim() !== '' || sortBy !== 'newest';

  const resetFilters = () => {
    setSelectedCategory('ALL');
    setSearchQuery('');
    setSortBy('newest');
  };

  return (
    <div className="animate-panel-in mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-navy">
          Katalog Produk
        </h1>
        <p className="mt-2 text-sm text-slate-grey">
          Template dan dokumen digital siap pakai.
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-8 flex flex-col gap-4 border-y border-line py-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Interactive category segmented buttons */}
        <div
          role="tablist"
          aria-label="Filter kategori produk"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-soft-grey p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'ALL'}
            onClick={() => setSelectedCategory('ALL')}
            className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'ALL'
                ? 'bg-white text-navy shadow-sm'
                : 'text-slate-grey hover:text-navy'
            }`}
          >
            Semua
          </button>
          {PRODUCT_CATEGORIES.map((category) => (
            <button
              key={category.name}
              type="button"
              role="tab"
              aria-selected={selectedCategory === category.name}
              onClick={() => setSelectedCategory(category.name)}
              className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === category.name
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-slate-grey hover:text-navy'
              }`}
            >
              {category.shortTitle}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk..."
              aria-label="Cari produk"
              className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-9 text-sm text-navy placeholder:text-slate-grey/80 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-grey hover:text-navy"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative shrink-0">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan produk"
              className="h-10 w-full appearance-none rounded-lg border border-line bg-white pl-9 pr-8 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15 sm:w-auto"
            >
              <option value="newest">Terbaru</option>
              <option value="price_asc">Harga Termurah</option>
              <option value="price_desc">Harga Termahal</option>
              <option value="name_asc">Nama A–Z</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between text-xs text-slate-grey">
        <span className="tabular-nums">
          <strong className="font-semibold text-navy">{filteredProducts.length}</strong> produk
          {selectedCategory !== 'ALL' ? ` · ${selectedCategory}` : ''}
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-medium text-electric hover:text-electric-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset filter</span>
          </button>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-soft-grey/40 px-6 py-16 text-center">
          <h2 className="font-display text-lg font-semibold text-navy">
            Produk tidak ditemukan
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-grey">
            Tidak ada produk yang cocok dengan pencarian atau kategori pilihan Anda saat ini.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-electric px-5 text-sm font-medium text-white transition-colors hover:bg-electric-hover"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tampilkan Semua Produk</span>
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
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
      )}
    </div>
  );
}
