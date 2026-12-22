import {useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent} from 'react';
import {
  Archive,
  Edit3,
  ImagePlus,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {PRODUCT_CATEGORIES} from '../../lib/seedData';
import {isProductReferencedInOrders, type SaveProductInput} from '../../lib/storage';
import {compressImageFile, formatRupiah} from '../../lib/utils';
import {ProductCover} from '../ProductCover';
import {ProductStatusLabel} from '../StatusBadge';
import type {
  NexusDatabase,
  Product,
  ProductCategory,
  ProductStatus,
} from '../../types';

interface AdminProductsProps {
  db: NexusDatabase;
  onSaveProduct: (input: SaveProductInput) => {ok: boolean; error?: string};
  onSetStatus: (productId: string, status: ProductStatus) => void;
  onRequestRemove: (product: Product, referenced: boolean) => void;
}

interface ProductFormState {
  productId?: string;
  productName: string;
  category: ProductCategory;
  shortDescription: string;
  fullDescription: string;
  featuresText: string;
  benefitsText: string;
  price: string;
  thumbnailUrl: string;
  productFormat: string;
  compatibility: string;
  privateFileRef: string;
  isFeatured: boolean;
  status: ProductStatus;
}

const EMPTY_FORM: ProductFormState = {
  productName: '',
  category: 'Nexus Business',
  shortDescription: '',
  fullDescription: '',
  featuresText: '',
  benefitsText: '',
  price: '99000',
  thumbnailUrl: '',
  productFormat: 'Google Sheets & PDF',
  compatibility: 'Google Workspace, Microsoft Office',
  privateFileRef: '',
  isFeatured: false,
  status: 'ACTIVE',
};

export function AdminProducts({
  db,
  onSaveProduct,
  onSetStatus,
  onRequestRemove,
}: AdminProductsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductStatus | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'ALL'>('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setFormError('');
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      setForm((prev) => ({...prev, thumbnailUrl: compressed}));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal memproses foto produk.'
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handlePhotoFile(file);
  };

  const handleDropPhoto = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    void handlePhotoFile(file);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.products.filter((product) => {
      const matchQuery =
        !q ||
        product.productName.toLowerCase().includes(q) ||
        product.productId.toLowerCase().includes(q) ||
        product.productFormat.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || product.status === statusFilter;
      const matchCat = categoryFilter === 'ALL' || product.category === categoryFilter;
      return matchQuery && matchStatus && matchCat;
    });
  }, [db.products, searchQuery, statusFilter, categoryFilter]);

  const openCreateDrawer = () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (product: Product) => {
    setForm({
      productId: product.productId,
      productName: product.productName,
      category: product.category,
      shortDescription: product.shortDescription,
      fullDescription: product.fullDescription,
      featuresText: product.features.join('\n'),
      benefitsText: product.benefits.join('\n'),
      price: String(product.price),
      thumbnailUrl: product.thumbnailUrl,
      productFormat: product.productFormat,
      compatibility: product.compatibility,
      privateFileRef: product.privateFileRef,
      isFeatured: product.isFeatured,
      status: product.status,
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const result = onSaveProduct({
      productId: form.productId,
      productName: form.productName,
      category: form.category,
      shortDescription: form.shortDescription,
      fullDescription: form.fullDescription,
      features: form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
      benefits: form.benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
      price: Number(form.price),
      thumbnailUrl: form.thumbnailUrl,
      productFormat: form.productFormat,
      compatibility: form.compatibility,
      privateFileRef: form.privateFileRef,
      isFeatured: form.isFeatured,
      status: form.status,
    });

    if (!result.ok) {
      setFormError(result.error ?? 'Gagal menyimpan produk.');
      return;
    }
    setDrawerOpen(false);
  };

  return (
    <div className="animate-panel-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
            Manajemen Produk
          </h1>
          <p className="mt-1 text-sm text-slate-grey">
            Tambahkan, ubah harga, atau nonaktifkan produk. Referensi file privat tidak pernah ditampilkan ke storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-electric px-4 text-sm font-semibold text-white transition-colors hover:bg-electric-hover whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau ID produk..."
            className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ProductCategory | 'ALL')}
            aria-label="Filter kategori"
            className="h-9 rounded-lg border border-line bg-white px-3 text-xs font-medium text-navy focus:border-electric focus:outline-none"
          >
            <option value="ALL">Semua Kategori</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ProductStatus | 'ALL')}
            aria-label="Filter status"
            className="h-9 rounded-lg border border-line bg-white px-3 text-xs font-medium text-navy focus:border-electric focus:outline-none"
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="DRAFT">Draft</option>
            <option value="INACTIVE">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {filteredProducts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-navy">
              Tidak ada produk yang cocok
            </p>
            <p className="mt-1 text-sm text-slate-grey">
              Ubah filter pencarian atau tambahkan produk digital baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-soft-grey/50 text-xs font-medium text-slate-grey">
                <tr>
                  <th className="px-5 py-3 font-medium">Produk</th>
                  <th className="px-4 py-3 font-medium">Kategori</th>
                  <th className="px-4 py-3 font-medium text-right">Harga</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredProducts.map((product) => {
                  const referenced = isProductReferencedInOrders(db, product.productId);
                  return (
                    <tr
                      key={product.productId}
                      className="transition-colors hover:bg-soft-grey/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-14 shrink-0">
                            <ProductCover
                              src={product.thumbnailUrl}
                              alt={product.productName}
                              title={product.productName}
                              category={product.category}
                              compact
                              className="rounded border border-line/60"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-navy truncate max-w-[260px]">
                              {product.productName}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-grey">
                              <span className="font-mono">{product.productId}</span>
                              {product.isFeatured && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-electric font-medium">Unggulan</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-grey whitespace-nowrap">
                        <p className="text-navy font-medium">{product.category}</p>
                        <p className="truncate max-w-[180px]">{product.productFormat}</p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-navy whitespace-nowrap tabular-nums">
                        {formatRupiah(product.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={product.status}
                          onChange={(e) =>
                            onSetStatus(product.productId, e.target.value as ProductStatus)
                          }
                          aria-label={`Ubah status ${product.productName}`}
                          className="h-8 rounded border border-line bg-white px-2 text-xs text-navy focus:border-electric focus:outline-none"
                        >
                          <option value="ACTIVE">Aktif</option>
                          <option value="DRAFT">Draft</option>
                          <option value="INACTIVE">Nonaktif</option>
                        </select>
                        <div className="mt-1">
                          <ProductStatusLabel status={product.status} />
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(product)}
                            aria-label={`Edit ${product.productName}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-navy hover:bg-soft-grey transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestRemove(product, referenced)}
                            aria-label={
                              referenced
                                ? `Nonaktifkan ${product.productName}`
                                : `Hapus ${product.productName}`
                            }
                            title={
                              referenced
                                ? 'Nonaktifkan (terkait riwayat pesanan)'
                                : 'Hapus produk'
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-slate-grey hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            {referenced ? (
                              <Archive className="h-3.5 w-3.5" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Create/Edit Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={form.productId ? 'Edit produk' : 'Tambah produk baru'}
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="animate-drawer-in flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-navy">
                  {form.productId ? 'Edit Produk' : 'Tambah Produk Baru'}
                </h2>
                {form.productId && (
                  <p className="font-mono text-xs text-slate-grey">{form.productId}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup form produk"
                className="rounded-lg p-2 text-slate-grey hover:bg-soft-grey hover:text-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-navy">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.productName}
                    onChange={(e) => setForm({...form, productName: e.target.value})}
                    className="mt-1 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-navy">
                      Kategori *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) =>
                        setForm({...form, category: e.target.value as ProductCategory})
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-electric focus:outline-none"
                    >
                      {PRODUCT_CATEGORIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy">
                      Harga (IDR) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      required
                      value={form.price}
                      onChange={(e) => setForm({...form, price: e.target.value})}
                      className="mt-1 h-10 w-full rounded-lg border border-line px-3 font-mono text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy">
                    Deskripsi Singkat *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={form.shortDescription}
                    onChange={(e) =>
                      setForm({...form, shortDescription: e.target.value})
                    }
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy">
                    Deskripsi Lengkap
                  </label>
                  <textarea
                    rows={3}
                    value={form.fullDescription}
                    onChange={(e) =>
                      setForm({...form, fullDescription: e.target.value})
                    }
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-navy">
                      Format File
                    </label>
                    <input
                      type="text"
                      value={form.productFormat}
                      onChange={(e) =>
                        setForm({...form, productFormat: e.target.value})
                      }
                      placeholder="Google Sheets & Excel"
                      className="mt-1 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-navy">
                      Kompatibilitas
                    </label>
                    <input
                      type="text"
                      value={form.compatibility}
                      onChange={(e) =>
                        setForm({...form, compatibility: e.target.value})
                      }
                      placeholder="Google Sheets, Excel 2019+"
                      className="mt-1 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy">
                    Fitur Utama <span className="font-normal text-slate-grey">(satu baris per item)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.featuresText}
                    onChange={(e) => setForm({...form, featuresText: e.target.value})}
                    placeholder="Dashboard ringkasan otomatis&#10;Panduan PDF berbahasa Indonesia"
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy">
                    Manfaat Produk <span className="font-normal text-slate-grey">(satu baris per item)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={form.benefitsText}
                    onChange={(e) => setForm({...form, benefitsText: e.target.value})}
                    placeholder="Menghemat waktu rekap mingguan&#10;Mudah disesuaikan untuk tim"
                    className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy">
                    Foto / Cover Produk
                  </label>
                  <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-start">
                    <div className="sm:col-span-5">
                      <ProductCover
                        src={form.thumbnailUrl}
                        alt={form.productName || 'Preview foto produk'}
                        title={form.productName || 'Nama Produk'}
                        category={form.category}
                        format={form.productFormat}
                        className="rounded-lg border border-line"
                      />
                    </div>
                    <div className="sm:col-span-7 space-y-3">
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragActive(true);
                        }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={handleDropPhoto}
                        className={`rounded-lg border border-dashed p-4 text-center transition-colors ${
                          dragActive
                            ? 'border-electric bg-electric/5'
                            : 'border-line bg-soft-grey/40'
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleFileInputChange}
                          className="hidden"
                        />
                        <ImagePlus className="mx-auto h-5 w-5 text-electric" />
                        <p className="mt-1.5 text-xs font-medium text-navy">
                          {uploadingPhoto
                            ? 'Mengompres & memuat foto...'
                            : 'Seret foto ke sini atau pilih file'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-grey">
                          JPG, PNG, atau WebP · maks. 5 MB (otomatis dikompres)
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            disabled={uploadingPhoto}
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-navy px-3 text-xs font-medium text-white transition-colors hover:bg-navy-soft disabled:opacity-60"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>{form.thumbnailUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                          </button>
                          {form.thumbnailUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({...prev, thumbnailUrl: ''}))
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-3 text-xs font-medium text-slate-grey transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-grey">
                          Atau gunakan tautan URL gambar (opsional)
                        </label>
                        <input
                          type="text"
                          value={
                            form.thumbnailUrl.startsWith('data:image/')
                              ? ''
                              : form.thumbnailUrl
                          }
                          onChange={(e) =>
                            setForm({...form, thumbnailUrl: e.target.value})
                          }
                          placeholder={
                            form.thumbnailUrl.startsWith('data:image/')
                              ? 'Menggunakan foto yang diunggah dari perangkat'
                              : 'https://... atau biarkan kosong untuk cover tipografis'
                          }
                          className="mt-1 h-9 w-full rounded-lg border border-line px-3 text-xs text-navy focus:border-electric focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-soft-grey/50 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-navy">
                    <Lock className="h-3.5 w-3.5 text-electric" />
                    <span>Referensi File Digital Privat (Internal Admin)</span>
                  </div>
                  <input
                    type="text"
                    value={form.privateFileRef}
                    onChange={(e) =>
                      setForm({...form, privateFileRef: e.target.value})
                    }
                    placeholder="Contoh: drive://nexus-private/file-id"
                    className="mt-2 h-9 w-full rounded-lg border border-line bg-white px-3 font-mono text-xs text-navy focus:border-electric focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-grey">
                    Hanya terlihat di dashboard admin dan tidak pernah dikirim ke storefront publik.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-navy">
                      Status Publikasi
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({...form, status: e.target.value as ProductStatus})
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-electric focus:outline-none"
                    >
                      <option value="ACTIVE">ACTIVE (Tampil di toko)</option>
                      <option value="DRAFT">DRAFT (Disimpan internal)</option>
                      <option value="INACTIVE">INACTIVE (Nonaktif)</option>
                    </select>
                  </div>
                  <label className="mt-6 flex items-center gap-2.5 text-sm text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm({...form, isFeatured: e.target.checked})
                      }
                      className="h-4 w-4 rounded border-line text-electric focus:ring-electric"
                    />
                    <span>Tampilkan sebagai Unggulan</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-line bg-soft-grey/40 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-10 rounded-lg border border-line bg-white px-4 text-sm font-medium text-navy hover:bg-soft-grey transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-electric px-5 text-sm font-semibold text-white hover:bg-electric-hover transition-colors"
                >
                  {form.productId ? 'Simpan Perubahan' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
