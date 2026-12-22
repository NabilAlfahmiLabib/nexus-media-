import {useEffect, useState, type FormEvent} from 'react';
import {ArrowLeft, Eye, EyeOff, Lock, Shield, User} from 'lucide-react';

interface AdminGateProps {
  storeName: string;
  onAuthenticated: (payload: {
    token: string;
    username: string;
    envOverride: boolean;
  }) => void;
  onBackToStore: () => void;
}

interface StatusResponse {
  configured: boolean;
  envOverride: boolean;
  authenticated: boolean;
  username: string | null;
}

export function AdminGate({
  storeName,
  onAuthenticated,
  onBackToStore,
}: AdminGateProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchStatus = async () => {
    setLoadingStatus(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/status');
      if (!res.ok) {
        throw new Error('Server autentikasi tidak merespons.');
      }
      const data = (await res.json()) as StatusResponse;
      setConfigured(Boolean(data.configured));
    } catch {
      setLoadError(
        'Tidak dapat terhubung ke server autentikasi. Pastikan server aplikasi berjalan lalu coba lagi.'
      );
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');

    const trimmedUser = username.trim();
    if (trimmedUser.length < 3) {
      setErrorMsg('Username minimal 3 karakter.');
      return;
    }
    if (!configured) {
      if (!/^[a-zA-Z0-9._-]+$/.test(trimmedUser)) {
        setErrorMsg('Username hanya boleh berisi huruf, angka, titik, garis bawah, atau strip.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Kata sandi minimal 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    } else if (!password) {
      setErrorMsg('Kata sandi wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username: trimmedUser, password}),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        envOverride?: boolean;
        error?: string;
      };

      if (!res.ok || !data.token || !data.username) {
        if (res.status === 409 && !configured) {
          // Account was already created elsewhere; switch to login mode
          setConfigured(true);
        }
        setErrorMsg(data.error ?? 'Autentikasi gagal. Periksa kembali data Anda.');
        return;
      }

      onAuthenticated({
        token: data.token,
        username: data.username,
        envOverride: Boolean(data.envOverride),
      });
    } catch {
      setErrorMsg('Gagal menghubungi server. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-soft-grey flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-line bg-white p-8 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy text-white">
          <Shield className="h-5 w-5" />
        </div>

        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-navy">
          {configured ? 'Login Admin' : 'Atur Akun Admin'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-grey">
          {configured
            ? `Masuk menggunakan username dan kata sandi untuk mengelola ${storeName}.`
            : `Belum ada akun admin terdaftar. Buat username dan kata sandi admin pertama Anda untuk mengamankan ${storeName}.`}
        </p>

        {loadingStatus ? (
          <div className="mt-8 space-y-3">
            <div className="h-10 w-full animate-pulse rounded-lg bg-soft-grey" />
            <div className="h-10 w-full animate-pulse rounded-lg bg-soft-grey" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-soft-grey" />
          </div>
        ) : loadError ? (
          <div className="mt-6 space-y-4">
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {loadError}
            </div>
            <button
              type="button"
              onClick={fetchStatus}
              className="h-10 w-full rounded-lg bg-electric text-sm font-semibold text-white hover:bg-electric-hover transition-colors"
            >
              Coba Muat Ulang
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-semibold text-navy"
              >
                Username
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={configured ? 'Masukkan username admin' : 'Contoh: admin.nexus'}
                  className="h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3.5 text-sm text-navy placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-navy"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={configured ? 'Masukkan kata sandi' : 'Minimal 6 karakter'}
                  className="h-11 w-full rounded-lg border border-line bg-white pl-9 pr-10 text-sm text-navy placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-grey hover:text-navy"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {!configured && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-semibold text-navy"
                >
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-grey" />
                  <input
                    id="admin-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3.5 text-sm text-navy placeholder:text-slate-grey/70 focus:border-electric focus:outline-none focus:ring-2 focus:ring-electric/15"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-lg bg-electric px-5 text-sm font-semibold text-white transition-colors hover:bg-electric-hover disabled:opacity-60"
            >
              {submitting
                ? 'Memverifikasi...'
                : configured
                  ? 'Masuk ke Admin'
                  : 'Simpan & Masuk sebagai Admin'}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onBackToStore}
          className="mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-4 text-sm font-medium text-navy transition-colors hover:bg-soft-grey"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Toko</span>
        </button>
      </div>
    </div>
  );
}
