import assert from 'assert/strict';
import { generateSalt, deriveKey, encrypt, decrypt, maskValue } from '../src/lib/crypto.js';

describe('generateSalt', () => {
  it('returns a 64-char hex string', () => {
    const salt = generateSalt();
    assert.equal(typeof salt, 'string');
    assert.equal(salt.length, 64);
    assert.match(salt, /^[0-9a-f]+$/);
  });

  it('produces unique salts each call', () => {
    assert.notEqual(generateSalt(), generateSalt());
  });
});

describe('deriveKey', () => {
  it('returns a 32-byte Buffer', () => {
    const key = deriveKey('password', generateSalt());
    assert.ok(Buffer.isBuffer(key));
    assert.equal(key.length, 32);
  });

  it('same password + salt always gives same key', () => {
    const salt = generateSalt();
    assert.equal(
      deriveKey('mypassword', salt).toString('hex'),
      deriveKey('mypassword', salt).toString('hex')
    );
  });

  it('different passwords give different keys', () => {
    const salt = generateSalt();
    assert.notEqual(
      deriveKey('password1', salt).toString('hex'),
      deriveKey('password2', salt).toString('hex')
    );
  });

  it('different salts give different keys for same password', () => {
    assert.notEqual(
      deriveKey('password', generateSalt()).toString('hex'),
      deriveKey('password', generateSalt()).toString('hex')
    );
  });
});

describe('encrypt / decrypt', () => {
  const key = deriveKey('test-password', generateSalt());

  it('decrypts back to original plaintext', () => {
    const plain = 'sk_live_super_secret_key_12345';
    assert.equal(decrypt(encrypt(plain, key), key), plain);
  });

  it('handles JSON strings', () => {
    const plain = JSON.stringify({ secrets: { KEY: { value: 'abc' } } });
    assert.equal(decrypt(encrypt(plain, key), key), plain);
  });

  it('produces different ciphertext each call (random IV)', () => {
    const plain = 'same plaintext';
    assert.notEqual(encrypt(plain, key), encrypt(plain, key));
  });

  it('ciphertext is JSON with iv, authTag, data fields', () => {
    const parsed = JSON.parse(encrypt('hello', key));
    assert.ok(parsed.iv);
    assert.ok(parsed.authTag);
    assert.ok(parsed.data);
  });

  it('throws with wrong key', () => {
    const cipher = encrypt('secret', key);
    const wrongKey = deriveKey('wrong-password', generateSalt());
    assert.throws(() => decrypt(cipher, wrongKey));
  });

  it('throws with tampered ciphertext', () => {
    const parsed = JSON.parse(encrypt('secret', key));
    parsed.data = parsed.data.slice(0, -4) + '0000';
    assert.throws(() => decrypt(JSON.stringify(parsed), key));
  });
});

describe('maskValue', () => {
  it('shows last 4 chars masked with asterisks', () => {
    assert.equal(maskValue('sk_live_abcdefgh'), '********efgh');
  });

  it('handles short values', () => {
    assert.equal(maskValue('abc'), '****');
    assert.equal(maskValue(''), '****');
  });

  it('caps mask length at 8 asterisks', () => {
    const masked = maskValue('a_very_long_secret_key_1234');
    assert.match(masked, /^\*{8}.{4}$/);
  });
});
