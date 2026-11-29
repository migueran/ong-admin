const { test } = require('node:test');
const assert = require('node:assert/strict');
const espontaneoServiceFactory = require('../../../../../dist/src/api/espontaneo/services/espontaneo.js').default;

const { setGlobalStrapi, ESPONTANEO_UID } = require('./harness.js');

test('update captura snapshots antes y después de actualizar', async (t) => {
  const before = {
    documentId: 'esp-doc',
    description: 'Donativo inicial',
    aportante: 'Juan',
    movimiento: { id: 42, amount: 100 },
  };
  const after = {
    documentId: 'esp-doc',
    description: 'Donativo actualizado',
    aportante: 'Juan',
    movimiento: { id: 42, amount: 100 },
  };
  const result = { documentId: 'esp-doc', ...after };
  const snapshots = [before, after];
  const findCalls = [];
  let updateCall;
  let auditCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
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
        captureAuditLog: async (...args) => {
          auditCall = args;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const data = { description: 'Donativo actualizado' };
  const returned = await service.update({
    documentId: 'esp-doc',
    data,
    user: { id: 20 },
  });

  assert.equal(returned.documentId, 'esp-doc');
  assert.deepEqual(findCalls, [
    { documentId: 'esp-doc', populate: ['movimiento'] },
    { documentId: 'esp-doc', populate: ['movimiento'] },
  ]);
  assert.deepEqual(updateCall, {
    documentId: 'esp-doc',
    data,
    populate: ['movimiento'],
  });
  assert.deepEqual(auditCall, [before, after, 42, 20]);
});

test('update rechaza cuando no se proporciona documentId', async (t) => {
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => ({ documentId: 'esp-doc', movimiento: { id: 42 } }),
      update: async () => ({ documentId: 'esp-doc' }),
    }),
    service: () => ({
      captureAuditLog: async () => {},
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await assert.rejects(
    service.update({ data: { description: 'Nuevo' }, user: { id: 20 } }),
    /documentId es requerido|documentId is required/
  );
});

test('update devuelve el resultado actualizado con población correcta', async (t) => {
  const result = {
    documentId: 'esp-doc',
    description: 'Actualizado',
    movimiento: { id: 42, amount: 100, type: 'HABER' },
  };
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => ({
        documentId: 'esp-doc',
        description: 'Original',
        movimiento: { id: 42 },
      }),
      update: async () => result,
    }),
    service: () => ({
      captureAuditLog: async () => {},
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const returned = await service.update({
    documentId: 'esp-doc',
    data: { description: 'Actualizado' },
    user: { id: 20 },
  });

  assert.deepEqual(returned, result);
});

test('update captura audit log de error si falla la auditoria', async (t) => {
  const before = {
    documentId: 'esp-doc',
    description: 'Original',
    movimiento: { id: 42 },
  };
  const after = {
    documentId: 'esp-doc',
    description: 'Actualizado',
    movimiento: { id: 42 },
  };
  const auditError = new Error('audit persistence failed');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  let fallbackCall;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async () => (fallbackCall ? after : before),
      update: async () => ({ documentId: 'esp-doc' }),
    }),
    service: () => ({
      captureAuditLog: async () => { throw auditError; },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  
  // El error debería ser lanzado
  await assert.rejects(
    service.update({
      documentId: 'esp-doc',
      data: { description: 'Actualizado' },
      user: { id: 20 },
    }),
    /audit persistence failed/
  );
});

test('update maneja poblaciones correctas para acceder a movimiento.id', async (t) => {
  const before = {
    documentId: 'esp-doc',
    description: 'Original',
    movimiento: { id: 55, amount: 200 },
  };
  const after = {
    documentId: 'esp-doc',
    description: 'Nuevo',
    movimiento: { id: 55, amount: 200 },
  };
  const findCalls = [];
  let movimientoIdUsed = null;
  const snapshots = [before, after];
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      findOne: async (params) => {
        findCalls.push(params);
        return snapshots.shift();
      },
      update: async () => ({ documentId: 'esp-doc' }),
    }),
    service: () => ({
      captureAuditLog: async (b, a, movId, userId) => {
        movimientoIdUsed = movId;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await service.update({
    documentId: 'esp-doc',
    data: { description: 'Nuevo' },
    user: { id: 20 },
  });

  assert.equal(movimientoIdUsed, 55);
  // Verify populate includes 'movimiento'
  assert.ok(findCalls.every(c => c.populate && c.populate.includes('movimiento')));
});
