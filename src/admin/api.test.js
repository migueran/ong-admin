const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function loadAdminApi(fetchClient) {
  const source = fs.readFileSync(require.resolve('./api.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  const fakeRequire = (name) => {
    assert.equal(name, '@strapi/strapi/admin');
    return { useFetchClient: () => fetchClient };
  };
  new Function('require', 'module', 'exports', code)(fakeRequire, module, module.exports);
  return module.exports;
}

test('el listado envía página y filtros opcionales a la ruta existente', async () => {
  const calls = [];
  const apiModule = loadAdminApi({
    get: async (url) => { calls.push(url); return { data: { results: [], pagination: {} } }; },
  });
  const api = apiModule.useMovimientosApi('recibos');
  await api.list(2, { cuenta: 'id /+', desde: '2024-01-01', hasta: '2024-01-31' });
  await api.list(1, { cuenta: apiModule.TODAS, desde: '', hasta: '' });
  assert.equal(calls[0], '/recibos?cuenta=id%20%2F%2B&desde=2024-01-01&hasta=2024-01-31&page=2');
  assert.equal(calls[1], '/recibos?page=1');
});

test('el payload de cuenta contable conecta el padre por documentId y no envía level', () => {
  const apiModule = loadAdminApi({});
  assert.equal(apiModule.UIDS.cuentaContable, 'api::cuenta-contable.cuenta-contable');
  assert.deepEqual(apiModule.cuentaContableListParams(2), {
    page: 2,
    pageSize: 200,
    'populate[0]': 'parent',
  });

  const payload = apiModule.buildCuentaContablePayload({
    codigo: ' 1.2 ',
    nombre: ' Caja ',
    parentDocumentId: 'cuenta-padre',
    naturaleza: 'DEUDORA',
    typeCuenta: 'ACTIVO',
    currency: 'ARS',
    isAttributable: true,
    bloqueado: false,
  });
  assert.deepEqual(payload, {
    codigo: '1.2',
    nombre: 'Caja',
    parent: { set: [{ documentId: 'cuenta-padre' }] },
    naturaleza: 'DEUDORA',
    typeCuenta: 'ACTIVO',
    currency: 'ARS',
    isAttributable: true,
    bloqueado: false,
  });
  assert.equal(Object.hasOwn(payload, 'level'), false);
  assert.throws(
    () => apiModule.buildCuentaContablePayload({
      codigo: '1',
      nombre: '  ',
      parentDocumentId: '',
      naturaleza: 'DEUDORA',
      typeCuenta: 'ACTIVO',
      currency: 'ARS',
      isAttributable: false,
      bloqueado: false,
    }),
    /El nombre es obligatorio/
  );
});

test('el listado de áreas incluye la página solicitada y el orden ascendente por nombre', async () => {
  const calls = [];
  const apiModule = loadAdminApi({
    get: async (url) => {
      calls.push(url);
      return { data: { results: [], pagination: { page: 3 } } };
    },
  });
  const response = await apiModule.useApi().list(
    apiModule.UIDS.area,
    apiModule.areaListParams(3)
  );
  assert.equal(
    calls[0],
    '/content-manager/collection-types/api::area.area?pageSize=10&page=3&sort=name%3AASC'
  );
  assert.deepEqual(response, { results: [], pagination: { page: 3 } });
});

test('el payload de área recorta el nombre y normaliza una descripción vacía', () => {
  const apiModule = loadAdminApi({});
  assert.deepEqual(apiModule.buildAreaPayload('  Centro  ', '   '), {
    name: 'Centro',
    description: null,
  });
  assert.throws(() => apiModule.buildAreaPayload('  ', ''), /El nombre es obligatorio/);
});

test('resolveGrupo reutiliza el área seleccionada sin crear otra', async () => {
  const apiModule = loadAdminApi({});
  const calls = [];
  const tracked = [];
  const api = {
    create: async (uid, body) => {
      calls.push({ uid, body });
      return { documentId: 'grupo-creado' };
    },
  };
  const groupId = await apiModule.resolveGrupo(api, {
    id: apiModule.NUEVO,
    name: 'Grupo nuevo',
    description: '',
    ubicacion: '',
    area: { id: 'area-existente', name: '', description: '' },
  }, (uid, documentId) => tracked.push([uid, documentId]));

  assert.equal(groupId, 'grupo-creado');
  assert.deepEqual(calls, [{
    uid: apiModule.UIDS.grupo,
    body: {
      name: 'Grupo nuevo',
      description: null,
      ubicacion: null,
      area: { set: [{ documentId: 'area-existente' }] },
    },
  }]);
  assert.deepEqual(tracked, [[apiModule.UIDS.grupo, 'grupo-creado']]);
});

test('resolveArea rechaza un nombre vacío antes de crear un área', async () => {
  const apiModule = loadAdminApi({});
  let creates = 0;
  const api = { create: async () => { creates += 1; } };
  await assert.rejects(
    apiModule.resolveArea(api, { id: apiModule.NUEVO, name: '  ', description: '' }, () => {}),
    /El nombre del área nueva es obligatorio/
  );
  assert.equal(creates, 0);
});

test('si falla la creación del grupo, withRollback elimina el área y conserva el error original', async () => {
  const apiModule = loadAdminApi({});
  const groupError = new Error('No se pudo guardar el grupo');
  const cleanupError = new Error('No se pudo limpiar el área');
  const calls = [];
  const api = {
    create: async (uid, body) => {
      calls.push({ type: 'create', uid, body });
      if (uid === apiModule.UIDS.area) return { documentId: 'area-nueva' };
      throw groupError;
    },
    remove: async (uid, documentId) => {
      calls.push({ type: 'remove', uid, documentId });
      throw cleanupError;
    },
  };

  await assert.rejects(
    apiModule.withRollback(api, (track) => apiModule.resolveGrupo(api, {
      id: apiModule.NUEVO,
      name: 'Grupo nuevo',
      description: '',
      ubicacion: '',
      area: { id: apiModule.NUEVO, name: ' Área nueva ', description: ' ' },
    }, track)),
    (error) => error === groupError
  );
  assert.deepEqual(calls, [
    {
      type: 'create',
      uid: apiModule.UIDS.area,
      body: { name: 'Área nueva', description: null },
    },
    {
      type: 'create',
      uid: apiModule.UIDS.grupo,
      body: {
        name: 'Grupo nuevo',
        description: null,
        ubicacion: null,
        area: { set: [{ documentId: 'area-nueva' }] },
      },
    },
    { type: 'remove', uid: apiModule.UIDS.area, documentId: 'area-nueva' },
  ]);
});

test('withRollback limpia en orden inverso y continúa si falla una limpieza', async () => {
  const apiModule = loadAdminApi({});
  const originalError = new Error('Error original');
  const calls = [];
  const api = {
    remove: async (uid, documentId) => {
      calls.push([uid, documentId]);
      if (documentId === 'grupo-creado') throw new Error('Fallo al limpiar grupo');
    },
  };

  await assert.rejects(
    apiModule.withRollback(api, async (track) => {
      track(apiModule.UIDS.area, 'area-creada');
      track(apiModule.UIDS.grupo, 'grupo-creado');
      throw originalError;
    }),
    (error) => error === originalError
  );
  assert.deepEqual(calls, [
    [apiModule.UIDS.grupo, 'grupo-creado'],
    [apiModule.UIDS.area, 'area-creada'],
  ]);
});

test('actualizar envía PUT /<recurso>/<documentId> con el cuerpo envuelto en data', async () => {
  const calls = [];
  const apiModule = loadAdminApi({
    put: async (url, body) => {
      calls.push([url, body]);
      return { data: { data: { documentId: 'aporte-1' } } };
    },
  });
  const result = await apiModule.useMovimientosApi('aportes').actualizar('aporte-1', { description: 'x' });
  assert.deepEqual(calls, [['/aportes/aporte-1', { data: { description: 'x' } }]]);
  assert.deepEqual(result, { documentId: 'aporte-1' });
});

test('actualizar espontáneo usa la ruta de edición de movimientos', async () => {
  let call;
  const apiModule = loadAdminApi({
    put: async (url, body) => {
      call = [url, body];
      return { data: { data: { documentId: 'esp-1' } } };
    },
  });

  await apiModule.useMovimientosApi('espontaneos').actualizar('esp-1', {
    description: 'Donación', aportante: 'Ana', date: '2026-02-01',
  });
  assert.deepEqual(call, ['/espontaneos/esp-1', {
    data: { description: 'Donación', aportante: 'Ana', date: '2026-02-01' },
  }]);
});

test('actualizar pago envía PUT /pagos/<documentId>', async () => {
  let call;
  const apiModule = loadAdminApi({
    put: async (url, body) => {
      call = [url, body];
      return { data: { data: { documentId: 'pago-1' } } };
    },
  });
  const data = { proveedor: 'prov', nroComprobante: 'F2', date: '2026-02-01', description: 'Pago' };
  await apiModule.usePagosApi().actualizar('pago-1', data);
  assert.deepEqual(call, ['/pagos/pago-1', { data }]);
});

test('actualizar recibo envía PUT /recibos/<documentId>', async () => {
  let call;
  const apiModule = loadAdminApi({
    put: async (url, body) => {
      call = [url, body];
      return { data: { data: { documentId: 'recibo-1' } } };
    },
  });
  const data = { nroComprobante: 'R2', date: '2026-02-01', description: 'Recibo' };
  await apiModule.useMovimientosApi('recibos').actualizar('recibo-1', data);
  assert.deepEqual(call, ['/recibos/recibo-1', { data }]);
});
