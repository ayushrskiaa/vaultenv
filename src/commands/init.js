import inquirer from 'inquirer';
import chalk from 'chalk';
import { vaultExists, initVault } from '../lib/vault.js';
import { storeSessionKey } from '../lib/keyring.js';
import { log } from '../lib/audit.js';
import { requireNoVault } from '../lib/guards.js';

export async function initCommand() {
  requireNoVault();

  console.log(chalk.bold('\n🔐 Initialising Vaultenv\n'));

  const { password } = await inquirer.prompt([
    {
      type: 'password',
      name: 'password',
      message: 'Set master password:',
      mask: '*',
      validate: (v) => v.length >= 4 || 'Password must be at least 4 characters',
    },
  ]);

  const { confirm } = await inquirer.prompt([
    {
      type: 'password',
      name: 'confirm',
      message: 'Confirm master password:',
      mask: '*',
    },
  ]);

  if (password !== confirm) {
    console.error(chalk.red('\n✗ Passwords do not match. Run vault init again.\n'));
    process.exit(1);
  }

  const { masterKey } = initVault(password);
  await storeSessionKey(masterKey);

  log({ action: 'vault_init' });

  console.log(chalk.green('\n✓ Vault created and unlocked for this session.'));
  console.log(chalk.gray('  Location: ~/.secure-vault/vault.encrypted'));
  console.log(chalk.gray('  Stays unlocked until your machine shuts down.\n'));
  console.log(chalk.cyan('Next steps:'));
  console.log(chalk.cyan('  vault set MY_API_KEY "your-secret-value"'));
  console.log(chalk.cyan('  vault populate   (if you have a .vault-template.json)\n'));
}
