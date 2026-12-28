const CREDENTIAL_KEY = 'global_infosoft_admin_cred_v1';

export interface StoredAdminCredential {
  email: string;
  saltHex: string;
  hashHex: string;
  iterations: number;
  createdAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveHashHex(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

export function loadAdminCredential(): StoredAdminCredential | null {
  try {
    const raw = localStorage.getItem(CREDENTIAL_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (!parsed.email || !parsed.saltHex || !parsed.hashHex || !parsed.iterations) {
      return null;
    }
    return parsed as StoredAdminCredential;
  } catch {
    return null;
  }
}

export async function saveAdminCredential(
  email: string,
  password: string
): Promise<StoredAdminCredential> {
  const normalizedEmail = email.trim().toLowerCase();
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const iterations = 120000;
  const hashHex = await deriveHashHex(password, salt, iterations);
  const record: StoredAdminCredential = {
    email: normalizedEmail,
    saltHex: bytesToHex(salt),
    hashHex,
    iterations,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  localStorage.setItem(CREDENTIAL_KEY, JSON.stringify(record));
  return record;
}

export async function verifyAdminCredential(
  email: string,
  password: string
): Promise<{ ok: boolean; record: StoredAdminCredential | null }> {
  const record = loadAdminCredential();
  if (!record) return { ok: false, record: null };
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== record.email) {
    return { ok: false, record };
  }
  const salt = hexToBytes(record.saltHex);
  const candidateHex = await deriveHashHex(password, salt, record.iterations);
  return { ok: constantTimeEqual(candidateHex, record.hashHex), record };
}

export function clearAdminCredential(): void {
  try {
    localStorage.removeItem(CREDENTIAL_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Neutralize spreadsheet formula injection when exporting user-entered cells to CSV.
 */
function csvCell(value: string | number | boolean | undefined | null): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | undefined | null)[][]
): void {
  const lines = [
    headers.map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
