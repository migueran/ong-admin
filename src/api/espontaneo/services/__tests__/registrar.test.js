// const { test } = require('node:test');
// const assert = require('node:assert/strict');
// const espontaneoServiceFactory = require('../../../../../dist/src/api/espontaneo/services/espontaneo.js').default;

// const { APORTE_UID, MOVIMIENTO_UID, setGlobalStrapi } = require('./harness.js');

/* test('registrar crea un movimiento HABER en ARS y lo asocia al espontáneo en una transacción', async (t) => {
  const calls = { movement: null, detail: null, transactions: 0 };
  const strapi = {
    contentType: () => ({}),
    db: {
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
      assert.equal(uid, ESPONTANEO_UID);
      return {
        create: async (params) => {
          calls.detail = params;
          return { documentId: 'espontaneo-doc' };
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const result = await service.registrar({
    date: '2026-11-25T03:00:00.000Z',
    description: '  Donativo mensual  ',
    aportante: '  Juan Pérez  ',
  }, { id: 15 });

  assert.equal(result.documentId, 'espontaneo-doc');
  assert.equal(calls.transactions, 1);
  assert.deepEqual(calls.movement, {
    data: {
      date: '2026-11-25T03:00:00.000Z',
      type: 'HABER',
      amount: undefined,
      currency: 'ARS',
      user: 15,
    },
  });
  assert.deepEqual(calls.detail, {
    data: {
      description: 'Donativo mensual',
      aportante: 'Juan Pérez',
      movimiento: 'movimiento-doc',
    },
    populate: ['movimiento'],
  });
}); */

const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoServiceFactory = require('../../../../../dist/src/api/espontaneo/services/espontaneo.js').default;
const { setGlobalStrapi, ESPONTANEO_UID, MOVIMIENTO_UID } = require('./harness.js');

test('registrar guarda la fecha solo en el movimiento asociado', async (t) => {
  let movement;
  let detail;
  const strapi = {
    contentType: () => ({}),
    db: {
      query: () => ({ findOne: async () => ({ id: 4 }) }),
      transaction: async (callback) => callback(),
    },
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return { create: async (params) => { movement = params; return { documentId: 'mov-doc' }; } };
    },
    documents: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return { create: async (params) => { detail = params; return { documentId: 'esp-doc' }; } };
    },
  };
  setGlobalStrapi(t, strapi);
  const date = '2026-11-25T03:00:00.000Z';
  await espontaneoServiceFactory({ strapi }).registrar({
    date, amount: 25, cuenta: 'cuenta-doc', aportante: 'Juan',
  }, { id: 15 });
  assert.equal(movement.data.date, date);
  assert.equal(detail.data.movimiento, 'mov-doc');
  assert.equal(Object.hasOwn(detail.data, 'date'), false);
});

/* test('registrar rechaza entradas inválidas antes de crear movimientos o detalles', async (t) => {
  const validBody = {
    date: '2026-11-25T03:00:00.000Z',
    description: 'Donativo',
    aportante: 'Juan Pérez',
  };
  const cases = [
    { name: 'fecha faltante', body: { ...validBody, date: undefined }, user: { id: 15 }, error: /date es obligatoria/ },
    { name: 'fecha inválida', body: { ...validBody, date: 'no-es-fecha' }, user: { id: 15 }, error: /date es obligatoria/ },
    { name: 'description faltante', body: { ...validBody, description: undefined }, user: { id: 15 }, error: /description es obligatoria/ },
    { name: 'description vacía', body: { ...validBody, description: '   ' }, user: { id: 15 }, error: /description es obligatoria/ },
    { name: 'usuario faltante', body: validBody, user: undefined, error: /Usuario no autenticado/ },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async (t) => {
      const calls = { movementCreates: 0, detailCreates: 0 };
      const strapi = {
        contentType: () => ({}),
        db: {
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
            return { documentId: 'espontaneo-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = espontaneoServiceFactory({ strapi });
      await assert.rejects(service.registrar(scenario.body, scenario.user), scenario.error);
      assert.equal(calls.movementCreates, 0);
      assert.equal(calls.detailCreates, 0);
    });
  }
}); */

/* test('registrar recorta espacios en blanco de description y aportante', async (t) => {
  const calls = { detail: null };
  const strapi = {
    contentType: () => ({}),
    db: {
      transaction: async (callback) => callback(),
    },
    service: () => ({
      create: async () => ({ documentId: 'movimiento-doc' }),
    }),
    documents: () => ({
      create: async (params) => {
        calls.detail = params;
        return { documentId: 'espontaneo-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await service.registrar({
    date: '2026-11-25T03:00:00.000Z',
    description: '  \n  Donativo con espacios  \t  ',
    aportante: '  \n  Nombre Completo  \n  ',
  }, { id: 15 });

  assert.equal(calls.detail.data.description, 'Donativo con espacios');
  assert.equal(calls.detail.data.aportante, 'Nombre Completo');
}); */

/* test('registrar propaga errores al crear el detalle desde el límite transaccional', async (t) => {
  const calls = { transaction: 0, detail: 0 };
  const strapi = {
    contentType: () => ({}),
    db: {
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

  const service = espontaneoServiceFactory({ strapi });
  await assert.rejects(
    service.registrar({
      date: '2026-11-25T03:00:00.000Z',
      description: 'Donativo',
      aportante: 'Juan Pérez',
    }, { id: 15 }),
    /detail write failed/
  );
  assert.equal(calls.transaction, 1);
  assert.equal(calls.detail, 1);
}); */