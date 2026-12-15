const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setGlobalStrapi } = require('./harness.js');
const movimientoControllerFactory = require('../../../../../dist/src/api/movimiento/controllers/movimiento.js').default;

const MOVIMIENTO_UID = 'api::movimiento.movimiento';

test('exportar pasa los filtros al servicio y configura la descarga XLSX', async (t) => {
  const buffer = Buffer.from('xlsx-data');
  let filtrosReceived;
  const headers = [];
  const strapi = {
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return {
        exportar: async (filtros) => {
          filtrosReceived = filtros;
          return buffer;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = {
    query: {
      page: '3',
      cuenta: 'cuenta-doc',
      desde: '2026-11-01',
      hasta: '2026-11-30',
    },
    set: (name, value) => headers.push([name, value]),
  };

  await controller.exportar(ctx);

  assert.deepEqual(filtrosReceived, {
    cuenta: 'cuenta-doc',
    desde: '2026-11-01',
    hasta: '2026-11-30',
    orden: 'desc',
  });
  assert.deepEqual(headers, [
    ['Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    ['Content-Disposition', 'attachment; filename="movimientos.xlsx"'],
  ]);
  assert.equal(ctx.body, buffer);
});

test('exportar pasa filtros undefined cuando no hay valores en query', async (t) => {
  let filtrosReceived;
  const strapi = {
    service: (uid) => ({
      exportar: async (filtros) => {
        filtrosReceived = filtros;
        return Buffer.from('xlsx-data');
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = {
    query: {},
    set: () => {},
  };

  await controller.exportar(ctx);

  assert.deepEqual(filtrosReceived, {
    cuenta: undefined,
    desde: undefined,
    hasta: undefined,
    orden: 'desc',
  });
  assert.ok(Buffer.isBuffer(ctx.body));
});

test('exportar propaga errores del servicio sin configurar headers', async (t) => {
  const error = new Error('Export failed');
  const headers = [];
  const strapi = {
    service: (uid) => ({
      exportar: async () => {
        throw error;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = {
    query: {},
    set: (name, value) => headers.push([name, value]),
  };

  await assert.rejects(() => controller.exportar(ctx), (err) => err === error);

  assert.deepEqual(headers, []);
});
