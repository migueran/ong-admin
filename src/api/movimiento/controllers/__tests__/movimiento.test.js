const { test } = require('node:test');
const assert = require('node:assert/strict');
const movimientoControllerFactory = require('../../../../../dist/src/api/movimiento/controllers/movimiento.js').default;

const MOVIMIENTO_UID = 'api::movimiento.movimiento';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  strapi.contentType ??= () => ({});
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

test('reporte extrae filtros de query y pasa page convertida al servicio', async (t) => {
  const mockResult = {
    results: [
      {
        id: 1,
        type: 'HABER',
        amount: 1000,
        date: '2026-11-27T10:00:00.000Z',
        origen: 'Aporte',
        detalle: { documentId: 'apo-1', description: 'Aporte mensual' },
      },
    ],
    pagination: { page: 1, pageSize: 20, total: 1 },
  };

  let serviceCall = null;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, MOVIMIENTO_UID);
      return {
        reporte: async (filtros, page) => {
          serviceCall = { filtros, page };
          return mockResult;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = {
    query: {
      page: '2',
      cuenta: 'doc-123',
      desde: '2026-11-01',
      hasta: '2026-11-30',
    },
  };

  await controller.reporte(ctx);

  assert.equal(ctx.body, mockResult);
  assert.equal(serviceCall.page, 2);
  assert.deepEqual(serviceCall.filtros.cuenta, 'doc-123');
  assert.deepEqual(serviceCall.filtros.desde, '2026-11-01');
  assert.deepEqual(serviceCall.filtros.hasta, '2026-11-30');
});

test('reporte convierte page string a número', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '5' } };

  await controller.reporte(ctx);

  assert.equal(typeof pageReceived, 'number');
  assert.equal(pageReceived, 5);
});

test('reporte usa página 1 como default cuando page no viene en query', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: {} };

  await controller.reporte(ctx);

  assert.equal(pageReceived, 1);
});

test('reporte convierte página 0 a 1 usando Math.max', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '0' } };

  await controller.reporte(ctx);

  assert.equal(pageReceived, 1);
});

test('reporte maneja página negativa usando Math.max', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '-5' } };

  await controller.reporte(ctx);

  assert.equal(pageReceived, 1);
});

test('reporte pasa null para filtros sin valores', async (t) => {
  let filtrosReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        filtrosReceived = filtros;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: {} };

  await controller.reporte(ctx);

  assert.deepEqual(filtrosReceived.cuenta, undefined);
  assert.deepEqual(filtrosReceived.desde, undefined);
  assert.deepEqual(filtrosReceived.hasta, undefined);
});

test('reporte pasa solo filtros con valores definidos', async (t) => {
  let filtrosReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        filtrosReceived = filtros;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = {
    query: {
      cuenta: 'cta-100',
      desde: '2026-01-01',
      hasta: undefined,
    },
  };

  await controller.reporte(ctx);

  assert.equal(filtrosReceived.cuenta, 'cta-100');
  assert.equal(filtrosReceived.desde, '2026-01-01');
  assert.equal(filtrosReceived.hasta, undefined);
});

test('reporte devuelve el resultado del servicio sin modificar', async (t) => {
  const result = {
    results: [
      {
        id: 1,
        type: 'HABER',
        amount: 500,
        date: '2026-11-27',
        origen: 'Recibo',
        debe: null,
        haber: 500,
        saldo: 1000,
      },
      {
        id: 2,
        type: 'DEBE',
        amount: 100,
        date: '2026-11-26',
        origen: 'Pago',
        debe: 100,
        haber: null,
        saldo: 900,
      },
    ],
    pagination: { page: 1, pageSize: 20, total: 2 },
  };

  const strapi = {
    service: (uid) => ({
      reporte: async () => result,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '1' } };

  await controller.reporte(ctx);

  assert.deepEqual(ctx.body, result);
  assert.equal(ctx.body.results.length, 2);
  assert.equal(ctx.body.results[0].id, 1);
  assert.equal(ctx.body.results[1].id, 2);
});

test('reporte propaga errores del servicio', async (t) => {
  const error = new Error('Database connection failed');
  const strapi = {
    service: (uid) => ({
      reporte: async () => {
        throw error;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '1' } };

  await assert.rejects(
    () => controller.reporte(ctx),
    (err) => err.message === 'Database connection failed'
  );
});

test('reporte maneja page undefined tratándola como 1', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: undefined } };

  await controller.reporte(ctx);

  assert.equal(pageReceived, 1);
});

test('reporte maneja page null tratándola como 1', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: null } };

  await controller.reporte(ctx);

  assert.equal(pageReceived, 1);
});

test('reporte con página muy grande la pasa al servicio', async (t) => {
  let pageReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        pageReceived = page;
        return { results: [], pagination: { page: 999 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '999' } };

  await controller.reporte(ctx);

  assert.equal(pageReceived, 999);
});

test('reporte con query string numérico pasa los tres filtros', async (t) => {
  let filtrosReceived = null;
  const strapi = {
    service: (uid) => ({
      reporte: async (filtros, page) => {
        filtrosReceived = filtros;
        return { results: [], pagination: { page: 1 } };
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = {
    query: {
      cuenta: 'cta-50',
      desde: '2026-10-01',
      hasta: '2026-10-31',
    },
  };

  await controller.reporte(ctx);

  assert.equal(filtrosReceived.cuenta, 'cta-50');
  assert.equal(filtrosReceived.desde, '2026-10-01');
  assert.equal(filtrosReceived.hasta, '2026-10-31');
});

test('reporte con resultado vacío devuelve estructura correcta', async (t) => {
  const result = { results: [], pagination: { page: 1, pageSize: 20, total: 0 } };
  const strapi = {
    service: (uid) => ({
      reporte: async () => result,
    }),
  };
  setGlobalStrapi(t, strapi);

  const controller = movimientoControllerFactory({ strapi });
  const ctx = { query: { page: '1' } };

  await controller.reporte(ctx);

  assert.equal(ctx.body.results.length, 0);
  assert.deepEqual(ctx.body.pagination.total, 0);
});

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
