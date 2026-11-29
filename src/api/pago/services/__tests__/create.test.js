const { test } = require('node:test');
const assert = require('node:assert/strict');
const pagoServiceFactory = require('../../../../../dist/src/api/pago/services/pago.js').default;

const { setGlobalStrapi, mockCoreCreate, MOVIMIENTO_UID, DETALLE_UIDS } = require('./harness.js');

test('create acepta un movimiento DEBE sin detalle previo', async (t) => {
  const movement = { id: 21, documentId: 'mov-doc', type: 'DEBE' };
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

  const service = pagoServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    created = params;
    return { documentId: 'pago-doc' };
  });
  const params = { data: { movimiento: 'mov-doc', nroComprobante: 'F-100' } };

  const result = await service.create(params);

  assert.deepEqual(result, { documentId: 'pago-doc' });
  assert.equal(created, params);
  assert.deepEqual(calls, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: 'mov-doc' } } },
    ...DETALLE_UIDS.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
});

test('create rechaza referencia, tipo o asociación inválidos', async (t) => {
  const scenarios = [
    { name: 'movimiento obligatorio', data: {}, movement: null, error: /movimiento es obligatorio/ },
    {
      name: 'movimiento inexistente',
      data: { movimiento: 'mov-doc' },
      movement: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento no es DEBE',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'HABER' },
      error: /El movimiento debe ser de tipo DEBE/,
    },
    {
      name: 'movimiento ya asociado',
      data: { movimiento: 'mov-doc' },
      movement: { id: 21, type: 'DEBE' },
      duplicateUid: 'api::recibo.recibo',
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

      const service = pagoServiceFactory({ strapi });
      mockCoreCreate(t, service, async () => {
        coreCreateCalls += 1;
      });

      await assert.rejects(() => service.create({ data: scenario.data }), scenario.error);
      assert.equal(coreCreateCalls, 0);
    });
  }
});

// create
// test('Referencia al movimiento por `documentId` y por `id`; referencia faltante o movimiento inexistente', async (t) => {});
// test('Rechazo de tipo distinto de `DEBE`', async (t) => {});
// test('Comprobación de asociación previa en cada tipo de detalle: aporte, espontáneo, recibo, pago y corrección', async (t) => {});
// test('Verificar que `super.create` no se llama en los rechazos y que los errores de Strapi se propagan', async (t) => {});
