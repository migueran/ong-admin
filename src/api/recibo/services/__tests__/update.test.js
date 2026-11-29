const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboServiceFactory = require('../../../../../dist/src/api/recibo/services/recibo.js').default;

const { setGlobalStrapi, RECIBO_UID, POPULATE } = require('./harness.js');

test('update actualiza el recibo y captura auditoría del movimiento', async (t) => {
  const before = { documentId: 'recibo-doc', movimiento: { id: 31 } };
  const after = { documentId: 'recibo-doc', movimiento: { id: 31 }, description: 'Actualizado' };
  const result = { documentId: 'recibo-doc', description: 'Actualizado' };
  const documentCalls = [];
  let auditCall;
  let findOneCall = 0;
  const strapi = {
    documents: (uid) => {
      assert.equal(uid, RECIBO_UID);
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

  const service = reciboServiceFactory({ strapi });
  const actual = await service.update({
    documentId: 'recibo-doc',
    data: { description: 'Actualizado' },
    user: { id: 17 },
  });

  assert.equal(actual, result);
  assert.deepEqual(documentCalls, [
    { method: 'findOne', params: { documentId: 'recibo-doc', populate: POPULATE } },
    { method: 'update', params: { documentId: 'recibo-doc', data: { description: 'Actualizado' }, populate: POPULATE } },
    { method: 'findOne', params: { documentId: 'recibo-doc', populate: POPULATE } },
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
            return findOneCall === 1 ? scenario.before : { documentId: 'recibo-doc' };
          },
          update: async () => ({ documentId: 'recibo-doc' }),
        }),
        service: () => ({
          captureAuditLog: async () => {
            auditCalls += 1;
          },
        }),
      };
      setGlobalStrapi(t, strapi);

      const service = reciboServiceFactory({ strapi });
      const result = await service.update({
        documentId: 'recibo-doc',
        data: {},
        user: scenario.user,
      });

      assert.deepEqual(result, { documentId: 'recibo-doc' });
      assert.equal(auditCalls, 0);
    });
  }
});

// update()
// test('`documentId` obligatorio; actualización y resultado preservado', () => {});
// test('Auditoría cuando existen movimiento y usuario', () => {});
// test('No auditar si falta usuario, movimiento o su `id`', () => {});
// test('Errores en lectura inicial, actualización, lectura posterior y captura de auditoría', () => {});
