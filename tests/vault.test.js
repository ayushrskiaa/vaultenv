import assert from 'assert/strict';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { generateSalt, deriveKey } from '../src/lib/crypto.js';

// Point the vault at a temp directory so tests never touch the real vault
const TEST_HOME = join(tmpdir(), `svault-test-${process.pid}`);
process.env.HOME = TEST_HOME;
process.env.USERPROFILE = TEST_HOME;

// Import vault AFTER env is patched so paths resolve to TEST_HOME
const {
  initVault, loadVault, setSecret, getSecret, deleteSecret,
  listSecrets, getAllSecretValues, secretExists, vaultExists,
} = await import('../src/lib/vault.js');

describe('vault lifecycle', () => {
  let masterKey;

  before(() => {
    mkdirSync(TEST_HOME, { recursive: true });
    ({ masterKey } = initVault('test-pass'));
  });

  after(() => {
    rmSync(TEST_HOME, { recursive: true, force: true });
  });

  it('creates vault.encrypted and config.json on init', () => {
    assert.ok(existsSync(join(TEST_HOME, '.secure-vault', 'vault.encrypted')));
    assert.ok(existsSync(join(TEST_HOME, '.secure-vault', 'config.json')));
  });

  it('vaultExists returns true after init', () => {
    assert.ok(vaultExists());
  });

  it('loads an empty vault after init', () => {
    const vault = loadVault(masterKey);
    assert.deepEqual(vault.secrets, {});
  });

  it('sets and retrieves a secret', () => {
    setSecret(masterKey, 'STRIPE_KEY', 'sk_live_xxxx', 'api_key');
    const s = getSecret(masterKey, 'STRIPE_KEY');
    assert.equal(s.value, 'sk_live_xxxx');
    assert.equal(s.type, 'api_key');
    assert.ok(s.hint);
    assert.ok(s.created);
  });

  it('hint never contains the full secret value', () => {
    const s = getSecret(masterKey, 'STRIPE_KEY');
    assert.ok(!s.hint.includes('sk_live_xxxx'));
  });

  it('listSecrets returns name + hint but no value field', () => {
    const list = listSecrets(masterKey);
    assert.equal(list.length, 1);
    assert.equal(list[0].name, 'STRIPE_KEY');
    assert.ok(!('value' in list[0]));
  });

  it('secretExists returns true for a registered key', () => {
    assert.ok(secretExists(masterKey, 'STRIPE_KEY'));
  });

  it('secretExists returns false for an unknown key', () => {
    assert.ok(!secretExists(masterKey, 'GHOST'));
  });

  it('getAllSecretValues returns the real plain value', () => {
    const all = getAllSecretValues(masterKey);
    assert.equal(all['STRIPE_KEY'], 'sk_live_xxxx');
  });

  it('deletes a secret', () => {
    setSecret(masterKey, 'TO_DELETE', 'temp');
    deleteSecret(masterKey, 'TO_DELETE');
    assert.ok(!secretExists(masterKey, 'TO_DELETE'));
  });

  it('getSecret returns null for a missing key', () => {
    assert.equal(getSecret(masterKey, 'GHOST'), null);
  });

  it('rotating a secret updates value and hint', () => {
    setSecret(masterKey, 'STRIPE_KEY', 'sk_live_newval', 'api_key');
    const s = getSecret(masterKey, 'STRIPE_KEY');
    assert.equal(s.value, 'sk_live_newval');
    assert.ok(s.hint.endsWith('wval'));
  });

  it('throws when decrypting with a wrong key', () => {
    const wrongKey = deriveKey('wrong', generateSalt());
    assert.throws(() => loadVault(wrongKey));
  });
});
