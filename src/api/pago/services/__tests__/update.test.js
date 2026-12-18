const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('@strapi/utils');
const pagoFactory = require('../../../../../dist/src/api/pago/services/pago.js').default;
const auditFactory = require('../../../../../dist/src/api/audit-log/services/audit-log.js').default;
const { setGlobalStrapi, PAGO_UID, MOVIMIENTO_UID, PROVEEDOR_UID } = require('./harness.js');

function setup(t, options = {}) {
  const providers = {
    viejo: { id: 8, documentId: 'viejo', name: 'Anterior' },
    nuevo: { id: 9, documentId: 'nuevo', name: 'Actual' },
  };
  let detail = { documentId: 'pago', nroComprobante: 'F1', description: 'antes', proveedor: providers.viejo };
  let movement = {
    id: 31, documentId: 'mov', date: '2026-01-01T03:00:00.000Z',
    bloqueado: options.blocked ?? false, amount: 100, type: 'DEBE', currency: 'ARS',
    cuenta: { id: 2, name: 'Cuenta' }, user: { id: 9, firstname: 'Admin' },
  };
  const updates = [];
  const entries = [];
  const strapi = {
    config: { get: (_key, fallback) => fallback },
    contentType: (uid) => ({ kind: 'collectionType', uid }),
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
      query: (uid) => {
        assert.equal(uid, PROVEEDOR_UID);
        return { findOne: async ({ where }) => Object.values(providers).find((p) =>
          where.documentId ? p.documentId === where.documentId : p.id === where.id) ?? null };
      },
    },
    documents: (uid) => {
      if (uid === PAGO_UID) return {
        findOne: async ({ populate }) => {
          assert.equal(populate.proveedor, true);
          assert.equal(populate.movimiento.populate.cuenta, true);
          if (options.validatePopulate) await options.validatePopulate(populate);
          return options.missing ? null : structuredClone({ ...detail, movimiento: options.noMovement ? null : movement });
        },
        update: async ({ data }) => {
          updates.push([uid, data]);
          detail = { ...detail, ...data, proveedor: data.proveedor ? providers[data.proveedor] : detail.proveedor };
        },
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
  return { service: pagoFactory({ strapi }), updates, entries, state: () => ({ detail, movement }) };
}

test('la actualización usa una consulta de auditoría aceptada por Strapi', async (t) => {
  let consultasValidadas = 0;
  const { service, entries } = setup(t, {
    validatePopulate: async (populate) => {
      const schemas = {
        [PAGO_UID]: require('../../../pago/content-types/pago/schema.json'),
        [MOVIMIENTO_UID]: require('../../../movimiento/content-types/movimiento/schema.json'),
        [PROVEEDOR_UID]: require('../../../proveedor/content-types/proveedor/schema.json'),
        'api::cuenta.cuenta': require('../../../cuenta/content-types/cuenta/schema.json'),
        'admin::user': require('@strapi/admin/strapi-server').contentTypes.user.schema,
      };
      const context = { schema: schemas[PAGO_UID], getModel: (uid) => schemas[uid] };
      const validations = {
        sort: ['nonAttributesOperators', 'dynamicZones', 'morphRelations'],
        field: ['scalarAttributes'],
        filters: ['nonAttributesOperators', 'dynamicZones', 'morphRelations'],
        populate: ['nonAttributesOperators'],
      };
      await validate.validators.validatePopulate(context, populate, validations);
      consultasValidadas++;
    },
  });
  const result = await service.update({
    documentId: 'pago', data: { description: 'actualizado' }, user: { id: 17 },
  });
  assert.equal(result.description, 'actualizado');
  assert.equal(entries.length, 1);
  assert.equal(consultasValidadas, 2);
});

test('actualiza los campos permitidos y audita snapshots completos de pago y movimiento', async (t) => {
  const { service, updates, entries } = setup(t);
  const date = '2026-02-01T03:00:00.000Z';
  const result = await service.update({
    documentId: 'pago',
    data: { description: ' nuevo ', proveedor: 'nuevo', nroComprobante: ' F2 ', date },
    user: { id: 17 },
  });
  assert.deepEqual(updates, [
    [MOVIMIENTO_UID, { date }],
    [PAGO_UID, { description: 'nuevo', proveedor: 'nuevo', nroComprobante: 'F2' }],
  ]);
  assert.equal(result.movimiento.date, date);
  assert.equal(result.proveedor.name, 'Actual');
  assert.equal(entries.length, 1);
  const entry = entries[0];
  assert.equal(entry.movimiento_id, 31);
  assert.equal(entry.user_id, 17);
  assert.equal(entry.before_data.proveedor.name, 'Anterior');
  assert.equal(entry.after_data.proveedor.name, 'Actual');
  assert.equal(entry.before_data.nroComprobante, 'F1');
  assert.equal(entry.after_data.nroComprobante, 'F2');
  assert.equal(entry.before_data.movimiento.date, '2026-01-01T03:00:00.000Z');
  assert.equal(entry.after_data.movimiento.date, date);
  assert.deepEqual(entry.after_data.movimiento.cuenta, { id: 2, name: 'Cuenta' });
  assert.deepEqual(entry.changed_fields.sort(), ['description', 'movimiento.date', 'nroComprobante', 'proveedor']);
  assert.ok(entry.timestamp instanceof Date);
});

test('actualiza solo fecha o proveedor existente por id y permite vaciar descripción', async (t) => {
  const { service, updates, entries } = setup(t);
  await service.update({ documentId: 'pago', data: { date: '2026-02-01' }, user: { id: 17 } });
  assert.deepEqual(updates, [[MOVIMIENTO_UID, { date: '2026-02-01' }]]);
  assert.deepEqual(entries[0].changed_fields, ['movimiento.date']);
  await service.update({ documentId: 'pago', data: { proveedor: 9, description: ' ' }, user: { id: 17 } });
  assert.deepEqual(updates[1], [PAGO_UID, { proveedor: 'nuevo', description: null }]);
});

test('rechaza movimiento bloqueado y entradas inválidas sin guardar ni auditar', async (t) => {
  const blocked = setup(t, { blocked: true });
  await assert.rejects(blocked.service.update({
    documentId: 'pago', data: { description: 'x' }, user: { id: 17 },
  }), /bloqueado/);
  assert.deepEqual(blocked.updates, []);
  assert.deepEqual(blocked.entries, []);

  const unlocked = setup(t);
  for (const [data, error] of [
    [{ movimiento: { cuenta: 'otra' } }, /Solo se puede modificar/],
    [{ proveedorNuevo: { name: 'Nuevo' } }, /Solo se puede modificar/],
    [{ bloqueado: false }, /Solo se puede modificar/],
    [{ nroComprobante: ' ' }, /nroComprobante es obligatorio/],
    [{ date: 'incorrecta' }, /date es obligatoria/],
    [{ description: {} }, /description debe ser texto/],
    [{ proveedor: { name: 'Nuevo' } }, /proveedor es obligatorio/],
    [{ proveedor: 'inexistente', date: '2026-02-01' }, /proveedor no existe/],
  ]) {
    await assert.rejects(unlocked.service.update({ documentId: 'pago', data, user: { id: 17 } }), error);
  }
  await assert.rejects(unlocked.service.update({ documentId: 'pago', data: {}, user: {} }), /autenticado/);
  assert.deepEqual(unlocked.updates, []);
  assert.deepEqual(unlocked.entries, []);
});

test('rechaza pago o movimiento inexistentes', async (t) => {
  for (const options of [{ missing: true }, { noMovement: true }]) {
    const { service, updates, entries } = setup(t, options);
    await assert.rejects(service.update({
      documentId: 'pago', data: { date: '2026-02-01' }, user: { id: 17 },
    }), /no existe|no tiene movimiento/);
    assert.deepEqual(updates, []);
    assert.deepEqual(entries, []);
  }
});

test('si falla la auditoría revierte los cambios del movimiento y del pago', async (t) => {
  const failure = new Error('audit persistence failed');
  const { service, state } = setup(t, { auditFailure: failure });
  await assert.rejects(service.update({
    documentId: 'pago',
    data: { proveedor: 'nuevo', nroComprobante: 'F2', date: '2026-02-01' },
    user: { id: 17 },
  }), (error) => error === failure);
  assert.equal(state().detail.proveedor.documentId, 'viejo');
  assert.equal(state().detail.nroComprobante, 'F1');
  assert.equal(state().movement.date, '2026-01-01T03:00:00.000Z');
});
