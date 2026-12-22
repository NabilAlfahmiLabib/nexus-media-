import {useEffect, useState, type FormEvent} from 'react';
import {Download, ExternalLink, KeyRound, RotateCcw, Save} from 'lucide-react';
import {normalizeWaPhone} from '../../lib/utils';
import type {StoreSettings} from '../../types';

interface AdminSettingsProps {
  settings: StoreSettings;
  adminUsername: string;
  adminEnvOverride: boolean;
  onSaveSettings: (input: Omit<StoreSettings, 'updatedAt'>) => {
    ok: boolean;
    error?: string;
  };
  onChangeCredentials: (input: {
    currentPassword: string;
    newUsername: string;
    newPassword: string;
  }) => Promise<{ok: boolean; error?: string}>;
  onExportCsv: () => void;
  onRequestReset: () => void;
}

export function AdminSettings({
  settings,
  adminUsername,
  adminEnvOverride,
  onSaveSettings,
  onChangeCredentials,
  onExportCsv,
  onRequestReset,
}: AdminSettingsProps) {
  const [form, setForm] = useState<Omit<StoreSettings, 'updatedAt'>>({
    storeName: settings.storeName,
    tagline: settings.tagline,
    adminWhatsapp: settings.adminWhatsapp,
    contactEmail: settings.contactEmail,
    storeDescription: settings.storeDescription,
    paymentInfo: settings.paymentInfo,
    instagramUrl: settings.instagramUrl,
    linkedinUrl: settings.linkedinUrl,
    websiteUrl: settings.websiteUrl,
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [credUsername, setCredUsername] = useState(adminUsername);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [credError, setCredError] = useState('');
  const [credSaving, setCredSaving] = useState(false);

  useEffect(() => {
    setCredUsername(adminUsername);
  }, [adminUsername]);

  useEffect(() => {
    setForm({
      storeName: settings.storeName,
      tagline: settings.tagline,
      adminWhatsapp: settings.adminWhatsapp,
      contactEmail: settings.contactEmail,
      storeDescription: settings.storeDescription,
      paymentInfo: settings.paymentInfo,
      instagramUrl: settings.instagramUrl,
      linkedinUrl: settings.linkedinUrl,
      websiteUrl: settings.websiteUrl,
    });
  }, [settings]);

  const normalizedWa = normalizeWaPhone(form.adminWhatsapp);
  const waPreviewUrl = normalizedWa ? `https://wa.me/${normalizedWa}` : '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const result = onSaveSettings(form);
    if (!result.ok) {
      setErrorMsg(result.error ?? 'Gagal menyimpan pengaturan.');
    }
  };

  return (
    <div className="animate-panel-in space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
          Pengaturan Toko
        </h1>
        <p className="mt-1 text-sm text-slate-grey">
          Seluruh identitas toko, nomor WhatsApp tujuan checkout, dan informasi pembayaran manual diatur terpusat dari halaman ini.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-line bg-white p-6 sm:p-8 space-y-5"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-navy">
              Nama Toko *
            </label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm({...form, storeName: e.target.value})}
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-navy">
              Tagline
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({...form, tagline: e.target.value})}
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-navy">
              Nomor WhatsApp Admin *
            </label>
            <input
              type="tel"
              required
              value={form.adminWhatsapp}
              onChange={(e) => setForm({...form, adminWhatsapp: e.target.value})}
              placeholder="081234567890"
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 font-mono text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
            />
            {waPreviewUrl && (
              <a
                href={waPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-electric hover:text-electric-hover"
              >
                <span className="font-mono">{waPreviewUrl}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-navy">
              Email Kontak
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({...form, contactEmail: e.target.value})}
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-navy">
            Deskripsi Toko
          </label>
          <textarea
            rows={3}
            value={form.storeDescription}
            onChange={(e) => setForm({...form, storeDescription: e.target.value})}
            className="mt-1.5 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-navy">
            Informasi Pembayaran Manual
          </label>
          <textarea
            rows={3}
            value={form.paymentInfo}
            onChange={(e) => setForm({...form, paymentInfo: e.target.value})}
            className="mt-1.5 w-full rounded-lg border border-line px-3 py-2 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
          />
          <p className="mt-1 text-xs text-slate-grey">
            Ditampilkan pada halaman checkout pelanggan sebagai panduan sebelum konfirmasi WhatsApp.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-navy">
              Instagram URL
            </label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({...form, instagramUrl: e.target.value})}
              placeholder="https://instagram.com/..."
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-navy">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={form.linkedinUrl}
              onChange={(e) => setForm({...form, linkedinUrl: e.target.value})}
              placeholder="https://linkedin.com/..."
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-navy">
              Website URL
            </label>
            <input
              type="url"
              value={form.websiteUrl}
              onChange={(e) => setForm({...form, websiteUrl: e.target.value})}
              placeholder="https://nexusmedia.id"
              className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-line pt-5">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-electric-hover"
          >
            <Save className="h-4 w-4" />
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </form>

      {/* Admin Account Credentials */}
      <section className="rounded-xl border border-line bg-white p-6 sm:p-8">
        <div className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-electric" />
          <div>
            <h2 className="font-display text-base font-semibold text-navy">
              Akun Login Admin
            </h2>
            <p className="mt-0.5 text-sm text-slate-grey">
              {adminEnvOverride
                ? 'Username dan kata sandi saat ini dikunci oleh konfigurasi server (ADMIN_USERNAME / ADMIN_PASSWORD). Ubah melalui panel Secrets bila ingin mengganti.'
                : 'Ubah username atau kata sandi admin. Perubahan akan diverifikasi dengan kata sandi saat ini dan disimpan ter-hash di server.'}
            </p>
          </div>
        </div>

        {!adminEnvOverride && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCredError('');
              if (newPassword.length < 6) {
                setCredError('Kata sandi baru minimal 6 karakter.');
                return;
              }
              if (newPassword !== confirmNewPassword) {
                setCredError('Konfirmasi kata sandi baru tidak cocok.');
                return;
              }
              setCredSaving(true);
              const res = await onChangeCredentials({
                currentPassword,
                newUsername: credUsername.trim(),
                newPassword,
              });
              setCredSaving(false);
              if (!res.ok) {
                setCredError(res.error ?? 'Gagal memperbarui kredensial.');
                return;
              }
              setCurrentPassword('');
              setNewPassword('');
              setConfirmNewPassword('');
            }}
            className="mt-5 space-y-4 border-t border-line pt-5"
          >
            {credError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {credError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-navy">
                  Username Baru *
                </label>
                <input
                  type="text"
                  required
                  value={credUsername}
                  onChange={(e) => setCredUsername(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy">
                  Kata Sandi Saat Ini *
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-navy">
                  Kata Sandi Baru *
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy">
                  Konfirmasi Kata Sandi Baru *
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="mt-1.5 h-10 w-full rounded-lg border border-line px-3 text-sm text-navy focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={credSaving}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-soft disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                <span>{credSaving ? 'Memperbarui...' : 'Perbarui Akun Admin'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Data Backup & Reset */}
      <section className="rounded-xl border border-line bg-white p-6">
        <h2 className="font-display text-base font-semibold text-navy">
          Data Lokal & Cadangan
        </h2>
        <p className="mt-1 text-sm text-slate-grey">
          Ekspor daftar pesanan ke file CSV yang aman dari formula injection, atau kembalikan seluruh data demo ke kondisi awal.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-medium text-navy transition-colors hover:bg-soft-grey"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Pesanan CSV</span>
          </button>
          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset Data Demo</span>
          </button>
        </div>
      </section>
    </div>
  );
}
