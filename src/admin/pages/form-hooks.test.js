const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTs(file, modules, react) {
  const source = fs.readFileSync(file, 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(
    (name) => {
      if (name === 'react') return react;
      if (name.endsWith('/Date')) {
        return loadTs(path.join(__dirname, '../components/Date.tsx'), { '@strapi/design-system': {} }, react);
      }
      if (name in modules) return modules[name];
      throw new Error(`Unexpected import: ${name}`);
    },
    module,
    module.exports
  );
  return module.exports;
}

const apiReal = loadTs(path.join(__dirname, '../api.ts'), {
  '@strapi/strapi/admin': { useFetchClient: () => ({}) },
}, { useState: () => [null, () => {}], useEffect: () => {} });

function createReact() {
  const states = [];
  const effects = [];
  let cursor = 0;
  return {
    useState(initial) {
      const index = cursor++;
      if (!Object.hasOwn(states, index)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], (value) => {
        states[index] = typeof value === 'function' ? value(states[index]) : value;
      }];
    },
    useEffect(effect) {
      const index = cursor++;
      if (!Object.hasOwn(effects, index)) effects[index] = effect() ?? null;
    },
    useCallback: (fn) => fn,
    reset() { cursor = 0; },
    unmount() {
      for (const cleanup of effects) if (typeof cleanup === 'function') cleanup();
    },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

function mount(file, exportName, args, api, notifications) {
  const react = createReact();
  const render = () => {
    react.reset();
    const hook = loadTs(path.join(__dirname, file), {
      '../../../api': { ...apiReal, useApi: () => api },
      '@strapi/strapi/admin': {
        useNotification: () => ({ toggleNotification: (message) => notifications.push(message) }),
      },
    }, react)[exportName];
    return hook(...args);
  };
  return { react, render };
}

test('usePagoForm carga opciones, conserva proveedor nuevo y verifica alta, edición, bloqueo y errores', async () => {
  const previousTZ = process.env.TZ;
  process.env.TZ = 'America/Argentina/Buenos_Aires';
  try {
    const notifications = [];
    const lists = [];
    const removed = [];
    let registrar;
    let actualizar;
    let failNext = false;
    const api = {
      list: async (uid, params) => {
        lists.push([uid, params]);
        if (uid === apiReal.UIDS.proveedor) return { results: [{ documentId: 'p1', name: 'Prov' }] };
        return { results: [{ documentId: 'c1', name: 'Caja' }] };
      },
      remove: async (...args) => removed.push(args),
    };
    const pagosApi = {
      registrar: async (body) => { registrar = body; if (failNext) throw new Error('falló el alta'); },
      actualizar: async (...args) => { actualizar = args; },
    };
    const saved = [];
    const mounted = mount('PagosPage/utils/usePagoForm.ts', 'usePagoForm', [pagosApi, async () => saved.push(true)], api, notifications);

    let form = mounted.render();
    await flush();
    form = mounted.render();
    assert.equal(lists.length, 2);
    assert.equal(form.cuentas[0].documentId, 'c1');
    mounted.render();
    await flush();
    assert.equal(lists.length, 2, 'la carga inicial no se repite');

    form = mounted.render();
    form.openForm('nuevo');
    form = mounted.render();
    await form.save();
    form = mounted.render();
    assert.equal(form.error, 'Elegí una cuenta');
    assert.equal(registrar, undefined);

    form.setField('cuentaId', 'c1');
    form.setField('amount', '0');
    form.setField('date', '2026-02-03T00:00:00');
    form.setField('nroComprobante', 'F1');
    form = mounted.render();
    await form.save();
    form = mounted.render();
    assert.equal(form.error, 'Elegí un proveedor o creá uno nuevo');

    form.setField('proveedorId', apiReal.NUEVO);
    form = mounted.render();
    await form.save();
    form = mounted.render();
    assert.equal(form.error, 'El nombre del proveedor nuevo es obligatorio');

    form.setProveedorField('name', ' Nuevo ');
    form.setProveedorField('cuit', ' ');
    form.setField('amount', '12.5');
    form.setField('description', ' pago ');
    form.setField('nroComprobante', ' F9 ');
    form = mounted.render();
    await form.save();
    assert.equal(registrar.cuenta, 'c1');
    assert.equal(registrar.amount, 12.5);
    assert.equal(registrar.nroComprobante, 'F9');
    assert.equal(registrar.description, 'pago');
    assert.equal(registrar.date, '2026-02-03T03:00:00.000Z');
    assert.deepEqual(registrar.proveedorNuevo, {
      name: 'Nuevo', cuit: null, domicilio: null, mail: null, phone: null, description: null,
    });
    assert.equal(notifications.at(-1).message, 'Pago guardado');
    assert.equal(saved.length, 1);
    form = mounted.render();
    assert.equal(form.editing, null);
    assert.equal(form.proveedores[0].documentId, 'p1');

    failNext = true;
    form.openForm('nuevo');
    form = mounted.render();
    form.setField('cuentaId', 'c1');
    form.setField('proveedorId', 'p1');
    form.setField('amount', '1');
    form.setField('date', '2026-02-03T00:00:00');
    form.setField('nroComprobante', 'F1');
    form = mounted.render();
    const before = notifications.length;
    await form.save();
    form = mounted.render();
    assert.equal(form.error, 'falló el alta');
    assert.equal(form.editing, 'nuevo');
    assert.equal(notifications.length, before);

    const doc = {
      documentId: 'pago',
      proveedor: { documentId: 'p1', name: 'Prov' },
      nroComprobante: 'F1',
      description: 'antes',
      movimiento: { date: '2026-02-02T02:30:00.000Z', bloqueado: false },
    };
    form.openForm(doc);
    form = mounted.render();
    assert.equal(form.values.date, '2026-02-01T23:30:00');
    form.setField('nroComprobante', ' F2 ');
    form.setField('description', ' nuevo ');
    form = mounted.render();
    await form.save();
    assert.deepEqual(actualizar, ['pago', {
      proveedor: 'p1', nroComprobante: 'F2', description: 'nuevo',
    }]);

    form = mounted.render();
    form.openForm(doc);
    form = mounted.render();
    form.setField('date', '2026-02-03T00:00:00');
    form = mounted.render();
    await form.save();
    assert.equal(actualizar[1].date, '2026-02-03T03:00:00.000Z');

    form = mounted.render();
    form.openForm({ ...doc, movimiento: { ...doc.movimiento, bloqueado: true } });
    form = mounted.render();
    actualizar = undefined;
    await form.save();
    assert.equal(actualizar, undefined);
    assert.equal(form.bloqueado, true);
    assert.equal(removed.length, 0);
  } finally {
    if (previousTZ === undefined) delete process.env.TZ;
    else process.env.TZ = previousTZ;
  }
});

test('useGrupoForm carga áreas y socios, exige responsables distintos y revierte relaciones ante errores', async () => {
  const notifications = [];
  const lists = [];
  const removed = [];
  const created = [];
  let updated;
  const api = {
    list: async (uid, params) => {
      lists.push([uid, params]);
      if (uid === apiReal.UIDS.area) return { results: [{ documentId: 'area', name: 'Área' }] };
      return { results: [{ documentId: 'socio', name: 'Ana', surname: 'Paz' }] };
    },
    create: async (uid, body) => {
      created.push([uid, body]);
      if (uid === apiReal.UIDS.area) return { documentId: 'area-nueva' };
      if (body.fail) throw new Error('falló el grupo');
      return { documentId: 'grupo-nuevo' };
    },
    update: async (...args) => { updated = args; },
    remove: async (...args) => removed.push(args),
  };
  const saved = [];
  const mounted = mount('GruposPage/utils/useGrupoForm.ts', 'useGrupoForm', [async () => saved.push(true)], api, notifications);
  let form = mounted.render();
  await form.openForm('nuevo');
  form = mounted.render();
  assert.equal(form.editing, 'nuevo');
  assert.equal(form.areas[0].documentId, 'area');
  assert.deepEqual(form.socios, []);
  assert.equal(lists.some(([uid]) => uid === apiReal.UIDS.socio), false);

  const doc = {
    documentId: 'grupo', name: 'Norte', description: 'desc', ubicacion: 'CABA',
    area: { documentId: 'area' }, rsg: { documentId: 's1' }, alterno: { documentId: 's2' },
  };
  await form.openForm(doc);
  form = mounted.render();
  assert.equal(form.values.name, 'Norte');
  assert.equal(form.values.rsg, 's1');
  assert.equal(form.values.alterno, 's2');
  assert.equal(form.socios[0].documentId, 'socio');
  assert.equal(lists.at(-1)[1]['filters[grupo][documentId][$eq]'], 'grupo');

  api.list = async () => { throw new Error('sin áreas'); };
  const before = notifications.length;
  await form.openForm('nuevo');
  form = mounted.render();
  assert.equal(form.editing, doc);
  assert.equal(notifications[before].message, 'sin áreas');
  api.list = async (uid, params) => {
    lists.push([uid, params]);
    return { results: [] };
  };

  form.setField('name', '   ');
  form = mounted.render();
  await form.save();
  form = mounted.render();
  assert.equal(form.error, 'El nombre es obligatorio');

  form.setField('name', 'Norte');
  form.setField('rsg', 's1');
  form.setField('alterno', 's1');
  form = mounted.render();
  await form.save();
  form = mounted.render();
  assert.equal(form.error, 'El RSG y el alterno deben ser socios distintos');
  assert.equal(updated, undefined);

  form.setField('alterno', 's2');
  form.setField('area', { id: 'area', name: '', description: '' });
  form.setField('description', ' desc ');
  form.setField('ubicacion', ' ');
  form = mounted.render();
  await form.save();
  assert.equal(updated[0], apiReal.UIDS.grupo);
  assert.equal(updated[1], 'grupo');
  assert.deepEqual(updated[2], {
    name: 'Norte',
    description: 'desc',
    ubicacion: null,
    area: { set: [{ documentId: 'area' }] },
    rsg: { set: [{ documentId: 's1' }] },
    alterno: { set: [{ documentId: 's2' }] },
  });
  assert.equal(saved.length, 1);

  form = mounted.render();
  await form.openForm('nuevo');
  form = mounted.render();
  form.setField('name', 'Sur');
  form.setField('area', { id: apiReal.NUEVO, name: 'Nueva', description: ' ' });
  form = mounted.render();
  created.length = 0;
  await form.save();
  assert.equal(created[0][0], apiReal.UIDS.area);
  assert.equal(created[1][0], apiReal.UIDS.grupo);
  assert.deepEqual(created[1][1].area, { connect: [{ documentId: 'area-nueva' }] });

  form = mounted.render();
  await form.openForm('nuevo');
  form = mounted.render();
  form.setField('name', 'Falla');
  form.setField('area', { id: apiReal.NUEVO, name: 'Temporal', description: '' });
  form = mounted.render();
  const originalCreate = api.create;
  api.create = async (uid, body) => {
    if (uid === apiReal.UIDS.grupo) throw new Error('falló el grupo');
    return originalCreate(uid, body);
  };
  removed.length = 0;
  await form.save();
  form = mounted.render();
  assert.equal(form.error, 'falló el grupo');
  assert.deepEqual(removed, [[apiReal.UIDS.area, 'area-nueva']]);
  assert.equal(form.editing, 'nuevo');
});

test('useSocioForm filtra usuarios, guarda relaciones, refresca grupos y revierte altas anidadas', async () => {
  const notifications = [];
  const lists = [];
  const removed = [];
  const created = [];
  let updated;
  const api = {
    list: async (uid, params) => {
      lists.push([uid, params]);
      if (uid === apiReal.UIDS.grupo) return { results: [{ documentId: 'g1', name: 'Norte' }] };
      if (uid === apiReal.UIDS.area) return { results: [{ documentId: 'a1', name: 'Área' }] };
      if (uid === apiReal.UIDS.user) return { results: [
        { documentId: 'u1', username: 'ana' },
        { documentId: 'u2', username: 'luis' },
        { documentId: 'u3', username: 'actual' },
      ] };
      return { results: [{ user: { documentId: 'u2' } }, { user: { documentId: 'u3' } }, { user: {} }] };
    },
    create: async (uid, body) => {
      created.push([uid, body]);
      if (uid === apiReal.UIDS.area) return { documentId: 'area-nueva' };
      if (uid === apiReal.UIDS.grupo) return { documentId: 'grupo-nuevo' };
      if (body.fail) throw new Error('falló el socio');
      return { documentId: 'socio-nuevo' };
    },
    update: async (...args) => { updated = args; },
    remove: async (...args) => removed.push(args),
  };
  const saved = [];
  const mounted = mount('SociosPage/utils/useSocioForm.ts', 'useSocioForm', [async () => saved.push(true)], api, notifications);
  let form = mounted.render();
  await flush();
  form = mounted.render();
  assert.equal(form.grupos[0].documentId, 'g1');
  const initialLists = lists.length;
  mounted.render();
  await flush();
  assert.equal(lists.length, initialLists);

  const doc = {
    documentId: 'socio', name: 'Ana', surname: 'Paz', cuil: '20', domicilio: 'Calle',
    description: 'nota', mail: 'ana@example.com', phone: '123', active: false,
    grupo: { documentId: 'g1' }, user: { documentId: 'u3' },
  };
  await form.openForm(doc);
  form = mounted.render();
  assert.deepEqual(form.usuarios.map((user) => user.documentId), ['u1', 'u3']);
  assert.equal(form.form.surname, 'Paz');
  assert.equal(form.form.active, false);
  assert.equal(form.grupo.id, 'g1');
  assert.equal(form.usuario, 'u3');

  api.list = async () => { throw new Error('sin opciones'); };
  await form.openForm('nuevo');
  form = mounted.render();
  assert.equal(form.editing, doc);
  assert.equal(notifications.at(-1).message, 'sin opciones');
  api.list = async (uid) => {
    lists.push([uid]);
    if (uid === apiReal.UIDS.grupo) return { results: [{ documentId: 'g2', name: 'Sur' }] };
    return { results: [] };
  };

  form.setField('name')(' ');
  form = mounted.render();
  await form.save();
  form = mounted.render();
  assert.equal(form.error, 'El nombre es obligatorio');
  form.setField('name')('Ana');
  form.setField('surname')(' ');
  form = mounted.render();
  await form.save();
  form = mounted.render();
  assert.equal(form.error, 'El apellido es obligatorio');

  await form.openForm('nuevo');
  form = mounted.render();
  form.setField('name')(' Luis ');
  form.setField('surname')(' Gómez ');
  form.setField('cuil')(' ');
  form.setGrupo({ ...apiReal.emptyGrupo(), id: 'g1' });
  form.setUsuario('u1');
  form = mounted.render();
  await form.save();
  assert.equal(created.at(-1)[0], apiReal.UIDS.socio);
  assert.equal(created.at(-1)[1].name, 'Luis');
  assert.equal(created.at(-1)[1].cuil, null);
  assert.deepEqual(created.at(-1)[1].grupo, { connect: [{ documentId: 'g1' }] });
  assert.deepEqual(created.at(-1)[1].user, { connect: [{ documentId: 'u1' }] });
  assert.equal(saved.length, 1);
  form = mounted.render();
  assert.equal(form.grupos[0].documentId, 'g2');

  await form.openForm('nuevo');
  form = mounted.render();
  form.setField('name')('Sin');
  form.setField('surname')('Usuario');
  form.setGrupo({ ...apiReal.emptyGrupo(), id: 'g1' });
  form = mounted.render();
  await form.save();
  assert.equal(created.at(-1)[1].user, undefined);

  form = mounted.render();
  await form.openForm(doc);
  form = mounted.render();
  form.setUsuario('__sin__');
  form.setGrupo({ ...apiReal.emptyGrupo(), id: 'g1' });
  form = mounted.render();
  await form.save();
  assert.equal(updated[0], apiReal.UIDS.socio);
  assert.equal(updated[1], 'socio');
  assert.deepEqual(updated[2].grupo, { set: [{ documentId: 'g1' }] });
  assert.deepEqual(updated[2].user, { set: [] });

  form = mounted.render();
  await form.openForm('nuevo');
  form = mounted.render();
  form.setField('name')('Nuevo');
  form.setField('surname')('Grupo');
  form.setGrupo({
    ...apiReal.emptyGrupo(),
    id: apiReal.NUEVO,
    name: 'Grupo nuevo',
    area: { id: apiReal.NUEVO, name: 'Área nueva', description: '' },
  });
  form = mounted.render();
  const originalCreate = api.create;
  api.create = async (uid, body) => {
    if (uid === apiReal.UIDS.socio) throw new Error('falló el socio');
    return originalCreate(uid, body);
  };
  removed.length = 0;
  const savedBefore = saved.length;
  await form.save();
  form = mounted.render();
  assert.equal(form.error, 'falló el socio');
  assert.deepEqual(removed, [
    [apiReal.UIDS.grupo, 'grupo-nuevo'],
    [apiReal.UIDS.area, 'area-nueva'],
  ]);
  assert.equal(saved.length, savedBefore);
});
