import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';

process.env.DB_HOST = 'localhost';
process.env.DB_USER = 'usuario_teste';
process.env.DB_PASSWORD = 'valor_local_de_teste';
process.env.DB_NAME = 'psicogestao';
process.env.JWT_SECRET = 'segredo_de_teste_com_mais_de_32_caracteres';
process.env.JWT_EXPIRES_IN = '2h';

test('TokenService assina e valida um token', async () => {
  const { tokenService } = await import('../src/services/token');

  const token = tokenService.sign({ sub: 1, perfil_id: 1, perfil: 'administrador' });
  const payload = tokenService.verify(token);

  assert.equal(payload.sub, 1);
  assert.equal(payload.perfil_id, 1);
  assert.equal(payload.perfil, 'administrador');
  assert.ok(payload.exp);
});

test('TokenService rejeita token expirado', async () => {
  const { tokenService } = await import('../src/services/token');

  const expirado = jwt.sign(
    { sub: 1, perfil_id: 1, perfil: 'administrador' },
    process.env.JWT_SECRET as string,
    { expiresIn: '-1s' }
  );

  assert.throws(() => tokenService.verify(expirado), /jwt expired/);
});
