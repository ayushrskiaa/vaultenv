import chalk from 'chalk';
import { setSecret, getSecret, secretExists } from '../lib/vault.js';
import { log } from '../lib/audit.js';
import { requireUnlockedVault } from '../lib/guards.js';

export async function rotateCommand(name, newValue) {
  const masterKey = await requireUnlockedVault();

  if (!secretExists(masterKey, name)) {
    console.error(chalk.red(`\n✗ No secret found with name "${name}"`));
    console.error(chalk.gray('  Use vault set to register a new secret.\n'));
    process.exit(1);
  }

  const existing = getSecret(masterKey, name);
  setSecret(masterKey, name, newValue, existing.type);
  log({ action: 'secret_rotate', key: name });

  console.log(chalk.green(`\n✓ "${name}" rotated successfully.\n`));
}
