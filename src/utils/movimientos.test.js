const { test } = require('node:test');
const assert = require('node:assert/strict');
const { listadoDetalle } = require('../../dist/src/utils/movimientos.js');

test('listadoDetalle aplica filtros antes de paginar y conserva relaciones', async () => {
  let received;
  const expected = { results: [{ documentId: 'uno' }], pagination: { total: 11, page: 2, pageCount: 2 } };
  global.strapi = { db: { query: (uid) => {
    assert.equal(uid, 'api::pago.pago');
    return { findPage: (params) => { received = params; return expected; } };
  } } };
  const desde = new Date('2024-01-01T00:00:00');
  const hasta = new Date('2024-02-01T00:00:00');
  assert.equal(await listadoDetalle('api::pago.pago', 2, { proveedor: true }, { cuenta: 'abc', desde, hasta }), expected);
  assert.deepEqual(received.where, { movimiento: { cuenta: { documentId: 'abc' }, date: { $gte: desde, $lt: hasta } } });
  assert.equal(received.page, 2);
  assert.equal(received.pageSize, 10);
  assert.equal(received.populate.proveedor, true);
  assert.equal(received.populate.movimiento.populate.cuenta, true);
  assert.ok(received.populate.movimiento.populate.user);
  await listadoDetalle('api::pago.pago', 1, {}, { desde });
  assert.deepEqual(received.where, { movimiento: { date: { $gte: desde } } });
  await listadoDetalle('api::pago.pago', 1, {}, { hasta });
  assert.deepEqual(received.where, { movimiento: { date: { $lt: hasta } } });
  await listadoDetalle('api::pago.pago', 1, {});
  assert.deepEqual(received.where, {});
  delete global.strapi;
});

test('los cinco controladores transmiten filtros y preservan la respuesta', async () => {
  for (const nombre of ['recibo', 'pago', 'correccion', 'aporte', 'espontaneo']) {
    const uid = `api::${nombre}.${nombre}`;
    const controllerFactory = require(`../../dist/src/api/${nombre}/controllers/${nombre}.js`).default;
    const serviceFactory = require(`../../dist/src/api/${nombre}/services/${nombre}.js`).default;
    const resultado = { results: [], pagination: { page: 2, total: 0, pageCount: 0 } };
    let received;
    const strapi = {
      contentType: () => ({}),
      db: { query: (queryUid) => {
        assert.equal(queryUid, uid);
        return { findPage: (params) => { received = params; return resultado; } };
      } },
      service: (serviceUid) => {
        assert.equal(serviceUid, uid);
        return service;
      },
    };
    global.strapi = strapi;
    const service = serviceFactory({ strapi });
    const controller = controllerFactory({ strapi });
    const ctx = { query: { page: '2', cuenta: 'abc', desde: '2024-01-01', hasta: '2024-01-31' } };
    await controller.listado(ctx);
    assert.equal(ctx.body, resultado, nombre);
    assert.equal(received.page, 2, nombre);
    assert.equal(received.where.movimiento.cuenta.documentId, 'abc', nombre);
    const fecha = nombre === 'correccion' ? received.where.date : received.where.movimiento.date;
    assert.equal(fecha.$gte.getTime(), new Date('2024-01-01T00:00:00').getTime(), nombre);
    assert.equal(fecha.$lt.getTime(), new Date('2024-02-01T00:00:00').getTime(), nombre);
    assert.deepEqual(received.orderBy, nombre === 'correccion' ? { date: 'desc' } : { movimiento: { date: 'desc' } }, nombre);
    await controller.listado({ query: { orden: 'asc' } });
    assert.deepEqual(received.orderBy, nombre === 'correccion' ? { date: 'asc' } : { movimiento: { date: 'asc' } }, nombre);
    const sinFiltros = { query: {} };
    await controller.listado(sinFiltros);
    assert.deepEqual(received.where, {}, nombre);
    await assert.rejects(() => controller.listado({ query: { desde: '2024-02-30' } }), /fecha válida/);
  }
  delete global.strapi;
});
