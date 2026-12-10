const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function loadAdminApi(fetchClient) {
  const source = fs.readFileSync(require.resolve('../../api.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  const fakeRequire = (name) => {
    assert.equal(name, '@strapi/strapi/admin');
    return { useFetchClient: () => fetchClient };
  };
  new Function('require', 'module', 'exports', code)(fakeRequire, module, module.exports);
  return module.exports;
}

test('el payload de cuenta contable conecta el padre por documentId y no envía level', () => {
  const apiModule = loadAdminApi({});
  assert.equal(apiModule.UIDS.cuentaContable, 'api::cuenta-contable.cuenta-contable');
  assert.deepEqual(apiModule.cuentaContableListParams(2), {
    page: 2,
    pageSize: 200,
    'populate[0]': 'parent',
  });

  const payload = apiModule.buildCuentaContablePayload({
    codigo: ' 1.2 ',
    nombre: ' Caja ',
    parentDocumentId: 'cuenta-padre',
    naturaleza: 'DEUDORA',
    typeCuenta: 'ACTIVO',
    currency: 'ARS',
    isAttributable: true,
    bloqueado: false,
  });
  assert.deepEqual(payload, {
    codigo: '1.2',
    nombre: 'Caja',
    parent: { set: [{ documentId: 'cuenta-padre' }] },
    naturaleza: 'DEUDORA',
    typeCuenta: 'ACTIVO',
    currency: 'ARS',
    isAttributable: true,
    bloqueado: false,
  });
  assert.equal(Object.hasOwn(payload, 'level'), false);
  assert.throws(
    () => apiModule.buildCuentaContablePayload({
      codigo: '1',
      nombre: '  ',
      parentDocumentId: '',
      naturaleza: 'DEUDORA',
      typeCuenta: 'ACTIVO',
      currency: 'ARS',
      isAttributable: false,
      bloqueado: false,
    }),
    /El nombre es obligatorio/
  );
});

