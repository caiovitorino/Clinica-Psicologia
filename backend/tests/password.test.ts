import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { comparePassword, hashPassword } from '../src/services/password';

test('hashPassword gera bcrypt e comparePassword valida a senha', async () => {
  const hash = await hashPassword('SenhaDeTeste@123');

  assert.match(hash, /^\$2[aby]\$\d{2}\$/);
  assert.equal(await comparePassword('SenhaDeTeste@123', hash), true);
  assert.equal(await comparePassword('senha-errada', hash), false);
});

test('hash no formato do seed ($2b$) é aceito pela comparação', () => {
  const hash = bcrypt.hashSync('SenhaDeTeste@123', 10).replace(/^\$2a\$/, '$2b$');

  assert.match(hash, /^\$2b\$10\$/);
  assert.equal(bcrypt.compareSync('SenhaDeTeste@123', hash), true);
});
