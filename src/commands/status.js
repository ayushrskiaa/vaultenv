import chalk from 'chalk';
import { vaultExists, listSecrets, paths } from '../lib/vault.js';
import { hasSessionKey, getSessionKey } from '../lib/keyring.js';
import { readLog } from '../lib/audit.js';

export async function statusCommand() {
  console.log(chalk.bold('\n🔐 Vault Status\n'));

  if (!vaultExists()) {
    console.log(`  ${chalk.red('✗')} Vault not initialised`);
    console.log(chalk.gray('    Run: vault init\n'));
    return;
  }

  const unlocked = await hasSessionKey();
  const statusIcon = unlocked ? chalk.green('✓') : chalk.red('✗');
  const statusText = unlocked ? chalk.green('Unlocked (OS Keyring session active)') : chalk.red('Locked');

  console.log(`  Location   ${chalk.gray(paths.VAULT_FILE)}`);
  console.log(`  Status     ${statusIcon} ${statusText}`);

  if (unlocked) {
    try {
      const masterKey = await getSessionKey();
      const secrets = listSecrets(masterKey);
      console.log(`  Secrets    ${chalk.cyan(secrets.length)} registered`);

      const logs = readLog();
      const lastRun = [...logs].reverse().find((e) => e.action === 'vault_run');
      if (lastRun) {
        const when = new Date(lastRun.timestamp).toLocaleString();
        console.log(`  Last run   ${chalk.gray(when + ' — ' + lastRun.command)}`);
      }
    } catch {
      console.log(`  Secrets    ${chalk.gray('(could not read — vault may be corrupt)')}`);
    }
  }

  console.log();
}
