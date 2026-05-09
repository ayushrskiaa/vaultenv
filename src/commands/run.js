import { spawn } from 'child_process';
import chalk from 'chalk';
import { getAllSecretValues } from '../lib/vault.js';
import { log } from '../lib/audit.js';
import { requireUnlockedVault } from '../lib/guards.js';

export async function runCommand(args) {
  if (args.length === 0) {
    console.error(chalk.red('\n✗ No command provided.'));
    console.error(chalk.gray('  Usage: vault run -- node app.js\n'));
    process.exit(1);
  }

  const masterKey = await requireUnlockedVault();
  const secrets = getAllSecretValues(masterKey);
  const secretCount = Object.keys(secrets).length;

  if (secretCount === 0) {
    console.log(chalk.yellow('\n⚠  No secrets registered. Running without injecting any secrets.'));
    console.log(chalk.gray('  Use vault set MY_KEY "value" to register secrets.\n'));
  }

  const env = {
    ...process.env,
    ...secrets,
  };

  // Wipe the secrets reference before spawning so it's not retained in this scope
  const command = args[0];
  const commandArgs = args.slice(1);

  log({ action: 'vault_run', command: args.join(' '), secretCount });

  const child = spawn(command, commandArgs, {
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  child.on('error', (err) => {
    console.error(chalk.red(`\n✗ Failed to start process: ${err.message}\n`));
    process.exit(1);
  });

  child.on('close', (code) => {
    process.exit(code ?? 0);
  });
}
