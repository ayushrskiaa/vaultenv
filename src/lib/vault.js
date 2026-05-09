import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { encrypt, decrypt, generateSalt, deriveKey, maskValue } from './crypto.js';

const VAULT_DIR = join(homedir(), '.secure-vault');
const VAULT_FILE = join(VAULT_DIR, 'vault.encrypted');
const CONFIG_FILE = join(VAULT_DIR, 'config.json');

export const paths = { VAULT_DIR, VAULT_FILE, CONFIG_FILE };

export function vaultExists() {
  return existsSync(VAULT_FILE) && existsSync(CONFIG_FILE);
}

// Returns the derived master key so the caller can store it in the OS keyring
export function initVault(password) {
  mkdirSync(VAULT_DIR, { recursive: true });

  const salt = generateSalt();
  const masterKey = deriveKey(password, salt);

  const config = { version: '1.0.0', salt, created: new Date().toISOString() };
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');

  saveVault({ secrets: {} }, masterKey);

  return { salt, masterKey };
}

export function loadConfig() {
  if (!existsSync(CONFIG_FILE)) {
    throw new Error('Vault not initialised. Run: vault init');
  }
  return JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
}

export function loadVault(masterKey) {
  if (!existsSync(VAULT_FILE)) {
    throw new Error('Vault not initialised. Run: vault init');
  }
  const ciphertext = readFileSync(VAULT_FILE, 'utf8');
  const plaintext = decrypt(ciphertext, masterKey);
  return JSON.parse(plaintext);
}

export function saveVault(vaultData, masterKey) {
  mkdirSync(VAULT_DIR, { recursive: true });
  const ciphertext = encrypt(JSON.stringify(vaultData, null, 2), masterKey);
  writeFileSync(VAULT_FILE, ciphertext, 'utf8');
}

export function getSecret(masterKey, name) {
  const vault = loadVault(masterKey);
  return vault.secrets[name] ?? null;
}

export function setSecret(masterKey, name, value, type = 'generic') {
  const vault = loadVault(masterKey);
  const now = new Date().toISOString();

  const existing = vault.secrets[name];
  vault.secrets[name] = {
    value,
    type,
    hint: maskValue(value),
    created: existing?.created ?? now,
    updated: now,
  };

  saveVault(vault, masterKey);
  return vault.secrets[name];
}

export function deleteSecret(masterKey, name) {
  const vault = loadVault(masterKey);
  if (!vault.secrets[name]) return false;
  delete vault.secrets[name];
  saveVault(vault, masterKey);
  return true;
}

export function listSecrets(masterKey) {
  const vault = loadVault(masterKey);
  return Object.entries(vault.secrets).map(([name, meta]) => ({
    name,
    hint: meta.hint,
    type: meta.type,
    created: meta.created,
    updated: meta.updated,
  }));
}

export function getAllSecretValues(masterKey) {
  const vault = loadVault(masterKey);
  const result = {};
  for (const [name, meta] of Object.entries(vault.secrets)) {
    result[name] = meta.value;
  }
  return result;
}

export function secretExists(masterKey, name) {
  const vault = loadVault(masterKey);
  return Boolean(vault.secrets[name]);
}
