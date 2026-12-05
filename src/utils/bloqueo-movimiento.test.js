const { test } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../../dist/src/index.js').default;

test('la ruta administrativa de edición de espontáneos requiere autenticación', () => {
  let routes;
  app.register({ strapi: {
    server: { routes: (config) => { routes = config.routes; } },
    documents: { use: () => {} },
  } });
  const route = routes.find((r) => r.method === 'PUT' && r.path === '/espontaneos/:documentId');
  assert.equal(route.handler, 'espontaneo.update');
  assert.deepEqual(route.config.policies, ['admin::isAuthenticatedAdmin']);
});

test('la ruta administrativa de edición de pagos requiere autenticación', () => {
  let routes;
  app.register({ strapi: {
    server: { routes: (config) => { routes = config.routes; } },
    documents: { use: () => {} },
  } });
  const route = routes.find((r) => r.method === 'PUT' && r.path === '/pagos/:documentId');
  assert.equal(route.handler, 'pago.update');
  assert.deepEqual(route.config.policies, ['admin::isAuthenticatedAdmin']);
});

test('la ruta administrativa de edición de recibos requiere autenticación', () => {
  let routes;
  app.register({ strapi: {
    server: { routes: (config) => { routes = config.routes; } },
    documents: { use: () => {} },
  } });
  const route = routes.find((r) => r.method === 'PUT' && r.path === '/recibos/:documentId');
  assert.equal(route.handler, 'recibo.update');
  assert.deepEqual(route.config.policies, ['admin::isAuthenticatedAdmin']);
});

function middlewareFor(existing) {
  let middleware;
  const strapi = {
    server: { routes: () => {} },
    documents: { use: (fn) => { middleware = fn; } },
    db: {
      query: () => ({ findOne: async () => existing }),
      transaction: async (fn) => fn(),
    },
  };
  app.register({ strapi });
  return middleware;
}

test('el middleware impide modificar o desbloquear un movimiento bloqueado', async () => {
  const middleware = middlewareFor({ bloqueado: true });
  for (const data of [{ date: '2026-01-01' }, { bloqueado: false }]) {
    await assert.rejects(middleware({
      uid: 'api::movimiento.movimiento', action: 'update',
      params: { documentId: 'mov', data },
    }, () => { throw new Error('No debe actualizar'); }), /bloque/);
  }
});

test('el bloqueo no se modifica manualmente, pero se permiten cambios en movimientos no bloqueados', async () => {
  const middleware = middlewareFor({ bloqueado: false });
  for (const action of ['create', 'update']) {
    await assert.rejects(middleware({
      uid: 'api::movimiento.movimiento', action,
      params: { documentId: 'mov', data: { bloqueado: true } },
    }, () => { throw new Error('No debe guardar'); }), /balances/);
  }
  assert.equal(await middleware({
    uid: 'api::movimiento.movimiento', action: 'update',
    params: { documentId: 'mov', data: { date: '2026-01-01', bloqueado: false } },
  }, () => 'ok'), 'ok');
  assert.equal(await middleware({
    uid: 'api::movimiento.movimiento', action: 'create',
    params: { data: { bloqueado: false } },
  }, () => 'ok'), 'ok');
});

test('el middleware de aporte consulta el bloqueo del movimiento para editar y eliminar', async () => {
  const middleware = middlewareFor({ movimiento: { bloqueado: true } });
  for (const action of ['update', 'delete']) {
    await assert.rejects(middleware({
      uid: 'api::aporte.aporte', action,
      params: { documentId: 'aporte', data: { description: 'nuevo' } },
    }, () => { throw new Error('No debe guardar'); }), /bloqueado/);
  }
  const editable = middlewareFor({ movimiento: { bloqueado: false } });
  assert.equal(await editable({
    uid: 'api::aporte.aporte', action: 'update',
    params: { documentId: 'aporte', data: { description: 'nuevo' } },
  }, () => 'ok'), 'ok');
  await assert.rejects(editable({
    uid: 'api::aporte.aporte', action: 'update',
    params: { documentId: 'aporte', data: { bloqueado: true } },
  }, () => 'ok'), /balances/);
});

test('recibos, pagos, espontáneos y correcciones dependen del bloqueo de su movimiento', async () => {
  for (const tipo of ['recibo', 'pago', 'espontaneo', 'correccion']) {
    const uid = `api::${tipo}.${tipo}`;
    const blocked = middlewareFor({ movimiento: { bloqueado: true } });
    for (const action of ['update', 'delete']) {
      await assert.rejects(blocked({
        uid, action, params: { documentId: 'doc', data: { description: 'nuevo' } },
      }, () => { throw new Error('No debe guardar'); }), /bloqueado/, tipo);
    }

    const editable = middlewareFor({ movimiento: { bloqueado: false }, bloqueado: true });
    assert.equal(await editable({
      uid, action: 'update', params: { documentId: 'doc', data: { description: 'nuevo' } },
    }, () => 'ok'), 'ok', tipo);
    await assert.rejects(editable({
      uid, action: 'update', params: { documentId: 'doc', data: { bloqueado: false } },
    }, () => 'ok'), /balances/, tipo);
  }
});

test('un proveedor no hereda ni puede modificar el antiguo bloqueo', async () => {
  const middleware = middlewareFor({ bloqueado: true });
  assert.equal(await middleware({
    uid: 'api::proveedor.proveedor', action: 'update',
    params: { documentId: 'prov', data: { name: 'Nuevo' } },
  }, () => 'ok'), 'ok');
  await assert.rejects(middleware({
    uid: 'api::proveedor.proveedor', action: 'update',
    params: { documentId: 'prov', data: { bloqueado: true } },
  }, () => 'ok'), /balances/);
});

test('el middleware admite proveedor y comprobante de un pago desbloqueado, pero no campos ajenos', async () => {
  const editable = middlewareFor({ movimiento: { bloqueado: false } });
  assert.equal(await editable({
    uid: 'api::pago.pago', action: 'update',
    params: { documentId: 'pago', data: { proveedor: 'prov', nroComprobante: 'F1', description: 'Pago' } },
  }, () => 'ok'), 'ok');
  for (const data of [{ proveedorNuevo: { name: 'Nuevo' } }, { movimiento: 'otro' }, { nro_comprobante: 'F2' }]) {
    await assert.rejects(editable({
      uid: 'api::pago.pago', action: 'update', params: { documentId: 'pago', data },
    }, () => 'ok'), /Solo se puede modificar/);
  }
});

test('el middleware admite comprobante de un recibo desbloqueado, pero no campos ajenos', async () => {
  const editable = middlewareFor({ movimiento: { bloqueado: false } });
  assert.equal(await editable({
    uid: 'api::recibo.recibo', action: 'update',
    params: { documentId: 'recibo', data: { nroComprobante: 'R1', description: 'Recibo' } },
  }, () => 'ok'), 'ok');
  for (const data of [{ movimiento: 'otro' }, { nro_comprobante: 'R2' }, { aportante: 'Alguien' }]) {
    await assert.rejects(editable({
      uid: 'api::recibo.recibo', action: 'update', params: { documentId: 'recibo', data },
    }, () => 'ok'), /Solo se puede modificar/);
  }
});
