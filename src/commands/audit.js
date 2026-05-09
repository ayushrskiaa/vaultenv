import chalk from 'chalk';
import { readLog, formatLogEntry } from '../lib/audit.js';
import { vaultExists } from '../lib/vault.js';

export function auditCommand(options) {
  if (!vaultExists()) {
    console.error(chalk.red('\n✗ Vault not initialised. Run: vault init\n'));
    process.exit(1);
  }

  const tail = options.tail ? parseInt(options.tail, 10) : 0;
  const entries = readLog(tail);

  if (entries.length === 0) {
    console.log(chalk.yellow('\n  No audit entries yet.\n'));
    return;
  }

  const header = [
    chalk.bold('TIMESTAMP'.padEnd(22)),
    chalk.bold('ACTION'.padEnd(18)),
    chalk.bold('DETAIL'),
  ].join('  ');

  console.log(`\n${header}`);
  console.log(chalk.gray('-'.repeat(72)));

  for (const entry of entries) {
    const time = new Date(entry.timestamp).toLocaleString().padEnd(22);
    const action = entry.action.padEnd(18);
    const detail = buildDetail(entry);
    console.log(`${chalk.gray(time)}  ${chalk.cyan(action)}  ${detail}`);
  }

  console.log(chalk.gray(`\n  ${entries.length} entry/entries shown.\n`));
}

function buildDetail(entry) {
  switch (entry.action) {
    case 'vault_init':     return chalk.gray('vault created');
    case 'secret_set':     return `key: ${chalk.cyan(entry.key)}  type: ${chalk.yellow(entry.type)}`;
    case 'secret_delete':  return `key: ${chalk.red(entry.key)}`;
    case 'secret_rotate':  return `key: ${chalk.cyan(entry.key)}`;
    case 'vault_run':      return `${chalk.white(entry.command)}  ${chalk.gray('(' + entry.secretCount + ' secrets injected)')}`;
    case 'vault_lock':     return chalk.gray(`trigger: ${entry.trigger}`);
    case 'vault_populate': return chalk.gray(`registered: ${entry.registered}  skipped: ${entry.skipped}`);
    default:               return chalk.gray(JSON.stringify(entry));
  }
}
