const { test } = require('node:test');
const assert = require('node:assert/strict');
const correccionServiceFactory = require('../../../../../dist/src/api/correccion/services/correccion.js').default;

const { setGlobalStrapi, makeCreateStrapi, DETALLE_UIDS } = require('./harness');

test('create acepta movimientos del tipo indicado, distintos y sin detalle previo', async (t) => {
  const movimiento = { id: 19, documentId: 'movimiento-doc', type: 'DEBE' };
  const corregido = { id: 20, documentId: 'corregido-doc', type: 'HABER' };
  const { calls, strapi } = makeCreateStrapi({
    movements: {
      [movimiento.documentId]: movimiento,
      [corregido.documentId]: corregido,
    },
  });
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  const data = {
    type: 'DEBE',
    movimiento: movimiento.documentId,
    movimientoCorregido: corregido.documentId,
  };
  const result = await service.create({ data });

  assert.deepEqual(result, { documentId: 'correccion-doc' });
  assert.deepEqual(calls.creates, [{ status: 'published', data }]);
  assert.deepEqual(
    calls.queries.filter(({ uid }) => DETALLE_UIDS.includes(uid)).map(({ uid }) => uid),
    DETALLE_UIDS
  );
});

test('create rechaza tipo inválido, movimientos incompatibles o repetidos antes de crear la corrección', async (t) => {
  const movement = { id: 19, documentId: 'movimiento-doc', type: 'DEBE' };
  const corrected = { id: 20, documentId: 'corregido-doc', type: 'HABER' };
  const cases = [
    {
      name: 'tipo inválido',
      data: { type: 'OTRO', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /type debe ser DEBE o HABER/,
      movements: {},
    },
    {
      name: 'movimiento de tipo incorrecto',
      data: { type: 'HABER', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /El movimiento debe ser de tipo HABER/,
      movements: { [movement.documentId]: movement },
    },
    {
      name: 'movimiento corregido inexistente',
      data: { type: 'DEBE', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /movimientoCorregido no existe/,
      movements: { [movement.documentId]: movement },
    },
    {
      name: 'mismo movimiento en ambos campos',
      data: { type: 'DEBE', movimiento: movement.documentId, movimientoCorregido: movement.documentId },
      error: /movimientoCorregido debe ser distinto/,
      movements: { [movement.documentId]: movement },
    },
    {
      name: 'movimiento ya asociado a un detalle',
      data: { type: 'DEBE', movimiento: movement.documentId, movimientoCorregido: corrected.documentId },
      error: /ya está asociado a otro detalle/,
      movements: { [movement.documentId]: movement, [corrected.documentId]: corrected },
      associated: 'api::pago.pago',
    },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      const { calls, strapi } = makeCreateStrapi(scenario);
      setGlobalStrapi(t, strapi);

      const service = correccionServiceFactory({ strapi });
      await assert.rejects(service.create({ data: scenario.data }), scenario.error);
      assert.deepEqual(calls.creates, []);
    });
  }
});
