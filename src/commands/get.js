import chalk from 'chalk';
import { getSecret } from '../lib/vault.js';
import { requireUnlockedVault } from '../lib/guards.js';

export async function getCommand(name) {
  const masterKey = await requireUnlockedVault();
  const secret = getSecret(masterKey, name);

  if (!secret) {
    console.error(chalk.red(`\n✗ No secret found with name "${name}"\n`));
    console.log(chalk.gray('  Run vault list to see all registered secrets.\n'));
    process.exit(1);
  }

  console.log(`\n  ${chalk.cyan(name)}  =  ${chalk.gray(secret.hint)}`);
  console.log(chalk.gray(`  Type: ${secret.type}  |  Registered: ${new Date(secret.created).toISOString().slice(0, 10)}\n`));
}
