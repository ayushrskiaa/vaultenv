import chalk from 'chalk';
import { vaultExists } from './vault.js';
import { getSessionKey, hasSessionKey } from './keyring.js';

export function requireNoVault() {
  if (vaultExists()) {
    console.error(chalk.red('\n✗ Vault already exists at ~/.secure-vault/'));
    console.error(chalk.gray('  Use vault set to add secrets, or vault status to inspect.\n'));
    process.exit(1);
  }
}

export async function requireUnlockedVault() {
  if (!vaultExists()) {
    console.error(chalk.red('\n✗ Vault not initialised. Run: vault init\n'));
    process.exit(1);
  }

  const masterKey = await getSessionKey();
  if (!masterKey) {
    console.error(chalk.red('\n✗ Vault is locked.'));
    console.error(chalk.gray('  Run: vault unlock\n'));
    process.exit(1);
  }

  return masterKey;
}
