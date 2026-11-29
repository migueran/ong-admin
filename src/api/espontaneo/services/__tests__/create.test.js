const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoServiceFactory = require('../../../../../dist/src/api/espontaneo/services/espontaneo.js').default;

const { setGlobalStrapi, MOVIMIENTO_UID } = require('./harness.js');

/* test('create acepta solo un movimiento HABER sin detalle previo antes de crear el espontáneo', async (t) => {
  const movement = { id: 42, documentId: 'movimiento-doc', type: 'HABER' };
  const calls = { queries: [], created: null };
  const detailUids = [
    ESPONTANEO_UID,
    'api::aporte.aporte',
    'api::recibo.recibo',
    'api::pago.pago',
    'api::correccion.correccion',
  ];
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          return uid === MOVIMIENTO_UID ? movement : null;
        },
      }),
    },
    documents: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        create: async (params) => {
          calls.created = params;
          return { documentId: 'espontaneo-doc' };
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const data = { movimiento: movement.documentId, description: 'Donativo' };
  const result = await service.create({ data });

  assert.deepEqual(result, { documentId: 'espontaneo-doc' });
  assert.deepEqual(calls.queries, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: movement.documentId } } },
    ...detailUids.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
  assert.deepEqual(calls.created, { status: 'published', data });
}); */

test('create rechaza movimientos inexistentes, DEBE o ya asociados', async (t) => {
  const cases = [
    {
      name: 'movimiento inexistente',
      movement: null,
      duplicate: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento DEBE',
      movement: { id: 42, documentId: 'movimiento-doc', type: 'DEBE' },
      duplicate: null,
      error: /El movimiento debe ser de tipo HABER/,
    },
    {
      name: 'movimiento asociado a otro detalle',
      movement: { id: 42, documentId: 'movimiento-doc', type: 'HABER' },
      duplicate: 'api::pago.pago',
      error: /El movimiento ya está asociado a otro detalle/,
    },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      let documentCreates = 0;
      const strapi = {
        contentType: (uid) => ({ kind: 'collectionType', uid }),
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === MOVIMIENTO_UID) return scenario.movement;
              if (uid === scenario.duplicate) return { id: 99 };
              return null;
            },
          }),
        },
        documents: () => ({
          create: async () => {
            documentCreates += 1;
            return { documentId: 'espontaneo-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = espontaneoServiceFactory({ strapi });
      await assert.rejects(
        service.create({ data: { movimiento: 'movimiento-doc' } }),
        scenario.error
      );
      assert.equal(documentCreates, 0);
    });
  }
});