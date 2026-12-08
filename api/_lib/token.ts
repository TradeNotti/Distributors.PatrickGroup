import { randomBytes } from 'node:crypto';

/** 24 random bytes = 192 bits of entropy, base64url so it's safe to drop
 *  straight into a URL path segment. */
export function generateToken(): string {
  return randomBytes(24).toString('base64url');
}
