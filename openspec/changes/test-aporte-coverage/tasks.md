# Tasks

## 1. Registration and validation tests

- [x] 1.1 Add Node `node:test` coverage for successful Aporte registration; verify the group lookup, transaction boundary, `HABER`/`ARS` movement data, authenticated user, linked detail, normalized description, and 201 controller response.
- [x] 1.2 Cover invalid registration inputs (missing/nonexistent group, missing/nonexistent account, unauthenticated user, non-positive amount, and invalid/missing date); verify the expected validation error and that invalid input does not create movement/detail records.
- [x] 1.3 Verify a detail-creation error propagates out of the transaction callback; document that this unit test does not prove a real database rollback.

## 2. Aporte create guards

- [x] 2.1 Test the service `create` path with a valid `HABER` movement and assert that it delegates to core creation only after validation.
- [x] 2.2 Verify that missing movements, wrong movement types, and movements already attached to another detail are rejected before core creation.

## 3. Update controller and audit coverage

- [x] 3.1 Test that the update controller forwards the document ID, request data, and authenticated user to the Aporte service, and wraps the service result in the expected response.
- [x] 3.2 Test that the update service fetches before/after snapshots with the configured population, performs the update, returns its result, and invokes audit capture with the linked movement ID and user ID.
- [x] 3.3 Add and validate the Aporte-specific audit failure and fallback schema requirements in the `strapi/audit-log` delta.
- [x] 3.4 Add a strict audit-capture path and nullable fallback schema fields with `error_message`; test that strict capture propagates persistence errors and fallback records can be created.
- [x] 3.5 Update Aporte to attempt fallback audit creation and rethrow the original error; test the fallback payload and that fallback failure does not mask the original error.

## 4. Test command

- [x] 4.1 Add an `npm test` script that runs the existing Node JavaScript tests and the new Aporte tests against compiled output; verify it exits successfully and does not attempt to load the legacy TypeScript audit test as a Node test.

## 5. Aporte update and amount safeguards

- [ ] 5.1 Reject non-finite amounts in shared movement validation; add Aporte registration cases for `Infinity` and `"Infinity"` and verify neither movement nor detail is created.
- [ ] 5.2 Route Aporte account reassignment through `cambiarCuentaDetalle`; test that the existing `movimiento.cuenta` request shape replaces the movement transactionally, recalculates the balance, and audits with the previous movement ID.
- [ ] 5.3 Narrow the global update allowlist for Aporte to account reassignment and `bloqueado`; test that date, group, description, amount, and unsupported movement changes are rejected while unblocking remains allowed.
- [ ] 5.4 Test reassignment rejection for blocked Aportes and non-latest movements, verifying the linked detail and account balances remain unchanged.
- [ ] 5.5 Run `npm test` and validate the OpenSpec change; verify the full supported Node test suite passes and the change remains valid.
