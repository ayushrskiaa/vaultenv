import inquirer from 'inquirer';
import chalk from 'chalk';
import { setSecret, secretExists } from '../lib/vault.js';
import { log } from '../lib/audit.js';
import { requireUnlockedVault } from '../lib/guards.js';

const VALID_TYPES = ['api_key', 'credential', 'token', 'generic'];

export async function setCommand(name, value, options) {
  const masterKey = await requireUnlockedVault();

  const type = options.type && VALID_TYPES.includes(options.type) ? options.type : 'generic';

  const exists = secretExists(masterKey, name);

  if (exists) {
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: chalk.yellow(`⚠  "${name}" already exists. What would you like to do?`),
        choices: [
          { name: 'Overwrite with new value', value: 'overwrite' },
          { name: 'Save under a different name', value: 'rename' },
          { name: 'Cancel', value: 'cancel' },
        ],
      },
    ]);

    if (action === 'cancel') {
      console.log(chalk.gray('\n  Cancelled.\n'));
      return;
    }

    if (action === 'rename') {
      const { newName } = await inquirer.prompt([
        {
          type: 'input',
          name: 'newName',
          message: 'Enter new name:',
          validate: (v) => v.trim().length > 0 || 'Name cannot be empty',
        },
      ]);
      name = newName.trim().toUpperCase().replace(/\s+/g, '_');
    }
  }

  setSecret(masterKey, name, value, type);
  log({ action: 'secret_set', key: name, type });

  console.log(chalk.green(`\n✓ "${name}" registered in vault.\n`));
}
