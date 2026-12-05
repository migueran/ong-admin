const { test } = require('node:test');
const assert = require('node:assert/strict');
const reciboFactory = require('../../../../../dist/src/api/recibo/services/recibo.js').default;
const auditFactory = require('../../../../../dist/src/api/audit-log/services/audit-log.js').default;
const app = require('../../../../../dist/src/index.js').default;
const { setGlobalStrapi, RECIBO_UID, MOVIMIENTO_UID } = require('./harness.js');

function setup(t, options = {}) {
  let detail = { documentId: 'recibo', nroComprobante: 'R1', description: 'antes', bloqueado: !options.blocked };
  let movement = {
    id: 31, documentId: 'mov', date: '2026-01-01T03:00:00.000Z',
    bloqueado: options.blocked ?? false, amount: 100, type: 'HABER', currency: 'ARS',
    cuenta: { id: 2, name: 'Cuenta' }, user: { id: 9, firstname: 'Admin' },
  };
  const updates = [];
  const entries = [];
  let middleware;
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    server: { routes: () => {} },
    db: {
      transaction: async (fn) => {
        const oldDetail = structuredClone(detail);
        const oldMovement = structuredClone(movement);
        try { return await fn(); } catch (error) {
          detail = oldDetail;
          movement = oldMovement;
          throw error;
        }
      },
      query: (uid) => ({
        findOne: async () => {
          if (uid === MOVIMIENTO_UID) return movement;
          if (uid === RECIBO_UID) return { ...detail, movimiento: movement };
          throw new Error(`Unexpected UID: ${uid}`);
        },
      }),
    },
    documents: (uid) => {
      if (uid === RECIBO_UID) return {
        findOne: async ({ populate }) => {
          assert.equal(populate.movimiento.populate.cuenta, true);
          return options.missing ? null : structuredClone({ ...detail, movimiento: options.noMovement ? null : movement });
        },
        update: async ({ documentId, data }) => middleware(
          { uid, action: 'update', params: { documentId, data } },
          async () => { updates.push([uid, data]); detail = { ...detail, ...data }; }
        ),
      };
      if (uid === MOVIMIENTO_UID) return {
        update: async ({ documentId, data }) => middleware(
          { uid, action: 'update', params: { documentId, data } },
          async () => {
            assert.equal(documentId, 'mov');
            updates.push([uid, data]);
            movement = { ...movement, ...data };
          }
        ),
      };
      if (uid === 'api::audit-log.audit-log') return {
        create: async ({ data }) => {
          if (options.auditFailure) throw options.auditFailure;
          entries.push(data);
          return data;
        },
      };
      throw new Error(`Unexpected UID: ${uid}`);
    },
    service: () => auditFactory({ strapi }),
  };
  strapi.documents.use = (fn) => { middleware = fn; };
  app.register({ strapi });
  setGlobalStrapi(t, strapi);
  return { service: reciboFactory({ strapi }), updates, entries, state: () => ({ detail, movement }) };
}

test('actualiza los campos permitidos y audita snapshots completos de recibo y movimiento', async (t) => {
  const { service, updates, entries } = setup(t);
  const date = '2026-02-01T03:00:00.000Z';
  const result = await service.update({
    documentId: 'recibo',
    data: { description: ' nueva ', nroComprobante: ' R2 ', date },
    user: { id: 17 },
  });
  assert.deepEqual(updates, [
    [MOVIMIENTO_UID, { date }],
    [RECIBO_UID, { description: 'nueva', nroComprobante: 'R2' }],
  ]);
  assert.equal(result.movimiento.date, date);
  assert.equal(entries.length, 1);
  const entry = entries[0];
  assert.equal(entry.movimiento_id, 31);
  assert.equal(entry.user_id, 17);
  assert.equal(entry.before_data.nroComprobante, 'R1');
  assert.equal(entry.after_data.nroComprobante, 'R2');
  assert.equal(entry.before_data.description, 'antes');
  assert.equal(entry.after_data.description, 'nueva');
  assert.equal(entry.before_data.movimiento.date, '2026-01-01T03:00:00.000Z');
  assert.equal(entry.after_data.movimiento.date, date);
  assert.deepEqual(entry.after_data.movimiento.cuenta, { id: 2, name: 'Cuenta' });
  assert.deepEqual(entry.changed_fields.sort(), ['date', 'description', 'movimiento', 'nroComprobante']);
  assert.ok(entry.timestamp instanceof Date);
});

test('actualiza solo la fecha del movimiento y permite vaciar la descripción', async (t) => {
  const { service, updates, entries } = setup(t);
  await service.update({ documentId: 'recibo', data: { date: '2026-02-01' }, user: { id: 17 } });
  assert.deepEqual(updates, [[MOVIMIENTO_UID, { date: '2026-02-01' }]]);
  assert.deepEqual(entries[0].changed_fields, ['movimiento', 'date']);
  await service.update({ documentId: 'recibo', data: { description: ' ' }, user: { id: 17 } });
  assert.deepEqual(updates[1], [RECIBO_UID, { description: null }]);
});

test('rechaza movimiento bloqueado y entradas inválidas sin guardar ni auditar', async (t) => {
  const blocked = setup(t, { blocked: true });
  await assert.rejects(blocked.service.update({
    documentId: 'recibo', data: { description: 'x' }, user: { id: 17 },
  }), /bloqueado/);
  assert.deepEqual(blocked.updates, []);
  assert.deepEqual(blocked.entries, []);

  const unlocked = setup(t);
  for (const [data, error] of [
    [{ movimiento: { cuenta: 'otra' } }, /Solo se puede modificar/],
    [{ bloqueado: false }, /Solo se puede modificar/],
    [{ nroComprobante: ' ' }, /nroComprobante es obligatorio/],
    [{ date: 'incorrecta' }, /date es obligatoria/],
    [{ description: {} }, /description debe ser texto/],
  ]) {
    await assert.rejects(unlocked.service.update({ documentId: 'recibo', data, user: { id: 17 } }), error);
  }
  await assert.rejects(unlocked.service.update({ documentId: 'recibo', data: {}, user: {} }), /autenticado/);
  assert.deepEqual(unlocked.updates, []);
  assert.deepEqual(unlocked.entries, []);
});

test('rechaza recibo o movimiento inexistentes', async (t) => {
  for (const options of [{ missing: true }, { noMovement: true }]) {
    const { service, updates, entries } = setup(t, options);
    await assert.rejects(service.update({
      documentId: 'recibo', data: { date: '2026-02-01' }, user: { id: 17 },
    }), /no existe|no tiene movimiento/);
    assert.deepEqual(updates, []);
    assert.deepEqual(entries, []);
  }
});

test('si falla la auditoría revierte los cambios del movimiento y del recibo', async (t) => {
  const failure = new Error('audit persistence failed');
  const { service, state } = setup(t, { auditFailure: failure });
  await assert.rejects(service.update({
    documentId: 'recibo',
    data: { nroComprobante: 'R2', date: '2026-02-01' },
    user: { id: 17 },
  }), (error) => error === failure);
  assert.equal(state().detail.nroComprobante, 'R1');
  assert.equal(state().movement.date, '2026-01-01T03:00:00.000Z');
});
