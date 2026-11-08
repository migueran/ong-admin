const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

test('el listado envía página y filtros opcionales a la ruta existente', async () => {
  const calls = [];
  const source = fs.readFileSync(require.resolve('./api.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  const fakeRequire = (name) => {
    assert.equal(name, '@strapi/strapi/admin');
    return { useFetchClient: () => ({
      get: async (url) => { calls.push(url); return { data: { results: [], pagination: {} } }; },
    }) };
  };
  new Function('require', 'module', 'exports', code)(fakeRequire, module, module.exports);
  const api = module.exports.useMovimientosApi('recibos');
  await api.list(2, { cuenta: 'id /+', desde: '2024-01-01', hasta: '2024-01-31' });
  await api.list(1, { cuenta: module.exports.TODAS, desde: '', hasta: '' });
  assert.equal(calls[0], '/ong/recibos?cuenta=id%20%2F%2B&desde=2024-01-01&hasta=2024-01-31&page=2');
  assert.equal(calls[1], '/ong/recibos?page=1');
});
