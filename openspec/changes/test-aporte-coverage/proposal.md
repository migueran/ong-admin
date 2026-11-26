# Proposal

## Why

The existing Aporte tests cover registration and audit handling with service-level stubs, but they do not exercise the global document-update guard or safe account reassignment. Investigation also found that the shared amount validator accepts positive infinity. Closing these gaps will protect Aporte's API contract and financial movement invariants with focused regression tests.

## What Changes

- Add automated tests for Aporte registration, input validation, movement/detail consistency, and transaction-boundary failure handling.
- Test the Aporte service's movement-type and duplicate-detail guards.
- Test the update controller's request/user forwarding and the service's before/after audit capture, fallback, and original-error propagation.
- Route Aporte account reassignment through the safe movement-replacement flow while retaining the existing update request shape; enforce Aporte's editable-field contract at the service and document-update guard.
- Reject non-finite amounts in the shared movement registration validation and cover the behavior through Aporte registration tests.
- Preserve the previous movement ID in the audit record when account reassignment replaces that movement.
- Add an Aporte-specific strict audit-capture path, nullable fallback fields, and the `error_message` schema field while preserving existing `captureAuditLog` behavior for other movement services.
- Provide a standard command to run the Node test suite.
- Keep the existing shared listing test as the coverage for Aporte list filters; do not add UI tests or React testing dependencies.

## Capabilities

### New Capabilities
- `strapi/aporte`: define server-side validation, editable fields, and safe account reassignment behavior for Aporte.

### Modified Capabilities

- `strapi/audit-log`: define Aporte's fallback/rethrow behavior and preserve the pre-reassignment movement ID in audit records.

## Impact

- Affected code: Aporte service, shared movement validation and reassignment helpers, document-update guard, audit-log service and content-type schema; Aporte and audit-log Node tests.
- Affected test execution: add a standard test script if needed to run the suite.
- Audit failures during Aporte updates remain visible to the caller after a fallback attempt; Recibo, Pago, and Espontáneo behavior is not changed by this proposal.
- No new dependencies or React/UI test tooling are introduced.
- The in-progress audit-log change already tracks manual Aporte audit verification; this change adds automated API/service coverage rather than replacing that manual check.
