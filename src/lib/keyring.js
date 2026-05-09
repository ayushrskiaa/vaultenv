import { deriveKey } from './crypto.js';

const SERVICE = 'secure-vault';
const ACCOUNT = 'master-key';

let keytarModule = null;

async function getKeytar() {
  if (keytarModule) return keytarModule;
  try {
    keytarModule = await import('keytar');
    return keytarModule;
  } catch {
    return null;
  }
}

export async function storeSessionKey(masterKey) {
  const keytar = await getKeytar();
  if (!keytar) return false;
  await keytar.default.setPassword(SERVICE, ACCOUNT, masterKey.toString('hex'));
  return true;
}

export async function getSessionKey() {
  const keytar = await getKeytar();
  if (!keytar) return null;
  const hex = await keytar.default.getPassword(SERVICE, ACCOUNT);
  if (!hex) return null;
  return Buffer.from(hex, 'hex');
}

export async function clearSessionKey() {
  const keytar = await getKeytar();
  if (!keytar) return false;
  return keytar.default.deletePassword(SERVICE, ACCOUNT);
}

export async function hasSessionKey() {
  const key = await getSessionKey();
  return key !== null;
}

// Returns the derived key WITHOUT storing it — caller must verify first, then call storeSessionKey
export function deriveSessionKey(password, salt) {
  return deriveKey(password, salt);
}
