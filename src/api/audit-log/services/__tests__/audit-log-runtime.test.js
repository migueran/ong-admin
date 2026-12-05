const { test } = require('node:test');
const assert = require('node:assert/strict');
const auditServiceFactory = require('../../../../../dist/src/api/audit-log/services/audit-log.js').default;
const schema = require('../../content-types/audit-log/schema.json');

const AUDIT_UID = 'api::audit-log.audit-log';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

test('captureAuditLogOrThrow propagates an audit persistence error', async (t) => {
  const failure = new Error('audit persistence failed');
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: (uid) => {
      assert.equal(uid, AUDIT_UID);
      return { create: async () => { throw failure; } };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = auditServiceFactory({ strapi });
  await assert.rejects(
    service.captureAuditLogOrThrow({ description: 'old' }, { description: 'new' }, 18, 7),
    (error) => error === failure
  );
});

test('captureAuditLogOrThrow rejects incomplete audit input', async (t) => {
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({ create: async () => ({ documentId: 'audit-doc' }) }),
  };
  setGlobalStrapi(t, strapi);

  const service = auditServiceFactory({ strapi });
  await assert.rejects(
    service.captureAuditLogOrThrow({ description: 'old' }, { description: 'new' }, null, 7),
    /requires before\/after data, movimiento ID, and user ID/
  );
});

test('captureAuditLogError persists nullable fallback fields and an error message', async (t) => {
  let created;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: (uid) => {
      assert.equal(uid, AUDIT_UID);
      return {
        create: async (params) => {
          created = params;
          return { documentId: 'audit-doc' };
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = auditServiceFactory({ strapi });
  const result = await service.captureAuditLogError({
    movimiento_id: null,
    user_id: null,
    error_message: 'audit persistence failed',
    changed_fields: ['cuenta'],
  });

  assert.equal(result.documentId, 'audit-doc');
  assert.equal(created.data.movimiento_id, null);
  assert.equal(created.data.user_id, null);
  assert.equal(created.data.before_data, null);
  assert.equal(created.data.after_data, null);
  assert.deepEqual(created.data.changed_fields, ['cuenta']);
  assert.equal(created.data.error_message, 'audit persistence failed');
  assert.ok(created.data.timestamp instanceof Date);
  assert.deepEqual(schema.attributes.movimiento_id, { type: 'integer', required: false });
  assert.deepEqual(schema.attributes.before_data, { type: 'json', required: false });
  assert.deepEqual(schema.attributes.after_data, { type: 'json', required: false });
  assert.deepEqual(schema.attributes.user_id, { type: 'integer', required: false });
  assert.deepEqual(schema.attributes.error_message, { type: 'text', required: false });
});

test('captureAuditLogError propagates fallback persistence errors', async (t) => {
  const failure = new Error('fallback persistence failed');
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({ create: async () => { throw failure; } }),
  };
  setGlobalStrapi(t, strapi);

  const service = auditServiceFactory({ strapi });
  await assert.rejects(
    service.captureAuditLogError({
      error_message: failure.message,
      changed_fields: [],
    }),
    (error) => error === failure
  );
});

test('changed_fields omits timestamps and names movimiento properties', async (t) => {
  let created;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({
      create: async (params) => {
        created = params;
        return { documentId: 'audit-doc' };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const before = {
    description: 'antes',
    updatedAt: '2026-01-01T00:00:00.000Z',
    publishedAt: null,
    movimiento: { date: '2026-01-01', amount: 100, updatedAt: '2026-01-01T00:00:00.000Z', publishedAt: null },
  };
  const after = {
    description: 'después',
    updatedAt: '2026-02-01T00:00:00.000Z',
    publishedAt: '2026-02-01T00:00:00.000Z',
    movimiento: { date: '2026-02-01', amount: 100, updatedAt: '2026-02-01T00:00:00.000Z', publishedAt: '2026-02-01T00:00:00.000Z' },
  };
  const service = auditServiceFactory({ strapi });
  await service.captureAuditLogOrThrow(before, after, 18, 7);

  assert.deepEqual(created.data.changed_fields, ['description', 'movimiento.date']);
});

test('captureAuditLog remains lenient for the existing movement services', async (t) => {
  const failure = new Error('audit persistence failed');
  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    documents: () => ({ create: async () => { throw failure; } }),
  };
  setGlobalStrapi(t, strapi);

  const service = auditServiceFactory({ strapi });
  assert.equal(
    await service.captureAuditLog({ value: 'old' }, { value: 'new' }, 18, 7),
    null
  );
});
