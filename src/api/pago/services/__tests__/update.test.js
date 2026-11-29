const { test } = require('node:test');
const assert = require('node:assert/strict');
const pagoServiceFactory = require('../../../../../dist/src/api/pago/services/pago.js').default;

const { setGlobalStrapi, PAGO_UID, POPULATE } = require('./harness.js');

test('update actualiza el pago y captura auditoría del movimiento', async (t) => {
  const before = { documentId: 'pago-doc', movimiento: { id: 31 } };
  const after = { documentId: 'pago-doc', movimiento: { id: 31 }, description: 'Actualizado' };
  const result = { documentId: 'pago-doc', description: 'Actualizado' };
  const documentCalls = [];
  let auditCall;
  let findOneCall = 0;
  const strapi = {
    documents: (uid) => {
      assert.equal(uid, PAGO_UID);
      return {
        findOne: async (params) => {
          documentCalls.push({ method: 'findOne', params });
          findOneCall += 1;
          return findOneCall === 1 ? before : after;
        },
        update: async (params) => {
          documentCalls.push({ method: 'update', params });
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

  const service = pagoServiceFactory({ strapi });
  const actual = await service.update({
    documentId: 'pago-doc',
    data: { description: 'Actualizado' },
    user: { id: 17 },
  });

  assert.equal(actual, result);
  assert.deepEqual(documentCalls, [
    { method: 'findOne', params: { documentId: 'pago-doc', populate: POPULATE } },
    { method: 'update', params: { documentId: 'pago-doc', data: { description: 'Actualizado' }, populate: POPULATE } },
    { method: 'findOne', params: { documentId: 'pago-doc', populate: POPULATE } },
  ]);
  assert.deepEqual(auditCall, [before, after, 31, 17]);
});

test('update no captura auditoría cuando falta el usuario o el movimiento', async (t) => {
  const scenarios = [
    { name: 'sin usuario', before: { movimiento: { id: 31 } }, user: undefined },
    { name: 'sin movimiento', before: { movimiento: null }, user: { id: 17 } },
  ];

  for (const scenario of scenarios) {
    await t.test(scenario.name, async (t) => {
      let auditCalls = 0;
      let findOneCall = 0;
      const strapi = {
        documents: () => ({
          findOne: async () => {
            findOneCall += 1;
            return findOneCall === 1 ? scenario.before : { documentId: 'pago-doc' };
          },
          update: async () => ({ documentId: 'pago-doc' }),
        }),
        service: () => ({
          captureAuditLog: async () => {
            auditCalls += 1;
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = pagoServiceFactory({ strapi });
      const result = await service.update({
        documentId: 'pago-doc',
        data: {},
        user: scenario.user,
      });

      assert.deepEqual(result, { documentId: 'pago-doc' });
      assert.equal(auditCalls, 0);
    });
  }
});

// update
// test('`documentId` obligatorio; actualización y resultado preservado.', async (t) => {});
// test('Auditoría cuando existen movimiento y usuario; no auditar cuando falta cualquiera de ellos o el movimiento no tiene `id`.', async (t) => {});
// test('Errores de lectura inicial, actualización, lectura posterior y captura de auditoría.', async (t) => {});
