const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteServiceFactory = require('../../../../../dist/src/api/aporte/services/aporte.js').default;

const { APORTE_UID, MOVIMIENTO_UID, GRUPO_UID, CUENTA_UID, setGlobalStrapi } = require('./harness.js');

test('registrar crea un movimiento HABER en ARS y lo asocia al aporte dentro de una transacción', async (t) => {
  const calls = { queries: [], movement: null, detail: null, transactions: 0 };
  const grupo = { id: 8, documentId: 'grupo-doc' };
  const cuenta = { id: 4, documentId: 'cuenta-doc' };
  const aporte = { id: 23, documentId: 'aporte-doc' };
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => ({
        findOne: async (params) => {
          calls.queries.push({ uid, params });
          if (uid === GRUPO_UID) return grupo;
          if (uid === CUENTA_UID) return cuenta;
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
          return { documentId: 'movimiento-doc' };
        },
      };
    },
    documents: (uid) => {
      assert.equal(uid, APORTE_UID);
      return {
        create: async (params) => {
          calls.detail = params;
          return aporte;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  const result = await service.registrar({
    grupo: grupo.documentId,
    cuenta: cuenta.documentId,
    amount: 125.5,
    date: '2026-11-25T03:00:00.000Z',
    description: '  Aporte mensual  ',
  }, { id: 17 });

  assert.equal(result, aporte);
  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.queries, [
    { uid: GRUPO_UID, params: { where: { documentId: grupo.documentId } } },
    { uid: CUENTA_UID, params: { where: { documentId: cuenta.documentId } } },
  ]);
  assert.deepEqual(calls.movement, {
    data: {
      date: '2026-11-25T03:00:00.000Z',
      type: 'HABER',
      amount: 125.5,
      currency: 'ARS',
      cuenta: cuenta.id,
      user: 17,
    },
  });
  assert.deepEqual(calls.detail, {
    data: {
      date: '2026-11-25T03:00:00.000Z',
      description: 'Aporte mensual',
      grupo: grupo.documentId,
      movimiento: 'movimiento-doc',
    },
    populate: ['movimiento', 'grupo'],
  });
});

test('registrar rechaza entradas inválidas antes de crear movimientos o detalles', async (t) => {
  const validBody = {
    grupo: 'grupo-doc',
    cuenta: 'cuenta-doc',
    amount: 50,
    date: '2026-11-25T03:00:00.000Z',
  };
  const cases = [
    { name: 'grupo faltante', body: { ...validBody, grupo: undefined }, user: { id: 17 }, error: /grupo es obligatorio/ },
    { name: 'grupo inexistente', body: validBody, user: { id: 17 }, group: null, error: /grupo no existe/ },
    { name: 'cuenta faltante', body: { ...validBody, cuenta: undefined }, user: { id: 17 }, error: /cuenta es obligatoria/ },
    { name: 'cuenta inexistente', body: validBody, user: { id: 17 }, account: null, error: /cuenta no existe/ },
    { name: 'usuario faltante', body: validBody, user: undefined, error: /Usuario no autenticado/ },
    ...[0, -1, 'no-es-numero'].map((amount) => ({
      name: `monto inválido: ${amount}`,
      body: { ...validBody, amount },
      user: { id: 17 },
      error: /amount debe ser mayor a cero/,
    })),
    { name: 'fecha faltante', body: { ...validBody, date: undefined }, user: { id: 17 }, error: /date es obligatoria/ },
    { name: 'fecha inválida', body: { ...validBody, date: 'no-es-fecha' }, user: { id: 17 }, error: /date es obligatoria/ },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      const calls = { movementCreates: 0, detailCreates: 0 };
      const strapi = {
        contentType: () => ({}),
        db: {
          query: (uid) => ({
            findOne: async () => {
              if (uid === GRUPO_UID) return scenario.group === null ? null : { id: 8, documentId: 'grupo-doc' };
              if (uid === CUENTA_UID) return scenario.account === null ? null : { id: 4, documentId: 'cuenta-doc' };
              throw new Error(`Unexpected query: ${uid}`);
            },
          }),
          transaction: async (callback) => callback(),
        },
        service: () => ({
          create: async () => {
            calls.movementCreates += 1;
            return { documentId: 'movimiento-doc' };
          },
        }),
        documents: () => ({
          create: async () => {
            calls.detailCreates += 1;
            return { documentId: 'aporte-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = aporteServiceFactory({ strapi });
      await assert.rejects(service.registrar(scenario.body, scenario.user), scenario.error);
      assert.equal(calls.movementCreates, 0);
      assert.equal(calls.detailCreates, 0);
    });
  }
});

test('registrar propaga errores al crear el detalle desde el límite transaccional', async (t) => {
  const calls = { transaction: 0, detail: 0 };
  const strapi = {
    contentType: () => ({}),
    db: {
      query: (uid) => ({
        findOne: async () => {
          if (uid === GRUPO_UID) return { id: 8, documentId: 'grupo-doc' };
          if (uid === CUENTA_UID) return { id: 4, documentId: 'cuenta-doc' };
          throw new Error(`Unexpected query: ${uid}`);
        },
      }),
      transaction: async (callback) => {
        calls.transaction += 1;
        return callback();
      },
    },
    service: () => ({
      create: async () => ({ documentId: 'movimiento-doc' }),
    }),
    documents: () => ({
      create: async () => {
        calls.detail += 1;
        throw new Error('detail write failed');
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  await assert.rejects(
    service.registrar({
      grupo: 'grupo-doc',
      cuenta: 'cuenta-doc',
      amount: 50,
      date: '2026-11-25T03:00:00.000Z',
    }, { id: 17 }),
    /detail write failed/
  );
  assert.equal(calls.transaction, 1);
  assert.equal(calls.detail, 1);
});