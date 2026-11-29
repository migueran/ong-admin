const { test } = require('node:test');
const assert = require('node:assert/strict');
const aporteServiceFactory = require('../../../../../dist/src/api/aporte/services/aporte.js').default;

const { APORTE_UID, setGlobalStrapi } = require('./harness.js');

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
