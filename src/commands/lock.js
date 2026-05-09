import chalk from 'chalk';
import { clearSessionKey, hasSessionKey } from '../lib/keyring.js';
import { vaultExists } from '../lib/vault.js';
import { log } from '../lib/audit.js';

export async function lockCommand() {
  if (!vaultExists()) {
    console.error(chalk.red('\n✗ Vault not initialised. Run: vault init\n'));
    process.exit(1);
  }

  if (!(await hasSessionKey())) {
    console.log(chalk.gray('\n  Vault is already locked.\n'));
    return;
  }

  await clearSessionKey();
  log({ action: 'vault_lock', trigger: 'manual' });

  console.log(chalk.green('\n✓ Vault locked.'));
  console.log(chalk.gray('  Run vault unlock to restore access.\n'));
}
