/**
 * Encrypted BYOK Credential Vault (AES-256-GCM at rest).
 *
 * Security Guarantees:
 * - Reads master key ONLY from server env `AI_CREDENTIAL_ENCRYPTION_KEY`.
 * - Never embeds a hardcoded static secret. When env var is absent in local/test
 *   previews, generates a random ephemeral 256-bit key in process memory and marks
 *   records as non-persistent (`aes_256_gcm_ephemeral_local`).
 * - Generates random 12-byte IV per record + GCM authentication tag.
 * - Never exposes raw API keys in responses, errors, or logs; returns last-4 fingerprint only.
 */

import crypto from 'node:crypto';

export interface EncryptedSecretEnvelope {
  ciphertextB64: string;
  ivB64: string;
  authTagB64: string;
  keyFingerprintLast4: string;
  encryptionMode: 'aes_256_gcm_env' | 'aes_256_gcm_ephemeral_local';
  persistentAcrossRestarts: boolean;
}

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

function resolveVaultKey(): {
  key: Buffer;
  mode: 'aes_256_gcm_env' | 'aes_256_gcm_ephemeral_local';
  persistent: boolean;
} {
  const configured = process.env.AI_CREDENTIAL_ENCRYPTION_KEY?.trim() ?? '';
  if (configured.length >= 16) {
    // Derive exact 256-bit key via SHA-256 so hex, base64, or passphrase formats work cleanly.
    const derived = crypto.createHash('sha256').update(configured, 'utf8').digest();
    return { key: derived, mode: 'aes_256_gcm_env', persistent: true };
  }
  return {
    key: EPHEMERAL_FALLBACK_KEY,
    mode: 'aes_256_gcm_ephemeral_local',
    persistent: false,
  };
}

export function extractSafeKeyLast4(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length <= 4) return '****';
  return `••••${trimmed.slice(-4)}`;
}

export function encryptApiKeySecret(
  rawKey: string,
  ownerAad: string,
): EncryptedSecretEnvelope {
  const cleaned = rawKey.trim();
  if (cleaned.length < 10 || cleaned.length > 512) {
    throw new Error('INVALID_KEY_LENGTH');
  }
  const { key, mode, persistent } = resolveVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(ownerAad, 'utf8'));
  const encrypted = Buffer.concat([cipher.update(cleaned, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertextB64: encrypted.toString('base64'),
    ivB64: iv.toString('base64'),
    authTagB64: authTag.toString('base64'),
    keyFingerprintLast4: extractSafeKeyLast4(cleaned),
    encryptionMode: mode,
    persistentAcrossRestarts: persistent,
  };
}

export function decryptApiKeySecret(
  envelope: EncryptedSecretEnvelope,
  ownerAad: string,
): string {
  const { key } = resolveVaultKey();
  const iv = Buffer.from(envelope.ivB64, 'base64');
  const authTag = Buffer.from(envelope.authTagB64, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertextB64, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(ownerAad, 'utf8'));
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Redacts potential API keys or bearer tokens from any upstream error message
 * before returning summaries to UI or writing metadata logs.
 */
export function redactSecretsFromText(input: string, knownSecrets: string[] = []): string {
  let out = input || '';
  for (const s of knownSecrets) {
    if (s && s.length >= 6) {
      out = out.split(s).join('[REDACTED]');
    }
  }
  // Redact common key prefixes safely
  out = out.replace(/\b(AIza[0-9A-Za-z\-_]{12,}|sk-[0-9A-Za-z\-_]{12,}|sk-ant-[0-9A-Za-z\-_]{12,})\b/g, '[REDACTED]');
  out = out.replace(/Bearer\s+[0-9A-Za-z\-_.]{12,}/gi, 'Bearer [REDACTED]');
  return out.slice(0, 240);
}
