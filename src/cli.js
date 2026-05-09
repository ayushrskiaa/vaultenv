import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init.js';
import { unlockCommand } from './commands/unlock.js';
import { setCommand } from './commands/set.js';
import { getCommand } from './commands/get.js';
import { listCommand } from './commands/list.js';
import { deleteCommand } from './commands/delete.js';
import { rotateCommand } from './commands/rotate.js';
import { runCommand } from './commands/run.js';
import { populateCommand } from './commands/populate.js';
import { lockCommand } from './commands/lock.js';
import { statusCommand } from './commands/status.js';
import { auditCommand } from './commands/audit.js';

const program = new Command();

program
  .name('vault')
  .description('Vaultenv — keep API keys and credentials off your screen')
  .version('1.0.0');

program
  .command('init')
  .description('Initialise a new encrypted vault (first-time setup)')
  .action(wrap(initCommand));

program
  .command('unlock')
  .description('Unlock the vault with your master password')
  .action(wrap(unlockCommand));

program
  .command('lock')
  .description('Lock the vault and clear the session key from OS keyring')
  .action(wrap(lockCommand));

program
  .command('set <name> <value>')
  .description('Register or update a secret in the vault')
  .option('-t, --type <type>', 'Secret type: api_key | credential | token | generic', 'generic')
  .action(wrap(setCommand));

program
  .command('get <name>')
  .description('Show the masked hint for a registered secret')
  .action(wrap(getCommand));

program
  .command('list')
  .description('List all registered secrets (names and masked hints)')
  .action(wrap(listCommand));

program
  .command('delete <name>')
  .description('Permanently delete a secret from the vault')
  .action(wrap(deleteCommand));

program
  .command('rotate <name> <newValue>')
  .description('Update the value of an existing secret')
  .action(wrap(rotateCommand));

program
  .enablePositionalOptions()
  .passThroughOptions();

const runCmd = program
  .command('run')
  .description('Run a command with vault secrets injected as environment variables')
  .helpOption(false)
  .allowUnknownOption(true)
  .passThroughOptions(true);

runCmd.action(wrap(async () => {
  const raw = runCmd.args;
  const args = raw[0] === '--' ? raw.slice(1) : raw;
  await runCommand(args);
}));

program
  .command('populate')
  .description('Interactively populate vault from a .vault-template.json file')
  .option('--template <path>', 'Path to template file', '.vault-template.json')
  .action(wrap(populateCommand));

program
  .command('status')
  .description('Show vault location, lock status, and secret count')
  .action(wrap(statusCommand));

program
  .command('audit')
  .description('Display the local audit log')
  .option('--tail <n>', 'Show only the last N entries')
  .action(wrap(auditCommand));

program.addHelpText('after', `
${chalk.bold('Examples:')}
  $ vault init
  $ vault set STRIPE_API_KEY "sk_live_xxxx" --type api_key
  $ vault list
  $ vault run -- node app.js
  $ vault run -- npm start
  $ vault populate
  $ vault audit --tail 20
  $ vault lock
`);

function wrap(fn) {
  return async (...args) => {
    try {
      await fn(...args);
    } catch (err) {
      console.error(chalk.red(`\n✗ ${err.message}\n`));
      process.exit(1);
    }
  };
}

program.parse();
