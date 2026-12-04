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
  Typography: passthrough,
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
const icons = { Eye: icon, Pencil: icon, Trash: icon, Lock: icon, Plus: icon };
const { DataTable } = loadComponent(path.join(__dirname, 'DataTable.tsx'), {
  '@strapi/design-system': designSystem,
  '@strapi/icons': icons,
});

test('el estado de bloqueo es un icono informativo no interactivo para cada aporte', () => {
  const markup = renderToStaticMarkup(React.createElement(DataTable, {
    headers: [],
    rows: [
      { doc: { documentId: 'a', bloqueado: true }, cells: [] },
      { doc: { documentId: 'b', bloqueado: false }, cells: [] },
    ],
    onEdit: () => {},
    showLockStatus: true,
    editBlocked: true,
  }));
  assert.match(markup, /<span role="img" aria-label="Bloqueado" title="Bloqueado">/);
  assert.match(markup, /<span role="img" aria-label="Desbloqueado" title="Desbloqueado">/);
  assert.doesNotMatch(markup, /aria-label="(?:Bloquear|Desbloquear)"/);
  assert.equal((markup.match(/<button aria-label="Editar">/g) || []).length, 2);
});

test('otras tablas conservan el botón de bloqueo y deshabilitan la edición de bloqueados', () => {
  const markup = renderToStaticMarkup(React.createElement(DataTable, {
    headers: [],
    rows: [{ doc: { documentId: 'a', bloqueado: true }, cells: [] }],
    onEdit: () => {},
    onToggleLock: () => {},
  }));
  assert.match(markup, /<button aria-label="Editar" disabled=""/);
  assert.match(markup, /<button aria-label="Desbloquear"/);
});

test('la página de aportes muestra el indicador sin conectar una acción de bloqueo', () => {
  let tableProps;
  const components = new Proxy({}, {
    get: (_, name) => name === 'DataTable'
      ? (props) => { tableProps = props; return null; }
      : passthrough,
  });
  const page = loadComponent(path.join(__dirname, '../pages/AportesPage.tsx'), {
    '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
    '@strapi/icons': icons,
    '@strapi/strapi/admin': {
      Layouts: { Header: passthrough, Content: passthrough },
      Page: { Main: passthrough, Loading: passthrough },
      useNotification: () => ({ toggleNotification: () => {} }),
    },
    '../api': {
      TODAS: '__todas__',
      UIDS: {},
      useApi: () => ({}),
      useMovimientosApi: () => ({}),
    },
    '../components': components,
    '../components/useListadoMovimientos': {
      useListadoMovimientos: () => ({ rows: [], pageInfo: {}, loading: false, load: () => {} }),
    },
  }).default;

  renderToStaticMarkup(React.createElement(page));
  assert.equal(tableProps.showLockStatus, true);
  assert.equal(tableProps.editBlocked, true);
  assert.equal(tableProps.onToggleLock, undefined);
});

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
        useState: (initial) => {
          const current = index++;
          return [current === 6 ? doc : initial, (value) => { setters[current] = value; }];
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
          for (const [date, expected] of [
            ['2026-02-01', undefined],
            ['2026-02-03', '2026-02-03T03:00:00.000Z'],
          ]) {
            let index = 0;
            let modal;
            const fakeReact = {
              ...React,
              useEffect: () => {},
              useState: (initial) => {
                const current = index++;
                const values = { 3: doc, 12: date, 13: 'texto', 14: { grupo: 'grupo' } };
                return [current in values ? values[current] : initial, () => {}];
              },
            };
            const components = new Proxy({}, {
              get: (_, name) => name === 'FormModal'
                ? (props) => { modal = props; return null; }
                : passthrough,
            });
            const page = loadComponent(path.join(__dirname, '../pages/AportesPage.tsx'), {
              '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
              '@strapi/icons': icons,
              '@strapi/strapi/admin': {
                Layouts: { Header: passthrough, Content: passthrough },
                Page: { Main: passthrough, Loading: passthrough },
                useNotification: () => ({ toggleNotification: () => {} }),
              },
              '../api': {
                TODAS: '__todas__', UIDS: {},
                useApi: () => ({}),
                useMovimientosApi: () => ({
                  actualizar: async (...args) => { calls.push(args); },
                }),
              },
              '../components': components,
              '../components/useListadoMovimientos': {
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
      const page = loadComponent(path.join(__dirname, '../pages/AportesPage.tsx'), {
        '@strapi/design-system': { ...designSystem, Alert: passthrough, Button: passthrough },
        '@strapi/icons': icons,
        '@strapi/strapi/admin': {
          Layouts: { Header: passthrough, Content: passthrough },
          Page: { Main: passthrough, Loading: passthrough },
          useNotification: () => ({ toggleNotification: () => {} }),
        },
        '../api': { TODAS: '__todas__', UIDS: {}, useApi: () => ({}), useMovimientosApi: () => ({}) },
        '../components': components,
        '../components/useListadoMovimientos': {
          useListadoMovimientos: () => ({ rows: [doc], pageInfo: {}, loading: false, load: () => {} }),
        },
      }, fakeReact).default;
      renderToStaticMarkup(page());
      assert.equal(tableProps.rows[0].cells[0], '1/2/2026');
      assert.equal(viewProps.fields.find(([label]) => label === 'Fecha')[1], '1/2/2026');
      assert.equal(viewProps.title, 'Aporte 1/2/2026');
      tableProps.onEdit(doc);
      assert.equal(setters[12], '2026-02-01');
      await assertSaving();
    } finally {
      if (previousTZ === undefined) delete process.env.TZ;
      else process.env.TZ = previousTZ;
    }
});
