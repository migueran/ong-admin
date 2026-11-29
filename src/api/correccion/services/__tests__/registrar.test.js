const { test } = require('node:test');
const assert = require('node:assert/strict');
const correccionServiceFactory = require('../../../../../dist/src/api/correccion/services/correccion.js').default;

const { setGlobalStrapi, CORRECCION_UID, MOVIMIENTO_UID, CUENTA_UID } = require('./harness.js');

test('registrar crea movimiento y corrección en una transacción con tipo, relaciones y descripción normalizada', async (t) => {
  const calls = { queries: [], movement: null, detail: null, transactions: 0 };
  const corrected = { id: 20, documentId: 'corregido-doc' };
  const result = { documentId: 'correccion-doc' };
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === MOVIMIENTO_UID) return corrected;
          if (uid === CUENTA_UID) return { id: 4, documentId: 'cuenta-doc' };
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transactions += 1;
        return callback();
      },
    },
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return {
        create: async (params) => {
          calls.movement = params;
          return { documentId: 'nuevo-movimiento-doc' };
        },
      };
    },
    documents: (uid) => {
      assert.equal(uid, CORRECCION_UID);
      return {
        create: async (params) => {
          calls.detail = params;
          return result;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  const date = '2026-11-25T03:00:00.000Z';
  assert.equal(await service.registrar({
    type: 'HABER',
    movimientoCorregido: corrected.documentId,
    cuenta: 'cuenta-doc',
    amount: 25.5,
    date,
    description: '  Ajuste  ',
  }, { id: 17 }), result);

  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.queries, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: corrected.documentId } } },
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
  ]);
  assert.deepEqual(calls.movement, {
    data: {
      date,
      type: 'HABER',
      amount: 25.5,
      currency: 'ARS',
      cuenta: 4,
      user: 17,
    },
  });
  assert.deepEqual(calls.detail, {
    data: {
      type: 'HABER',
      date,
      description: 'Ajuste',
      movimiento: 'nuevo-movimiento-doc',
      movimientoCorregido: corrected.documentId,
    },
    populate: ['movimiento', 'movimientoCorregido'],
  });
});

test('registrar rechaza tipo inválido o movimiento corregido ausente antes de crear movimientos', async (t) => {
  for (const scenario of [
    { type: 'OTRO', corrected: true, error: /type debe ser DEBE o HABER/ },
    { type: 'DEBE', corrected: false, error: /movimientoCorregido no existe/ },
  ]) {
    await t.test(scenario.error.source, async (t) => {
      let transactions = 0;
      let creates = 0;
      const strapi = {
        contentType: () => ({}),
        db: {
          query: () => ({ findOne: async () => (scenario.corrected ? { id: 20, documentId: 'corregido-doc' } : null) }),
          transaction: async (callback) => {
            transactions += 1;
            return callback();
          },
        },
        service: () => ({ create: async () => { creates += 1; } }),
        documents: () => ({ create: async () => { creates += 1; } }),
      };
      setGlobalStrapi(t, strapi);

      const service = correccionServiceFactory({ strapi });
      await assert.rejects(
        service.registrar({ type: scenario.type, movimientoCorregido: 'corregido-doc' }, { id: 17 }),
        scenario.error
      );
      assert.equal(transactions, 0);
      assert.equal(creates, 0);
    });
  }
});

