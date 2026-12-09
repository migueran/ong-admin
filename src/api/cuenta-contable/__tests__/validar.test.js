const { test } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../../../dist/src/index.js').default;

const CUENTA_UID = 'api::cuenta-contable.cuenta-contable';
const cuentaRaiz = {
  id: 1,
  documentId: 'cuenta-raiz',
  codigo: '1',
  nombre: 'Activo',
  parent: null,
  level: 1,
  naturaleza: 'DEUDORA',
  typeCuenta: 'ACTIVO',
  isAttributable: false,
  bloqueado: false,
  currency: 'ARS',
};

function middlewarePara(cuentas) {
  let middleware;
  const strapi = {
    server: { routes: () => {} },
    db: {
      query: (uid) => {
        assert.equal(uid, CUENTA_UID);
        return { findMany: async () => cuentas };
      },
    },
    documents: { use: (fn) => { middleware = fn; } },
  };
  app.register({ strapi });
  return middleware;
}

test('el middleware de documentos delega create, update y delete de CuentaContable', async () => {
  const acciones = ['create', 'update', 'delete'];

  for (const action of acciones) {
    const middleware = middlewarePara(action === 'create' ? [] : [cuentaRaiz]);
    const data = action === 'create'
      ? {
          codigo: '2', nombre: 'Pasivo', naturaleza: 'ACREEDORA',
          typeCuenta: 'PASIVO', currency: 'ARS', level: 99,
        }
      : { nombre: 'Activo actualizado' };
    const context = {
      uid: CUENTA_UID,
      action,
      params: { documentId: 'cuenta-raiz', data },
    };
    let continuo = false;

    await middleware(context, async () => {
      continuo = true;
      if (action !== 'delete') assert.equal(context.params.data.level, 1);
      return 'continuado';
    });

    assert.equal(continuo, true);
  }
});
