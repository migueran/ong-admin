# Tasks

## 1. Admin Area helpers and Group creation coverage

- [x] 1.1 Add pure helpers for Area list parameters and form payload normalization, use them in `AreasPage`, and test ascending sort, requested page, trimmed required name, and empty-description normalization with `node --test src/admin/api.test.js`.
- [x] 1.2 Extend `src/admin/api.test.js` to cover existing and newly created Areas in Group creation, including the linked Area identifier, required-name rejection, rollback after Group-save failure, reverse-order cleanup, and preservation of the original error; verify with `node --test src/admin/api.test.js`.

## 2. Server-side Area deletion protection

- [x] 2.1 Override the Area service delete path to reject deletion when Groups reference the Area, and add service tests proving linked Groups prevent deletion while an unlinked Area can be deleted; verify with `npm run build && node --test src/api/area/services/__tests__/area.test.js`.

## 3. Test suite integration

- [x] 3.1 Add the Area admin and service test files to the `npm test` script and run `npm test` to verify the build and complete test suite.
