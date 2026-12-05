const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboServiceFactory = require('../../../../../dist/src/api/recibo/services/recibo.js').default;

const { setGlobalStrapi, CUENTA_UID, MOVIMIENTO_UID, RECIBO_UID, POPULATE } = require('./harness.js');

test('el esquema de recibo no almacena fecha ni bloqueo propios', () => {
  const recibo = require('../../content-types/recibo/schema.json');
  const movimiento = require('../../../movimiento/content-types/movimiento/schema.json');
  assert.equal(Object.hasOwn(recibo.attributes, 'date'), false);
  assert.equal(Object.hasOwn(recibo.attributes, 'bloqueado'), false);
  assert.equal(movimiento.attributes.date.required, true);
  assert.equal(movimiento.attributes.bloqueado.type, 'boolean');
});

test('registrar crea un movimiento HABER y el recibo en una transacción', async (t) => {
  const cuenta = { id: 4, documentId: 'cuenta-doc' };
  const calls = { queries: [], transaction: 0, movement: null, recibo: null };
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === CUENTA_UID) return cuenta;
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transaction += 1;
        return callback();
      },
    },
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return {
        create: async (params) => {
          calls.movement = params;
          return { documentId: 'mov-doc' };
        },
      };
    },
    documents: (uid) => ({
      create: async (params) => {
        assert.equal(uid, RECIBO_UID);
        calls.recibo = params;
        return { documentId: 'recibo-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = reciboServiceFactory({ strapi });
  const result = await service.registrar({
    nroComprobante: '  R-123  ',
    date: '2026-11-27T12:00:00.000Z',
    description: '  Donación recibida  ',
    amount: '125.50',
    cuenta: 'cuenta-doc',
  }, { id: 17 });

  assert.deepEqual(result, { documentId: 'recibo-doc' });
  assert.equal(calls.transaction, 1);
  assert.deepEqual(calls.queries, [
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
  ]);
  assert.deepEqual(calls.movement, {
    data: {
      date: '2026-11-27T12:00:00.000Z',
      type: 'HABER',
      amount: 125.5,
      currency: 'ARS',
      cuenta: cuenta.id,
      user: 17,
    },
  });
  assert.deepEqual(calls.recibo, {
    data: {
      description: 'Donación recibida',
      nroComprobante: 'R-123',
      movimiento: 'mov-doc',
    },
    populate: POPULATE,
  });
  assert.equal(Object.hasOwn(calls.recibo.data, 'date'), false);
  assert.equal(Object.hasOwn(calls.recibo.data, 'bloqueado'), false);
});

test('registrar rechaza comprobante, usuario, fecha, importe o cuenta inválidos', async (t) => {
  const validBody = {
    nroComprobante: 'R-456',
    date: '2026-11-27T12:00:00.000Z',
    amount: 50,
    cuenta: 'cuenta-doc',
  };
  const scenarios = [
    { name: 'comprobante faltante', body: { ...validBody, nroComprobante: '  ' }, user: { id: 17 }, error: /nroComprobante es obligatorio/ },
    { name: 'usuario faltante', body: validBody, user: undefined, error: /Usuario no autenticado/ },
    { name: 'fecha inválida', body: { ...validBody, date: 'no-es-fecha' }, user: { id: 17 }, error: /date es obligatoria/ },
    { name: 'importe inválido', body: { ...validBody, amount: 0 }, user: { id: 17 }, error: /amount debe ser mayor a cero/ },
    { name: 'cuenta faltante', body: { ...validBody, cuenta: undefined }, user: { id: 17 }, error: /cuenta es obligatoria/ },
    { name: 'cuenta inexistente', body: validBody, user: { id: 17 }, accountMissing: true, error: /cuenta no existe/ },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      const calls = { movementCreates: 0, reciboCreates: 0 };
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === CUENTA_UID) return scenario.accountMissing ? null : { id: 4 };
              throw new Error(`Unexpected query: ${uid}`);
            },
          }),
          transaction: async (callback) => callback(),
        },
        service: () => ({
          create: async () => {
            calls.movementCreates += 1;
            return { documentId: 'mov-doc' };
          },
        }),
        documents: () => ({
          create: async () => {
            calls.reciboCreates += 1;
            return { documentId: 'recibo-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = reciboServiceFactory({ strapi });
      await assert.rejects(() => service.registrar(scenario.body, scenario.user), scenario.error);
      assert.equal(calls.movementCreates, 0);
      assert.equal(calls.reciboCreates, 0);
    });
  }
});

// registrar
// test('Comprobante obligatorio y trim de comprobante/descripción', () => {});
// test('Usuario ausente, cuenta faltante/inexistente, importe cero/negativo/no numérico y fecha faltante/inválida', () => {});
// test('Referencias de cuenta por `id` y `documentId`', () => {});
// test('Verificar transacción, payload del movimiento, payload del recibo, populate y propagación de errores', () => {});
// test('Fallos al crear movimiento o recibo sin dejar un recibo parcial', () => {});
