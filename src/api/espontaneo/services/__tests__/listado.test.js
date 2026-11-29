// const { test } = require('node:test');
// const assert = require('node:assert/strict');
// const aporteServiceFactory = require('../../../../../dist/src/api/aporte/services/aporte.js').default;

// const { APORTE_UID, MOVIMIENTO_UID, setGlobalStrapi } = require('./harness.js');

/* test('listado devuelve resultados paginados con filtros aplicados', async (t) => {
  const mockResults = {
    results: [
      { id: 1, documentId: 'esp-1', description: 'Donativo 1' },
      { id: 2, documentId: 'esp-2', description: 'Donativo 2' },
    ],
    pagination: { page: 1, pageSize: 10, total: 2 },
  };

  let listadoCall = null;
  const strapi = {
    service: (uid) => {
      assert.equal(uid, ESPONTANEO_UID);
      return {
        listadoDetalle: async (serviceUid, page, populate, filtros) => {
          listadoCall = { serviceUid, page, populate, filtros };
          return mockResults;
        },
      };
    },
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  const filtros = { fecha_desde: '2026-11-01', fecha_hasta: '2026-11-30' };
  const result = await service.listado(2, filtros);

  assert.deepEqual(result, mockResults);
  assert.equal(listadoCall.serviceUid, ESPONTANEO_UID);
  assert.equal(listadoCall.page, 2);
  assert.deepEqual(listadoCall.filtros, filtros);
}); */

/* test('listado usa página 1 como default cuando no se especifica', async (t) => {
  const mockResults = { results: [], pagination: { page: 1 } };
  
  let pageUsed = null;
  const strapi = {
    service: (uid) => ({
      listadoDetalle: async (serviceUid, page) => {
        pageUsed = page;
        return mockResults;
      },
    }),
  };
  setGlobalStrapi(t, strapi);

  const service = espontaneoServiceFactory({ strapi });
  await service.listado();

  assert.equal(pageUsed, 1);
}); */


