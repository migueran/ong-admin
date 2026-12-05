const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteServiceFactory = require('../../../../../dist/src/api/aporte/services/aporte.js').default;
const auditServiceFactory = require('../../../../../dist/src/api/audit-log/services/audit-log.js').default;
const { POPULATE_MOVIMIENTO_AUDIT } = require('../../../../../dist/src/utils/movimientos.js');

const { APORTE_UID, setGlobalStrapi } = require('./harness.js');

test('update captura snapshots relacionados y audita el cambio con el usuario autenticado', async (t) => {
  const before = {
    documentId: 'aporte-doc',
    grupo: { documentId: 'grupo-doc' },
    description: 'viejo',
    movimiento: { id: 19, amount: 50 },
  };
  const after = { ...before, description: 'nuevo' };
  const snapshots = [before, after];
  const findCalls = [];
  let updateCall;
  let auditCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: { transaction: async (fn) => fn() },
    documents: (uid) => {
      assert.equal(uid, APORTE_UID);
      return {
        findOne: async (params) => {
          findCalls.push(params);
          return snapshots.shift();
        },
        update: async (params) => {
          updateCall = params;
          return after;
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
  const data = { description: 'nuevo' };
  const returned = await service.update({
    documentId: 'aporte-doc',
    data,
    user: { id: 17 },
  });

  assert.equal(returned, after);
  assert.deepEqual(findCalls, [
    { documentId: 'aporte-doc', populate: { grupo: true, movimiento: { populate: POPULATE_MOVIMIENTO_AUDIT } } },
    { documentId: 'aporte-doc', populate: { grupo: true, movimiento: { populate: POPULATE_MOVIMIENTO_AUDIT } } },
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
    db: { transaction: async (fn) => fn() },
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
    db: { transaction: async (fn) => fn() },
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
    db: { transaction: async (fn) => fn() },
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

function strapiParaUpdate({ before, after, grupos = {}, updates = [], audit = [] }) {
  const snapshots = [before, after];
  return {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: {
      transaction: async (fn) => fn(),
      query: () => ({ findOne: async ({ where }) => grupos[where.documentId] ?? null }),
    },
    documents: (uid) => ({
      findOne: async () => snapshots.shift(),
      update: async (params) => {
        updates.push([uid, params]);
        return { documentId: 'aporte-doc' };
      },
    }),
    service: () => ({ captureAuditLogOrThrow: async (...args) => { audit.push(args); } }),
  };
}

test('update cambia description, grupo y fecha del movimiento y audita', async (t) => {
  const before = {
    documentId: 'aporte-doc',
    description: 'a',
    grupo: { documentId: 'g1' },
    movimiento: { id: 19, documentId: 'mov-doc', date: '2026-01-01T03:00:00.000Z' },
  };
  const after = { ...before, movimiento: { ...before.movimiento, date: '2026-02-01T03:00:00.000Z' }, description: 'b', grupo: { documentId: 'g2' } };
  const updates = [];
  const audit = [];
  setGlobalStrapi(t, strapiParaUpdate({ before, after, grupos: { g2: { documentId: 'g2' } }, updates, audit }));

  await aporteServiceFactory({ strapi: global.strapi }).update({
    documentId: 'aporte-doc',
    data: { description: ' b ', grupo: 'g2', date: '2026-02-01T03:00:00.000Z' },
    user: { id: 5 },
  });

  assert.deepEqual(updates[0], [
    'api::movimiento.movimiento',
    { documentId: 'mov-doc', data: { date: '2026-02-01T03:00:00.000Z' } },
  ]);
  assert.deepEqual(updates[1][1].data, { description: 'b', grupo: 'g2' });
  assert.deepEqual(audit, [[before, after, 19, 5]]);
});

test('update de solo fecha actualiza únicamente movimiento y devuelve su estado actualizado', async (t) => {
  const before = { documentId: 'aporte-doc', movimiento: { id: 19, documentId: 'mov-doc', date: '2026-01-01' } };
  const after = { ...before, movimiento: { ...before.movimiento, date: '2026-02-01' } };
  const updates = [];
  const audit = [];
  setGlobalStrapi(t, strapiParaUpdate({ before, after, updates, audit }));
  const result = await aporteServiceFactory({ strapi: global.strapi }).update({
    documentId: 'aporte-doc', data: { date: '2026-02-01' }, user: { id: 5 },
  });
  assert.deepEqual(updates, [['api::movimiento.movimiento', { documentId: 'mov-doc', data: { date: '2026-02-01' } }]]);
  assert.equal(result, after);
  assert.deepEqual(audit, [[before, after, 19, 5]]);
});

test('el cambio de fecha genera un registro real con snapshots del movimiento', async (t) => {
  let date = '2026-01-01T03:00:00.000Z';
  let entry;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: { transaction: async (fn) => fn() },
    documents: (uid) => {
      if (uid === APORTE_UID) return {
        findOne: async ({ populate }) => {
          assert.equal(populate.movimiento.populate.cuenta, true);
          return {
            documentId: 'aporte-doc',
            movimiento: { id: 19, documentId: 'mov-doc', date, cuenta: { id: 2, name: 'Cuenta' } },
          };
        },
      };
      if (uid === 'api::movimiento.movimiento') return {
        update: async ({ data }) => { date = data.date; },
      };
      if (uid === 'api::audit-log.audit-log') return {
        create: async ({ data }) => { entry = data; return data; },
      };
      throw new Error(`Unexpected UID: ${uid}`);
    },
    service: () => auditServiceFactory({ strapi }),
  };
  setGlobalStrapi(t, strapi);
  await aporteServiceFactory({ strapi }).update({
    documentId: 'aporte-doc', data: { date: '2026-02-01T03:00:00.000Z' }, user: { id: 5 },
  });
  assert.equal(entry.before_data.movimiento.date, '2026-01-01T03:00:00.000Z');
  assert.equal(entry.after_data.movimiento.date, '2026-02-01T03:00:00.000Z');
  assert.deepEqual(entry.before_data.movimiento.cuenta, { id: 2, name: 'Cuenta' });
  assert.deepEqual(entry.after_data.movimiento.cuenta, { id: 2, name: 'Cuenta' });
  assert.deepEqual(entry.changed_fields, ['movimiento.date']);
  assert.equal(entry.movimiento_id, 19);
  assert.equal(entry.user_id, 5);
});

test('un fallo de auditoría revierte el cambio de fecha antes de guardar el error', async (t) => {
  const originalDate = '2026-01-01T03:00:00.000Z';
  let date = originalDate;
  let fallback;
  const failure = new Error('audit persistence failed');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: { transaction: async (fn) => {
      const saved = date;
      try { return await fn(); } catch (error) { date = saved; throw error; }
    } },
    documents: (uid) => {
      if (uid === APORTE_UID) return {
        findOne: async () => ({ documentId: 'aporte-doc', movimiento: { id: 19, documentId: 'mov-doc', date } }),
      };
      if (uid === 'api::movimiento.movimiento') return {
        update: async ({ data }) => { date = data.date; },
      };
      throw new Error(`Unexpected UID: ${uid}`);
    },
    service: () => ({
      captureAuditLogOrThrow: async () => { throw failure; },
      captureAuditLogError: async (data) => { fallback = { ...data, dateAtFallback: date }; },
    }),
  };
  setGlobalStrapi(t, strapi);
  await assert.rejects(aporteServiceFactory({ strapi }).update({
    documentId: 'aporte-doc', data: { date: '2026-02-01' }, user: { id: 5 },
  }), (error) => error === failure);
  assert.equal(date, originalDate);
  assert.equal(fallback.dateAtFallback, originalDate);
  assert.deepEqual(fallback.changed_fields, ['date']);
});

test('update rechaza fecha inválida o movimiento ausente sin guardar cambios', async (t) => {
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  for (const [movimiento, date, error] of [
    [{ id: 19, documentId: 'mov-doc' }, 'invalid', /date es obligatoria/],
    [null, '2026-01-01', /no tiene movimiento/],
  ]) {
    const before = { documentId: 'aporte-doc', movimiento };
    const updates = [];
    setGlobalStrapi(t, strapiParaUpdate({ before, after: before, updates }));
    await assert.rejects(aporteServiceFactory({ strapi: global.strapi }).update({
      documentId: 'aporte-doc', data: { date }, user: { id: 5 },
    }), error);
    assert.deepEqual(updates, []);
  }
});

test('update rechaza modificar un aporte cuyo movimiento está bloqueado sin actualizar ni auditar', async (t) => {
  const before = { documentId: 'aporte-doc', movimiento: { id: 19, bloqueado: true } };
  const updates = [];
  const audit = [];
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  setGlobalStrapi(t, strapiParaUpdate({ before, after: before, updates, audit }));

  await assert.rejects(
    aporteServiceFactory({ strapi: global.strapi }).update({
      documentId: 'aporte-doc',
      data: { description: 'x' },
      user: { id: 5 },
    }),
    /bloqueado/
  );
  assert.equal(updates.length, 0);
  assert.equal(audit.length, 0);
});

test('update no permite cambiar el bloqueo mediante aporte', async (t) => {
  const before = { documentId: 'aporte-doc', movimiento: { id: 19, bloqueado: false } };
  const updates = [];
  const audit = [];
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  setGlobalStrapi(t, strapiParaUpdate({ before, after: before, updates, audit }));

  await assert.rejects(aporteServiceFactory({ strapi: global.strapi }).update({
    documentId: 'aporte-doc', data: { bloqueado: true }, user: { id: 5 },
  }), /Solo se puede modificar/);
  assert.deepEqual(updates, []);
  assert.deepEqual(audit, []);
});

test('update rechaza campos no editables y grupos inexistentes', async (t) => {
  const before = { documentId: 'aporte-doc', movimiento: { id: 19, bloqueado: false } };
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  setGlobalStrapi(t, strapiParaUpdate({ before, after: before }));
  const service = aporteServiceFactory({ strapi: global.strapi });

  await assert.rejects(
    service.update({ documentId: 'aporte-doc', data: { movimiento: { cuenta: 'c' } }, user: { id: 5 } }),
    /Solo se puede modificar/
  );
  await assert.rejects(
    service.update({ documentId: 'aporte-doc', data: { grupo: 'nope' }, user: { id: 5 } }),
    /grupo no existe/
  );
});
