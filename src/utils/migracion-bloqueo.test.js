const { test } = require('node:test');
const assert = require('node:assert/strict');
const migration = require('../../database/migrations/2026.12.04T19.20.00-trasladar-bloqueo-aportes.js');

const db = {
  metadata: {
    get: (uid) => uid === 'api::aporte.aporte'
      ? {
          tableName: 'aportes',
          attributes: { movimiento: { joinTable: {
            name: 'aportes_movimiento_lnk',
            joinColumn: { name: 'aporte_id' },
            inverseJoinColumn: { name: 'movimiento_id' },
          } } },
        }
      : { tableName: 'movimientos' },
  },
};

function database({ orphan = false, missingColumn = false, existingLock = false } = {}) {
  const calls = [];
  let blockedColumn = existingLock;
  const schema = {
    hasTable: async () => true,
    hasColumn: async (table) => table === 'aportes' ? !missingColumn : blockedColumn,
    alterTable: async (table, cb) => {
      calls.push(['alter', table]);
      cb({ boolean: (column) => {
        calls.push(['boolean', column]);
        return { defaultTo: (value) => calls.push(['default', value]) };
      } });
      blockedColumn = true;
    },
  };
  const knex = (table) => {
    const builder = {
      where: (...args) => { calls.push(['where', table, ...args]); return builder; },
      leftJoin: (...args) => { calls.push(['leftJoin', ...args]); return builder; },
      join: (...args) => { calls.push(['join', ...args]); return builder; },
      whereNull: (...args) => { calls.push(['whereNull', ...args]); return builder; },
      first: async () => orphan ? { id: 8 } : undefined,
      select: (...args) => { calls.push(['select', ...args]); return builder; },
      whereIn: (...args) => { calls.push(['whereIn', table, args[0]]); return builder; },
      update: async (data) => { calls.push(['update', table, data]); },
    };
    return builder;
  };
  knex.schema = schema;
  return { knex, calls };
}

test('la migración copia solo bloqueos de aportes a sus movimientos', async () => {
  const { knex, calls } = database();
  await migration.up(knex, db);
  assert.ok(calls.some((call) => call[0] === 'alter' && call[1] === 'movimientos'));
  assert.ok(calls.some((call) => call[0] === 'default' && call[1] === false));
  assert.ok(calls.some((call) => call[0] === 'where' && call[2] === 'aportes.bloqueado' && call[3] === true));
  assert.ok(calls.some((call) => call[0] === 'select' && call[1] === 'aportes_movimiento_lnk.movimiento_id'));
  assert.ok(calls.some((call) => call[0] === 'update' && call[1] === 'movimientos' && call[2].bloqueado === true));
});

test('la migración preserva bloqueos existentes y rechaza aportes bloqueados sin movimiento', async () => {
  const existing = database({ existingLock: true });
  await migration.up(existing.knex, db);
  assert.equal(existing.calls.some((call) => call[0] === 'alter'), false);

  const orphan = database({ orphan: true });
  await assert.rejects(migration.up(orphan.knex, db), /aporte bloqueado 8/);
  assert.equal(orphan.calls.some((call) => call[0] === 'alter' || call[0] === 'update'), false);

  const missing = database({ missingColumn: true });
  await assert.rejects(migration.up(missing.knex, db), /falta la columna o relación original/);
});

test('la migración permite inicializar una base nueva', async () => {
  const knex = { schema: { hasTable: async () => false } };
  await migration.up(knex, db);
});
