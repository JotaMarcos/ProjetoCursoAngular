import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

/** Mínimo de caracteres do segredo: com base64url, 43 caracteres equivalem a 256 bits. */
export const PERSONAL_DATA_SECRET_MIN_LENGTH = 32;

const VERSION = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Contexto gravado como dado autenticado (AAD): um valor cifrado de uma coluna não serve em outra. */
export type PersonalDataField = 'users.email' | 'users.name';

/**
 * Criptografia de dados pessoais na aplicação (ADR 0020).
 * - AES-256-GCM com IV aleatório de 96 bits por valor (NIST SP 800-38D): confidencialidade e integridade.
 * - HMAC-SHA-256 como índice cego: permite buscar e garantir unicidade do e-mail sem guardá-lo em claro.
 * As duas chaves são derivadas do mesmo segredo por HKDF-SHA-256 (RFC 5869), com rótulos distintos.
 * Formato gravado: v1.<id da chave>.<iv>.<tag>.<texto cifrado>, em base64url.
 */
export class PersonalDataCipher {
  private readonly encryptionKey: Buffer;
  private readonly indexKey: Buffer;

  constructor(secret: string, private readonly keyId = '1') {
    if (secret.length < PERSONAL_DATA_SECRET_MIN_LENGTH) {
      throw new Error(`O segredo de dados pessoais precisa de ao menos ${PERSONAL_DATA_SECRET_MIN_LENGTH} caracteres.`);
    }
    if (!/^[A-Za-z0-9_-]{1,16}$/.test(keyId)) {
      throw new Error('O id da chave de dados pessoais aceita só letras, números, "_" e "-" (até 16).');
    }
    const derive = (label: string) => Buffer.from(hkdfSync('sha256', secret, 'master-bareh', label, 32));
    this.encryptionKey = derive('personal-data-encryption');
    this.indexKey = derive('personal-data-index');
  }

  encrypt(value: string, field: PersonalDataField): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv, { authTagLength: TAG_BYTES });
    cipher.setAAD(Buffer.from(field));
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return [VERSION, this.keyId, iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.');
  }

  /** Lança erro se o valor foi alterado, veio de outra coluna ou foi cifrado com outra chave. */
  decrypt(stored: string, field: PersonalDataField): string {
    const [version, keyId, iv, tag, encrypted, ...rest] = stored.split('.');
    if (version !== VERSION || keyId !== this.keyId || !iv || !tag || encrypted === undefined || rest.length > 0) {
      throw new Error(`Dado pessoal em formato desconhecido ou com chave "${keyId ?? ''}" não configurada.`);
    }
    const decipher = createDecipheriv('aes-256-gcm', this.encryptionKey, Buffer.from(iv, 'base64url'), { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(field));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8');
  }

  /** Índice cego do e-mail: o mesmo e-mail (já normalizado) sempre gera o mesmo valor de 32 bytes. */
  emailIndex(normalizedEmail: string): Buffer {
    return createHmac('sha256', this.indexKey).update(`users.email:${normalizedEmail}`).digest();
  }
}

/** Normalização única do e-mail antes de cifrar ou indexar: sem espaços nas pontas e em minúsculas. */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();
