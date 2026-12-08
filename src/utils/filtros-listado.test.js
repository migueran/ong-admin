const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validarFiltrosListado } = require('../../dist/src/utils/filtros-listado.js');

test('normaliza filtros opcionales y calcula días locales completos', () => {
  assert.deepEqual(validarFiltrosListado({}), { cuenta: undefined, desde: undefined, hasta: undefined, orden: 'desc' });
  const filtros = validarFiltrosListado({ cuenta: 'abc', desde: '2024-02-29', hasta: '2024-02-29' });
  assert.equal(filtros.cuenta, 'abc');
  assert.equal(filtros.orden, 'desc');
  assert.equal(validarFiltrosListado({ orden: 'asc' }).orden, 'asc');
  assert.equal(filtros.desde.getTime(), new Date('2024-02-29T00:00:00').getTime());
  assert.equal(filtros.hasta.getTime(), new Date('2024-03-01T00:00:00').getTime());
  assert.ok(new Date('2024-02-29T23:59:59.999') < filtros.hasta);
});

test('rechaza fechas inválidas, rangos invertidos y parámetros no escalares', () => {
  for (const query of [
    { desde: '2024-02-30' }, { hasta: '2024-2-01' },
    { desde: '2024-03-01', hasta: '2024-02-29' },
    { cuenta: ['abc'] }, { desde: {} }, { orden: 'foo' },
  ]) {
    assert.throws(() => validarFiltrosListado(query));
  }
});

test('conserva los días locales al cambiar horario de verano', () => {
  const filtros = validarFiltrosListado({ desde: '2024-03-10', hasta: '2024-03-10' });
  assert.equal(filtros.hasta.getTime(), new Date('2024-03-11T00:00:00').getTime());
});
