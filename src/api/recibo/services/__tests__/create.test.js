const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboServiceFactory = require('../../../../../dist/src/api/recibo/services/recibo.js').default;

const { setGlobalStrapi, mockCoreCreate, MOVIMIENTO_UID, DETALLE_UIDS } = require('./harness.js');

test('create acepta un movimiento HABER sin detalle previo', async (t) => {
  const movement = { id: 21, documentId: 'mov-doc', type: 'HABER' };
  const calls = [];
  let created;
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.push({ uid, params });
          return uid === MOVIMIENTO_UID ? movement : null;
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    created = params;
    return { documentId: 'recibo-doc' };
  });
  const params = { data: { movimiento: 'mov-doc', nroComprobante: 'R-100' } };

  const result = await service.create(params);

  assert.deepEqual(result, { documentId: 'recibo-doc' });
  assert.equal(created, params);
  assert.deepEqual(calls, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: 'mov-doc' } } },
    ...DETALLE_UIDS.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
});

test('create rechaza referencias, tipo o asociaciones inválidas', async (t) => {
  const scenarios = [
    { name: 'movimiento obligatorio', data: {}, movement: null, error: /movimiento es obligatorio/ },
    {
      name: 'movimiento inexistente',
      data: { movimiento: 'mov-doc' },
      movement: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento no es HABER',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'DEBE' },
      error: /El movimiento debe ser de tipo HABER/,
    },
    {
      name: 'movimiento ya asociado',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'HABER' },
      duplicateUid: 'api::pago.pago',
      error: /El movimiento ya está asociado a otro detalle/,
    },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      let coreCreateCalls = 0;
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === MOVIMIENTO_UID) return scenario.movement;
              if (uid === scenario.duplicateUid) return { id: 99 };
              return null;
            },
          }),
        },
      };
      setGlobalStrapi(t, strapi);

      const service = reciboServiceFactory({ strapi });
      mockCoreCreate(t, service, async () => {
        coreCreateCalls += 1;
      });

      await assert.rejects(() => service.create({ data: scenario.data }), scenario.error);
      assert.equal(coreCreateCalls, 0);
    });
  }
});

// create
// test('Referencia al movimiento por `documentId` o `id`; referencia faltante y movimiento inexistente', () => {});
// test('Rechazo de tipo distinto de `HABER`', () => {});
// test('Movimiento asociado previamente a cada tipo de detalle', () => {});
// test('Verificar que la creación base no ocurra ante errores y que sus errores se propaguen', () => {});
