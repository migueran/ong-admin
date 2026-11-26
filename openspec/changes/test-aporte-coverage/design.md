# Design

## Context

The JavaScript tests use Node's built-in `node:test` and load compiled TypeScript from `dist`. The shared movements test covers Aporte listing filters; dedicated tests cover registration, create guards, controller forwarding, and audit fallback. Those service tests stub Strapi's document operations and do not execute the global document-update middleware in `src/index.ts`. Aporte's current UI sends account changes as `movimiento.cuenta`, while the global update guard does not allow the `movimiento` field.

See proposal.md for motivation and scope. This change adds API/service regression tests and closes the discovered Aporte update and amount-validation gaps. It does not add UI tests or change audit-failure behavior for the other movement services.

## Goals / Non-Goals

**Goals:**
- Exercise Aporte-specific controller and service behavior with deterministic Strapi stubs.
- Verify that creation validation and movement/detail operations use the existing transaction boundary.
- Verify that Aporte attempts a fallback audit record and rethrows the original audit error.
- Verify that Aporte account reassignment uses the existing ledger-safe movement replacement helper and retains the previous movement ID in the audit entry.
- Restrict Aporte updates to account reassignment and blocked-status changes; reject non-finite registration amounts.
- Make the audit-log schema capable of storing fallback records with missing snapshots or user/movement identifiers.
- Make the test suite discoverable through a standard npm command.

**Non-Goals:**
- React page/component tests or UI test tooling.
- Database-backed verification of Strapi's transaction rollback semantics.
- Changing audit-failure behavior for Recibo, Pago, or Espontáneo.

## Decisions

- **Use `node:test` and existing compiled-output conventions.** Place focused JavaScript tests under `src/api/aporte/__tests__/` and load the compiled Aporte controller/service from `dist`, matching the current test style. This avoids adding a test framework dependency; a separate runner or Jest/Vitest setup would increase scope without improving the API/service assertions.
- **Stub Strapi boundaries, not domain behavior.** Provide per-test stubs for `strapi.db.query`, `strapi.db.transaction`, `strapi.documents`, and `strapi.service`; assert calls, arguments, and returned values. Restore global state after each test to avoid cross-test leakage.
- **Test transaction use and failure propagation, not real rollback.** Verify that movement and detail creation are invoked within `strapi.db.transaction` and that detail-creation errors escape the transaction callback. These unit tests cannot prove database rollback; that would require a database-backed integration test, which is outside the selected scope.
- **Keep listing coverage in its existing shared test.** Avoid duplicating the Aporte listing assertions already covered by `src/utils/movimientos.test.js`.
- **Preserve existing audit callers while making Aporte failures observable.** Add a strict audit-capture method that shares the audit-entry creation logic but propagates persistence errors; leave the existing lenient method in place for the other three services. Aporte attempts `captureAuditLogError` and then rethrows the original error, even if fallback creation fails.
- **Keep the implementation Aporte-specific.** The new delta defines the Aporte fallback/rethrow behavior; this change does not alter the other movement services.
- **Reuse `cambiarCuentaDetalle` for Aporte account reassignment.** Do not update the linked Movimiento as a nested generic document update: the helper enforces last-movement ordering, recalculates the destination balance, replaces the movement, updates the relation, and runs these operations in a transaction.
- **Audit with the previous movement ID.** The user selected the ID linked before reassignment for `audit_log.movimiento_id`; before/after snapshots distinguish the old and new linked movement states.
- **Enforce Aporte's own update allowlist.** Permit account reassignment and `bloqueado` status changes, but reject edits to date, group, description, amount, and other read-only fields. Test the service path and the global document-update guard because service-only stubs do not exercise that middleware.
- **Reject non-finite amounts in shared validation.** `validarMovimiento` is shared by movement registration flows, so the finite-value guard applies consistently; tests use Aporte registration to ensure invalid values create no records.

## Risks / Trade-offs

- **Mocks can drift from Strapi behavior** → Keep assertions at the service/controller boundary and reserve actual rollback guarantees for a future database-backed integration suite.
- **Fallback schema changes may require a database migration** → Validate the Strapi build and inspect the resulting schema changes; nullable fallback fields are limited to the identifiers and snapshots that may be absent.
- **Strict audit handling could accidentally affect other resources** → Keep their existing lenient `captureAuditLog` method unchanged and cover Aporte through the separate strict method.
- **Aporte and shared update guards interact** → Add regression tests that exercise the global document middleware as well as the Aporte service, and preserve the existing update request shape used by the page.
