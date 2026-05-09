import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { setSecret, secretExists } from '../lib/vault.js';
import { log } from '../lib/audit.js';
import { requireUnlockedVault } from '../lib/guards.js';

const DEFAULT_TEMPLATE = join(process.cwd(), '.vault-template.json');

export async function populateCommand(options) {
  const masterKey = await requireUnlockedVault();

  const templatePath = options.template || DEFAULT_TEMPLATE;

  if (!existsSync(templatePath)) {
    console.error(chalk.red(`\n✗ Template not found: ${templatePath}`));
    console.error(chalk.gray('  Create a .vault-template.json in your project root.\n'));
    process.exit(1);
  }

  let template;
  try {
    template = JSON.parse(readFileSync(templatePath, 'utf8'));
  } catch {
    console.error(chalk.red('\n✗ Invalid .vault-template.json — must be valid JSON.\n'));
    process.exit(1);
  }

  const entries = Object.entries(template);
  if (entries.length === 0) {
    console.log(chalk.yellow('\n  Template is empty — nothing to populate.\n'));
    return;
  }

  console.log(chalk.bold(`\n📋 Populating vault from template (${entries.length} keys)\n`));

  let registered = 0;
  let skipped = 0;

  for (let i = 0; i < entries.length; i++) {
    const [name, meta] = entries[i];
    const description = meta.description || '';
    const type = meta.type || 'generic';
    const exists = secretExists(masterKey, name);

    console.log(chalk.bold(`[${i + 1}/${entries.length}] ${name}`));
    if (description) console.log(chalk.gray(`      ${description}`));

    if (exists) {
      console.log(chalk.yellow('      Status: Already registered'));

      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: '      Already exists. What would you like to do?',
          choices: [
            { name: 'Overwrite', value: 'overwrite' },
            { name: 'Save under a different name', value: 'rename' },
            { name: 'Skip', value: 'skip' },
          ],
        },
      ]);

      if (action === 'skip') {
        console.log(chalk.gray('      ⟳ Skipped\n'));
        skipped++;
        continue;
      }

      if (action === 'rename') {
        const { newName } = await inquirer.prompt([
          {
            type: 'input',
            name: 'newName',
            message: '      Enter new name:',
            validate: (v) => v.trim().length > 0 || 'Name cannot be empty',
          },
        ]);
        const finalName = newName.trim().toUpperCase().replace(/\s+/g, '_');
        const { value } = await promptValue(finalName);
        setSecret(masterKey, finalName, value, type);
        console.log(chalk.green(`      ✓ Registered as "${finalName}"\n`));
        registered++;
        continue;
      }
    } else {
      console.log(chalk.gray('      Status: Not registered'));
    }

    const { value } = await promptValue(name);
    setSecret(masterKey, name, value, type);
    console.log(chalk.green(`      ✓ Registered\n`));
    registered++;
  }

  log({ action: 'vault_populate', registered, skipped });

  console.log(chalk.bold(`\nDone. ${chalk.green(registered + ' registered')}, ${chalk.gray(skipped + ' skipped')}.`));
  console.log(chalk.cyan('\nRun: vault run -- node app.js\n'));
}

async function promptValue(name) {
  return inquirer.prompt([
    {
      type: 'password',
      name: 'value',
      message: `      Enter value for ${chalk.cyan(name)}:`,
      mask: '*',
      validate: (v) => v.trim().length > 0 || 'Value cannot be empty',
    },
  ]);
}
