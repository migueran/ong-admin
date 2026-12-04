const { test } = require('node:test');
const assert = require('node:assert/strict');
const pagoServiceFactory = require('../../../../../dist/src/api/pago/services/pago.js').default;

const { setGlobalStrapi, PAGO_UID } = require('./harness.js');

test('listado aplica filtros y consulta los pagos con proveedor poblado', async (t) => {
  const result = { results: [{ documentId: 'pago-doc' }], pagination: { page: 2, total: 1 } };
  let received;
  const desde = new Date('2026-11-01T00:00:00');
  const hasta = new Date('2026-12-01T00:00:00');
  const strapi = {
    db: {
      query: (uid) => ({
        findPage: async (params) => {
          assert.equal(uid, PAGO_UID);
          received = params;
          return result;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = pagoServiceFactory({ strapi });
  const actual = await service.listado(2, { cuenta: 'cuenta-doc', desde, hasta });

  assert.equal(actual, result);
  assert.deepEqual(received, {
    page: 2,
    pageSize: 10,
    where: {
      movimiento: { cuenta: { documentId: 'cuenta-doc' }, date: { $gte: desde, $lt: hasta } },
    },
    orderBy: { movimiento: { date: 'desc' } },
    populate: {
      proveedor: true,
      movimiento: {
        populate: { cuenta: true, user: { select: ['id', 'firstname', 'lastname', 'email'] } },
      },
    },
  });
});

// listado
// test('Cuenta, fechas desde/hasta, ambos filtros y filtros vacíos', async (t) => {});
// test('Orden, page size, relaciones pobladas y propagación de errores', async (t) => {});
// test('Verificar específicamente el `populate` del proveedor', async (t) => {});
