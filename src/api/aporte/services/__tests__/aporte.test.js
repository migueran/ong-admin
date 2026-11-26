const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteServiceFactory = require('../../../../../dist/src/api/aporte/services/aporte.js').default;

const APORTE_UID = 'api::aporte.aporte';
const MOVIMIENTO_UID = 'api::movimiento.movimiento';
const GRUPO_UID = 'api::grupo.grupo';
const CUENTA_UID = 'api::cuenta.cuenta';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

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

test('create acepta solo un movimiento HABER sin detalle previo antes de crear el aporte', async (t) => {
  const movement = { id: 19, documentId: 'movimiento-doc', type: 'HABER' };
  const calls = { queries: [], created: null };
  const detailUids = [
    APORTE_UID,
    'api::espontaneo.espontaneo',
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
      assert.equal(uid, APORTE_UID);
      return {
        create: async (params) => {
          calls.created = params;
          return { documentId: 'aporte-doc' };
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  const data = { movimiento: movement.documentId, grupo: 'grupo-doc' };
  const result = await service.create({ data });

  assert.deepEqual(result, { documentId: 'aporte-doc' });
  assert.deepEqual(calls.queries, [
    { uid: MOVIMIENTO_UID, params: { where: { documentId: movement.documentId } } },
    ...detailUids.map((uid) => ({
      uid,
      params: { where: { movimiento: { id: movement.id } } },
    })),
  ]);
  assert.deepEqual(calls.created, { status: 'published', data });
});

test('create rechaza movimientos inexistentes, DEBE o ya asociados antes de crear el aporte', async (t) => {
  const cases = [
    {
      name: 'movimiento inexistente',
      movement: null,
      duplicate: null,
      error: /movimiento no existe/,
    },
    {
      name: 'movimiento DEBE',
      movement: { id: 19, documentId: 'movimiento-doc', type: 'DEBE' },
      duplicate: null,
      error: /El movimiento debe ser de tipo HABER/,
    },
    {
      name: 'movimiento asociado a otro detalle',
      movement: { id: 19, documentId: 'movimiento-doc', type: 'HABER' },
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
              if (uid === scenario.duplicate) return { id: 31 };
              return null;
            },
          }),
        },
        documents: () => ({
          create: async () => {
            documentCreates += 1;
            return { documentId: 'aporte-doc' };
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = aporteServiceFactory({ strapi });
      await assert.rejects(
        service.create({ data: { movimiento: 'movimiento-doc' } }),
        scenario.error
      );
      assert.equal(documentCreates, 0);
    });
  }
});

test('update captura snapshots relacionados y audita el cambio con el usuario autenticado', async (t) => {
  const before = {
    documentId: 'aporte-doc',
    grupo: { documentId: 'grupo-doc' },
    movimiento: { id: 19, amount: 50, cuenta: { documentId: 'cuenta-a' } },
  };
  const after = {
    documentId: 'aporte-doc',
    grupo: { documentId: 'grupo-doc' },
    movimiento: { id: 19, amount: 50, cuenta: { documentId: 'cuenta-b' } },
  };
  const result = { documentId: 'aporte-doc', ...after };
  const snapshots = [before, after];
  const findCalls = [];
  let updateCall;
  let auditCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: (uid) => {
      assert.equal(uid, APORTE_UID);
      return {
        findOne: async (params) => {
          findCalls.push(params);
          return snapshots.shift();
        },
        update: async (params) => {
          updateCall = params;
          return result;
        },
      };
    },
    service: (uid) => {
      assert.equal(uid, 'api::audit-log.audit-log');
      return {
        captureAuditLogOrThrow: async (...args) => {
          auditCall = args;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  const data = { movimiento: { cuenta: 'cuenta-b' } };
  const returned = await service.update({
    documentId: 'aporte-doc',
    data,
    user: { id: 17 },
  });

  assert.equal(returned, result);
  assert.deepEqual(findCalls, [
    { documentId: 'aporte-doc', populate: ['movimiento', 'grupo'] },
    { documentId: 'aporte-doc', populate: ['movimiento', 'grupo'] },
  ]);
  assert.deepEqual(updateCall, {
    documentId: 'aporte-doc',
    data,
    populate: ['movimiento', 'grupo'],
  });
  assert.deepEqual(auditCall, [before, after, 19, 17]);
});

test('update crea fallback de auditoría y relanza el error original', async (t) => {
  const before = {
    documentId: 'aporte-doc',
    grupo: { documentId: 'grupo-doc' },
    movimiento: { id: 19 },
  };
  const after = { ...before, description: 'nuevo' };
  const auditError = new Error('audit persistence failed');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  let fallbackCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => (fallbackCall ? after : before),
      update: async () => ({ documentId: 'aporte-doc' }),
    }),
    service: () => ({
      captureAuditLogOrThrow: async () => { throw auditError; },
      captureAuditLogError: async (params) => { fallbackCall = params; },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  await assert.rejects(
    service.update({
      documentId: 'aporte-doc',
      data: { description: 'nuevo' },
      user: { id: 17 },
    }),
    (error) => error === auditError
  );
  assert.deepEqual(fallbackCall, {
    movimiento_id: 19,
    user_id: 17,
    error_message: 'audit persistence failed',
    changed_fields: ['description'],
  });
});

test('update conserva el error de auditoría original si falla el fallback', async (t) => {
  const auditError = new Error('audit persistence failed');
  const fallbackError = new Error('fallback persistence failed');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });

  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => ({
        documentId: 'aporte-doc',
        movimiento: { id: 19 },
      }),
      update: async () => ({ documentId: 'aporte-doc' }),
    }),
    service: () => ({
      captureAuditLogOrThrow: async () => { throw auditError; },
      captureAuditLogError: async () => { throw fallbackError; },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  await assert.rejects(
    service.update({ documentId: 'aporte-doc', data: {}, user: { id: 17 } }),
    (error) => error === auditError
  );
});

test('update crea fallback con identificadores nulos cuando no están disponibles', async (t) => {
  const auditError = new Error('Audit capture requires before/after data, movimiento ID, and user ID');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  let fallbackCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => ({ documentId: 'aporte-doc', movimiento: null }),
      update: async () => ({ documentId: 'aporte-doc' }),
    }),
    service: () => ({
      captureAuditLogOrThrow: async () => { throw auditError; },
      captureAuditLogError: async (params) => { fallbackCall = params; },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = aporteServiceFactory({ strapi });
  await assert.rejects(
    service.update({ documentId: 'aporte-doc', data: {}, user: {} }),
    (error) => error === auditError
  );
  assert.deepEqual(fallbackCall, {
    movimiento_id: null,
    user_id: null,
    error_message: auditError.message,
    changed_fields: [],
  });
});
