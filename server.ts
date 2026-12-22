import crypto from 'crypto';
import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {createServer as createViteServer} from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const AUTH_FILE_PATH = path.resolve(DATA_DIR, 'admin-auth.json');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_FAILED_ATTEMPTS = 8;

interface StoredCredential {
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionRecord {
  username: string;
  expiresAt: number;
}

interface AttemptRecord {
  count: number;
  resetAt: number;
}

const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, AttemptRecord>();

function getEnvCredentials(): {username: string; password: string} | null {
  const username = (process.env.ADMIN_USERNAME ?? '').trim();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || !password) return null;
  return {username, password};
}

function loadStoredCredential(): StoredCredential | null {
  try {
    if (!fs.existsSync(AUTH_FILE_PATH)) return null;
    const raw = fs.readFileSync(AUTH_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredCredential>;
    if (
      parsed &&
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return parsed as StoredCredential;
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredCredential(record: StoredCredential, exclusive = false): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true, mode: 0o700});
  }
  const flag = exclusive ? 'wx' : 'w';
  fs.writeFileSync(AUTH_FILE_PATH, JSON.stringify(record, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
    flag,
  });
}

function hashPassword(password: string, saltHex?: string): {salt: string; hash: string} {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(password, salt, 64);
  return {salt: salt.toString('hex'), hash: derived.toString('hex')};
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  const bufA = Buffer.from(aHex, 'hex');
  const bufB = Buffer.from(bHex, 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasswordAgainstConfig(
  usernameInput: string,
  passwordInput: string
): {valid: boolean; username: string} {
  const envCred = getEnvCredentials();
  if (envCred) {
    const userOk = safeEqualString(usernameInput, envCred.username);
    const passOk = safeEqualString(passwordInput, envCred.password);
    return {valid: userOk && passOk, username: envCred.username};
  }

  const stored = loadStoredCredential();
  if (!stored) {
    return {valid: false, username: ''};
  }

  const userOk = safeEqualString(usernameInput, stored.username);
  const {hash} = hashPassword(passwordInput, stored.salt);
  const passOk = safeEqualHex(hash, stored.passwordHash);
  return {valid: userOk && passOk, username: stored.username};
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(clientKey);
  if (!record) return false;
  if (now > record.resetAt) {
    loginAttempts.delete(clientKey);
    return false;
  }
  return record.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(clientKey: string): void {
  const now = Date.now();
  const record = loginAttempts.get(clientKey);
  if (!record || now > record.resetAt) {
    loginAttempts.set(clientKey, {count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS});
    return;
  }
  record.count += 1;
}

function clearFailedAttempts(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function getValidSession(req: Request): {token: string; session: SessionRecord} | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return {token, session};
}

function issueSession(username: string): string {
  // Prune expired sessions opportunistically
  const now = Date.now();
  for (const [token, rec] of sessions.entries()) {
    if (now > rec.expiresAt) sessions.delete(token);
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    username,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function validateUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 40) return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) return null;
  return trimmed;
}

function validatePassword(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length < 6 || raw.length > 128) return null;
  return raw;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '16kb'}));

  // Security headers (never set X-Frame-Options because preview runs in an iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envCred = getEnvCredentials();
    const stored = loadStoredCredential();
    const configured = Boolean(envCred || stored);
    const active = getValidSession(req);

    res.json({
      configured,
      envOverride: Boolean(envCred),
      authenticated: Boolean(active),
      username: active ? active.session.username : null,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getEnvCredentials()) {
      res.status(403).json({
        error: 'Kredensial admin dikelola melalui environment server.',
      });
      return;
    }

    if (loadStoredCredential()) {
      res.status(409).json({
        error: 'Akun admin sudah dibuat. Silakan masuk menggunakan username dan kata sandi.',
      });
      return;
    }

    const username = validateUsername(req.body?.username);
    if (!username) {
      res.status(400).json({
        error: 'Username harus 3–40 karakter (huruf, angka, titik, garis bawah, atau strip).',
      });
      return;
    }

    const password = validatePassword(req.body?.password);
    if (!password) {
      res.status(400).json({
        error: 'Kata sandi minimal 6 karakter.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const {salt, hash} = hashPassword(password);
    try {
      saveStoredCredential(
        {
          username,
          salt,
          passwordHash: hash,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        true
      );
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EEXIST') {
        res.status(409).json({
          error: 'Akun admin sudah dibuat. Silakan masuk menggunakan username dan kata sandi.',
        });
        return;
      }
      res.status(500).json({error: 'Gagal menyimpan kredensial admin.'});
      return;
    }

    const token = issueSession(username);
    res.status(201).json({
      token,
      username,
      envOverride: false,
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    if (isRateLimited(clientKey)) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan login gagal. Coba lagi beberapa menit lagi.',
      });
      return;
    }

    const envCred = getEnvCredentials();
    const stored = loadStoredCredential();
    if (!envCred && !stored) {
      res.status(409).json({
        error: 'Akun admin belum diatur. Silakan buat akun admin terlebih dahulu.',
      });
      return;
    }

    const usernameInput = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const passwordInput = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!usernameInput || !passwordInput) {
      res.status(400).json({error: 'Username dan kata sandi wajib diisi.'});
      return;
    }

    const verification = verifyPasswordAgainstConfig(usernameInput, passwordInput);
    if (!verification.valid) {
      recordFailedAttempt(clientKey);
      res.status(401).json({error: 'Username atau kata sandi salah.'});
      return;
    }

    clearFailedAttempts(clientKey);
    const token = issueSession(verification.username);
    res.json({
      token,
      username: verification.username,
      envOverride: Boolean(envCred),
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const active = getValidSession(req);
    if (active) {
      sessions.delete(active.token);
    }
    res.json({ok: true});
  });

  app.post('/api/admin/change-credentials', (req: Request, res: Response) => {
    const active = getValidSession(req);
    if (!active) {
      res.status(401).json({error: 'Sesi admin tidak valid. Silakan masuk kembali.'});
      return;
    }

    if (getEnvCredentials()) {
      res.status(403).json({
        error: 'Kredensial dikunci oleh konfigurasi server (ADMIN_USERNAME / ADMIN_PASSWORD). Ubah melalui Settings → Secrets.',
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername = validateUsername(req.body?.newUsername);
    const newPassword = validatePassword(req.body?.newPassword);

    if (!currentPassword) {
      res.status(400).json({error: 'Kata sandi saat ini wajib diisi.'});
      return;
    }

    const currentCheck = verifyPasswordAgainstConfig(active.session.username, currentPassword);
    if (!currentCheck.valid) {
      res.status(401).json({error: 'Kata sandi saat ini tidak sesuai.'});
      return;
    }

    if (!newUsername) {
      res.status(400).json({
        error: 'Username baru harus 3–40 karakter (huruf, angka, titik, garis bawah, atau strip).',
      });
      return;
    }

    if (!newPassword) {
      res.status(400).json({error: 'Kata sandi baru minimal 6 karakter.'});
      return;
    }

    const stored = loadStoredCredential();
    const nowIso = new Date().toISOString();
    const {salt, hash} = hashPassword(newPassword);

    try {
      saveStoredCredential(
        {
          username: newUsername,
          salt,
          passwordHash: hash,
          createdAt: stored?.createdAt ?? nowIso,
          updatedAt: nowIso,
        },
        false
      );
    } catch {
      res.status(500).json({error: 'Gagal memperbarui kredensial admin.'});
      return;
    }

    // Revoke previous sessions and issue a fresh token for the updated username
    sessions.clear();
    const token = issueSession(newUsername);
    res.json({token, username: newUsername});
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'Endpoint tidak ditemukan.'});
  });

  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nexus Media server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
