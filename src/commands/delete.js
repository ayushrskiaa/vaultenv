import inquirer from 'inquirer';
import chalk from 'chalk';
import { deleteSecret, secretExists } from '../lib/vault.js';
import { log } from '../lib/audit.js';
import { requireUnlockedVault } from '../lib/guards.js';

export async function deleteCommand(name) {
  const masterKey = await requireUnlockedVault();

  if (!secretExists(masterKey, name)) {
    console.error(chalk.red(`\n✗ No secret found with name "${name}"\n`));
    process.exit(1);
  }

  const { confirmed } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirmed',
      message: chalk.yellow(`Delete "${name}"? This cannot be undone.`),
      default: false,
    },
  ]);

  if (!confirmed) {
    console.log(chalk.gray('\n  Cancelled.\n'));
    return;
  }

  deleteSecret(masterKey, name);
  log({ action: 'secret_delete', key: name });

  console.log(chalk.green(`\n✓ "${name}" deleted from vault.\n`));
}
