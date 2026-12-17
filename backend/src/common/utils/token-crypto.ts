import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

const KNOWN_DEV_SECRETS = new Set([
  'weday_development_fallback_encryption_key_min_32',
  'friday_dev_jwt_secret_change_in_production_32chars',
]);

function deriveKey(): Buffer {
  const envKey = process.env.TOKEN_ENCRYPTION_KEY?.trim();
  const jwtSecret = process.env.JWT_SECRET?.trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const chosen = envKey || jwtSecret;
    if (!chosen || chosen.length < 32 || KNOWN_DEV_SECRETS.has(chosen)) {
      throw new Error(
        'Security configuration error: TOKEN_ENCRYPTION_KEY (>= 32 chars) must be set to a non-default secret in production.',
      );
    }
    return crypto.createHash('sha256').update(chosen, 'utf8').digest();
  }

  const raw = envKey || jwtSecret || 'weday_development_fallback_encryption_key_min_32';
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

/**
 * Encrypts sensitive OAuth access/refresh tokens at rest using AES-256-GCM.
 */
export function encryptToken(plaintext: string): string {
  const key = deriveKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts AES-256-GCM encrypted token strings. Falls back cleanly for legacy plaintext dev strings.
 */
export function decryptToken(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith('enc:v1:')) {
    return stored;
  }

  const parts = stored.split(':');
  if (parts.length !== 5) {
    throw new Error('Malformed encrypted token payload');
  }

  const iv = Buffer.from(parts[2], 'hex');
  const authTag = Buffer.from(parts[3], 'hex');
  const ciphertext = Buffer.from(parts[4], 'hex');

  const key = deriveKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}
