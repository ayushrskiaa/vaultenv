import chalk from 'chalk';
import { listSecrets } from '../lib/vault.js';
import { requireUnlockedVault } from '../lib/guards.js';

export async function listCommand() {
  const masterKey = await requireUnlockedVault();
  const secrets = listSecrets(masterKey);

  if (secrets.length === 0) {
    console.log(chalk.yellow('\n  No secrets registered yet.'));
    console.log(chalk.gray('  Run: vault set MY_API_KEY "your-secret"\n'));
    return;
  }

  const nameW = Math.max(8, ...secrets.map((s) => s.name.length)) + 2;
  const hintW = Math.max(6, ...secrets.map((s) => s.hint.length)) + 2;
  const typeW = Math.max(6, ...secrets.map((s) => s.type.length)) + 2;

  const header = [
    chalk.bold('KEY NAME'.padEnd(nameW)),
    chalk.bold('HINT'.padEnd(hintW)),
    chalk.bold('TYPE'.padEnd(typeW)),
    chalk.bold('REGISTERED'),
  ].join('  ');

  const divider = '-'.repeat(nameW + hintW + typeW + 20);

  console.log(`\n${header}`);
  console.log(chalk.gray(divider));

  for (const s of secrets) {
    const date = new Date(s.created).toISOString().slice(0, 10);
    console.log(
      [
        chalk.cyan(s.name.padEnd(nameW)),
        chalk.gray(s.hint.padEnd(hintW)),
        chalk.yellow(s.type.padEnd(typeW)),
        chalk.gray(date),
      ].join('  ')
    );
  }

  console.log(chalk.gray(`\n  ${secrets.length} secret(s) registered.\n`));
}
