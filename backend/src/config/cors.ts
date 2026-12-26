import type { CorsOptions } from 'cors';

const DEV_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3002',
  'http://127.0.0.1:3002',
];

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

/** Collects allowed browser origins from environment configuration and dev defaults. */
export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const rawLists = [
    process.env.CORS_ALLOWED_ORIGINS,
    process.env.GYM_OWNER_APP_URL,
    process.env.SUPERADMIN_APP_URL,
    process.env.USER_APP_URL,
    process.env.FRONTEND_URL,
  ];

  for (const entry of rawLists) {
    if (!entry) continue;
    for (const item of entry.split(',')) {
      const normalized = normalizeOrigin(item);
      if (normalized) origins.add(normalized);
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    for (const devOrigin of DEV_ORIGINS) {
      origins.add(devOrigin);
    }
  }

  return origins;
}

/**
 * Validates incoming CORS origins.
 * Native mobile clients (Flutter Dio / Socket.IO) and server-side proxy calls omit Origin.
 */
export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (getAllowedOrigins().has(normalized)) return true;

  if (
    process.env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
  ) {
    return true;
  }

  return false;
}

export const expressCorsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      const err: Error & { status?: number } = new Error('Not allowed by CORS');
      err.status = 403;
      callback(err);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
