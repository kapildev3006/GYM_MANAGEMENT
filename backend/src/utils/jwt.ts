import jwt from 'jsonwebtoken';

/** Returns the configured JWT signing secret or throws if missing. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  return secret;
}

/** Signs a 30-day authentication JWT using the configured secret. */
export function signAuthToken(id: string): string {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '30d',
  });
}

/** Signs a short-lived JWT scoped specifically for Socket.IO handshake auth. */
export function signSocketToken(id: string, actor: 'user' | 'member' = 'user'): string {
  return jwt.sign({ id, actor, purpose: 'socket' }, getJwtSecret(), {
    expiresIn: '1h',
  });
}
