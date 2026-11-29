const { test } = require('node:test');
const assert = require('node:assert/strict');
const movimientoServiceFactory = require('../../../../../dist/src/api/movimiento/services/movimiento.js').default;

const { setGlobalStrapi, mockCoreCreate, CUENTA_UID, MOVIMIENTO_UID } = require('./harness.js');

test('create crea un movimiento HABER en transacción y suma al saldo previo', async (t) => {
  const cuenta = { id: 4, documentId: 'cuenta-doc' };
  const calls = { queries: [], transactions: 0, create: null };
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === CUENTA_UID) return cuenta;
          if (uid === MOVIMIENTO_UID) return { id: 7, saldo: '10.10' };
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transactions += 1;
        return callback();
      },
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    calls.create = params;
    return { documentId: 'movimiento-doc' };
  });

  const params = {
    status: 'published',
    data: {
      date: '2026-11-27',
      type: 'HABER',
      amount: '2.25',
      currency: 'ARS',
      cuenta: 'cuenta-doc',
    },
  };
  const result = await service.create(params);

  assert.deepEqual(result, { documentId: 'movimiento-doc' });
  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.queries, [
    { uid: CUENTA_UID, params: { where: { documentId: 'cuenta-doc' } } },
    { uid: MOVIMIENTO_UID, params: { where: { cuenta: { id: cuenta.id } }, orderBy: { id: 'desc' } } },
  ]);
  assert.deepEqual(calls.create, {
    ...params,
    data: { ...params.data, saldo: 12.35 },
  });
});

test('create crea un movimiento DEBE restando del saldo inicial cero', async (t) => {
  const cuenta = { id: 5, documentId: 'cuenta-5' };
  let created;
  const strapi = {
    db: {
      query: (uid) => ({
        findOne: async () => uid === CUENTA_UID ? cuenta : null,
      }),
      transaction: async (callback) => callback(),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  mockCoreCreate(t, service, async (params) => {
    created = params;
    return { id: 12 };
  });

  const result = await service.create({
    data: {
      date: '2026-11-27',
      type: 'DEBE',
      amount: 15.5,
      cuenta: cuenta.id,
    },
  });

  assert.deepEqual(result, { id: 12 });
  assert.equal(created.data.saldo, -15.5);
});

test('create rechaza datos inválidos y cuentas inexistentes sin crear el movimiento', async (t) => {
  const validData = { date: '2026-11-27', type: 'HABER', amount: 10, cuenta: 'cuenta-doc' };
  const cases = [
    { name: 'importe cero', data: { ...validData, amount: 0 }, error: /amount debe ser mayor a cero/ },
    { name: 'importe negativo', data: { ...validData, amount: -1 }, error: /amount debe ser mayor a cero/ },
    { name: 'importe no numérico', data: { ...validData, amount: 'no-numérico' }, error: /amount debe ser mayor a cero/ },
    { name: 'tipo inválido', data: { ...validData, type: 'TRANSFERENCIA' }, error: /type debe ser DEBE o HABER/ },
    { name: 'cuenta faltante', data: { ...validData, cuenta: undefined }, error: /cuenta es obligatoria/ },
    { name: 'cuenta inexistente', data: validData, accountMissing: true, error: /cuenta no existe/ },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      let transactions = 0;
      let coreCreateCalls = 0;
      const strapi = {
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === CUENTA_UID) return scenario.accountMissing ? null : { id: 4 };
              throw new Error(`Unexpected query: ${uid}`);
            },
          }),
          transaction: async (callback) => {
            transactions += 1;
            return callback();
          },
        },
      };
      setGlobalStrapi(t, strapi);

      const service = movimientoServiceFactory({ strapi });
      mockCoreCreate(t, service, async () => {
        coreCreateCalls += 1;
      });

      await assert.rejects(() => service.create({ data: scenario.data }), scenario.error);
      assert.equal(coreCreateCalls, 0);
      assert.equal(transactions, scenario.accountMissing ? 1 : 0);
    });
  }
});

// create
// test('`HABER` suma y `DEBE` resta; saldo inicial cero y redondeo a dos decimales', () => {});
// test('Montos válidos como número y string; valores cero, negativos, no numéricos y vacíos', () => {});
// test('Tipos distintos de `DEBE`/`HABER`; cuenta requerida, referencias por `documentId` o por `id`, y cuenta inexistente', () => {});
// test('Verifica lookup del último movimiento, transacción, parámetros originales y saldo enviado a `super.create`', () => {});
// test('Propagación de errores al consultar cuenta, último movimiento o al crear', () => {});
// test('Llamadas concurrentes para verificar que `enCola` evita cálculos de saldo sobre un mismo valor previo', () => {});
