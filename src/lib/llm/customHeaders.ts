import { ValidationError } from '@/lib/errors';

export type CustomHeaders = Record<string, string>;

export const MAX_CUSTOM_HEADERS = 10;

const HEADER_NAME_RE = /^[A-Za-z0-9-]+$/;
const CONTROL_CHAR_RE = /[\r\n\0]/;
const FORBIDDEN_HEADERS = new Set([
  'host',
  'content-length',
  'transfer-encoding',
  'connection',
  'cookie',
  'accept-encoding',
]);
const SENSITIVE_HEADER_NAME_RE = /secret|token|key|pass|auth/i;

/**
 * Validates and normalizes optional custom HTTP headers supplied for a provider.
 * Returns `null` when empty. Rejects forbidden hop-by-hop/internal headers and CR/LF injection.
 */
export function parseCustomHeaders(raw: unknown): CustomHeaders | null {
  if (raw === null || raw === undefined) return null;

  let entries: [string, unknown][];
  if (Array.isArray(raw)) {
    entries = raw.map((item) => {
      if (!item || typeof item !== 'object') {
        throw new ValidationError('Format custom header tidak valid');
      }
      const pair = item as { name?: unknown; value?: unknown };
      if (typeof pair.name !== 'string') {
        throw new ValidationError('Nama custom header harus berupa teks');
      }
      return [pair.name, pair.value];
    });
  } else if (typeof raw === 'object') {
    entries = Object.entries(raw as Record<string, unknown>);
  } else {
    throw new ValidationError('Custom headers harus berupa objek key-value');
  }

  const out: CustomHeaders = {};
  const seenLower = new Set<string>();

  for (const [rawName, rawVal] of entries) {
    const name = rawName.trim();
    const valStr = typeof rawVal === 'string' ? rawVal.trim() : '';
    if (!name && !valStr) continue;
    if (!name) {
      throw new ValidationError('Nama header tidak boleh kosong');
    }
    if (name.length > 64 || !HEADER_NAME_RE.test(name) || CONTROL_CHAR_RE.test(name)) {
      throw new ValidationError(`Nama header tidak valid: "${name}"`);
    }
    const lower = name.toLowerCase();
    if (FORBIDDEN_HEADERS.has(lower) || lower.startsWith('x-rancang-')) {
      throw new ValidationError(`Header "${name}" tidak diizinkan untuk custom override`);
    }
    if (typeof rawVal !== 'string' || valStr.length === 0) {
      throw new ValidationError(`Nilai untuk header "${name}" tidak boleh kosong`);
    }
    if (valStr.length > 2000 || CONTROL_CHAR_RE.test(valStr)) {
      throw new ValidationError(`Nilai header "${name}" tidak valid atau terlalu panjang`);
    }
    if (seenLower.has(lower)) {
      throw new ValidationError(`Duplikat nama header: "${name}"`);
    }
    seenLower.add(lower);
    out[name] = valStr;
    if (Object.keys(out).length > MAX_CUSTOM_HEADERS) {
      throw new ValidationError(`Maksimal ${MAX_CUSTOM_HEADERS} custom header per koneksi`);
    }
  }

  return Object.keys(out).length > 0 ? out : null;
}

/**
 * Safely parses stored or transported JSON into validated CustomHeaders.
 * Returns `null` when empty or malformed (unless `strict` is true).
 */
export function parseCustomHeadersJson(
  raw: string | null | undefined,
  opts?: { strict?: boolean },
): CustomHeaders | null {
  if (!raw || !raw.trim()) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    if (opts?.strict) {
      throw new ValidationError('JSON custom headers tidak valid');
    }
    return null;
  }
  try {
    return parseCustomHeaders(parsed);
  } catch (err) {
    if (opts?.strict) throw err;
    return null;
  }
}

export function serializeCustomHeaders(headers: CustomHeaders | null | undefined): string | null {
  if (!headers || Object.keys(headers).length === 0) return null;
  return JSON.stringify(headers);
}

/**
 * Masks sensitive header values (keys/tokens/secrets/auth) for public UI responses,
 * while keeping non-secret metadata headers (HTTP-Referer, X-Title, OpenAI-Organization, etc.) readable.
 */
export function maskCustomHeadersForPublic(
  headers: CustomHeaders | null | undefined,
): CustomHeaders | null {
  if (!headers) return null;
  const entries = Object.entries(headers);
  if (entries.length === 0) return null;

  const masked: CustomHeaders = {};
  for (const [name, val] of entries) {
    if (SENSITIVE_HEADER_NAME_RE.test(name)) {
      const trimmed = val.trim();
      masked[name] = trimmed.length <= 4 ? '••••' : `····${trimmed.slice(-4)}`;
    } else {
      masked[name] = val;
    }
  }
  return masked;
}
