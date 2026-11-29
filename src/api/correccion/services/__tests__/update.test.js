const { test } = require('node:test');
const assert = require('node:assert/strict');
const correccionServiceFactory = require('../../../../../dist/src/api/correccion/services/correccion.js').default;

const { setGlobalStrapi, CORRECCION_UID, MOVIMIENTO_UID, CUENTA_UID } = require('./harness.js');

test('cambiarCuenta transfiere el último movimiento y conserva el detalle', async (t) => {
  const calls = { updates: [], creates: [], deletes: [], transactions: 0 };
  const detalle = {
    id: 31,
    documentId: 'correccion-doc',
    movimiento: {
      id: 19,
      documentId: 'movimiento-original',
      type: 'DEBE',
      amount: 20,
      date: '2026-11-25T03:00:00.000Z',
      currency: 'ARS',
      cuenta: { id: 4 },
      user: { id: 17 },
    },
  };
  const populated = { ...detalle, movimiento: { documentId: 'movimiento-nuevo' } };
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => {
        if (uid === CORRECCION_UID) {
          return {
            findOne: async () => detalle,
            update: async (params) => { calls.updates.push(params); },
          };
        }
        if (uid === CUENTA_UID) {
          return { findOne: async () => ({ id: 8, documentId: 'cuenta-destino' }) };
        }
        if (uid === MOVIMIENTO_UID) {
          return {
            findOne: async ({ where }) => {
              if (where.cuenta.id === 4) return { id: 19 };
              return { id: 12, saldo: 100 };
            },
          };
        }
        throw new Error(`Unexpected query: ${uid}`);
      },
      transaction: async (callback) => {
        calls.transactions += 1;
        return callback();
      },
    },
    documents: (uid) => {
      if (uid === MOVIMIENTO_UID) {
        return {
          create: async (params) => {
            calls.creates.push(params);
            return { id: 92, documentId: 'movimiento-nuevo' };
          },
          delete: async (params) => { calls.deletes.push(params); },
        };
      }
      assert.equal(uid, CORRECCION_UID);
      return { findOne: async (params) => {
        calls.findOne = params;
        return populated;
      } };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = correccionServiceFactory({ strapi });
  assert.equal(await service.cambiarCuenta('correccion-doc', 'cuenta-destino'), populated);

  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.creates, [{
    data: {
      date: detalle.movimiento.date,
      type: 'DEBE',
      amount: 20,
      currency: 'ARS',
      cuenta: 8,
      user: 17,
      saldo: 80,
    },
  }]);
  assert.deepEqual(calls.updates, [{ where: { id: 31 }, data: { movimiento: 92 } }]);
  assert.deepEqual(calls.deletes, [{ documentId: 'movimiento-original' }]);
  assert.deepEqual(calls.findOne, {
    documentId: 'correccion-doc',
    populate: ['movimiento', 'movimientoCorregido'],
  });
});
