const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

function loadComponent(file, modules, react = React) {
  const source = fs.readFileSync(file, 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(
    (name) => {
      if (name === 'react') return react;
      if (
        name === '../components/Date' ||
        name === '../../components/Date' ||
        name === '../../../components/Date'
      ) return loadComponent(path.join(__dirname, '../..', 'Date.tsx'), { '@strapi/design-system': designSystem }, react);
      if (name === './LockStatus' || name === '../../components/data-table/LockStatus') {
        return loadComponent(path.join(__dirname, '..', 'LockStatus.tsx'), { '@strapi/design-system': designSystem }, react);
      }
      if (name in modules) return modules[name];
      if (name === './utils/useAporteForm') {
        return loadComponent(path.join(path.dirname(file), 'utils/useAporteForm.ts'), {
          '../../../api': modules['../../api'],
          '@strapi/strapi/admin': modules['@strapi/strapi/admin'],
        }, react);
      }
      if (name === './utils/useReciboForm') {
        return loadComponent(path.join(path.dirname(file), 'utils/useReciboForm.ts'), {
          '../../../api': modules['../../api'],
          '@strapi/strapi/admin': modules['@strapi/strapi/admin'],
        }, react);
      }
      if (name === './utils/useEspontaneoForm') {
        return loadComponent(path.join(path.dirname(file), 'utils/useEspontaneoForm.ts'), {
          '../../../api': modules['../../../api'],
          '@strapi/strapi/admin': modules['@strapi/strapi/admin'],
        }, react);
      }
      if (name === './utils/usePagoForm') {
        return loadComponent(path.join(path.dirname(file), 'utils/usePagoForm.ts'), {
          '../../../api': modules['../../../api'],
          '@strapi/strapi/admin': modules['@strapi/strapi/admin'],
        }, react);
      }
      if (name === './utils/useCorreccionForm') {
        return loadComponent(path.join(path.dirname(file), 'utils/useCorreccionForm.ts'), {
          '../../../api': modules['../../../api'],
          '@strapi/strapi/admin': modules['@strapi/strapi/admin'],
        }, react);
      }
      if (name === '.') {
        return loadComponent(path.join(path.dirname(file), 'index.ts'), modules, react);
      }
      if (name in modules) return modules[name];
      throw new Error(`Unexpected import: ${name}`);
    },
    module,
    module.exports
  );
  return module.exports;
}

const passthrough = ({ children }) => React.createElement('div', null, children);
const icon = () => React.createElement('svg');
const designSystem = {
  Typography: ({ children, textColor }) => React.createElement('div', { 'data-color': textColor }, children),
  IconButton: ({ label, disabled, children }) =>
    React.createElement('button', { 'aria-label': label, disabled }, children),
  Table: passthrough,
  Tbody: passthrough,
  Td: passthrough,
  Thead: passthrough,
  Tr: passthrough,
  Th: passthrough,
  Flex: passthrough,
};
const icons = { Eye: icon, Pencil: icon, Trash: icon, Lock: icon, Plus: icon, ChevronDown: icon, ChevronUp: icon, Download: icon };
const { fechaHora, fechaHoraInput } = loadComponent(path.join(__dirname, '../..', 'Date.tsx'), {
  '@strapi/design-system': designSystem,
});
const { DataTable } = loadComponent(path.join(__dirname, '../', 'index.tsx'), {
  '@strapi/design-system': designSystem,
  '@strapi/icons': icons,
});

test('el estado de bloqueo es un icono informativo no interactivo para cada aporte', () => {
  const markup = renderToStaticMarkup(React.createElement(DataTable, {
    headers: [],
    rows: [
      { doc: { documentId: 'a', movimiento: { bloqueado: true } }, cells: [] },
      { doc: { documentId: 'b', movimiento: { bloqueado: false } }, cells: [] },
    ],
    onEdit: () => {},
    showLockStatus: true,
    editBlocked: true,
    getLockStatus: (doc) => !!doc.movimiento?.bloqueado,
  }));
  assert.match(markup, /<span role="img" aria-label="Bloqueado" title="Bloqueado">/);
  assert.match(markup, /<span role="img" aria-label="Desbloqueado" title="Desbloqueado">/);
  assert.match(markup, /data-color="danger600"><span role="img" aria-label="Bloqueado"[^>]*>.*?d="M5 6V4a3 3 0 0 1 6 0v2"/);
  assert.match(markup, /data-color="success600"><span role="img" aria-label="Desbloqueado"[^>]*>.*?d="M5 6V4a3 3 0 0 1 5.85-.94"/);
  assert.doesNotMatch(markup, /aria-label="(?:Bloquear|Desbloquear)"/);
  assert.equal((markup.match(/<button aria-label="Editar">/g) || []).length, 2);
});

test('la tabla deshabilita la eliminación cuando el movimiento está bloqueado', () => {
  const markup = renderToStaticMarkup(React.createElement(DataTable, {
    headers: [],
    rows: [{ doc: { documentId: 'a', movimiento: { bloqueado: true } }, cells: [] }],
    onEdit: () => {},
    onDelete: () => {},
    getLockStatus: (doc) => !!doc.movimiento?.bloqueado,
  }));
  assert.match(markup, /<button aria-label="Editar" disabled=""/);
  assert.match(markup, /<button aria-label="Eliminar" disabled=""/);
  assert.doesNotMatch(markup, /aria-label="(?:Bloquear|Desbloquear)"/);
});

test('recibos, pagos y espontáneos muestran el bloqueo del movimiento y protegen el formulario', () => {
  for (const file of ['RecibosPage', 'PagosPage', 'EspontaneosPage']) {
    for (const blocked of [true, false]) {
      let index = 0;
      const doc = { documentId: 'doc', bloqueado: !blocked, movimiento: { bloqueado: blocked, cuenta: { documentId: 'cuenta' } } };
      const fakeReact = {
        ...React,
        useEffect: () => {},
        useState: (initial) => [file === 'PagosPage' ? initial : (index++ === 2 ? doc : initial), () => {}],
      };
      let table;
      let modal;
      let account;
      let alert = false;
      const components = new Proxy({}, {
        get: (_, name) => {
          if (name === 'DataTable') return (props) => { table = props; return null; };
          if (name === 'FormModal') return (props) => { modal = props; return React.createElement('div', null, props.children); };
          if (name === 'Select') return (props) => { if (props.label === 'Cuenta' && props.required) account = props; return null; };
          if (name === 'Text') return (props) => { if (props.label === 'Cuenta') account = props; return null; };
          return passthrough;
        },
      });
      const page = loadComponent(path.join(__dirname, `../../../pages/${file}/index.tsx`), {
        '@strapi/design-system': {
          ...designSystem, Button: passthrough,
          Alert: ({ children }) => { alert = String(children).includes('bloqueado'); return null; },
        },
        '@strapi/icons': icons,
        '@strapi/strapi/admin': {
          Layouts: { Header: passthrough, Content: passthrough },
          Page: { Main: passthrough, Loading: passthrough },
          useNotification: () => ({ toggleNotification: () => {} }),
        },
        '../../api': { UIDS: {}, useApi: () => ({}), useMovimientosApi: () => ({}), usePagosApi: () => ({}) },
        '../../components': components,
        '../../components/utils/useListadoMovimientos': {
          useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: () => {} }),
        },
        './utils/useReciboForm': {
          useReciboForm: () => ({
            cuentas: [], editing: doc, esNuevo: false, bloqueado: blocked,
            values: { cuentaId: 'cuenta', amount: '', date: '', description: '', nroComprobante: 'R1' },
            setField: () => {}, saving: false, error: null,
            openForm: () => {}, closeForm: () => {}, save: async () => {},
          }),
        },
        './utils/useEspontaneoForm': {
          useEspontaneoForm: () => ({
            cuentas: [], editing: doc, esNuevo: false, bloqueado: blocked,
            values: { cuentaId: 'cuenta', amount: '', date: '', description: '', aportante: 'Ana' },
            setField: () => {}, saving: false, error: null,
            openForm: () => {}, closeForm: () => {}, save: async () => {},
          }),
        },
        './utils/usePagoForm': {
          usePagoForm: () => ({
            proveedores: [], cuentas: [], editing: doc, esNuevo: false, bloqueado: blocked,
            values: { proveedorId: 'prov', nuevoProveedor: {}, cuentaId: 'cuenta', amount: '', date: '', nroComprobante: 'F1', description: '' },
            setField: () => {}, setProveedorField: () => {}, saving: false, error: null,
            openForm: () => {}, closeForm: () => {}, save: async () => {},
          }),
        },
      }, fakeReact).default;
      renderToStaticMarkup(page());
      assert.equal(table.getLockStatus(doc), blocked, file);
      assert.equal(table.headers.includes('Bloqueado'), false, file);
      assert.equal(table.rows[0].cells.length, table.headers.length, file);
      assert.equal(table.showLockStatus, true, file);
      assert.equal(table.onToggleLock, undefined, file);
      assert.equal(modal.disabled, blocked, file);
      assert.equal(account.disabled, true, file);
      assert.equal(alert, blocked, file);
    }
  }
});

// test('tablas, formularios y detalles muestran la fecha correspondiente', () => {
//   for (const file of ['RecibosPage', 'PagosPage', 'EspontaneosPage', 'CorreccionesPage']) {
//     const doc = {
//       documentId: 'doc', date: '2024-01-01T12:00:00.000Z',
//       movimiento: { date: '2026-02-01T12:00:00.000Z', cuenta: { documentId: 'cuenta' } },
//     };
//     const isCorrection = file === 'CorreccionesPage';
//     const viewingIndex = file === 'PagosPage' ? 7 : isCorrection ? 6 : 5;
//     let index = 0;
//     let table;
//     let view;
//     const fakeReact = {
//       ...React,
//       useEffect: () => {},
//       useState: (initial) => {
//         const current = index++;
//         if (file === 'PagosPage') return [current === 2 ? doc : initial, () => {}];
//         if (file === 'RecibosPage' || file === 'EspontaneosPage') return [current === 1 ? doc : initial, () => {}];
//         return [current === viewingIndex || (!isCorrection && current === 2) ? doc : initial, () => {}];
//       },
//     };
//     const components = new Proxy({}, {
//       get: (_, name) => {
//         if (name === 'DataTable') return (props) => { table = props; return null; };
//         if (name === 'ViewModal') return (props) => { view = props; return null; };
//         if (name === 'FormModal') return (props) => React.createElement('div', null, props.children);
//         return passthrough;
//       },
//     });
//     const page = loadComponent(path.join(__dirname, isCorrection ? '../../../pages/CorreccionesPage/index.tsx' : `../../../pages/${file}/index.tsx`), {
//       '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
//       '@strapi/icons': icons,
//       '@strapi/strapi/admin': {
//         Layouts: { Header: passthrough, Content: passthrough },
//         Page: { Main: passthrough, Loading: passthrough },
//         useNotification: () => ({ toggleNotification: () => {} }),
//       },
//       [isCorrection ? '../api' : '../../api']: {
//         UIDS: {}, useApi: () => ({}), useMovimientosApi: () => ({}),
//         usePagosApi: () => ({}), useCorreccionesApi: () => ({}), useMovimientosCorregibles: () => () => {},
//       },
//       [isCorrection ? '../components' : '../../components']: components,
//       [isCorrection ? '../components/utils/useListadoMovimientos' : '../../components/utils/useListadoMovimientos']: {
//         useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: () => {} }),
//       },
//       './utils/useReciboForm': {
//         useReciboForm: () => ({
//           cuentas: [], editing: doc, esNuevo: false, bloqueado: false,
//           values: { cuentaId: 'cuenta', amount: '', date: fechaHoraInput(doc.movimiento.date), description: '', nroComprobante: 'R1' },
//           setField: () => {}, saving: false, error: null,
//           openForm: () => {}, closeForm: () => {}, save: async () => {},
//         }),
//       },
//       './utils/useEspontaneoForm': {
//         useEspontaneoForm: () => ({
//           cuentas: [], editing: doc, esNuevo: false, bloqueado: false,
//           values: { cuentaId: 'cuenta', amount: '', date: fechaHoraInput(doc.movimiento.date), description: '', aportante: 'Ana' },
//           setField: () => {}, saving: false, error: null,
//           openForm: () => {}, closeForm: () => {}, save: async () => {},
//         }),
//       },
//       './utils/usePagoForm': {
//         usePagoForm: () => ({
//           proveedores: [], cuentas: [], editing: null, esNuevo: false, bloqueado: false,
//           values: { proveedorId: '', nuevoProveedor: {}, cuentaId: '', amount: '', date: '', nroComprobante: '', description: '' },
//           setField: () => {}, setProveedorField: () => {}, saving: false, error: null,
//           openForm: () => {}, closeForm: () => {}, save: async () => {},
//         }),
//       },
//     }, fakeReact).default;
//     renderToStaticMarkup(page());
//     const expected = fechaHora(isCorrection ? doc.date : doc.movimiento.date);
//     assert.equal(table.rows[0].cells[0], expected, file);
//     assert.equal(view.fields.find(([label]) => label === 'Fecha')[1], expected, file);
//     if (file === 'RecibosPage' || file === 'EspontaneosPage') {
//       assert.ok(view.title.includes(expected), file);
//     }
//   }
// });

test('edición de recibo usa la fecha del movimiento y respeta el bloqueo', async () => {
  const previousTZ = process.env.TZ;
  process.env.TZ = 'America/Argentina/Buenos_Aires';
  try {
    const sinCambio = fechaHoraInput('2026-02-02T02:30:00.000Z');
    for (const [blocked, date, expectedDate] of [
      [false, sinCambio, undefined],
      [false, '2026-02-03T00:00:00', '2026-02-03T03:00:00.000Z'],
      [true, '2026-02-03T00:00:00', '2026-02-03T03:00:00.000Z'],
    ]) {
      const doc = {
        documentId: 'recibo', date: '2024-01-01T03:00:00.000Z', bloqueado: !blocked,
        nroComprobante: 'R1', description: 'antes',
        movimiento: { date: '2026-02-02T02:30:00.000Z', bloqueado: blocked, cuenta: { name: 'Cuenta' } },
      };
      let index = 0;
      const setters = [];
      const fields = [];
      let modal;
      let table;
      let request;
      let alert = false;
      const fakeReact = {
        ...React, useEffect: () => {},
        useState: (initial) => {
          const current = index++;
          const values = { 2: doc, 12: date, 13: ' nueva ', 14: { nroComprobante: ' R2 ' } };
          return [current in values ? values[current] : initial, (value) => { setters[current] = value; }];
        },
      };
      const components = new Proxy({}, {
        get: (_, name) => {
          if (name === 'DataTable') return (props) => { table = props; return null; };
          if (name === 'FormModal') return (props) => { modal = props; return React.createElement('div', null, props.children); };
          if (['DateInput', 'DateTimeInput', 'TextMultiline', 'Text'].includes(name)) return (props) => {
            if (!['Desde', 'Hasta'].includes(props.label)) fields.push([name, props]);
            return null;
          };
          return passthrough;
        },
      });
      const page = loadComponent(path.join(__dirname, '../../../pages/RecibosPage/index.tsx'), {
        '@strapi/design-system': {
          ...designSystem, Button: passthrough,
          Alert: ({ children }) => { alert = String(children).includes('bloqueado'); return null; },
        },
        '@strapi/icons': icons,
        '@strapi/strapi/admin': {
          Layouts: { Header: passthrough, Content: passthrough }, Page: { Main: passthrough, Loading: passthrough },
          useNotification: () => ({ toggleNotification: () => {} }),
        },
        '../../api': {
          UIDS: {}, useApi: () => ({}),
          useMovimientosApi: () => ({ actualizar: async (...args) => { request = args; } }),
        },
        '../../components': components,
        '../../components/utils/useListadoMovimientos': {
          useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: async () => {} }),
        },
        './utils/useReciboForm': {
          useReciboForm: (movApi) => ({
            cuentas: [], editing: doc, esNuevo: false, bloqueado: blocked,
            values: { cuentaId: 'cuenta', amount: '', date, description: 'nueva', nroComprobante: 'R2' },
            setField: () => {}, saving: false, error: null,
            openForm: () => {}, closeForm: () => {}, save: async () => {
              if (!blocked) await movApi.actualizar('recibo', {
                nroComprobante: 'R2', description: 'nueva',
                ...(expectedDate ? { date: expectedDate } : {}),
              });
            },
          }),
        },
      }, fakeReact).default;
      renderToStaticMarkup(page());
      table.onEdit(doc);
      assert.equal(table.rows[0].cells[0], fechaHora(doc.movimiento.date));
      assert.equal(table.getLockStatus(doc), blocked);
      assert.equal(modal.disabled, blocked);
      assert.equal(alert, blocked);
      assert.equal(fields.find(([name, p]) => name === 'Text' && p.label === 'Cuenta')[1].disabled, true);
      if (blocked) assert.ok(fields.every(([, p]) => p.disabled));
      await modal.onSubmit();
      if (blocked) {
        assert.equal(request, undefined);
      } else {
        assert.deepEqual(request, ['recibo', {
          nroComprobante: 'R2', description: 'nueva', ...(expectedDate ? { date: expectedDate } : {}),
        }]);
      }
    }
  } finally {
    if (previousTZ === undefined) delete process.env.TZ;
    else process.env.TZ = previousTZ;
  }
});

test('edición de espontáneo usa la fecha local del movimiento y envía solo campos editables', async () => {
  const previousTZ = process.env.TZ;
  process.env.TZ = 'America/Argentina/Buenos_Aires';
  try {
    const doc = {
      documentId: 'esp', description: 'antes', aportante: 'Ana',
      movimiento: { date: '2026-02-02T02:30:00.000Z', bloqueado: false, cuenta: { name: 'Cuenta' } },
    };
    const sinCambio = fechaHoraInput('2026-02-02T02:30:00.000Z');
    for (const [date, expected] of [[sinCambio, undefined], ['2026-02-03T00:00:00', '2026-02-03T03:00:00.000Z']]) {
      let index = 0;
      const setters = [];
      const fields = [];
      let modal;
      let table;
      let request;
      const fakeReact = {
        ...React, useEffect: () => {},
        useState: (initial) => {
          const current = index++;
          const values = { 2: doc, 12: date, 13: ' nueva ', 14: { aportante: ' Luis ' } };
          return [current in values ? values[current] : initial, (value) => { setters[current] = value; }];
        },
      };
      const components = new Proxy({}, {
        get: (_, name) => {
          if (name === 'DataTable') return (props) => { table = props; return null; };
          if (name === 'FormModal') return (props) => { modal = props; return React.createElement('div', null, props.children); };
          if (['DateInput', 'DateTimeInput', 'TextMultiline', 'Text', 'Select'].includes(name)) return (props) => { fields.push([name, props]); return null; };
          return passthrough;
        },
      });
      const page = loadComponent(path.join(__dirname, '../../../pages/EspontaneosPage/index.tsx'), {
        '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
        '@strapi/icons': icons,
        '@strapi/strapi/admin': {
          Layouts: { Header: passthrough, Content: passthrough }, Page: { Main: passthrough, Loading: passthrough },
          useNotification: () => ({ toggleNotification: () => {} }),
        },
        '../../api': {
          UIDS: {}, useApi: () => ({}),
          useMovimientosApi: () => ({ actualizar: async (...args) => { request = args; } }),
        },
        '../../components': components,
        '../../components/utils/useListadoMovimientos': {
          useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: async () => {} }),
        },
        './utils/useEspontaneoForm': {
          useEspontaneoForm: (movApi) => ({
            cuentas: [], editing: doc, esNuevo: false, bloqueado: false,
            values: { cuentaId: 'cuenta', amount: '', date, description: 'nueva', aportante: 'Luis' },
            setField: () => {}, saving: false, error: null,
            openForm: () => {}, closeForm: () => {},
            save: async () => {
              await movApi.actualizar('esp', {
                description: 'nueva', aportante: 'Luis',
                ...(expected ? { date: expected } : {}),
              });
            },
          }),
        },
      }, fakeReact).default;
      renderToStaticMarkup(page());
      table.onEdit(doc);
      assert.equal(table.rows[0].cells[1], 'Ana');
      assert.equal(fields.find(([name, p]) => name === 'Text' && p.label === 'Cuenta')[1].disabled, true);
      assert.equal(fields.some(([, p]) => p.label === 'Grupo'), false);
      await modal.onSubmit();
      assert.deepEqual(request, ['esp', {
        description: 'nueva', aportante: 'Luis', ...(expected ? { date: expected } : {}),
      }]);
    }
  } finally {
    if (previousTZ === undefined) delete process.env.TZ;
    else process.env.TZ = previousTZ;
  }
});

test('el formulario de espontáneo bloqueado deshabilita todos sus campos editables', () => {
  let index = 0;
  let modal;
  const fields = [];
  const doc = { documentId: 'esp', movimiento: { bloqueado: true } };
  const fakeReact = { ...React, useEffect: () => {}, useState: (initial) => [index++ === 2 ? doc : initial, () => {}] };
  const components = new Proxy({}, {
    get: (_, name) => {
      if (name === 'FormModal') return (props) => { modal = props; return React.createElement('div', null, props.children); };
      if (['DateInput', 'DateTimeInput', 'TextMultiline', 'Text'].includes(name)) return (props) => {
        if (!['Desde', 'Hasta'].includes(props.label)) fields.push(props);
        return null;
      };
      return passthrough;
    },
  });
  const page = loadComponent(path.join(__dirname, '../../../pages/EspontaneosPage/index.tsx'), {
    '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
    '@strapi/icons': icons,
    '@strapi/strapi/admin': {
      Layouts: { Header: passthrough, Content: passthrough }, Page: { Main: passthrough, Loading: passthrough },
      useNotification: () => ({ toggleNotification: () => {} }),
    },
    '../../api': { UIDS: {}, useApi: () => ({}), useMovimientosApi: () => ({}) },
    '../../components': components,
    '../../components/utils/useListadoMovimientos': {
      useListadoMovimientos: () => ({ rows: [], pageInfo: {}, loading: false, load: () => {} }),
    },
    './utils/useEspontaneoForm': {
      useEspontaneoForm: () => ({
        cuentas: [], editing: doc, esNuevo: false, bloqueado: true,
        values: { cuentaId: 'cuenta', amount: '', date: '', description: '', aportante: '' },
        setField: () => {}, saving: false, error: null,
        openForm: () => {}, closeForm: () => {}, save: async () => {},
      }),
    },
  }, fakeReact).default;
  renderToStaticMarkup(page());
  assert.equal(modal.disabled, true);
  assert.ok(fields.length >= 3);
  assert.ok(fields.every((field) => field.disabled));
});

test('edición de pago muestra la fecha del movimiento, el proveedor actual y el bloqueo sin depender del orden de useState', async () => {
  const previousTZ = process.env.TZ;
  process.env.TZ = 'America/Argentina/Buenos_Aires';
  try {
    const sinCambio = fechaHoraInput('2026-02-02T02:30:00.000Z');
    for (const [blocked, date] of [
      [false, sinCambio],
      [true, '2026-02-03T00:00:00'],
    ]) {
      const doc = {
        documentId: 'pago',
        proveedor: { documentId: 'prov', name: 'Proveedor' },
        nroComprobante: 'F1',
        description: 'antes',
        movimiento: { date: '2026-02-02T02:30:00.000Z', bloqueado: blocked, cuenta: { name: 'Cuenta' } },
      };
      const fields = [];
      let modal;
      let table;
      let submitted = false;
      let alert = false;
      const fakeReact = { ...React, useEffect: () => {}, useState: (initial) => [initial, () => {}] };
      const components = new Proxy({}, {
        get: (_, name) => {
          if (name === 'DataTable') return (props) => { table = props; return null; };
          if (name === 'FormModal') return (props) => { modal = props; return React.createElement('div', null, props.children); };
          if (['DateInput', 'DateTimeInput', 'TextMultiline', 'Text', 'Select'].includes(name)) return (props) => {
            if (!['Desde', 'Hasta', 'Orden'].includes(props.label) && !(name === 'Select' && props.label === 'Cuenta')) fields.push([name, props]);
            return null;
          };
          return passthrough;
        },
      });
      const page = loadComponent(path.join(__dirname, '../../../pages/PagosPage/index.tsx'), {
        '@strapi/design-system': {
          ...designSystem, Button: passthrough,
          Alert: ({ children }) => { alert = String(children).includes('bloqueado'); return null; },
        },
        '@strapi/icons': icons,
        '@strapi/strapi/admin': {
          Layouts: { Header: passthrough, Content: passthrough }, Page: { Main: passthrough, Loading: passthrough },
          useNotification: () => ({ toggleNotification: () => {} }),
        },
        '../../api': { NUEVO: '__nuevo__', UIDS: {}, useApi: () => ({}), usePagosApi: () => ({}) },
        '../../components': components,
        '../../components/utils/useListadoMovimientos': {
          useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: async () => {} }),
        },
        './utils/usePagoForm': {
          usePagoForm: () => ({
            proveedores: [], cuentas: [], editing: doc, esNuevo: false, bloqueado: blocked,
            values: {
              proveedorId: 'prov', nuevoProveedor: {}, cuentaId: 'cuenta', amount: '',
              date, nroComprobante: 'F2', description: 'nuevo',
            },
            setField: () => {}, setProveedorField: () => {}, saving: false, error: null,
            openForm: () => {}, closeForm: () => {}, save: async () => { submitted = true; },
          }),
        },
      }, fakeReact).default;
      renderToStaticMarkup(page());
      assert.equal(table.rows[0].cells[0], fechaHora(doc.movimiento.date));
      assert.equal(table.getLockStatus(doc), blocked);
      assert.equal(modal.disabled, blocked);
      assert.equal(alert, blocked);
      const provider = fields.find(([name, props]) => name === 'Select' && props.label === 'Proveedor')[1];
      assert.deepEqual(provider.options, [{ value: 'prov', label: 'Proveedor' }]);
      assert.equal(provider.disabled, blocked);
      assert.equal(fields.find(([name, props]) => name === 'DateTimeInput')[1].date, date);
      assert.equal(fields.find(([name, props]) => name === 'Text' && props.label === 'Cuenta')[1].disabled, true);
      if (blocked) assert.ok(fields.every(([, props]) => props.disabled));
      await modal.onSubmit();
      assert.equal(submitted, true);
    }
  } finally {
    if (previousTZ === undefined) delete process.env.TZ;
    else process.env.TZ = previousTZ;
  }
});

test('el modal de aporte usa el bloqueo del movimiento para deshabilitar todos los campos', () => {
  for (const blocked of [true, false]) {
    let index = 0;
    const doc = { documentId: 'aporte', movimiento: { bloqueado: blocked }, grupo: { documentId: 'g' } };
    const fakeReact = {
      ...React,
      useEffect: () => {},
      useCallback: (fn) => fn,
      useState: (initial) => [index++ === 8 ? doc : initial, () => {}],
    };
    const inputs = [];
    let modal;
    let alert = false;
    const components = new Proxy({}, {
      get: (_, name) => {
        if (name === 'FormModal') return (props) => { modal = props; return React.createElement('div', null, props.children); };
        if (['DateInput', 'DateTimeInput', 'Select', 'TextMultiline'].includes(name)) {
          return (props) => { if (!['Desde', 'Hasta', 'Cuenta', 'Orden'].includes(props.label)) inputs.push(props); return null; };
        }
        return passthrough;
      },
    });
    const page = loadComponent(path.join(__dirname, '../../../pages/AportesPage/index.tsx'), {
      '@strapi/design-system': {
        ...designSystem,
        Alert: ({ children }) => { alert = String(children).includes('bloqueado'); return null; },
        Button: passthrough,
      },
      '@strapi/icons': icons,
      '@strapi/strapi/admin': {
        Layouts: { Header: passthrough, Content: passthrough },
        Page: { Main: passthrough, Loading: passthrough },
        useNotification: () => ({ toggleNotification: () => {} }),
      },
      '../../api': { TODAS: '__todas__', UIDS: {}, useApi: () => ({}), useMovimientosApi: () => ({}) },
      '../../components': components,
      '../../components/utils/useListadoMovimientos': {
        useListadoMovimientos: () => ({ rows: [], pageInfo: {}, loading: false, load: () => {} }),
      },
    }, fakeReact).default;
    renderToStaticMarkup(page());
    assert.equal(modal.disabled, blocked);
    assert.equal(alert, blocked);
    assert.equal(inputs.length, 3);
    assert.ok(inputs.every((input) => input.disabled === blocked));
    assert.ok(inputs.find((input) => input.label === 'Grupo').options.every((option) => option.value !== '__nuevo__'));
  }
});

test('la página de aportes muestra el indicador sin conectar una acción de bloqueo', () => {
  let tableProps;
  const components = new Proxy({}, {
    get: (_, name) => name === 'DataTable'
      ? (props) => { tableProps = props; return null; }
      : passthrough,
  });
  const page = loadComponent(path.join(__dirname, '../../../pages/AportesPage/index.tsx'), {
    '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
    '@strapi/icons': icons,
    '@strapi/strapi/admin': {
      Layouts: { Header: passthrough, Content: passthrough },
      Page: { Main: passthrough, Loading: passthrough },
      useNotification: () => ({ toggleNotification: () => {} }),
    },
    '../../api': {
      TODAS: '__todas__',
      UIDS: {},
      useApi: () => ({}),
      useMovimientosApi: () => ({}),
    },
    '../../components': components,
    '../../components/utils/useListadoMovimientos': {
      useListadoMovimientos: () => ({ rows: [], pageInfo: {}, loading: false, load: () => {} }),
    },
  }).default;

  renderToStaticMarkup(React.createElement(page));
  assert.equal(tableProps.headers.includes('Bloqueado'), false);
  assert.equal(tableProps.showLockStatus, true);
  assert.equal(tableProps.editBlocked, true);
  assert.equal(tableProps.onToggleLock, undefined);
  assert.equal(tableProps.getLockStatus({ movimiento: { bloqueado: true } }), true);
  assert.equal(tableProps.getLockStatus({ movimiento: { bloqueado: false }, bloqueado: true }), false);
});

for (const origen of ['Aporte', 'Recibo', 'Pago', 'Espontáneo', 'Corrección']) {
for (const blocked of [true, false]) {
test(`el reporte muestra el icono del movimiento ${blocked ? 'bloqueado' : 'desbloqueado'} para ${origen}`, () => {
  const movement = {
    documentId: 'mov', origen, date: '2026-02-01T12:00:00.000Z',
    bloqueado: blocked, detalle: { date: '2024-01-01T12:00:00.000Z', bloqueado: !blocked, description: 'Mensual', grupo: { name: 'Grupo' } },
  };
  let index = 0;
  const state = { 0: [movement], 3: false, 9: new Set(['mov']), 10: movement };
  const fakeReact = {
    ...React,
    useEffect: () => {},
    useCallback: (fn) => fn,
    useState: (initial) => {
      const current = index++;
      return [current in state ? state[current] : initial, () => {}];
    },
  };
  let fields;
  const components = new Proxy({}, {
    get: (_, name) => name === 'ViewModal'
      ? (props) => { fields = props.fields; return null; }
      : passthrough,
  });
  const page = loadComponent(path.join(__dirname, '../../../pages/MovimientosReportePage/index.tsx'), {
    '@strapi/design-system': { ...designSystem, Button: passthrough },
    '@strapi/icons': icons,
    '@strapi/strapi/admin': {
      Layouts: { Header: passthrough, Content: passthrough },
      Page: { Main: passthrough, Loading: passthrough },
      useNotification: () => ({ toggleNotification: () => {} }),
    },
    '../../api': { UIDS: {}, useApi: () => ({}), useReporteMovimientosApi: () => ({}) },
    '../../components': components,
  }, fakeReact).default;
  const markup = renderToStaticMarkup(page());
  assert.doesNotMatch(markup, />Bloqueado</);
  assert.doesNotMatch(markup, />Sí</);
  assert.match(markup, blocked
    ? /data-color="danger600"><span role="img" aria-label="Bloqueado"/
    : /data-color="success600"><span role="img" aria-label="Desbloqueado"/);
  assert.equal(fields.find(([label]) => label === 'Movimiento bloqueado')[1], blocked ? 'Sí' : 'No');
  assert.equal(fields.find(([label]) => label === 'Bloqueado')[1], blocked ? 'Sí' : 'No');
  assert.equal(fields.find(([label]) => label === 'Fecha del documento')[1],
    fechaHora(origen === 'Corrección' ? movement.detalle.date : movement.date));
});
}
}

test('la tabla, detalle y edición usan la fecha del movimiento asociado', async () => {
    const previousTZ = process.env.TZ;
    process.env.TZ = 'America/Argentina/Buenos_Aires';
    try {
      const doc = {
        documentId: 'aporte',
        date: '2024-01-01T03:00:00.000Z',
        movimiento: { date: '2026-02-02T02:30:00.000Z' },
        grupo: { documentId: 'grupo', name: 'Grupo' },
      };
      let index = 0;
      const setters = [];
      const fakeReact = {
        ...React,
        useEffect: () => {},
        useCallback: (fn) => fn,
        useState: (initial) => {
          const current = index++;
          return [current === 5 ? doc : initial, (value) => { setters[current] = value; }];
        },
      };
      let tableProps;
      let viewProps;
      const components = new Proxy({}, {
        get: (_, name) => {
          if (name === 'DataTable') return (props) => { tableProps = props; return null; };
          if (name === 'ViewModal') return (props) => { viewProps = props; return null; };
          return passthrough;
        },
      });

      const assertSaving = async () => {
        const previousTZ = process.env.TZ;
        process.env.TZ = 'America/Argentina/Buenos_Aires';
        try {
          const doc = {
            documentId: 'aporte',
            movimiento: { date: '2026-02-02T02:30:00.000Z' },
            grupo: { documentId: 'grupo' },
          };
          const calls = [];
          const sinCambio = fechaHoraInput('2026-02-02T02:30:00.000Z');
          for (const [date, expected] of [
            [sinCambio, undefined],
            ['2026-02-03T00:00:00', '2026-02-03T03:00:00.000Z'],
          ]) {
            let index = 0;
            let modal;
            const fakeReact = {
              ...React,
              useEffect: () => {},
              useCallback: (fn) => fn,
              useState: (initial) => {
                const current = index++;
                const values = {
                  8: doc,
                  9: { cuentaId: '', grupoId: 'grupo', amount: '', date, description: 'texto' },
                };
                return [current in values ? values[current] : initial, () => {}];
              },
            };
            const components = new Proxy({}, {
              get: (_, name) => name === 'FormModal'
                ? (props) => { modal = props; return null; }
                : passthrough,
            });
            const page = loadComponent(path.join(__dirname, '../../../pages/AportesPage/index.tsx'), {
              '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
              '@strapi/icons': icons,
              '@strapi/strapi/admin': {
                Layouts: { Header: passthrough, Content: passthrough },
                Page: { Main: passthrough, Loading: passthrough },
                useNotification: () => ({ toggleNotification: () => {} }),
              },
              '../../api': {
                TODAS: '__todas__', UIDS: {},
                useApi: () => ({}),
                useMovimientosApi: () => ({
                  actualizar: async (...args) => { calls.push(args); },
                }),
              },
              '../../components': components,
              '../../components/utils/useListadoMovimientos': {
                useListadoMovimientos: () => ({ rows: [], pageInfo: {}, loading: false, load: async () => {} }),
              },
            }, fakeReact).default;
            renderToStaticMarkup(page());
            await modal.onSubmit();
            const [id, body] = calls.at(-1);
            assert.equal(id, 'aporte');
            assert.equal(body.date, expected);
            assert.equal(Object.hasOwn(body, 'date'), expected !== undefined);
            assert.equal(body.grupo, 'grupo');
          }
        } finally {
          if (previousTZ === undefined) delete process.env.TZ;
          else process.env.TZ = previousTZ;
        }
      };
      const page = loadComponent(path.join(__dirname, '../../../pages/AportesPage/index.tsx'), {
        '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
        '@strapi/icons': icons,
        '@strapi/strapi/admin': {
          Layouts: { Header: passthrough, Content: passthrough },
          Page: { Main: passthrough, Loading: passthrough },
          useNotification: () => ({ toggleNotification: () => {} }),
        },
        '../../api': { TODAS: '__todas__', UIDS: {}, useApi: () => ({}), useMovimientosApi: () => ({}) },
        '../../components': components,
        '../../components/utils/useListadoMovimientos': {
          useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: () => {} }),
        },
      }, fakeReact).default;
      renderToStaticMarkup(page());
      const mostrada = fechaHora(doc.movimiento.date);
      assert.equal(tableProps.rows[0].cells[0], mostrada);
      assert.equal(viewProps.fields.find(([label]) => label === 'Fecha')[1], mostrada);
      assert.equal(viewProps.title, `Aporte ${mostrada}`);
      tableProps.onEdit(doc);
      assert.equal(setters[9].date, fechaHoraInput(doc.movimiento.date));
      await assertSaving();
    } finally {
      if (previousTZ === undefined) delete process.env.TZ;
      else process.env.TZ = previousTZ;
    }
});
