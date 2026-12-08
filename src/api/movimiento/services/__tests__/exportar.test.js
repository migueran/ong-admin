const { test } = require('node:test');
const assert = require('node:assert/strict');
const ExcelJS = require('exceljs');
const movimientoServiceFactory = require('../../../../../dist/src/api/movimiento/services/movimiento.js').default;

const { setGlobalStrapi, MOVIMIENTO_UID } = require('./harness.js');

test('exportar genera un XLSX con encabezados y datos de movimientos', async (t) => {
  const movement = {
    id: 1,
    type: 'HABER',
    amount: '42.50',
    saldo: '142.75',
    date: '2026-11-27T12:00:00.000Z',
    cuenta: { name: 'Cuenta corriente' },
    user: { firstname: 'Ana', lastname: 'Pérez' },
  };
  const aporteDetalle = {
    id: 10,
    movimiento: { id: 1 },
    description: 'Aporte noviembre',
  };
  let findManyQuery;
  const strapi = {
    db: {
      query: (uid) => ({
        findMany: async (params) => {
          if (uid === MOVIMIENTO_UID) {
            findManyQuery = params;
            return [movement];
          }
          return uid === 'api::aporte.aporte' ? [aporteDetalle] : [];
        },
      }),
    },
  };
  setGlobalStrapi(t, strapi);

  const service = movimientoServiceFactory({ strapi });
  const buffer = await service.exportar({ cuenta: 'cuenta-doc' });

  assert.ok(Buffer.isBuffer(buffer));
  assert.ok(buffer.length > 0);
  assert.deepEqual(findManyQuery, {
    where: { cuenta: { documentId: 'cuenta-doc' } },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    populate: {
      cuenta: true,
      user: { select: ['id', 'firstname', 'lastname', 'email'] },
    },
  });

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const worksheet = workbook.getWorksheet('Movimientos');
  assert.ok(worksheet);
  assert.deepEqual(worksheet.getRow(1).values.slice(1), [
    'Tipo', 'Fecha', 'Cuenta', 'Usuario', 'Debe', 'Haber', 'Saldo', 'Detalle',
  ]);
  assert.equal(worksheet.getRow(1).font.bold, true);
  assert.equal(worksheet.getColumn(2).numFmt, 'dd/mm/yyyy hh:mm:ss');

  const row = worksheet.getRow(2);
  assert.equal(row.getCell(1).value, 'Aporte');
  assert.equal(row.getCell(2).value.getTime(), new Date(movement.date).getTime());
  assert.equal(row.getCell(3).value, 'Cuenta corriente');
  assert.equal(row.getCell(4).value, 'Ana Pérez');
  assert.equal(row.getCell(5).value, null);
  assert.equal(row.getCell(6).value, 42.5);
  assert.equal(row.getCell(7).value, 142.75);
  assert.equal(row.getCell(8).value, 'Aporte noviembre');
});

// exportar
// test('Repite casos de filtros y orden, usando `findMany` sin paginación', () => {});
// test('Comprueba columnas, encabezados, anchos, negrita y formato de fecha', () => {});
// test('Comprueba cada tipo de origen, los valores de debe/haber/saldo y su conversión numérica', () => {});
// test('Cuenta o usuario ausentes; nombre completo, fallback a email y usuario vacío', () => {});
// test('Detalle con `description`, fallback a `nroComprobante` y detalle vacío', () => {});
// test('Exportación sin movimientos y propagación de errores de consulta o escritura del archivo', () => {});
