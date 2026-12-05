const { test } = require('node:test');
const assert = require('node:assert/strict');
const factory = require('../../../../../dist/src/api/espontaneo/services/espontaneo.js').default;
const auditFactory = require('../../../../../dist/src/api/audit-log/services/audit-log.js').default;
const { setGlobalStrapi, ESPONTANEO_UID, MOVIMIENTO_UID } = require('./harness.js');

function setup(t, options = {}) {
  let detail = { documentId: 'esp', description: 'antes', aportante: 'Ana' };
  let movement = {
    id: 42, documentId: 'mov', date: '2026-01-01T03:00:00.000Z',
    bloqueado: options.blocked ?? false, amount: 100, type: 'HABER', currency: 'ARS',
    cuenta: { id: 2, name: 'Cuenta' }, user: { id: 9, firstname: 'Admin' },
  };
  const updates = [];
  const entries = [];
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: { transaction: async (fn) => {
      const oldDetail = structuredClone(detail);
      const oldMovement = structuredClone(movement);
      try { return await fn(); } catch (error) {
        detail = oldDetail;
        movement = oldMovement;
        throw error;
      }
    } },
    documents: (uid) => {
      if (uid === ESPONTANEO_UID) return {
        findOne: async (params) => {
          assert.ok(params.populate.movimiento.populate.cuenta);
          return options.missing ? null : structuredClone({ ...detail, movimiento: options.noMovement ? null : movement });
        },
        update: async ({ data }) => { updates.push([uid, data]); detail = { ...detail, ...data }; },
      };
      if (uid === MOVIMIENTO_UID) return {
        update: async ({ documentId, data }) => {
          assert.equal(documentId, 'mov');
          updates.push([uid, data]);
          movement = { ...movement, ...data };
        },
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
  setGlobalStrapi(t, strapi);
  return { service: factory({ strapi }), updates, entries, state: () => ({ detail, movement }) };
}

test('actualiza descripción, aportante y fecha del movimiento y registra snapshots completos', async (t) => {
  const { service, updates, entries } = setup(t);
  const date = '2026-02-01T03:00:00.000Z';
  const result = await service.update({
    documentId: 'esp', data: { description: ' nuevo ', aportante: ' Luis ', date }, user: { id: 20 },
  });
  assert.deepEqual(updates, [
    [MOVIMIENTO_UID, { date }],
    [ESPONTANEO_UID, { description: 'nuevo', aportante: 'Luis' }],
  ]);
  assert.equal(result.movimiento.date, date);
  assert.equal(entries.length, 1);
  const entry = entries[0];
  assert.equal(entry.movimiento_id, 42);
  assert.equal(entry.user_id, 20);
  assert.equal(entry.before_data.description, 'antes');
  assert.equal(entry.after_data.aportante, 'Luis');
  assert.equal(entry.before_data.movimiento.date, '2026-01-01T03:00:00.000Z');
  assert.equal(entry.after_data.movimiento.date, date);
  assert.deepEqual(entry.after_data.movimiento.cuenta, { id: 2, name: 'Cuenta' });
  assert.deepEqual(entry.changed_fields.sort(), ['aportante', 'date', 'description', 'movimiento']);
  assert.ok(entry.timestamp instanceof Date);
});

test('actualizar solo fecha audita el movimiento; vaciar campos opcionales guarda null', async (t) => {
  const { service, updates, entries } = setup(t);
  await service.update({ documentId: 'esp', data: { date: '2026-02-01' }, user: { id: 20 } });
  assert.deepEqual(updates, [[MOVIMIENTO_UID, { date: '2026-02-01' }]]);
  assert.deepEqual(entries[0].changed_fields, ['movimiento', 'date']);
  await service.update({ documentId: 'esp', data: { aportante: ' ', description: null }, user: { id: 20 } });
  assert.deepEqual(updates[1], [ESPONTANEO_UID, { aportante: null, description: null }]);
});

test('rechaza movimiento bloqueado, campos ajenos y datos inválidos sin guardar ni auditar', async (t) => {
  const blocked = setup(t, { blocked: true });
  await assert.rejects(blocked.service.update({ documentId: 'esp', data: { description: 'x' }, user: { id: 20 } }), /bloqueado/);
  assert.deepEqual(blocked.updates, []);
  assert.deepEqual(blocked.entries, []);

  const unlocked = setup(t);
  for (const data of [
    { movimiento: { cuenta: 'otra' } }, { grupo: 'nuevo' }, { bloqueado: false },
    { date: 'incorrecta' }, { aportante: {} },
  ]) {
    await assert.rejects(unlocked.service.update({ documentId: 'esp', data, user: { id: 20 } }));
  }
  await assert.rejects(unlocked.service.update({ documentId: 'esp', data: {}, user: {} }), /autenticado/);
  assert.deepEqual(unlocked.updates, []);
  assert.deepEqual(unlocked.entries, []);
});

test('rechaza espontáneo o movimiento inexistentes', async (t) => {
  for (const options of [{ missing: true }, { noMovement: true }]) {
    const { service, updates, entries } = setup(t, options);
    await assert.rejects(service.update({ documentId: 'esp', data: { date: '2026-02-01' }, user: { id: 20 } }), /no existe|no tiene movimiento/);
    assert.deepEqual(updates, []);
    assert.deepEqual(entries, []);
  }
});

test('un fallo de auditoría revierte los cambios del movimiento y del espontáneo', async (t) => {
  const failure = new Error('audit persistence failed');
  const { service, state } = setup(t, { auditFailure: failure });
  await assert.rejects(service.update({
    documentId: 'esp', data: { description: 'nuevo', date: '2026-02-01' }, user: { id: 20 },
  }), (error) => error === failure);
  assert.equal(state().detail.description, 'antes');
  assert.equal(state().movement.date, '2026-01-01T03:00:00.000Z');
});
