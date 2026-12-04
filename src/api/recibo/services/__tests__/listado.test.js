const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboServiceFactory = require('../../../../../dist/src/api/recibo/services/recibo.js').default;

const { setGlobalStrapi, RECIBO_UID } = require('./harness.js');

test('listado aplica filtros y consulta recibos con las relaciones necesarias', async (t) => {
  const result = { results: [{ documentId: 'recibo-doc' }], pagination: { page: 2, total: 1 } };
  let received;
  const desde = new Date('2026-11-01T00:00:00');
  const hasta = new Date('2026-12-01T00:00:00');
  const strapi = {
    db: {
      query: (uid) => ({
        findPage: async (params) => {
          assert.equal(uid, RECIBO_UID);
          received = params;
          return result;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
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
      movimiento: {
        populate: { cuenta: true, user: { select: ['id', 'firstname', 'lastname', 'email'] } },
      },
    },
  });
});

// listado
// test('Sin filtros, filtros parciales y cuenta con rango de fechas', () => {});
// test('Paginación y page size', () => {});
// test('`populate` del movimiento y sus relaciones de cuenta/usuario', () => {});
// test('Errores de consulta', () => {});

