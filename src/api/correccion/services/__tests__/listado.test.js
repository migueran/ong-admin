const { test } = require('node:test');
const assert = require('node:assert/strict');
const correccionServiceFactory = require('../../../../../dist/src/api/correccion/services/correccion.js').default;

const { setGlobalStrapi, makeCreateStrapi, CORRECCION_UID, MOVIMIENTO_UID } = require('./harness.js');

test('listado pasa filtros, página y populate de movimiento corregido al helper de listado', async (t) => {
  const expected = { results: [{ documentId: 'correccion-doc' }], pagination: { page: 2 } };
  let received;
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => {
        assert.equal(uid, CORRECCION_UID);
        return { findPage: async (params) => { received = params; return expected; } };
      },
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  const desde = new Date('2026-01-01T00:00:00.000Z');
  const hasta = new Date('2026-02-01T00:00:00.000Z');
  assert.equal(await service.listado(2, { cuenta: 'cuenta-doc', desde, hasta }), expected);
  assert.deepEqual(received.where, {
    movimiento: { cuenta: { documentId: 'cuenta-doc' } },
    date: { $gte: desde, $lt: hasta },
  });
  assert.deepEqual(received.orderBy, { date: 'desc' });
  assert.equal(received.page, 2);
  assert.deepEqual(received.populate.movimientoCorregido, { populate: { cuenta: true } });
});

test('movimientos devuelve hasta 200 movimientos recientes con sus cuentas', async (t) => {
  const expected = [{ documentId: 'movimiento-doc' }];
  let received;
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => {
        assert.equal(uid, MOVIMIENTO_UID);
        return { findMany: async (params) => { received = params; return expected; } };
      },
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  assert.equal(await service.movimientos(), expected);
  assert.deepEqual(received, {
    orderBy: { date: 'desc' },
    limit: 200,
    populate: { cuenta: true },
  });
});

