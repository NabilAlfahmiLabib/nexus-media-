import {Mail, MessageCircle} from 'lucide-react';
import {PRODUCT_CATEGORIES} from '../lib/seedData';
import {normalizeWaPhone, sanitizeUrl} from '../lib/utils';
import type {ProductCategory, StoreSettings} from '../types';

interface FooterProps {
  settings: StoreSettings;
  onNavigateHome: () => void;
  onNavigateCatalog: (category?: ProductCategory) => void;
  onNavigateAdmin: () => void;
}

export function Footer({
  settings,
  onNavigateHome,
  onNavigateCatalog,
  onNavigateAdmin,
}: FooterProps) {
  const waDigits = normalizeWaPhone(settings.adminWhatsapp);
  const waHref = waDigits ? `https://wa.me/${waDigits}` : '';
  const safeIg = sanitizeUrl(settings.instagramUrl);
  const safeLi = sanitizeUrl(settings.linkedinUrl);

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-lg font-bold tracking-tight text-white">
              {settings.storeName}
            </p>
            <p className="mt-1 text-sm font-medium text-white/75">
              {settings.tagline}
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
              {settings.storeDescription}
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              Navigasi
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="hover:text-white transition-colors"
                >
                  Beranda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateCatalog()}
                  className="hover:text-white transition-colors"
                >
                  Semua Produk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="hover:text-white transition-colors"
                >
                  Dashboard Admin
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-semibold text-white">
              Kategori
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              {PRODUCT_CATEGORIES.map((cat) => (
                <li key={cat.name}>
                  <button
                    type="button"
                    onClick={() => onNavigateCatalog(cat.name)}
                    className="hover:text-white transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Kontak & Layanan
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              {waHref && (
                <li>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0 text-electric" />
                    <span className="tabular-nums">{settings.adminWhatsapp}</span>
                  </a>
                </li>
              )}
              {settings.contactEmail && (
                <li>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="inline-flex items-center gap-2 hover:text-white transition-colors"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-electric" />
                    <span className="truncate">{settings.contactEmail}</span>
                  </a>
                </li>
              )}
              {(safeIg || safeLi) && (
                <li className="flex items-center gap-4 pt-2 text-xs text-white/60">
                  {safeIg && (
                    <a
                      href={safeIg}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      Instagram
                    </a>
                  )}
                  {safeLi && (
                    <a
                      href={safeLi}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      LinkedIn
                    </a>
                  )}
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.storeName}.</p>
          <p>Transaksi via WhatsApp · Pengiriman langsung oleh admin.</p>
        </div>
      </div>
    </footer>
  );
}
