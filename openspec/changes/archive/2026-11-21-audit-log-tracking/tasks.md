# Tasks

## 1. Create Audit Log Content-Type

- [x] 1.1 Create `src/api/audit-log/content-types/audit-log/schema.json` with fields: `movimiento_id` (integer/uid), `before_data` (JSON), `after_data` (JSON), `changed_fields` (JSON), `user_id` (integer/uid), `timestamp` (datetime). Verify file exists and contains all required fields.
- [x] 1.2 Create `src/api/audit-log/content-types/audit-log/configuration.json` with display name "Audit Log" and collection name "audit_logs". Verify Strapi recognizes the new content-type on restart.

## 2. Create Audit Log Service

- [x] 2.1 Create `src/api/audit-log/services/audit-log.ts` with a `captureAuditLog()` function that accepts `beforeData`, `afterData`, `movimientoId`, and `userId`. Compute `changed_fields` by comparing before/after. Verify the service exports the function and handles null/undefined gracefully.
- [x] 2.2 Write unit tests for `captureAuditLog()` covering: (a) detecting field changes in Movimiento amount, (b) detecting field changes in cuenta, (c) handling identical before/after (no change), (d) generating correct changed_fields array. Verify all tests pass.

## 3. Add Audit Logging to Recibo Service

- [x] 3.1 Update `src/api/recibo/services/recibo.ts` to fetch the linked Movimiento's current state in a `beforeUpdate` lifecycle hook. Store the before-state data. Verify hook is registered and fires on update.
- [x] 3.2 Add an `afterUpdate` hook in `src/api/recibo/services/recibo.ts` that checks if the linked Movimiento is locked (`bloqueado: false`). If not locked, call `audit-log.captureAuditLog()` with before/after data, movimiento_id, and authenticated user_id from the hook context. Verify no audit log is created if movimiento is locked.
- [x] 3.3 Write integration test for Recibo updates: update a Recibo linked to an unlocked Movimiento, verify an audit log entry is created with correct before/after snapshots and changed_fields. Verify test passes.
- [x] 3.4 Write integration test: update a Recibo linked to a locked Movimiento (`bloqueado: true`), verify the update fails and no audit log is created. Verify test passes.

## 4. Add Audit Logging to Espontáneo Service

- [x] 4.1 Update `src/api/espontaneo/services/espontaneo.ts` to fetch the linked Movimiento state in `beforeUpdate` and add an `afterUpdate` hook with the same logic as Recibo (check locked status, call captureAuditLog). Verify hook is registered.
- [x] 4.2 Write integration test: update an Espontáneo linked to an unlocked Movimiento, verify an audit log entry is created. Verify test passes.

## 5. Add Audit Logging to Aporte Service

- [x] 5.1 Update `src/api/aporte/services/aporte.ts` with `beforeUpdate` and `afterUpdate` hooks matching the pattern from Recibo and Espontáneo. Verify hook is registered.
- [x] 5.2 Write integration test: update an Aporte linked to an unlocked Movimiento, verify an audit log entry is created. Verify test passes.

## 6. Add Audit Logging to Pago Service

- [x] 6.1 Update `src/api/pago/services/pago.ts` with `beforeUpdate` and `afterUpdate` hooks matching the pattern from other movement services. Verify hook is registered.
- [x] 6.2 Write integration test: update a Pago linked to an unlocked Movimiento, verify an audit log entry is created. Verify test passes.

## 7. Verify Nested Movimiento Data Capture

- [x] 7.1 Write integration test: update a Recibo and change the linked Movimiento's `amount` field. Verify the audit log's `before_data` and `after_data` include the previous and new Movimiento amount values, and `changed_fields` includes "amount". Verify test passes.
- [x] 7.2 Write integration test: update a Recibo when the linked Movimiento's `type` (DEBE/HABER) changes. Verify before/after snapshots include the type change and changed_fields reflects it. Verify test passes.
- [x] 7.3 Write integration test: update a Recibo when the linked Movimiento's `currency` (ARS/USS) changes. Verify before/after snapshots and changed_fields are correct. Verify test passes.
- [x] 7.4 Write integration test: update a Recibo when the linked Movimiento's `cuenta` reference changes. Verify before/after snapshots include cuenta details and changed_fields includes "cuenta". Verify test passes.

## 8. Test Audit Log REST API

- [x] 8.1 Restart Strapi and verify that `GET /api/audit-logs` returns a 200 response with an empty array (or existing audit logs if tests created them). Verify the endpoint is exposed.
- [x] 8.2 Write integration test: query `GET /api/audit-logs?filters[movimiento_id][$eq]=<id>` after creating audit logs for a specific movimiento_id. Verify the response includes only audit logs for that movimiento. Verify test passes.
- [x] 8.3 Write integration test: query `GET /api/audit-logs?filters[user_id][$eq]=<userId>` after creating audit logs by a specific user. Verify the response includes only audit logs created by that user. Verify test passes.
- [x] 8.4 Write integration test: query audit logs and verify each entry includes all required fields: `movimiento_id`, `before_data`, `after_data`, `changed_fields`, `user_id`, `timestamp` with no truncation. Verify test passes.

## 9. Build and Integration Verification

- [x] 9.1 Run `npm run build` and verify the build completes without errors. Verify all TypeScript compiles cleanly.
- [x] 9.2 Run the full test suite (`npm run test`) and verify all tests pass, including new audit-log tests. Verify test coverage includes all requirements.
- [x] 9.3 Start the Strapi dev server and manually perform a few updates (e.g., edit a Recibo, edit an Espontáneo). Verify audit logs are created in the admin panel and are queryable via REST API. Verify data integrity and format.

## Workflow follow-up

- Archive the change after all tasks are complete and testing is verified.
