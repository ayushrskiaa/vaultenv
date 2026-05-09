import inquirer from 'inquirer';
import chalk from 'chalk';
import { vaultExists, loadConfig, loadVault } from '../lib/vault.js';
import { deriveSessionKey, storeSessionKey, hasSessionKey } from '../lib/keyring.js';

export async function unlockCommand() {
  if (!vaultExists()) {
    console.error(chalk.red('\n✗ Vault not initialised. Run: vault init\n'));
    process.exit(1);
  }

  if (await hasSessionKey()) {
    console.log(chalk.green('\n✓ Vault is already unlocked.\n'));
    return;
  }

  const { password } = await inquirer.prompt([
    {
      type: 'password',
      name: 'password',
      message: 'Master password:',
      mask: '*',
    },
  ]);

  const config = loadConfig();
  const masterKey = deriveSessionKey(password, config.salt);

  try {
    // Verify the password is correct BEFORE storing anything in the keyring
    loadVault(masterKey);
  } catch {
    console.error(chalk.red('\n✗ Incorrect password.\n'));
    process.exit(1);
  }

  // Password verified — now safe to store in OS keyring
  await storeSessionKey(masterKey);
  console.log(chalk.green('\n✓ Vault unlocked. Session active until machine shuts down.\n'));
}
