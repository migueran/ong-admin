const { test } = require('node:test');
const assert = require('node:assert/strict');
const areaServiceFactory = require('../../../../../dist/src/api/area/services/area.js').default;

const AREA_UID = 'api::area.area';
const GRUPO_UID = 'api::grupo.grupo';

function setGlobalStrapi(t, strapi) {
  const previous = global.strapi;
  global.strapi = strapi;
  t.after(() => {
    if (previous === undefined) delete global.strapi;
    else global.strapi = previous;
  });
}

function makeStrapi(groupCount) {
  const calls = { groupCount: null, queries: [], deletes: [] };
  const strapi = {
    contentType: (uid) => ({ kind: 'collectionType', uid }),
    db: {
      query: (uid) => ({
        count: async (params) => {
          calls.queries.push({ uid, params });
          calls.groupCount = groupCount;
          return groupCount;
        },
      }),
    },
    documents: (uid) => {
      assert.equal(uid, AREA_UID);
      return {
        delete: async (params) => {
          calls.deletes.push(params);
          return { entries: [{ documentId: params.documentId }] };
        },
      };
    },
  };
  return { calls, strapi };
}

test('delete rechaza un área con grupos asociados antes de eliminarla', async (t) => {
  const { calls, strapi } = makeStrapi(2);
  setGlobalStrapi(t, strapi);

  const service = areaServiceFactory({ strapi });
  await assert.rejects(
    service.delete('area-doc'),
    (error) => error.name === 'ValidationError' && /grupos asociados/.test(error.message)
  );

  assert.deepEqual(calls.queries, [{
    uid: GRUPO_UID,
    params: { where: { area: { documentId: 'area-doc' } } },
  }]);
  assert.deepEqual(calls.deletes, []);
});

test('delete elimina el área cuando no tiene grupos asociados', async (t) => {
  const { calls, strapi } = makeStrapi(0);
  setGlobalStrapi(t, strapi);

  const service = areaServiceFactory({ strapi });
  const result = await service.delete('area-doc');

  assert.deepEqual(result, { deletedEntries: 1 });
  assert.deepEqual(calls.queries, [{
    uid: GRUPO_UID,
    params: { where: { area: { documentId: 'area-doc' } } },
  }]);
  assert.deepEqual(calls.deletes, [{ status: 'published', documentId: 'area-doc' }]);
});
