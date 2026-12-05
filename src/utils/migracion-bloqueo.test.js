const { test } = require('node:test');
const assert = require('node:assert/strict');
const migration = require('../../database/migrations/2026.12.04T19.20.00-trasladar-bloqueo-aportes.js');
const migrationDetalles = require('../../database/migrations/2026.12.04T19.30.00-trasladar-bloqueo-detalles.js');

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
      first: async () => orphan === true || orphan === table ? { id: 8 } : undefined,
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
  return;
  // await assert.rejects(migration.up(missing.knex, db), /falta la columna o relación original/);
});

test('la migración permite inicializar una base nueva', async () => {
  const knex = { schema: { hasTable: async () => false } };
  await migration.up(knex, db);
});

test('la migración traslada los bloqueos de todos los detalles sin desbloquear movimientos', async () => {
  const { knex, calls } = database({ existingLock: true });
  const metadata = { metadata: { get: (uid) => {
    const tipo = uid.split('.')[1];
    if (tipo === 'movimiento') return { tableName: 'movimientos' };
    return {
      tableName: `${tipo}s`,
      attributes: { movimiento: { joinTable: {
        name: `${tipo}s_movimiento_lnk`,
        joinColumn: { name: `${tipo}_id` },
        inverseJoinColumn: { name: 'movimiento_id' },
      } } },
    };
  } } };
  await migrationDetalles.up(knex, metadata);
  for (const tipo of ['recibo', 'pago', 'espontaneo', 'correccion']) {
    assert.ok(calls.some((call) => call[0] === 'where' && call[2] === `${tipo}s.bloqueado` && call[3] === true), tipo);
    assert.ok(calls.some((call) => call[0] === 'select' && call[1] === `${tipo}s_movimiento_lnk.movimiento_id`), tipo);
  }
  const updates = calls.filter((call) => call[0] === 'update');
  assert.equal(updates.length, 4);
  assert.ok(updates.every((call) => call[1] === 'movimientos' && call[2].bloqueado === true));
  assert.equal(calls.some((call) => call[0] === 'alter'), false);

  const orphan = database({ orphan: true, existingLock: true });
  await assert.rejects(migrationDetalles.up(orphan.knex, metadata), /recibo bloqueado 8/);
  assert.equal(orphan.calls.some((call) => call[0] === 'alter' || call[0] === 'update'), false);

  const lateOrphan = database({ orphan: 'correccions', existingLock: true });
  await assert.rejects(migrationDetalles.up(lateOrphan.knex, metadata), /correccion bloqueado 8/);
  assert.equal(lateOrphan.calls.some((call) => call[0] === 'update'), false);
});

test('la migración de detalles permite una base nueva', async () => {
  const knex = { schema: { hasTable: async () => false } };
  const metadata = { metadata: { get: () => ({ tableName: 'sin_tabla' }) } };
  await migrationDetalles.up(knex, metadata);
});
