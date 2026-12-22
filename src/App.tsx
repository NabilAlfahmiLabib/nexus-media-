import {useCallback, useEffect, useMemo, useState} from 'react';
import {CartDrawer} from './components/CartDrawer';
import {ConfirmDialog} from './components/ConfirmDialog';
import {Footer} from './components/Footer';
import {Navbar, type StorefrontNavTarget} from './components/Navbar';
import {ToastStack} from './components/Toast';
import {AdminGate} from './components/admin/AdminGate';
import {AdminLayout, type AdminTab} from './components/admin/AdminLayout';
import {AdminOrders} from './components/admin/AdminOrders';
import {AdminOverview} from './components/admin/AdminOverview';
import {AdminProducts} from './components/admin/AdminProducts';
import {AdminSettings} from './components/admin/AdminSettings';
import {CatalogPage} from './components/storefront/CatalogPage';
import {CheckoutPage} from './components/storefront/CheckoutPage';
import {HomePage} from './components/storefront/HomePage';
import {OrderConfirmationPage} from './components/storefront/OrderConfirmationPage';
import {ProductDetailPage} from './components/storefront/ProductDetailPage';
import {
  computeDashboardMetrics,
  createOrderRecord,
  exportOrdersToCsv,
  getBestSellingProductIds,
  getPublicProducts,
  listAllOrdersWithDetails,
  loadCartIds,
  loadDatabase,
  removeOrDeactivateProductRecord,
  resetDatabaseToSeed,
  saveCartIds,
  saveProductRecord,
  saveSettingsRecord,
  setProductStatusRecord,
  updateOrderStatusRecord,
  type CreateOrderInput,
  type SaveProductInput,
  type TransitionOrderOptions,
} from './lib/storage';
import {generateId} from './lib/utils';
import type {
  ConfirmDialogState,
  NexusDatabase,
  OrderStatus,
  OrderWithDetails,
  Product,
  ProductCategory,
  ProductStatus,
  PublicProduct,
  StoreSettings,
  ToastMessage,
  ToastType,
} from './types';

type ActiveRoute =
  | 'home'
  | 'catalog'
  | 'product'
  | 'checkout'
  | 'confirmation'
  | 'admin';

export default function App() {
  const [db, setDb] = useState<NexusDatabase>(() => loadDatabase());
  const [cartIds, setCartIds] = useState<string[]>(() => loadCartIds());
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [catalogCategory, setCatalogCategory] = useState<ProductCategory | 'ALL'>('ALL');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<OrderWithDetails | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Admin auth state held strictly in JS/React memory (never localStorage/sessionStorage)
  const [adminSession, setAdminSessionState] = useState<{
    token: string;
    username: string;
    envOverride: boolean;
  } | null>(null);
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [adminOrderFilter, setAdminOrderFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [adminSelectedOrderId, setAdminSelectedOrderId] = useState<string | null>(null);

  // Feedback overlays
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  const pushToast = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = generateId('TST');
      setToasts((prev) => [...prev, {id, type, title, description}]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Derived safe storefront projections
  const publicProducts = useMemo(() => getPublicProducts(db), [db]);
  const bestSellerIds = useMemo(() => getBestSellingProductIds(db), [db]);
  const allOrders = useMemo(() => listAllOrdersWithDetails(db), [db]);
  const metrics = useMemo(() => computeDashboardMetrics(db), [db]);

  // Cart strictly resolves against ACTIVE public products (authoritative price!)
  const cartProducts = useMemo(
    () =>
      cartIds
        .map((id) => publicProducts.find((p) => p.productId === id))
        .filter((p): p is PublicProduct => Boolean(p)),
    [cartIds, publicProducts]
  );

  // Prune inactive/deleted items from cart if admin changed product status
  useEffect(() => {
    const validIds = cartProducts.map((p) => p.productId);
    if (validIds.length !== cartIds.length) {
      setCartIds(validIds);
      saveCartIds(validIds);
    }
  }, [cartProducts, cartIds]);

  const scrollToTop = () => window.scrollTo({top: 0, behavior: 'smooth'});

  const navigateToCatalog = (category?: ProductCategory) => {
    setCatalogCategory(category ?? 'ALL');
    setRoute('catalog');
    scrollToTop();
  };

  const navigateToProduct = (productId: string) => {
    setSelectedProductId(productId);
    setRoute('product');
    scrollToTop();
  };

  const handleNavbarNavigate = (target: StorefrontNavTarget) => {
    if (target === 'home') {
      setRoute('home');
      scrollToTop();
    } else if (target === 'catalog') {
      navigateToCatalog();
    } else if (target === 'admin') {
      setRoute('admin');
      scrollToTop();
    } else if (target === 'about') {
      if (route !== 'home') {
        setRoute('home');
        window.setTimeout(() => {
          document
            .getElementById('tentang-nexus')
            ?.scrollIntoView({behavior: 'smooth'});
        }, 80);
      } else {
        document
          .getElementById('tentang-nexus')
          ?.scrollIntoView({behavior: 'smooth'});
      }
    }
  };

  const handleAddToCart = (productId: string) => {
    const product = publicProducts.find((p) => p.productId === productId);
    if (!product) {
      pushToast('error', 'Produk tidak tersedia');
      return;
    }
    if (cartIds.includes(productId)) {
      setCartOpen(true);
      return;
    }
    const next = [...cartIds, productId];
    setCartIds(next);
    saveCartIds(next);
    pushToast('success', 'Ditambahkan ke keranjang', product.productName);
  };

  const handleBuyNow = (productId: string) => {
    if (!cartIds.includes(productId)) {
      const next = [...cartIds, productId];
      setCartIds(next);
      saveCartIds(next);
    }
    setCartOpen(false);
    setRoute('checkout');
    scrollToTop();
  };

  const handleRemoveFromCart = (productId: string) => {
    const next = cartIds.filter((id) => id !== productId);
    setCartIds(next);
    saveCartIds(next);
    pushToast('info', 'Produk dihapus dari keranjang');
  };

  const handleClearCart = () => {
    setConfirmState({
      open: true,
      title: 'Kosongkan keranjang?',
      description: 'Seluruh produk yang telah Anda pilih di keranjang akan dihapus.',
      confirmLabel: 'Kosongkan',
      destructive: true,
      onConfirm: () => {
        setCartIds([]);
        saveCartIds([]);
        pushToast('info', 'Keranjang dikosongkan');
      },
    });
  };

  const handleSubmitOrder = (input: CreateOrderInput) => {
    const result = createOrderRecord(db, input);
    if (!result.ok || !result.db || !result.orderDetails) {
      return {ok: false, error: result.error};
    }
    setDb(result.db);
    setLastOrder(result.orderDetails);
    setCartIds([]);
    saveCartIds([]);
    setRoute('confirmation');
    scrollToTop();
    pushToast(
      'success',
      result.deduplicated ? 'Pesanan sudah tercatat' : 'Pesanan berhasil dibuat',
      `Order ID: ${result.orderDetails.order.orderId}`
    );
    return {ok: true};
  };

  // Admin auth handlers
  const handleAdminAuthenticated = (payload: {
    token: string;
    username: string;
    envOverride: boolean;
  }) => {
    setAdminSessionState(payload);
    pushToast('success', 'Berhasil masuk', `Selamat datang, ${payload.username}`);
  };

  const handleExitAdmin = async () => {
    const token = adminSession?.token;
    setAdminSessionState(null);
    setRoute('home');
    scrollToTop();
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: {Authorization: `Bearer ${token}`},
        });
      } catch {
        // Ignore network error on logout
      }
    }
    pushToast('info', 'Anda telah keluar dari Admin Dashboard');
  };

  const handleChangeCredentials = async (input: {
    currentPassword: string;
    newUsername: string;
    newPassword: string;
  }) => {
    if (!adminSession) {
      return {ok: false, error: 'Sesi admin tidak aktif.'};
    }
    try {
      const res = await fetch('/api/admin/change-credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSession.token}`,
        },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        error?: string;
      };
      if (!res.ok || !data.token || !data.username) {
        if (res.status === 401 && data.error?.includes('Sesi admin')) {
          setAdminSessionState(null);
        }
        return {ok: false, error: data.error ?? 'Gagal memperbarui akun admin.'};
      }
      setAdminSessionState({
        token: data.token,
        username: data.username,
        envOverride: false,
      });
      pushToast('success', 'Akun admin diperbarui', `Username: ${data.username}`);
      return {ok: true};
    } catch {
      return {ok: false, error: 'Gagal menghubungi server.'};
    }
  };

  const handleSaveProduct = (input: SaveProductInput) => {
    const result = saveProductRecord(db, input);
    if (!result.ok || !result.db) {
      return {ok: false, error: result.error};
    }
    setDb(result.db);
    pushToast(
      'success',
      input.productId ? 'Produk diperbarui' : 'Produk baru ditambahkan',
      result.product?.productName
    );
    return {ok: true};
  };

  const handleSetProductStatus = (productId: string, status: ProductStatus) => {
    const nextDb = setProductStatusRecord(db, productId, status);
    setDb(nextDb);
    pushToast('info', `Status produk diubah menjadi ${status}`);
  };

  const handleRequestRemoveProduct = (product: Product, referenced: boolean) => {
    setConfirmState({
      open: true,
      title: referenced ? 'Nonaktifkan produk?' : 'Hapus produk?',
      description: referenced
        ? `${product.productName} sudah pernah dipesan sehingga akan dinonaktifkan agar riwayat pesanan tetap utuh.`
        : `${product.productName} akan dihapus permanen dari katalog.`,
      confirmLabel: referenced ? 'Nonaktifkan' : 'Hapus Permanen',
      destructive: true,
      onConfirm: () => {
        const res = removeOrDeactivateProductRecord(db, product.productId);
        setDb(res.db);
        pushToast(
          'success',
          res.mode === 'deactivated'
            ? 'Produk dinonaktifkan'
            : 'Produk berhasil dihapus',
          product.productName
        );
      },
    });
  };

  const handleUpdateOrderStatus = (
    orderId: string,
    nextStatus: OrderStatus,
    options: TransitionOrderOptions
  ) => {
    const result = updateOrderStatusRecord(db, orderId, nextStatus, options);
    if (!result.ok || !result.db) {
      return {ok: false, error: result.error};
    }
    setDb(result.db);
    pushToast('success', 'Status pesanan diperbarui', `${orderId} → ${nextStatus}`);
    return {ok: true};
  };

  const handleSaveSettings = (input: Omit<StoreSettings, 'updatedAt'>) => {
    const result = saveSettingsRecord(db, input);
    if (!result.ok || !result.db) {
      return {ok: false, error: result.error};
    }
    setDb(result.db);
    pushToast('success', 'Pengaturan toko disimpan');
    return {ok: true};
  };

  const handleExportCsv = () => {
    exportOrdersToCsv(db);
    pushToast('success', 'File CSV pesanan diunduh');
  };

  const handleRequestResetDemo = () => {
    setConfirmState({
      open: true,
      title: 'Reset seluruh data demo?',
      description:
        'Semua perubahan produk, pesanan baru, dan pengaturan toko di browser ini akan dikembalikan ke data contoh awal Nexus Media.',
      confirmLabel: 'Reset Data Demo',
      destructive: true,
      onConfirm: () => {
        const seeded = resetDatabaseToSeed();
        setDb(seeded);
        setCartIds([]);
        setLastOrder(null);
        setAdminSelectedOrderId(null);
        pushToast('info', 'Data demo telah direset ke kondisi awal');
      },
    });
  };

  const activeProduct =
    selectedProductId
      ? publicProducts.find((p) => p.productId === selectedProductId) ?? null
      : null;

  const relatedProducts = activeProduct
    ? publicProducts
        .filter(
          (p) =>
            p.productId !== activeProduct.productId &&
            p.category === activeProduct.category
        )
        .concat(
          publicProducts.filter(
            (p) =>
              p.productId !== activeProduct.productId &&
              p.category !== activeProduct.category
          )
        )
        .slice(0, 3)
    : [];

  // Admin Workspace View
  if (route === 'admin') {
    return (
      <>
        {!adminSession ? (
          <AdminGate
            storeName={db.settings.storeName}
            onAuthenticated={handleAdminAuthenticated}
            onBackToStore={() => {
              setRoute('home');
              scrollToTop();
            }}
          />
        ) : (
          <AdminLayout
            storeName={db.settings.storeName}
            adminUsername={adminSession.username}
            activeTab={adminTab}
            pendingOrdersCount={metrics.waitingPaymentCount}
            onSelectTab={(tab) => setAdminTab(tab)}
            onBackToStore={() => {
              setRoute('home');
              scrollToTop();
            }}
            onExitAdmin={handleExitAdmin}
          >
            {adminTab === 'overview' && (
              <AdminOverview
                metrics={metrics}
                onOpenOrders={(filter) => {
                  setAdminOrderFilter(filter ?? 'ALL');
                  setAdminTab('orders');
                }}
                onOpenOrderDetail={(orderId) => {
                  setAdminSelectedOrderId(orderId);
                  setAdminOrderFilter('ALL');
                  setAdminTab('orders');
                }}
                onOpenProducts={() => setAdminTab('products')}
              />
            )}

            {adminTab === 'products' && (
              <AdminProducts
                db={db}
                onSaveProduct={handleSaveProduct}
                onSetStatus={handleSetProductStatus}
                onRequestRemove={handleRequestRemoveProduct}
              />
            )}

            {adminTab === 'orders' && (
              <AdminOrders
                orders={allOrders}
                settings={db.settings}
                initialStatusFilter={adminOrderFilter}
                selectedOrderId={adminSelectedOrderId}
                onSelectOrder={setAdminSelectedOrderId}
                onUpdateStatus={handleUpdateOrderStatus}
                onExportCsv={handleExportCsv}
              />
            )}

            {adminTab === 'settings' && (
              <AdminSettings
                settings={db.settings}
                adminUsername={adminSession.username}
                adminEnvOverride={adminSession.envOverride}
                onSaveSettings={handleSaveSettings}
                onChangeCredentials={handleChangeCredentials}
                onExportCsv={handleExportCsv}
                onRequestReset={handleRequestResetDemo}
              />
            )}
          </AdminLayout>
        )}

        <ConfirmDialog
          state={confirmState}
          onClose={() => setConfirmState(null)}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Customer Storefront View
  return (
    <div className="flex min-h-screen flex-col bg-white text-navy">
      <Navbar
        storeName={db.settings.storeName}
        activePage={route}
        cartCount={cartProducts.length}
        onNavigate={handleNavbarNavigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            settings={db.settings}
            products={publicProducts}
            bestSellerIds={bestSellerIds}
            cartIds={cartIds}
            onBrowseCatalog={navigateToCatalog}
            onSelectProduct={navigateToProduct}
            onQuickAdd={handleAddToCart}
          />
        )}

        {route === 'catalog' && (
          <CatalogPage
            key={catalogCategory}
            products={publicProducts}
            bestSellerIds={bestSellerIds}
            cartIds={cartIds}
            initialCategory={catalogCategory}
            onSelectProduct={navigateToProduct}
            onQuickAdd={handleAddToCart}
          />
        )}

        {route === 'product' && activeProduct && (
          <ProductDetailPage
            product={activeProduct}
            relatedProducts={relatedProducts}
            inCart={cartIds.includes(activeProduct.productId)}
            onBack={() => navigateToCatalog(activeProduct.category)}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onOpenCart={() => setCartOpen(true)}
            onSelectRelated={navigateToProduct}
          />
        )}

        {route === 'product' && !activeProduct && (
          <div className="mx-auto max-w-xl px-4 py-20 text-center">
            <h1 className="font-display text-2xl font-bold text-navy">
              Produk tidak tersedia
            </h1>
            <p className="mt-2 text-sm text-slate-grey">
              Produk mungkin sudah dinonaktifkan oleh admin.
            </p>
            <button
              type="button"
              onClick={() => navigateToCatalog()}
              className="mt-6 h-10 rounded-lg bg-electric px-5 text-sm font-medium text-white hover:bg-electric-hover"
            >
              Kembali ke Katalog
            </button>
          </div>
        )}

        {route === 'checkout' && (
          <CheckoutPage
            items={cartProducts}
            settings={db.settings}
            onBackToCatalog={() => navigateToCatalog()}
            onSubmitOrder={handleSubmitOrder}
          />
        )}

        {route === 'confirmation' && lastOrder && (
          <OrderConfirmationPage
            orderDetails={lastOrder}
            settings={db.settings}
            onBackHome={() => {
              setRoute('home');
              scrollToTop();
            }}
            onBrowseCatalog={() => navigateToCatalog()}
            onNotify={(title) => pushToast('info', title)}
          />
        )}

        {route === 'confirmation' && !lastOrder && (
          <div className="mx-auto max-w-xl px-4 py-20 text-center">
            <h1 className="font-display text-2xl font-bold text-navy">
              Belum ada pesanan aktif
            </h1>
            <button
              type="button"
              onClick={() => navigateToCatalog()}
              className="mt-6 h-10 rounded-lg bg-electric px-5 text-sm font-medium text-white hover:bg-electric-hover"
            >
              Jelajahi Katalog
            </button>
          </div>
        )}
      </main>

      <Footer
        settings={db.settings}
        onNavigateHome={() => {
          setRoute('home');
          scrollToTop();
        }}
        onNavigateCatalog={navigateToCatalog}
        onNavigateAdmin={() => {
          setRoute('admin');
          scrollToTop();
        }}
      />

      <CartDrawer
        open={cartOpen}
        items={cartProducts}
        onClose={() => setCartOpen(false)}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onBrowseCatalog={() => navigateToCatalog()}
        onCheckout={() => {
          setCartOpen(false);
          setRoute('checkout');
          scrollToTop();
        }}
      />

      <ConfirmDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
